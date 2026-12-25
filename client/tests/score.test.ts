import { describe, expect, it } from "vitest";
import {
  logToBeats, scoreBeats, scoreBreakdown, scoringActors, scoringPolarity, turnLight,
  type ScoreTurn, type ScoredBeat,
} from "@/game/score";
import { blankSideState, seededChart } from "@/game/chart";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { PLANETS } from "@/game/data";
import type { PlanetName, SideState, TurnLogEntry } from "@/game/types";

const self = seededChart(7, "Self");
const other = seededChart(99, "Other");

// By default the acting Moon is the only fielded planet, so it has both the
// least and the most remaining Resolve and the Moon's and the Sun's rules both count.
const turn = (over: Partial<ScoreTurn> = {}): ScoreTurn => ({
  self,
  other,
  selfState: blankSideState(),
  roster: ["Moon"],
  playerPlanet: "Moon",
  opponentAction: "Testimony",
  ...over,
});

const mixed = (damage: number, healing: number): ScoredBeat[] => [
  { kind: "hit", side: "self", target: "Moon", polarity: "Testimony", magnitude: 4 },
  { kind: "hit", side: "self", target: "Saturn", polarity: "Affliction", magnitude: 8 },
  { kind: "combust", side: "self", target: "Saturn" },
  { kind: "hit", side: "other", target: "Moon", polarity: "Testimony", magnitude: healing },
  { kind: "hit", side: "other", target: "Mars", polarity: "Affliction", magnitude: damage },
  { kind: "combust", side: "other", target: "Mars" },
];

const BEATS = mixed(24, 6);
const otherMarsResolve = getEffectiveStatsFromPlacement(other.planets.Mars).resolve;

describe("net Health changes on the Other's chart", () => {
  it.each([
    { damage: 24, healing: 6, Moon: 18, Mercury: 18, Venus: 0, Sun: 18, Mars: 18, Jupiter: 0 },
    { damage: 3, healing: 12, Moon: 9, Mercury: 0, Venus: 9, Sun: 9, Mars: 0, Jupiter: 9 },
    { damage: 12, healing: 12, Moon: 0, Mercury: 0, Venus: 0, Sun: 0, Mars: 0, Jupiter: 0 },
  ])("scores $damage Damage and $healing Healing against an announced Heal", ({ damage, healing, ...net }) => {
    const expected = { ...net, Saturn: otherMarsResolve };
    for (const ruler of PLANETS) {
      expect(scoreBreakdown(ruler, mixed(damage, healing), turn()), ruler).toEqual({
        damage, healing, light: expected[ruler], scoresNet: ruler !== "Saturn",
      });
    }
  });

  it("Accord and Contrary follow the Other's announced action", () => {
    expect(scoreBeats("Jupiter", BEATS, turn({ opponentAction: "Affliction" }))).toBe(18);
    expect(scoreBeats("Mercury", BEATS, turn({ opponentAction: "Affliction" }))).toBe(0);
  });

  it("nothing on the player's chart counts under any ruler", () => {
    const own = BEATS.filter((b) => b.side === "self");
    for (const ruler of PLANETS) expect(scoreBeats(ruler, own, turn())).toBe(0);
  });

  it("an empty turn scores nothing under any ruler", () => {
    for (const ruler of PLANETS) expect(scoreBeats(ruler, [], turn())).toBe(0);
  });

  it("Saturn counts combust markers at full Resolve, not hits", () => {
    expect(scoreBeats("Saturn", BEATS.filter((b) => b.kind === "hit"), turn())).toBe(0);
    expect(otherMarsResolve % 12).toBe(0);
  });
});

describe("the Moon and the Sun count the acting planet by its remaining Resolve", () => {
  /** The player's side with each named planet at that much remaining Resolve;
   *  the rest are combusted. */
  const stateWith = (remaining: Partial<Record<PlanetName, number>>): SideState => {
    const state = blankSideState();
    for (const p of PLANETS) {
      state[p].tension = getEffectiveStatsFromPlacement(self.planets[p]).resolve - (remaining[p] ?? 0);
    }
    return state;
  };
  const net = 24 - 6;
  const score = (
    ruler: "Moon" | "Sun",
    playerPlanet: PlanetName,
    left: Partial<Record<PlanetName, number>>,
    roster: PlanetName[] = ["Mercury", "Venus", "Mars"],
  ) => scoreBeats(ruler, BEATS, turn({ playerPlanet, roster, selfState: stateWith(left) }));

  const spread = { Mercury: 2, Venus: 3, Mars: 5 };

  it("the Moon pays the difference when the acting planet has the least", () => {
    expect(score("Moon", "Mercury", spread)).toBe(net);
  });

  it("the Sun pays the difference when the acting planet has the most", () => {
    expect(score("Sun", "Mars", spread)).toBe(net);
  });

  it("the turn generates nothing when another lit planet has less, or more", () => {
    expect(score("Moon", "Venus", spread)).toBe(0);
    expect(score("Moon", "Mars", spread)).toBe(0);
    expect(score("Sun", "Venus", spread)).toBe(0);
    expect(score("Sun", "Mercury", spread)).toBe(0);
  });

  it("planets tied for least, or for most, all count", () => {
    const tied = { Mercury: 2, Venus: 2, Mars: 5, Jupiter: 5 };
    const roster: PlanetName[] = ["Mercury", "Venus", "Mars", "Jupiter"];
    expect(score("Moon", "Mercury", tied, roster)).toBe(net);
    expect(score("Moon", "Venus", tied, roster)).toBe(net);
    expect(score("Sun", "Mars", tied, roster)).toBe(net);
    expect(score("Sun", "Jupiter", tied, roster)).toBe(net);
  });

  it("a combusted planet is not compared", () => {
    // The fielded Moon is combusted, with no remaining Resolve; Mercury is still the least.
    expect(score("Moon", "Mercury", spread, ["Moon", "Mercury", "Venus", "Mars"])).toBe(net);
  });

  it("a planet outside the roster is not compared", () => {
    // Unfielded Jupiter has less than Mercury and unfielded Saturn more than Mars.
    const left = { ...spread, Jupiter: 1, Saturn: 6 };
    expect(score("Moon", "Mercury", left)).toBe(net);
    expect(score("Sun", "Mars", left)).toBe(net);
  });

  it("names the lit planets tied for the least, or for the most", () => {
    // The fielded Moon is combusted and is not named.
    const side = {
      self,
      selfState: stateWith({ Mercury: 2, Venus: 2, Mars: 5, Jupiter: 5 }),
      roster: ["Moon", "Mercury", "Venus", "Mars", "Jupiter"] as PlanetName[],
    };
    expect(scoringActors("least", side)).toEqual(["Mercury", "Venus"]);
    expect(scoringActors("most", side)).toEqual(["Mars", "Jupiter"]);
  });
});

describe("the polarity on the Other that generates Light", () => {
  it("is the opposite of their action under Contrary and the same under Accord", () => {
    expect(scoringPolarity("Contrary", "Testimony")).toBe("Affliction");
    expect(scoringPolarity("Contrary", "Affliction")).toBe("Testimony");
    expect(scoringPolarity("Accord", "Testimony")).toBe("Testimony");
    expect(scoringPolarity("Accord", "Affliction")).toBe("Affliction");
  });
});

describe("logToBeats — the order the UI replays", () => {
  const entry: TurnLogEntry = {
    id: "turn_test",
    turnIndex: 0,
    playerPlanet: "Sun",
    opponentPlanet: "Moon",
    playerValence: "Affliction",
    opponentValence: "Testimony",
    playerDelta: 3,
    opponentDelta: 5,
    playerCombust: true,
    opponentCombust: true,
    propagation: [
      { side: "other", source: "Moon", target: "Venus", delta: 2, polarity: "Affliction", note: "Square flows" },
      { side: "other", source: "Moon", target: "Venus", delta: 0, polarity: "Affliction", note: "Combusts" },
      { side: "self", source: "Sun", target: "Mars", delta: -1, polarity: "Testimony", note: "Trine flows" },
    ],
    lightGain: 0,
  };

  it("runs phase 1 then phase 2, each direct hit → hops → the actor's own ripple", () => {
    expect(logToBeats(entry)).toEqual([
      { kind: "hit", side: "self", target: "Sun", polarity: "Testimony", magnitude: 3 },
      { kind: "hit", side: "self", target: "Mars", polarity: "Testimony", magnitude: 1 },
      { kind: "combust", side: "self", target: "Sun" },
      { kind: "hit", side: "other", target: "Moon", polarity: "Affliction", magnitude: 5 },
      { kind: "hit", side: "other", target: "Venus", polarity: "Affliction", magnitude: 2 },
      { kind: "combust", side: "other", target: "Venus" },
      { kind: "combust", side: "other", target: "Moon" },
    ]);
  });

  it("scores that turn per ruler", () => {
    // Their chart takes 5 Affliction direct + 2 propagated, against an announced
    // Testimony; Venus and the Moon combust on theirs. Your chart's 3 + 1
    // Testimony and the Sun's combust count for nothing. The acting Sun is the
    // only fielded planet, so it has both the least and the most remaining Resolve.
    const light = (ruler: PlanetName) =>
      turnLight(entry, ruler, { self, other, selfState: blankSideState(), roster: ["Sun"] });
    expect(light("Moon")).toBe(7);
    expect(light("Mercury")).toBe(7);
    expect(light("Venus")).toBe(0);
    expect(light("Sun")).toBe(7);
    expect(light("Mars")).toBe(7);
    expect(light("Jupiter")).toBe(0);
    expect(light("Saturn")).toBe(
      getEffectiveStatsFromPlacement(other.planets.Venus).resolve + getEffectiveStatsFromPlacement(other.planets.Moon).resolve,
    );
  });
});
