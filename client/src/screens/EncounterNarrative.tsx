import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BeginButton } from "@/components/BeginButton";
import { EncounterContinue } from "@/components/EncounterContinue";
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
import { houseHealthCost, joyPresent, narrativeContext, previewOption, resolveNarrative, visibleOptions, type NarrativeScenario, type Selection } from "@/game/narrative";
import { ENCOUNTER_COPY } from "@/copy/encounter";
import { INSTRUCTION } from "@/copy/instruction";
import { Instruction } from "@/components/Instruction";
import { useFirstGuide } from "@/components/useFirstGuide";
import { describeOptionParts, HOUSE_NAMES, occupantLine, optionLine } from "@/copy/narrative";
import { EXCHANGE, exchangeAside, exchangePrompt } from "@/copy/exchange";
import { remainingResolve } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { runChart } from "@/game/chart";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { HOUSES, LEAVE } from "@/data/houses";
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
  ...PLANET_PRIMARY,
  Light: "var(--gold)",
};

interface NarrativeScreenProps {
  run: Run;
  prince: Prince;
  encounter: NarrativeEncounter;
  onCommit: (nextRun: Run) => void;
  devUnlockAll?: boolean;
  previewScenario?: NarrativeScenario;
  /** Clear `run.encounter` and return to the map. */
  onClearEncounter: () => void;
}

export function EncounterNarrativeScreen(props: NarrativeScreenProps) {
  const { run, prince, encounter, onCommit, onClearEncounter, devUnlockAll = false } = props;
  const { setActive } = useActivePlanet();

  const house = HOUSES[encounter.house - 1]!;
  const scenario = props.previewScenario ?? getScenario(encounter.scenarioId);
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
  const showGuide = !props.previewScenario && !resolved;
  useFirstGuide("narrative", showGuide, openGuide);
  const [flash, setFlash] = useState<{
    epoch: number;
    effect: Map<PlanetName, Polarity>;
    combusting: Set<PlanetName>;
    light: number;
  } | null>(null);
  const committedRef = useRef(false);
  const rows = useMemo(() => visibleOptions(offeredRun, ctx, scenario), [scenario, offeredRun, ctx]);
  const exchange = rows.find(({ option }) => option.exchange)?.option.exchange;
  const occupants = exchange || house.place === "angle" ? null : occupantLine(ctx.occupants);
  const selectedRow = rows.find((row) => row.option.id === selectedOptionId);
  const selectedOption = selectedRow?.option;
  const targeting = selectedOption?.target === "chosen";
  const pairing = !!selectedOption?.exchange?.partner && !!selectedPlanet;
  const ready = exchange && selectedRow?.selections.some((s) => s.chosen === selection.chosen && s.partner === selection.partner);
  const step = ready ? "ready"
    : pairing ? "second"
    : selectedOption?.exchange?.partner ? "first"
    : targeting ? "target"
    : exchange ? "exchange" : "option";
  const eligiblePlanets = new Set<PlanetName>(targeting || exchange ? [] : ctx.unlocked);
  for (const { chosen, partner } of selectedRow?.selections ?? []) {
    if (!pairing && chosen) eligiblePlanets.add(chosen);
    if (pairing && chosen === selectedPlanet && partner) eligiblePlanets.add(partner);
  }
  if (selectedPlanet) eligiblePlanets.add(selectedPlanet);
  const withPlanet = (planet: PlanetName): Selection =>
    pairing ? { chosen: selection.chosen, partner: planet } : { chosen: planet };
  const previewOptionId = hoveredOptionId ?? (chartHovered ? null : focusedOptionId) ?? selectedOptionId;
  const indicatedOption = exchange && previewOptionId !== selectedOptionId
    ? undefined : rows.find((row) => row.option.id === previewOptionId)?.option;
  const pinned = !exchange && !!selectedPlanet;
  const inspectedPlanet = pinned ? selectedPlanet : hoveredPlanet ?? selectedPlanet;
  const previewSelection = inspectedPlanet && inspectedPlanet !== selectedPlanet ? withPlanet(inspectedPlanet) : selection;
  const preview = !resolved && indicatedOption ? previewOption(run, ctx, indicatedOption, previewSelection) : null;
  const indicatesPlanet = !exchange && indicatedOption?.target === "chosen";
  const targetTension = indicatesPlanet ? indicatedOption?.effects.find((e) => e.kind === "tension") : undefined;
  const verb: Polarity = targetTension?.kind === "tension" && targetTension.delta > 0 ? "Affliction" : "Testimony";
  const amount = targetTension?.kind === "tension"
    ? Math.abs(houseHealthCost(targetTension.delta, inspectedPlanet ? ctx.placements[inspectedPlanet] : undefined))
    : undefined;
  const choosePlanet = (planet: PlanetName) => {
    if (resolved || committedRef.current || !eligiblePlanets.has(planet)) return;
    if (targeting && !exchange) {
      handleOption(selectedOption.id, { chosen: planet });
      return;
    }
    const deselect = selectedPlanet === planet || selection.partner === planet;
    playUISound(deselect ? "dismiss" : "select");
    if (selectedPlanet === planet) setSelection({});
    else if (selection.partner === planet) setSelection({ chosen: selection.chosen });
    else setSelection(withPlanet(planet));
    setHoveredPlanet(exchange && !deselect ? planet : null);
  };
  const resetChoice = useCallback(() => {
    if (selectedOptionId || selectedPlanet) playUISound("dismiss");
    setSelectedOptionId(null);
    setSelection({});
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
  let planetEffect: PlanetStatsEffect | undefined;
  if (!resolved && preview?.ok) {
    const afterChart = runChart(prince.chart, preview.success);
    for (const p of ctx.unlocked) {
      const tension = preview.success.state[p].tension;
      const before = getEffectiveStatsFromPlacement(chart.planets[p]);
      const after = getEffectiveStatsFromPlacement(afterChart.planets[p]);
      const delta = exchange
        ? remainingResolve(chart.planets[p], run.state[p]) - remainingResolve(afterChart.planets[p], preview.success.state[p])
        : tension - run.state[p].tension;
      const polarity = delta > 0 ? "Affliction" : "Testimony";
      const resolve = before.resolve !== after.resolve || (exchange && delta)
        ? { resolve: after.resolve, tension } : undefined;
      if (delta || resolve) projection.deltas[p] = { delta: Math.abs(delta), polarity, resolve };
      if (p !== inspectedPlanet) continue;
      if (exchange) {
        const stats = (["testimony", "affliction", "luck"] as const)
          .filter((stat) => before[stat] !== after[stat])
          .map((stat) => ({ stat, from: before[stat], to: after[stat] }));
        if (stats.length) planetEffect = { stats };
      } else if (targetTension || delta) {
        planetEffect = { verb: targetTension ? verb : polarity, value: Math.abs(delta) };
      }
    }
  }

  const handleOption = (optionId: string, selection: Selection) => {
    if (resolved || committedRef.current) return;
    const nextRun = resolveNarrative(run, prince, scenario, optionId, selection, devUnlockAll);
    if (!nextRun) return;
    committedRef.current = true;
    playUISound("commit");
    setSelectedOptionId(optionId);
    setSelection(selection);
    setBeforeCommit(run);

    // Dramatize the resolution on the chart: heal/harm valence bloom per planet,
    // the combust flash, rings and shake for any combust, and a Light pulse (SCREENS.md §3.5).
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
    // mode (MUSIC.md, "The strike grid"), so an
    // outcome that touches several sounds as a chord. A combusting planet
    // plays the combust sound instead, which carries its note cut short.
    for (const p of effect.keys()) {
      if (!combusting.has(p)) playStrike(house.ruler, p);
    }
    for (const p of combusting) playCombust(house.ruler, p);

    onCommit(nextRun);
  };

  // Exchanges already used Continue to commit the choice.
  const [continueShown, setContinueShown] = useState(false);
  const combusted = !!flash?.combusting.size;
  const autoAdvance = !!exchange;
  const advance = useRef(onClearEncounter);
  useEffect(() => { advance.current = onClearEncounter; }, [onClearEncounter]);
  useEffect(() => {
    if (!resolved) return;
    const wait = timings().house;
    const timer = window.setTimeout(() => {
      if (autoAdvance) advance.current();
      else setContinueShown(true);
    }, combusted ? wait.combust : wait.choice);
    return () => window.clearTimeout(timer);
  }, [resolved, combusted, autoAdvance]);
  const chartRef = usePlayerChart({
    props: {
      chart,
      activeHouse: encounter.house,
      state: run.state,
      unlockedPlanets: ctx.unlocked,
      activePlanet: !exchange && !targeting && joyPresent(ctx) ? joyPlanet : null,
      selectedPlanet,
      partnerPlanet: exchange ? selection.partner ?? null : undefined,
      hoveredPlanet: pinned ? null : hoveredPlanet,
      onPlanetHover: resolved || pinned ? undefined : (planet) => {
        setHoveredPlanet(planet);
        if (planet) {
          setHoveredOptionId(null);
          setChartHovered(true);
        }
      },
      onPlanetClick: resolved ? undefined : choosePlanet,
      interactionPlanets: eligiblePlanets,
      inviteInteraction: !resolved && targeting && !ready,
      incoming: !resolved && indicatesPlanet ? { verb, amount } : null,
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
    dim: resolved ? (continueShown ? "chart" : undefined) : !targeting ? "chart" : exchange ? undefined : "beside",
    onMouseEnter: () => setChartHovered(true),
    onMouseLeave: () => setChartHovered(false),
  });

  return (
    <>
      {showGuide && (
        <NarrativeGuide
          open={guideOpen}
          step={step}
          targets={[...eligiblePlanets].filter((p) => p !== selectedPlanet)}
          onOpen={openGuide}
          onClose={() => setGuideOpen(false)}
        />
      )}
      {showGuide && !guideOpen && <Instruction text={INSTRUCTION.narrative[step]} />}
      <div className={`narrative-column anim-surface-in${exchange ? " has-exchange" : ""}`}>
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
          {occupants && <p className="narrative-occupants"><TermText text={occupants} /></p>}
          {exchange && <div aria-live="polite">
            <p className="exchange-instruction">
              <TermText text={exchangePrompt(encounter.house, selection, exchange, selectedOption, ctx)} />
            </p>
            <div className="exchange-terms" aria-hidden={selectedOptionId === LEAVE.id}>
              {joyPlanet && joyPresent(ctx) && (
                <p className="exchange-joy"><TermText text={EXCHANGE.joy(joyPlanet, selection, exchange)} /></p>
              )}
              {exchange.chosen.health !== "all" && exchange.chosen.health > 0 && ctx.occupants.map((occupant) =>
                occupant.dignity !== "Neutral" && (
                  <p key={occupant.planet}><TermText text={EXCHANGE.dignity(occupant)} /></p>
                )
              )}
            </div>
          </div>}
        </div>

        <div className={`narrative-options ${resolved ? "is-resolved" : ""} ${targeting ? "is-targeting" : ""}`} data-guide="narrative-options" style={{ "--vc": PLANET_PRIMARY[rulerPlanet] } as CSSProperties}>
          {rows.map(({ option: o, selections: assignments }, i) => {
            const isSelected = selectedOptionId === o.id;
            const line = exchange && o.id === LEAVE.id ? EXCHANGE.leave : optionLine(scenario, o);
            const shown = isSelected ? (ready || resolved ? selection : previewSelection) : {};
            const parts = exchange ? exchangeAside(o, shown, ctx) : describeOptionParts(o, ctx, shown.chosen);
            const choose = () => {
              if (!assignments.length || committedRef.current) return;
              if (!exchange && o.target !== "chosen") {
                handleOption(o.id, {});
                return;
              }
              if (isSelected) return;
              playUISound("select");
              setSelectedOptionId(o.id);
              setSelection({});
              setHoveredPlanet(null);
              if (o.target === "chosen" && window.matchMedia("(max-width: 899px)").matches) {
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
                  aria-pressed={exchange || o.target === "chosen" ? isSelected : undefined}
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
        {exchange && !resolved && (
          <BeginButton className="narrative-continue" data-guide="narrative-continue" disabled={!ready}
            onClick={(e) => { e.stopPropagation(); if (selectedOption) handleOption(selectedOption.id, selection); }}>
            {ENCOUNTER_COPY.continue}
          </BeginButton>
        )}
        {continueShown && <EncounterContinue className="narrative-continue" onContinue={onClearEncounter} />}
      </LightStack>
    </>
  );
}
