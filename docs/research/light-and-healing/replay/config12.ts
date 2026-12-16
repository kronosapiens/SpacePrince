import {HOUSE_OPTIONS,LEAVE} from '@/data/houses'
import {PLANET_BASE_STATS} from '@/game/data'
const stats=structuredClone(PLANET_BASE_STATS)
const base=structuredClone(HOUSE_OPTIONS)
export function configure(c){
 globalThis.ex=c
 globalThis.batch=JSON.stringify([c.damage,c.healing,c.hp,c.luck])
 globalThis.resolver=JSON.stringify([globalThis.batch,c.min,c.odds,c.pay,c.first,c.scale,c.other,c.reward])
 for(const [k,b] of Object.entries(stats)){
  const s=PLANET_BASE_STATS[k]
  s.affliction=Math.max(1,b.affliction+(c.damage??0))
  s.testimony=Math.max(1,b.testimony+(c.healing??0))
  s.resolve=Math.max(2,b.resolve+(c.hp??0))
  s.luck=Math.max(1,b.luck+(c.luck??0))
 }
 for (let i=0;i<12;i++) {
  const row=c.menus[i]
  HOUSE_OPTIONS[i]=row.map(o=>typeof o==='number'?structuredClone(base[i][o]):o)
 }
}
