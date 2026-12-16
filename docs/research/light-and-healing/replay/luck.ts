import {getEffectiveStatsFromPlacement} from '@/game/relational'
import {configure} from "./config12"
import {batchTrials} from "@/eval/batch"
import {mapSeed} from "@/eval/runner"
import {careful,POLICIES,forecast,FORECAST_SAMPLES as N} from "@/eval/policies"
import {playEncounter} from "@/eval/play"
import {encountersToExit} from "@/eval/planning"
import {beginRun,enterNode,FIRST_MAP_SEED,isOver,rolloverMap} from "@/game/run"
import {runChart,seededChart} from "@/game/chart"
import {remainingResolve} from "@/game/combust"
import {eligibleNext,TERMINAL_NODE_ID as end} from "@/game/map-gen"
import {relationalTurnRng} from "@/game/turn"
import {narrativeContext,previewOption} from "@/game/narrative"
import {hashString,mulberry32,pickWeighted} from "@/game/rng"
import {unlockedPlanets} from "@/game/unlocks"
import {appendFileSync,readFileSync,writeFileSync} from "node:fs"
import {ok} from "node:assert"
const [dest,path,part,nparts]=process.argv.slice(2)
const {cases,seed,charts,runs,onboard}=JSON.parse(readFileSync(path,'utf8'))
const start=Math.floor(charts*Number(part)/Number(nparts)),stop=Math.floor(charts*(Number(part)+1)/Number(nparts))
const trials=batchTrials({seed,charts,runs,strategies:['aggressive','light-encounters'],strategySeed:0})
// The archived route experiments supply an explicit menu for every house.
function setup(c) {
  configure({other: c.other, freq: c.freq, menus: c.menu})
}
function hp(run,prince){
 const chart=runChart(prince.chart,run)
 let health=0,missing=0,lit=0
 for(const p of unlockedPlanets(prince.numRelationalEncounters)){
  const v=remainingResolve(chart.planets[p],run.state[p])
  health+=v; missing+=run.state[p].tension; lit+=+(v>0)
 }
 return {health,lit,missing,ratio:health/Math.max(health+missing,1)}
}
function compare(a,b){
 for(let k=0;k<a.length;k++)if(a[k]!==b[k])return a[k]-b[k]
 return 0
}
function route(c,play,run,ids,terminal){
 if(c.seek&&run.mapsCompleted<c.seek){
   const stories=ids.filter(id=>id!==end&&run.map.rolledNodes[id].kind==='narrative')
   if(stories.length)ids=stories
 }
 if(ids.length===1)return ids[0]
 const st=hp(run,play.prince),how=c.route??'safe'
 const maxpack=c.packs?.at(-1)
 const target=maxpack?(maxpack[1]+(maxpack[3]??0)*run.mapsCompleted):Infinity
 const active=st.ratio>=(c.threshold??.6)&&run.light<(c.goal?target*c.goal:c.stock??Infinity)&&(run.mapsCompleted<6||c.late)
 const rush=['rush','blind'].includes(how)||(['aim','press'].includes(how)&&!active)
 if(how==='direct')return ids.find(x=>x===end)??play.policy.route(play,run,ids)
 const costs=new Map()
 function least(id){
  if(id===end)return 0
  if(costs.has(id))return costs.get(id)
  const next=eligibleNext(run.map.graph,id,run.map.visitedNodeIds).filter(n=>n.charAt(0)>id.charAt(0))
  const z=+(run.map.rolledNodes[id].kind==='relational')+Math.min(...next.map(least))
  costs.set(id,z)
  return z
 }
 const explore=(how==='aim'&&active)||how==='earn'||(how==='flex'&&st.ratio>=(c.threshold??.6)&&run.light<(c.stock??Infinity)&&run.mapsCompleted<6)
 let best=[],ties=[]
 const ds=ids.map(id=>encountersToExit(run.map,id))
 if(how==='blind')return pickWeighted(ids.filter((id,i)=>ds[i]===Math.min(...ds)),play.rng)
 for(const [i,id] of ids.entries()){
  if(how==='avoid'&&least(id)!==Math.min(...ids.map(least)))continue
  if(rush&&ds[i]!==Math.min(...ds))continue
  const f=id===end&&terminal?{survived:N,lit:N*st.lit,capacity:N*st.health,light:0}:forecast(play,run,id)
  const key=explore?[f.survived,f.light,f.lit,f.capacity,-ds[i]]:[f.survived,f.lit,f.capacity,f.light,-ds[i]]
  const diff=ties.length?compare(key,best):1
  if(diff>0){best=key;ties=[id]}else if(diff===0)ties.push(id)
 }
 return pickWeighted(ties,play.rng)
}
function shop(c,run,prince,stats,no){
 const st=hp(run,prince)
 stats.exits++;stats.need+=+(st.missing>0)
 if(!st.missing||no)return run
 const ctx=narrativeContext(prince,run,1)
 let best=run,key=[st.lit,st.health,0],cost=0,amt=0
 for(const [value,base,single,inc=0] of c.packs){
  const price=base+inc*stats.port.length
  if(price>run.light)continue
  const offer={id:'exit',target:single?'chosen':'each',cost:price,effects:[{kind:'tension',delta:-value}]}
  for(const chosen of single?ctx.unlocked:[undefined]){
   const q=previewOption(run,ctx,offer,{chosen})
   if(!q.ok)continue
   const after=hp(q.success,prince)
   const k=[after.lit,after.health,-price]
   if(compare(k,key)>0){best=q.success;key=k;cost=price;amt=value}
  }
 }
 if(!cost){stats.short++;return run}
 const restored=key[1]-st.health
 if(c.save&&st.ratio>=c.save&&st.lit===ctx.unlocked.length)return run
 if(c.eff&&restored<c.eff*cost&&st.lit===ctx.unlocked.length)return run
 stats.full+=+(restored===st.missing);stats.paid+=cost;stats.bought+=restored;stats.sales++
 if(run.mapsCompleted<2)stats.early=1
 stats['pack'+amt]=(stats['pack'+amt]??0)+1
 return best
}
function liquidate(c,run,prince,stats,seventh) {
 const chart=runChart(prince.chart,run)
 const units=c.units?.[run.mapsCompleted]??1
 const price=c.prices?.[run.mapsCompleted]??c.price
 const fields=['testimony','affliction','luck','resolve']
 let steps=0,positive=0,lit=0,paid=0,extra=0
 const eligible=[]
 for(const p of unlockedPlanets(prince.numRelationalEncounters)){
  const st=getEffectiveStatsFromPlacement(chart.planets[p])
  for(const k of Object.keys(st)){
    steps+=Math.max(0,Math.floor(st[k]/12)-1)
    positive+=Math.max(0,run.gains[p][k]/12)
  }
  if(remainingResolve(chart.planets[p],run.state[p])<=0)continue
  lit++
  const k=fields.find(k=>st[k]>=12*(1+units) && run.gains[p][k]>=12*units && (k!=='resolve'||remainingResolve(chart.planets[p],run.state[p])>12*units))
  extra+=fields.reduce((sum,key)=>sum+Math.max(0,st[key]/12-1),0)
  if(k)eligible.push([p,k])
 }
 stats.stock.push([steps,positive,lit,eligible.length,extra])
 if(!price||(!seventh&&!c.early))return run
 if(!seventh&&c.early==='cover'&&(run.light>=180||run.light+eligible.length*price<180))return run
 for(const [p,k] of eligible){
   if(!seventh&&c.early==='cover'&&run.light+paid>=180)break
   const sale=previewOption(run,narrativeContext(prince,run,1),{id:'sell',target:'chosen',effects:[{kind:'gain',stat:k,amount:-12*units}]},{chosen:p})
   ok(sale.ok)
   run=sale.success;paid+=price
 }
 if(seventh)stats.lastSale=paid;else stats.earlySale+=paid
 return {...run,light:run.light+paid}
}
function storyChoice(c,stats,override,play,run,options){
 const {prince}=play
 const h=run.encounter.house
 const ctx=narrativeContext(prince,run,h)
 const status=hp(run,prince)
 const targets=play.rng()
 let best=[],top=[]
 const candidates=[]
 for(const {option,selections} of options){
  let high=[],good=[]
  for(const selection of selections){
   const result=previewOption(run,ctx,option,selection)
   ok(result.ok)
   const next=result.success
   const after=hp(next,prince)
   const k=selection.chosen
   const key=option.roll?[getEffectiveStatsFromPlacement(ctx.placements[k]).luck,remainingResolve(ctx.placements[k],run.state[k])]:[after.lit,after.health]
   const order=good.length?compare(key,high):1
   if(order>0){high=key;good=[selection]}
   if(order===0)good.push(selection)
  }
  const id=['left','right','joy','leave'].indexOf(option.id)
  const selection=good[Math.floor(targets*good.length)]
  const cost=option.cost??0
  const reserved=run.mapsCompleted===6?0:Math.max(0,...c.packs.map(([hp,price])=>price<=run.light?price:0))
  const key=option.roll?[status.lit,status.health,0]:[...high,-cost]
  const v={id,optionId:option.id,selection,cost,roll:option.roll,luck:high[0],left:high[1]}
  candidates.push(v)
  if(c.policy==='adapt'){
    const safe=status.ratio>=0.65
    const group=option.target==='each'
    key.splice(1,0,+(run.light-cost>=reserved),+(safe&&group))
  }
  if(c.policy==='first')key.splice(1,0,-id)
  if(c.policy==='second')key.splice(1,0,id===1?1:0)
  if(c.policy==='reserve')key.splice(1,0,+(run.light-cost>=reserved))
  if(c.policy==='random')key.length=1
  if(c.policy==='joy')key.splice(1,0,+(id===2))
  if(c.risk && options.some(q=>q.option.roll)){
    const okrisk=c.risk==='always'||(c.risk==='choose'&&status.ratio>=.65&&v.luck>=48&&v.left>v.roll?.loss)
    key.unshift(v.roll?(okrisk?1:-1):0)
  }
  const order=best.length?compare(key,top):1
  if(order>0){top=key;best=[v]}
  if(order===0)best.push(v)
 }
 let pick=best.length===1?best[0]:best[Math.floor(mulberry32(hashString('story_'+play.trial.strategySeed+'_'+play.trial.gameSeed+'_'+run.map.seed+'_'+run.map.currentNodeId))()*best.length)]
 if(stats){
  if(override&&override.index===stats.choices.length){
    pick=candidates.find(z=>z.id===override.option)
    ok(pick)
  }
  stats.choices.push([h,run.mapsCompleted+1,run.map.currentNodeId,status.health,status.missing,status.lit,run.light,pick.id,pick.selection.chosen??'*',candidates.reduce((n,v)=>n+(1<<v.id),0),pick.cost])
 }
 if(pick.roll){
  const draw=stats?mulberry32(hashString('chance_'+run.id+'_'+run.map.seed+'_'+run.map.currentNodeId))():play.rng()
  const success=draw<pick.luck/120
  if(stats)stats.rolls.push([h,run.mapsCompleted+1,pick.luck,pick.left,+success])
  pick.actual=success?pick.roll.win:{target:'chosen',effects:[{kind:'tension',delta:pick.roll.loss}]}
 }
 return pick
}
function runOne(c,t,life,mode,override=null){
 const no=mode.endsWith('N')
 globalThis.usesRoll=c.risk;globalThis.rule=c.rule2;globalThis.hasPrice=c.surplus;globalThis.mode=[t.strategy,JSON.stringify(c.rule2),c.limit,c.weight,c.first,c.since,c.until,c.surplus].join("_")
 const prince={chart:seededChart(t.chartSeed),numRelationalEncounters:life}
 const rngSeed=hashString(['strategy',t.chartSeed,t.gameSeed,t.strategy,t.strategySeed].join('_'))
 const generate=mulberry32(rngSeed);let draws=0
 const play={trial:t,policy:POLICIES[t.strategy],prince,rng:()=>{draws++;return generate()},turnRng:relationalTurnRng}
 let run=beginRun(prince.chart,t.gameSeed,life,false,life===0?FIRST_MAP_SEED:undefined)
 let roll=false
 const stats={rolls:[],matches:[],relLog:[],choices:[],visits:[],stock:[],earlySale:0,lastSale:0,opportunities:[],balance:[],exits:0,need:0,full:0,short:0,paid:0,bought:0,sales:0,early:0,rel:0,narr:0,earned:0,spent:0,finalEarned:0,last:0,empty:0,fin:0,entry7:0,enterLight:0,rmaps:[],lmaps:[],port:[]}
 if(c.menu)play.policy={...play.policy,narrative:(who,state,options)=>storyChoice(c,who===play?stats:null,override,who,state,options)}
 if(t.strategy==='light-encounters'&&(c.weight||c.first)){
  const choose=careful(c.weight??0,c.first)
  const base=play.policy.relational
  play.policy={...play.policy,relational:(ctx,state,actions)=>
    state.mapsCompleted+1>=(c.since??1)&&state.mapsCompleted+1<=(c.until??7)&&state.light>=(c.surplus??0)
    ?choose(ctx,state,actions):base(ctx,state,actions)}
 }
 let rel=0,got=0
 while(!isOver(run,prince.chart,prince.numRelationalEncounters)){
  const seventh=run.mapsCompleted===6
  const opener=life===0&&run.mapsCompleted===0
  const finish=seventh&&c.finale
  const terminal=!c.control&&!finish&&!(opener&&!c.replaceFirst)&&!c.after
  if(finish&&run.map.currentNodeId==='1C'&&!c.control){
   if(finish){
    const r=mulberry32(hashString(run.map.seed+'_'+end));r()
    run.map.rolledNodes[end]={kind:'relational',opponentSeed:Math.floor(r()*2**31)}
   }
  }
  if(roll){
   const before=run.light
   stats.visits.push(stats.narr);stats.rmaps.push(rel);stats.lmaps.push(got)
   if(rel===0)stats.empty++
   if(seventh){stats.finalEarned=got;stats.last=rel}
   if(!c.control&&!seventh&&!c.post)run=shop(c,run,prince,stats,no)
   if(run.light===before)run=liquidate(c,run,prince,stats,seventh)
   if(seventh)stats.beforeSale=before
   run=rolloverMap(run,prince.chart,unlockedPlanets(prince.numRelationalEncounters),mapSeed(t.gameSeed,run.mapsCompleted+2))
   if(!c.control&&!seventh&&c.post)run=shop(c,run,prince,stats,no)
   stats.port.push(before-run.light);stats.balance??=[];stats.balance.push(before)
   if(run.mapsCompleted===6){stats.entry7=1;stats.enterLight=run.light}
   rel=0;got=0;roll=false;continue
  }
  const {graph,currentNodeId,visitedNodeIds}=run.map
  const ids=eligibleNext(graph,currentNodeId,visitedNodeIds)
  let id=route(c,play,run,ids,terminal)
  if((c.detour||c.plus)&&terminal&&id===end&&c.route==='rush'&&!stats.opportunities[run.mapsCompleted]){
   const choices=ids.filter(z=>z!==end&&run.map.rolledNodes[z].kind==='relational'&&encountersToExit(run.map,z)===1)
   if(choices.length){
    const state=hp(run,prince)
    const opts=choices.map(z=>[z,forecast(play,run,z)]).sort((a,b)=>b[1].light-a[1].light)
    const [z,f]=opts[0]
    stats.opportunities[run.mapsCompleted]=[run.light,state.health,state.missing,state.lit,z,f.light/N]
    const range=run.light>=180&&run.light<336
    const shortfall=range&&(c.rule==='simple'||(c.rule&&run.light+f.light/N>=336))
    if(c.plus&&run.mapsCompleted>=2&&!seventh&&(c.plus==='all'||c.plus==='fund'&&range&&run.light+f.light/N>=336||c.plus==='fit'&&state.ratio>=.65))id=z
    if((!seventh&&shortfall)||(c.stretch&&state.ratio>=.65&&run.light>=336)||(c.lastpush&&seventh&&state.ratio>=.65)||c.detour===run.mapsCompleted+1||(c.extra&&state.ratio>=c.extra&&run.light<(c.stock??336)&&!seventh))id=z
   }
  }
  roll=id===end
  if(roll&&terminal)continue
  if(roll&&finish)stats.fin++
  const before=run.light
  const entry=hp(run,prince)
  run=enterNode({run,chart:prince.chart,nodeId:id,lifetimeRelationalEncounterCount:prince.numRelationalEncounters})
  const entered=run,at=draws
  run=playEncounter(play,run)
  if(c.match&&run.encounter.kind==='relational'&&t.strategy==='light-encounters'&&run.mapsCompleted>=3){
   const outcomes=[]
   for(const [w,first] of [[0,false],[0,true],[1,false],[2,false]]){
    const portion=mulberry32(rngSeed)
    for(let k=0;k<at;k++)portion()
    const alt=playEncounter({...play,rng:portion,policy:{...play.policy,relational:careful(w,first)}},entered)
    const st=hp(alt,prince)
    if(!w&&!first)ok(alt.light===run.light&&st.health===hp(run,prince).health)
    outcomes.push([st.health,alt.light-before,st.lit])
   }
   stats.matches.push([run.mapsCompleted+1,entry.health,hp(entered,prince).health,before,...outcomes])
  }
  if(run.encounter.kind==='relational'){
   const after=hp(run,prince)
   stats.relLog.push([run.mapsCompleted+1,run.encounter.turnIndex,entry.health-after.health,run.light-before,entry.lit-after.lit,entry.health,entry.missing])
   prince.numRelationalEncounters++;stats.rel++;rel++;stats.earned+=run.light-before;got+=run.light-before
  }else{stats.narr++;stats.spent+=before-run.light}
  run={...run,encounter:null}
 }
 stats.rmaps.push(rel);stats.lmaps.push(got)
 ok(run.light===stats.earned-stats.paid-stats.spent+stats.earlySale+stats.lastSale&&run.light>=0)
 if(!c.control)ok(stats.exits===Math.min(run.mapsCompleted,6)&&stats.sales<=stats.exits&&(!no||!stats.paid))
 return {maps:run.mapsCompleted,light:run.light,life:prince.numRelationalEncounters,...stats}
}
writeFileSync(dest,'')
for(const c of cases){
 setup(c)
 let out=[]
 for(let i=start;i<stop;i++){
  for(const mode of c.modes??['A','R']){
   let life=onboard?0:32
   for(let j=0;j<runs;j++){
    const t=trials[(i*runs+j)*2+ +(mode.startsWith('R')&&(!onboard||j>0))]
    const a=runOne(c,t,life,mode)
    if(c.menu)ok(a.choices.length===a.narr)
    if(c.replay&&mode==='R'){
     a.replays=[]
     for(const [index,q] of a.choices.entries()){
      if(c.subset&&!c.subset.includes(q[0]))continue
      for(let option=0;option<3;option++){
       if(option===q[7]||!(q[9]&(1<<option)))continue
       const result=runOne(c,t,life,mode,{index,option})
       const x=result.choices[index]
       ok(x[7]===option&&q[9]===x[9]&&q.slice(0,7).join()===x.slice(0,7).join())
       a.replays.push([index,option,result.maps,result.light,x[10]])
      }
     }
    }
    if(onboard)life=a.life
    out.push([i,j,mode,a])
   }
  }
 }
 appendFileSync(dest,JSON.stringify({id:c.id,out})+'\n')
}
