import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EncounterContinue } from "@/components/EncounterContinue";
import type { ProjectionChips } from "@/components/Chart";
import { usePlayerChart } from "@/components/PlayerChartLayout";
import { NarrativeGuide } from "@/components/NarrativeGuide";
import { PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";
import { timings } from "@/svg/timings";
import { PLANETS } from "@/game/data";
import { HouseCoin } from "@/components/HouseCoin";
import { HOUSE_COIN_GLOW } from "@/svg/map-style";
import { joyPresent, narrativeContext, previewOption, resolveNarrative, requiresPlanet, visibleOptions, type Selection } from "@/game/narrative";
import { INSTRUCTION } from "@/copy/instruction";
import { Instruction } from "@/components/Instruction";
import { useFirstGuide } from "@/components/useFirstGuide";
import { describeOptionParts, occupantLine } from "@/copy/narrative";
import { newlyCombusted } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { runChart } from "@/game/chart";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { HOUSES } from "@/data/houses";
import { getScenario } from "@/data/narrative-scenarios";
import { playCombust, playStrike, playUISound, setTheme } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import type {
  NarrativeEncounter,
  PlanetName,
  Polarity,
  Prince,
  Run,
} from "@/game/types";

const ROMAN = ["i", "ii", "iii", "iv", "v"];
const EFFECT_COLORS = {
  ...VALENCE_COLOR,
  Light: "color-mix(in srgb, var(--gold) 55%, var(--bone))",
};

const HOUSE_NAMES = [
  "First House", "Second House", "Third House", "Fourth House",
  "Fifth House", "Sixth House", "Seventh House", "Eighth House",
  "Ninth House", "Tenth House", "Eleventh House", "Twelfth House",
];

interface NarrativeScreenProps {
  run: Run;
  prince: Prince;
  encounter: NarrativeEncounter;
  onCommit: (nextRun: Run) => void;
  devUnlockAll?: boolean;
  /** Clear `run.encounter` and return to the map. */
  onClearEncounter: () => void;
}

export function EncounterNarrativeScreen(props: NarrativeScreenProps) {
  const { run, prince, encounter, onCommit, onClearEncounter, devUnlockAll = false } = props;
  const { setActive } = useActivePlanet();

  const house = HOUSES[encounter.house - 1]!;
  const scenario = useMemo(
    () => getScenario(encounter.scenarioId),
    [encounter.scenarioId],
  );
  const rulerPlanet: PlanetName = house.ruler;
  const joyPlanet: PlanetName | null = house.joy;

  useEffect(() => {
    setActive(rulerPlanet);
  }, [rulerPlanet, setActive]);

  // The house ruler carries the score and the coin's color.
  useEffect(() => {
    setTheme(rulerPlanet, "narrative");
  }, [rulerPlanet]);

  // The run's chart: the wheel, its stats and Resolve read the run's gains.
  const chart = useMemo(() => runChart(prince.chart, run), [prince.chart, run.gains]);
  const ctx = useMemo(
    () => narrativeContext(prince, run, encounter.house, devUnlockAll),
    [prince, run, encounter.house, devUnlockAll],
  );

  const resolved = encounter.resolved;
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);
  const [focusedOptionId, setFocusedOptionId] = useState<string | null>(null);
  const [chartHovered, setChartHovered] = useState(false);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetName | null>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetName | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const openGuide = useCallback(() => setGuideOpen(true), []);
  useFirstGuide("narrative", !resolved, openGuide);
  const [flash, setFlash] = useState<{
    epoch: number;
    effect: Map<PlanetName, Polarity>;
    combusting: Set<PlanetName>;
    light: number;
  } | null>(null);
  const committedRef = useRef(false);
  const occupants = occupantLine(ctx.occupants);
  const rows = useMemo(() => visibleOptions(run, ctx, scenario).map(({ option, selections: assignments }) => {
    const preview = previewOption(run, ctx, option);
    return {
      option, assignments,
      aside: describeOptionParts(ctx, option),
      reason: !assignments.length ? (preview.ok || run.light >= (option.cost ?? 0) ? "No eligible planets can carry this choice." : preview.reason) : null,
    };
  }), [scenario, run, ctx]);
  const [frozenRows, setFrozenRows] = useState<typeof rows | null>(null);
  const shownRows = resolved ? frozenRows ?? rows : rows;
  const selectedRow = rows.find((row) => row.option.id === selectedOptionId);
  const selectedOption = selectedRow?.option;
  const targeting = !!selectedOption && requiresPlanet(selectedOption);
  const previewOptionId = hoveredOptionId ?? (chartHovered ? null : focusedOptionId) ?? selectedOptionId;
  const indicatedOption = rows.find((row) => row.option.id === previewOptionId)?.option;
  const inspectedPlanet = targeting ? hoveredPlanet : selectedPlanet ?? hoveredPlanet;
  const preview = indicatedOption ? previewOption(run, ctx, indicatedOption, inspectedPlanet ? { chosen: inspectedPlanet } : {}) : null;
  const eligiblePlanets = new Set(targeting
    ? selectedRow!.assignments.flatMap((s) => s.chosen ? [s.chosen] : [])
    : ctx.unlocked);
  const targetEffect = indicatedOption?.result.effects.find((e) =>
    "target" in e && e.target === "chosen" && !(e.kind === "tension" && e.delta === 0));
  const verb: Polarity = targetEffect?.kind === "tension" && targetEffect.delta > 0 ? "Affliction" : "Testimony";
  const choosePlanet = (planet: PlanetName) => {
    if (resolved || committedRef.current || !eligiblePlanets.has(planet)) return;
    if (targeting) {
      handleOption(selectedOption.id, { chosen: planet });
      return;
    }
    playUISound(selectedPlanet === planet ? "dismiss" : "select");
    setSelectedPlanet((p) => p === planet ? null : planet);
    setHoveredPlanet(null);
  };
  const resetChoice = useCallback(() => {
    if (selectedOptionId || selectedPlanet) playUISound("dismiss");
    setSelectedOptionId(null);
    setSelectedPlanet(null);
    setHoveredPlanet(null);
    setHoveredOptionId(null);
    setFocusedOptionId(null);
  }, [selectedOptionId, selectedPlanet]);
  // Escape closes an open guide first, and leaves the choice as it stands.
  useEffect(() => {
    if (resolved || guideOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") resetChoice();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resolved, guideOpen, resetChoice]);
  const projection: ProjectionChips = { deltas: {} };
  if (!resolved && preview?.ok) {
    const afterChart = runChart(prince.chart, preview.success);
    for (const p of ctx.unlocked) {
      const tension = preview.success.state[p].tension;
      const delta = tension - run.state[p].tension;
      const afterResolve = getEffectiveStatsFromPlacement(afterChart.planets[p]).resolve;
      const resolve = afterResolve !== getEffectiveStatsFromPlacement(chart.planets[p]).resolve ? { resolve: afterResolve, tension } : undefined;
      if (delta || resolve) projection.deltas[p] = { delta: Math.abs(delta), polarity: delta > 0 ? "Affliction" : "Testimony", resolve };
    }
  }

  const handleOption = (optionId: string, selection: Selection) => {
    if (resolved || committedRef.current) return;
    const nextRun = resolveNarrative(run, prince, scenario, optionId, selection, devUnlockAll);
    if (!nextRun) return;
    committedRef.current = true;
    playUISound("commit");
    setSelectedOptionId(optionId);
    setFrozenRows(rows);

    // Dramatize the resolution on the chart: heal/harm valence bloom per planet,
    // a candle-out ripple for any combust, and a Light pulse (SCREENS.md §3.5).
    const effect = new Map<PlanetName, Polarity>();
    const combusting = new Set<PlanetName>(newlyCombusted(runChart(prince.chart, nextRun), run.state, nextRun.state));
    for (const p of PLANETS) {
      const before = run.state[p];
      const after = nextRun.state[p];
      if (after.tension < before.tension) effect.set(p, "Testimony");
      else if (after.tension > before.tension) effect.set(p, "Affliction");
    }
    setFlash({
      epoch: 1,
      effect,
      combusting,
      light: nextRun.light - run.light,
    });
    // Each planet the outcome touches rings its degree in the house ruler's
    // mode (MUSIC.md, "The strike grid"), so an
    // outcome that touches several sounds as a chord. Combustion adds a
    // breath to the planet's note, as in relational encounters.
    for (const p of effect.keys()) {
      if (combusting.has(p)) continue;
      playStrike(house.ruler, p);
    }
    for (const p of combusting) {
      playCombust();
      playStrike(house.ruler, p);
    }

    onCommit(nextRun);
  };

  const planetDelta = inspectedPlanet && preview?.ok
    ? preview.success.state[inspectedPlanet].tension - run.state[inspectedPlanet].tension : 0;
  const planetEffect = !resolved && preview?.ok && inspectedPlanet && (targetEffect?.kind === "tension" || planetDelta)
    ? { verb: planetDelta > 0 ? "Affliction" as const : "Testimony" as const, value: Math.abs(planetDelta) }
    : undefined;

  // Continue waits for the choice to land on the chart: its bloom, or the
  // combust ripple when it puts a planet out.
  const [continueShown, setContinueShown] = useState(false);
  const combusted = !!flash?.combusting.size;
  useEffect(() => {
    if (!resolved) return;
    const wait = timings().house;
    const timer = window.setTimeout(() => setContinueShown(true), combusted ? wait.combust : wait.choice);
    return () => window.clearTimeout(timer);
  }, [resolved, combusted]);
  // An authored consequence, when the chosen option has one; the scene stays.
  const resultText = resolved ? scenario.options.find((o) => o.id === selectedOptionId)?.result.text : undefined;

  const chartRef = usePlayerChart({
    props: {
      chart,
      activeHouse: encounter.house,
      state: run.state,
      unlockedPlanets: ctx.unlocked,
      activePlanet: !targeting && joyPresent(ctx) ? joyPlanet : null,
      selectedPlanet,
      hoveredPlanet: selectedPlanet ? null : hoveredPlanet,
      onPlanetHover: resolved || selectedPlanet ? undefined : (planet) => {
        setHoveredPlanet(planet);
        if (planet) {
          setHoveredOptionId(null);
          setChartHovered(true);
        }
      },
      onPlanetClick: resolved ? undefined : choosePlanet,
      interactionPlanets: eligiblePlanets,
      inviteInteraction: !resolved && targeting,
      incoming: !resolved && targetEffect ? {
        verb,
        amount: targetEffect.kind === "tension" ? Math.abs(targetEffect.delta) : undefined,
      } : null,
      projection,
      statsPanelPlanet: resolved ? null : inspectedPlanet,
      statsPanelEffect: planetEffect,
      statsPanelReserveActions: targeting,
      side: "self",
      showColorField: true,
      passive: resolved,
      effectPlanets: flash?.effect,
      combustingPlanets: flash?.combusting,
      animationEpoch: flash?.epoch,
    },
    onBackgroundClick: resolved ? undefined : resetChoice,
    onMouseEnter: () => setChartHovered(true),
    onMouseLeave: () => setChartHovered(false),
  });

  return (
    <>
      {/* A chosen option leaves nothing to choose, so the scene has no guide. */}
      {!resolved && (
        <NarrativeGuide
          open={guideOpen}
          targets={targeting ? [...eligiblePlanets] : null}
          onOpen={openGuide}
          onClose={() => setGuideOpen(false)}
        />
      )}
      {!guideOpen && !resolved && (
        <Instruction text={targeting ? INSTRUCTION.narrative.target : INSTRUCTION.narrative.option} />
      )}
      <div className="narrative-column anim-surface-in">
        <div className="narrative-body" data-guide="narrative-scene">
          <div className="narrative-heading">
            <svg className="narrative-coin" data-guide="narrative-coin" viewBox="-24 -24 48 48" aria-hidden="true">
              <defs>
                <radialGradient id="narrative-coin-glow">
                  <stop offset="0%" stopColor={PLANET_PRIMARY[rulerPlanet]} stopOpacity={HOUSE_COIN_GLOW.core} />
                  <stop offset="70%" stopColor={PLANET_PRIMARY[rulerPlanet]} stopOpacity={HOUSE_COIN_GLOW.mid} />
                  <stop offset="100%" stopColor={PLANET_PRIMARY[rulerPlanet]} stopOpacity={0} />
                </radialGradient>
              </defs>
              <circle r={HOUSE_COIN_GLOW.radius} fill="url(#narrative-coin-glow)" />
              <HouseCoin house={house.num} color={PLANET_PRIMARY[rulerPlanet]} />
            </svg>
            <div className="narrative-house">
              {HOUSE_NAMES[house.num - 1]}
              <span className="narrative-house-gloss">{house.gloss}</span>
            </div>
          </div>
          <p data-guide="narrative-text">{scenario.text}</p>
          {resultText && <p>{resultText}</p>}
          {occupants && <p className="narrative-occupants">{occupants}</p>}
        </div>

        <div className={`narrative-options ${resolved ? "is-resolved" : ""} ${targeting ? "is-targeting" : ""}`} data-guide="narrative-options" style={{ "--vc": PLANET_PRIMARY[rulerPlanet] } as CSSProperties}>
          {shownRows.map(({ option: o, aside, reason, assignments }, i) => {
            const isSelected = selectedOptionId === o.id;
            const commit = () => {
              if (!assignments.length || committedRef.current) return;
              if (!requiresPlanet(o)) {
                handleOption(o.id, {});
                return;
              }
              if (!isSelected) {
                playUISound("select");
                setSelectedOptionId(o.id);
                setSelectedPlanet(null);
                setHoveredPlanet(null);
                if (window.matchMedia("(max-width: 899px)").matches) {
                  chartRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
                }
              }
            };
            return (
              <div key={o.id} className="narrative-option">
                <button
                  className={`option ${isSelected ? "is-selected" : ""} ${!resolved && previewOptionId === o.id ? "is-preview" : ""}`}
                  data-guide={`option-${i + 1}`}
                  onClick={resolved ? undefined : (e) => { e.stopPropagation(); commit(); }}
                  onPointerEnter={(event) => { playHoverSound(event); setHoveredOptionId(o.id); }}
                  onPointerLeave={() => setHoveredOptionId(null)}
                  onFocus={(event) => {
                    playFocusSound(event);
                    setHoveredOptionId(null);
                    setChartHovered(false);
                    setFocusedOptionId(o.id);
                  }}
                  onBlur={() => setFocusedOptionId(null)}
                  onKeyDown={(event) => {
                    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
                  }}
                  aria-pressed={requiresPlanet(o) ? isSelected : undefined}
                  disabled={!resolved && !assignments.length}
                  type="button"
                >
                  <span className="option-index">{ROMAN[i] ?? `${i + 1}`}.</span>
                  <span className="option-text">
                    {o.text}
                    <span className="option-aside" data-guide={`option-aside-${i + 1}`}>
                      {aside.map((part, index) => part.kind
                        ? <span key={index} style={{ color: EFFECT_COLORS[part.kind] }}>{part.text}</span>
                        : part.text)}
                    </span>
                    {!resolved && reason && <span className="option-reason">{reason}</span>}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="narrative-light" data-guide="narrative-light">
          <span className="eyebrow">LIGHT</span>
          <span
            key={flash?.light ? flash.epoch : "l"}
            className={`narrative-light-v ${flash?.light ? "anim-light-pop" : ""}`}
            style={
              flash?.light
                ? ({ "--flash-color": flash.light > 0 ? "var(--testimony)" : "var(--affliction)" } as CSSProperties)
                : undefined
            }
          >
            {Math.round(run.light)}
          </span>
          {continueShown && <EncounterContinue className="narrative-continue" onContinue={onClearEncounter} />}
        </div>
      </div>
    </>
  );
}
