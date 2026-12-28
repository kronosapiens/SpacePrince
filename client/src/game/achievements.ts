import { achievementBit, BRIGHTEST_STAR_LIGHT, MARK } from "@/data/achievements";
import { runChart } from "./chart";
import { isCombusted } from "./combust";
import { PLANETS } from "./data";
import { encounterRuler } from "./encounter";
import { getEffectiveStats, STAT_KEYS } from "./relational";
import { MAPS_PER_RUN } from "./run";
import { TREE_OF_LIFE_PATTERN } from "./map-gen";
import { logToBeats } from "./score";
import type { AchievementProgress, Chart, PlanetName, Prince, RelationalEncounter, Run } from "./types";
import { unlockedPlanets } from "./unlocks";

/** The three milestones recoverable from a Prince saved before earning shipped. */
export function progressionMarks(lifetime: number, maps: number): number {
  let marks = 0;
  if (maps >= 1) marks |= achievementBit(MARK.firstSteps);
  if (unlockedPlanets(lifetime).length === PLANETS.length) marks |= achievementBit(MARK.seven);
  if (maps >= MAPS_PER_RUN) marks |= achievementBit(MARK.farShore);
  return marks;
}

function include<T>(items: T[], item: T): T[] {
  return items.includes(item) ? items : [...items, item];
}

function lit(chart: Chart, run: Run): number {
  const { planets } = runChart(chart, run);
  return PLANETS.filter((p) => !isCombusted(planets[p], run.state[p])).length;
}

function stronger(chart: Chart, planet: PlanetName) {
  const { affliction, testimony } = getEffectiveStats(chart, planet);
  return affliction === testimony ? null : affliction > testimony ? "Affliction" : "Testimony";
}

function turnMarks(chart: Chart, before: Run, encounter: RelationalEncounter, progress: AchievementProgress): number {
  const log = encounter.log[0]!;
  const { playerPlanet, playerValence } = log;
  const ruler = encounterRuler(encounter);
  const beats = logToBeats(log).filter((beat) => beat.side === "other");
  const combusts = beats.filter((beat) => beat.kind === "combust");
  let marks = 0;

  progress.actors = include(progress.actors, playerPlanet);
  progress.choseDamage ||= playerValence === "Affliction";
  if (playerValence === "Testimony" && log.opponentDelta > 0 && combusts.some((b) => b.target !== log.opponentPlanet)) {
    marks |= achievementBit(MARK.hardKindness);
  }
  if (ruler === "Saturn" && combusts.length >= 3) marks |= achievementBit(MARK.reaper);
  if (encounter.resolved) {
    if (encounter.log.length >= 5 && encounter.log.every((turn) => turn.lightGain > 0)) {
      marks |= achievementBit(MARK.perfectAccord);
    }
    if (before.mapsCompleted < 4 && progress.conquered < 3 &&
      encounter.roster.every((p) => isCombusted(encounter.opponentChart.planets[p], encounter.opponentState[p]))) {
      progress.conquered++;
    }
  }
  if (log.lightGain > 0) {
    progress.voices = include(progress.voices, playerPlanet);
    progress.rulers = include(progress.rulers, ruler);
    if (progress.voices.length === PLANETS.length) marks |= achievementBit(MARK.sevenVoices);
    if (progress.rulers.length === PLANETS.length) marks |= achievementBit(MARK.musicOfTheSpheres);

    const self = runChart(chart, before);
    const original = stronger(chart, playerPlanet);
    if (original && original !== playerValence && stronger(self, playerPlanet) === playerValence) {
      marks |= achievementBit(MARK.changeOfHeart);
    }
    if (beats.length >= PLANETS.length) {
      // All seven must contribute, including the direct target. An inverted
      // hit offsets the direct one, so they cannot both contribute Light.
      const scored = ruler === "Saturn" ? combusts : beats.filter(
        (beat) => beat.kind === "hit" && beat.magnitude > 0 && beat.polarity === playerValence,
      );
      if (new Set(scored.map((beat) => beat.target)).size === PLANETS.length) marks |= achievementBit(MARK.wholeChoir);
    }
  }
  return marks;
}

function houseMarks(before: Run, run: Run, progress: AchievementProgress): number {
  const encounter = run.encounter;
  if (encounter?.kind !== "narrative") return 0;
  let marks = 0;
  progress.houses = include(progress.houses, encounter.house);
  if (progress.houses.length === 12) marks |= achievementBit(MARK.zodiac);
  if (!encounter.resolved) return marks;

  progress.spentLight ||= run.light < before.light;
  if (encounter.joy) progress.joys = include(progress.joys, encounter.house);
  if (progress.joys.length >= 3) marks |= achievementBit(MARK.festival);
  for (const p of PLANETS) {
    for (const stat of STAT_KEYS) {
      if (run.gains[p][stat] <= before.gains[p][stat]) continue;
      const grown = include(progress.grown[p] ?? [], stat);
      progress.grown = { ...progress.grown, [p]: grown };
      if (grown.length === STAT_KEYS.length) marks |= achievementBit(MARK.philosophersStone);
    }
  }
  return marks;
}

function mapMarks(prince: Prince, before: Run, run: Run, progress: AchievementProgress): number {
  const number = run.mapsCompleted;
  const { map } = before;
  let marks = progressionMarks(prince.numRelationalEncounters, number);
  if (map.graph.pattern.join() === TREE_OF_LIFE_PATTERN.join()) marks |= achievementBit(MARK.treeOfLife);
  const outcomes = Object.values(map.outcomes);
  const others = outcomes.filter((o) => o.kind === "relational").length;
  const houseFree = others === outcomes.length;
  if (progress.previousMapHouseFree && houseFree) marks |= achievementBit(MARK.hermit);
  progress.previousMapHouseFree = houseFree;
  if (number >= Math.max(4, progress.firstTrackedMap ?? 1) && others >= 3) {
    if (outcomes.every((o) => !o.combusts.length)) marks |= achievementBit(MARK.unscathed);
    if (progress.actors.length === 1) marks |= achievementBit(MARK.devotee);
  }
  if (number === 4) {
    if (!progress.firstTrackedMap && !progress.choseDamage) marks |= achievementBit(MARK.pacifist);
    if (progress.conquered >= 3) marks |= achievementBit(MARK.conqueror);
  }
  if (number < MAPS_PER_RUN) {
    // Sales can cover a restore. Only the final Release can reduce tension without spending Light.
    progress.spentLight ||= PLANETS.some((p) => run.state[p].tension < before.state[p].tension);
  } else {
    if (run.light >= BRIGHTEST_STAR_LIGHT) marks |= achievementBit(MARK.brightestStar);
    if (!progress.firstTrackedMap && !progress.spentLight) marks |= achievementBit(MARK.ascetic);
    if ((marks & achievementBit(MARK.seven)) && lit(prince.chart, run) === PLANETS.length) {
      marks |= achievementBit(MARK.shepherd);
    }
  }
  return marks;
}

/** Compare consecutive committed states. Clear may carry a snapshot taken before
 *  a lifetime unlock, so progress and outstanding inscriptions come from the store. */
export function evaluateAchievements(prince: Prince, before: Run, run: Run): { achievements: number; run: Run } {
  const progress: AchievementProgress = before.achievementProgress ? { ...before.achievementProgress } : {
    firstTrackedMap: before.map.visitedNodeIds.length > 1 ? before.mapsCompleted + 2
      : before.mapsCompleted ? before.mapsCompleted + 1 : undefined,
    houses: [], joys: [], rulers: [], grown: {}, conquered: 0, spentLight: false, choseDamage: false,
    lastEmber: "waiting", voices: [], actors: [],
  };
  const { chart, numRelationalEncounters: lifetime } = prince;
  const crossed = run.mapsCompleted > before.mapsCompleted;
  let marks = crossed ? mapMarks(prince, before, run, progress) : progressionMarks(lifetime, run.mapsCompleted);
  const enc = run.encounter;
  if (run.map.visitedNodeIds.length > before.map.visitedNodeIds.length && run.map.graph.nodes.length >= 10 &&
      run.map.visitedNodeIds.length === run.map.graph.nodes.length) {
    marks |= achievementBit(MARK.longWayHome);
  }
  if (enc?.kind === "narrative") marks |= houseMarks(before, run, progress);
  if (enc?.kind === "relational" && before.encounter?.kind === "relational" && enc.turnIndex > before.encounter.turnIndex) {
    marks |= turnMarks(chart, before, enc, progress);
  }
  if (marks & achievementBit(MARK.seven)) {
    if (progress.lastEmber === "waiting" && lit(chart, before) === PLANETS.length) progress.lastEmber = "seven";
    const count = lit(chart, run);
    if (progress.lastEmber === "seven" && count === 1) progress.lastEmber = "one";
    if (progress.lastEmber === "one" && count === PLANETS.length) marks |= achievementBit(MARK.lastEmber);
  }

  if (crossed) {
    progress.voices = [];
    progress.actors = [];
  }
  const pending = (before.pendingAchievements ?? 0) | (marks & ~prince.achievements);
  return {
    achievements: prince.achievements | marks,
    run: { ...run, achievementProgress: progress, pendingAchievements: pending || undefined },
  };
}
