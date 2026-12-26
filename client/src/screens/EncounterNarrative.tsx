import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BeginButton } from "@/components/BeginButton";
import { LightStack } from "@/components/LightStack";
import { TermText } from "@/components/TermText";
import type { ProjectionChips } from "@/components/Chart";
import type { PlanetStatsEffect } from "@/components/PlanetStatsPanel";
import { usePlayerChart } from "@/components/PlayerChartLayout";
import { NarrativeGuide } from "@/components/NarrativeGuide";
import { PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";
import { timings } from "@/svg/timings";
import { PLANETS } from "@/game/data";
import { HouseCoin } from "@/components/HouseCoin";
import { HOUSE_COIN_GLOW } from "@/svg/map-style";
import { joyPresent, narrativeContext, previewOption, resolveNarrative, visibleOptions, type Selection } from "@/game/narrative";
import { ENCOUNTER_COPY } from "@/copy/encounter";
import { INSTRUCTION } from "@/copy/instruction";
import { Instruction } from "@/components/Instruction";
import { useFirstGuide } from "@/components/useFirstGuide";
import { HOUSE_NAMES } from "@/copy/narrative";
import { EXCHANGE, exchangeAside, exchangePrompt } from "@/copy/exchange";
import { remainingResolve } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { houseRuler, runChart } from "@/game/chart";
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
  Light: "var(--gold)",
};

interface NarrativeScreenProps {
  run: Run;
  prince: Prince;
  encounter: NarrativeEncounter;
  onCommit: (nextRun: Run) => void;
  devUnlockAll?: boolean;
  hideGuide?: boolean;
  /** Clear `run.encounter` and return to the map. */
  onClearEncounter: () => void;
}

export function EncounterNarrativeScreen(props: NarrativeScreenProps) {
  const { run, prince, encounter, onCommit, onClearEncounter, devUnlockAll = false } = props;
  const { setActive } = useActivePlanet();

  const house = HOUSES[encounter.house - 1]!;
  const scenario = getScenario(encounter.scenarioId);
  const rulerPlanet = houseRuler(prince.chart, encounter.house);
  const joyPlanet: PlanetName | null = house.joy;

  useEffect(() => {
    setActive(rulerPlanet);
  }, [rulerPlanet, setActive]);

  // The house ruler carries the score and the coin's color.
  useEffect(() => {
    setTheme(rulerPlanet, "narrative");
  }, [rulerPlanet]);

  // The run's chart: the wheel, its stats and Resolve read the run's gains.
  const chart = useMemo(() => runChart(prince.chart, run), [prince.chart, run.gains, encounter.fortunate]);
  // Keep the original terms on screen while the chart shows the outcome.
  const [beforeCommit, setBeforeCommit] = useState<Run | null>(null);
  const offeredRun = encounter.resolved && beforeCommit ? beforeCommit : run;
  const ctx = useMemo(
    () => narrativeContext(prince, offeredRun, encounter.house, devUnlockAll),
    [prince, offeredRun, encounter.house, devUnlockAll],
  );

  const resolved = encounter.resolved;
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);
  const [focusedOptionId, setFocusedOptionId] = useState<string | null>(null);
  const [chartHovered, setChartHovered] = useState(false);
  const [selection, setSelection] = useState<Selection>({});
  const selectedPlanet = selection.chosen ?? null;
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetName | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const openGuide = useCallback(() => setGuideOpen(true), []);
  const showGuide = !props.hideGuide && !resolved;
  useFirstGuide("narrative", showGuide, openGuide);
  const [flash, setFlash] = useState<{
    epoch: number;
    effect: Map<PlanetName, Polarity>;
    combusting: Set<PlanetName>;
    light: number;
  } | null>(null);
  const committedRef = useRef(false);
  const rows = useMemo(() => visibleOptions(offeredRun, ctx, scenario), [scenario, offeredRun, ctx]);
  const exchange = rows[0]!.option.exchange!;
  const selectedRow = rows.find((row) => row.option.id === selectedOptionId);
  const selectedOption = selectedRow?.option;
  const targeting = !!selectedOption?.exchange;
  const pairing = !!selectedOption?.exchange?.partner && !!selectedPlanet;
  const ready = selectedRow?.selections.some((s) => s.chosen === selection.chosen && s.partner === selection.partner);
  const step = ready ? "ready"
    : pairing ? "second"
    : selectedOption?.exchange?.partner ? "first"
    : targeting ? "target" : "exchange";
  const eligiblePlanets = new Set<PlanetName>();
  for (const { chosen, partner } of selectedRow?.selections ?? []) {
    if (!pairing && chosen) eligiblePlanets.add(chosen);
    if (pairing && chosen === selectedPlanet && partner) eligiblePlanets.add(partner);
  }
  if (selectedPlanet) eligiblePlanets.add(selectedPlanet);
  const withPlanet = (planet: PlanetName): Selection =>
    pairing ? { chosen: selection.chosen, partner: planet } : { chosen: planet };
  const previewOptionId = hoveredOptionId ?? (chartHovered ? null : focusedOptionId) ?? selectedOptionId;
  const inspectedPlanet = hoveredPlanet ?? selection.partner ?? selectedPlanet;
  const previewSelection = inspectedPlanet && inspectedPlanet !== selectedPlanet ? withPlanet(inspectedPlanet) : selection;
  const preview = !resolved && selectedOption?.exchange && previewOptionId === selectedOptionId
    ? previewOption(run, ctx, selectedOption, previewSelection) : null;
  const choosePlanet = (planet: PlanetName) => {
    if (resolved || committedRef.current || !eligiblePlanets.has(planet)) return;
    const deselect = selectedPlanet === planet || selection.partner === planet;
    playUISound(deselect ? "dismiss" : "select");
    if (selectedPlanet === planet) setSelection({});
    else if (selection.partner === planet) setSelection({ chosen: selection.chosen });
    else setSelection(withPlanet(planet));
    setHoveredPlanet(deselect ? null : planet);
  };
  const resetChoice = useCallback(() => {
    if (selectedOptionId) playUISound("dismiss");
    setSelectedOptionId(null);
    setSelection({});
    setHoveredPlanet(null);
    setHoveredOptionId(null);
    setFocusedOptionId(null);
  }, [selectedOptionId]);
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
  let planetEffect: PlanetStatsEffect | undefined;
  if (preview?.ok) {
    const afterChart = runChart(prince.chart, preview.success);
    for (const p of ctx.unlocked) {
      const tension = preview.success.state[p].tension;
      const before = getEffectiveStatsFromPlacement(chart.planets[p]);
      const after = getEffectiveStatsFromPlacement(afterChart.planets[p]);
      const delta = remainingResolve(chart.planets[p], run.state[p]) - remainingResolve(afterChart.planets[p], preview.success.state[p]);
      if (delta || before.resolve !== after.resolve) {
        projection.deltas[p] = {
          delta: Math.abs(delta), polarity: delta > 0 ? "Affliction" : "Testimony",
          resolve: { resolve: after.resolve, tension },
        };
      }
      if (p !== inspectedPlanet) continue;
      const stats = (["testimony", "affliction", "luck"] as const)
        .filter((stat) => before[stat] !== after[stat])
        .map((stat) => ({ stat, from: before[stat], to: after[stat] }));
      if (stats.length) planetEffect = stats;
    }
  }

  const confirm = () => {
    if (!selectedOption || !ready || resolved || committedRef.current) return;
    const nextRun = resolveNarrative(run, prince, scenario, selectedOption.id, selection, devUnlockAll);
    if (!nextRun) return;
    committedRef.current = true;
    playUISound("commit");
    setBeforeCommit(run);

    // The chart flashes each gain or payment while the original terms stay visible.
    const effect = new Map<PlanetName, Polarity>();
    const afterChart = runChart(prince.chart, nextRun);
    const combusting = new Set(nextRun.map.outcomes[run.map.currentNodeId]!.combusts);
    for (const p of PLANETS) {
      const before = run.state[p];
      const after = nextRun.state[p];
      const changed = nextRun.gains[p] !== run.gains[p];
      if (!changed && before.tension === after.tension) continue;
      const lostHealth = remainingResolve(afterChart.planets[p], after) < remainingResolve(chart.planets[p], before);
      effect.set(p, lostHealth ? "Affliction" : "Testimony");
    }
    setFlash({
      epoch: 1,
      effect,
      combusting,
      light: nextRun.light - run.light,
    });
    // Each planet the outcome touches rings its degree in the house ruler's
    // mode (music.md, "The strike grid"), so an
    // outcome that touches several sounds as a chord. A combusting planet
    // plays the combust sound instead, which carries its note cut short.
    for (const p of effect.keys()) {
      if (!combusting.has(p)) playStrike(rulerPlanet, p);
    }
    for (const p of combusting) playCombust(rulerPlanet, p);

    onCommit(nextRun);
  };

  const combusted = !!flash?.combusting.size;
  const advance = useRef(onClearEncounter);
  useEffect(() => { advance.current = onClearEncounter; }, [onClearEncounter]);
  useEffect(() => {
    if (!resolved) return;
    const wait = timings().house;
    const timer = window.setTimeout(() => advance.current(), combusted ? wait.combust : wait.choice);
    return () => window.clearTimeout(timer);
  }, [resolved, combusted]);
  const chartRef = usePlayerChart({
    props: {
      chart,
      activeHouse: encounter.house,
      state: run.state,
      unlockedPlanets: ctx.unlocked,
      selectedPlanet,
      partnerPlanet: selection.partner ?? null,
      hoveredPlanet,
      onPlanetHover: resolved ? undefined : (planet) => {
        setHoveredPlanet(planet);
        if (planet) {
          setHoveredOptionId(null);
          setChartHovered(true);
        }
      },
      onPlanetClick: resolved ? undefined : choosePlanet,
      interactionPlanets: eligiblePlanets,
      inviteInteraction: !resolved && targeting && !ready,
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
    dim: resolved || targeting ? undefined : "chart",
    onMouseEnter: () => setChartHovered(true),
    onMouseLeave: () => setChartHovered(false),
  });

  return (
    <>
      {showGuide && (
        <NarrativeGuide
          open={guideOpen}
          step={step}
          house={house.num}
          targets={[...eligiblePlanets].filter((p) => p !== selectedPlanet)}
          onOpen={openGuide}
          onClose={() => setGuideOpen(false)}
        />
      )}
      {showGuide && !guideOpen && <Instruction text={INSTRUCTION.narrative[step]} />}
      <div className="narrative-column anim-surface-in">
        <div className="narrative-body" data-guide="narrative-scene">
          <div className="narrative-heading">
            <svg className="narrative-coin" data-guide="narrative-coin" viewBox="-28 -28 56 56" aria-hidden="true">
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
          <div aria-live="polite">
            <p className="exchange-instruction">
              <TermText text={exchangePrompt(encounter.house, selection, exchange, selectedOption, ctx)} />
            </p>
            <div className="exchange-terms" aria-hidden={!!selectedOption && !targeting}>
              {joyPlanet && joyPresent(ctx) && (
                <p className="exchange-joy"><TermText text={EXCHANGE.joy(joyPlanet, selection, exchange)} /></p>
              )}
              {exchange.chosen.health !== "all" && exchange.chosen.health > 0 && ctx.occupants.map((occupant) =>
                occupant.dignity !== "Neutral" && (
                  <p key={occupant.planet}><TermText text={EXCHANGE.dignity(occupant)} /></p>
                )
              )}
            </div>
          </div>
        </div>

        <div className={`narrative-options ${resolved ? "is-resolved" : ""} ${targeting ? "is-targeting" : ""}`} data-guide="narrative-options" style={{ "--vc": PLANET_PRIMARY[rulerPlanet] } as CSSProperties}>
          {rows.map(({ option: o, selections: assignments }, i) => {
            const isSelected = selectedOptionId === o.id;
            const line = o.exchange ? scenario.lines[o.id] : EXCHANGE.leave;
            const shown = isSelected ? (ready || resolved ? selection : previewSelection) : {};
            const parts = exchangeAside(o, shown, ctx);
            const choose = () => {
              if (isSelected || !assignments.length || committedRef.current) return;
              playUISound("select");
              setSelectedOptionId(o.id);
              setSelection({});
              setHoveredPlanet(null);
              if (o.exchange && window.matchMedia("(max-width: 899px)").matches) {
                chartRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
              }
            };
            return (
              <div key={o.id} className="narrative-option">
                <button
                  className={`option ${isSelected ? "is-selected" : ""} ${!resolved && previewOptionId === o.id ? "is-preview" : ""}`}
                  data-guide={`option-${i + 1}`}
                  onClick={resolved ? undefined : (e) => { e.stopPropagation(); choose(); }}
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
                  aria-pressed={isSelected}
                  disabled={!resolved && !assignments.length}
                  type="button"
                >
                  <span className="option-index">{ROMAN[i] ?? `${i + 1}`}.</span>
                  <span className="option-text">
                    {line}
                    <span className="option-aside" data-guide={`option-aside-${i + 1}`}>
                      {parts.map((part, index) => part.kind
                        ? <span key={index} style={{ color: EFFECT_COLORS[part.kind] }}>{part.text}</span>
                        : <TermText key={index} text={part.text} />)}
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <LightStack
        className="anim-surface-in"
        light={run.light}
        pulse={flash?.light ? { epoch: flash.epoch, color: VALENCE_COLOR.Affliction } : null}
      >
        {!resolved && (
          <BeginButton className="narrative-continue" data-guide="narrative-continue" disabled={!ready}
            onClick={(e) => { e.stopPropagation(); confirm(); }}>
            {ENCOUNTER_COPY.continue}
          </BeginButton>
        )}
      </LightStack>
    </>
  );
}
