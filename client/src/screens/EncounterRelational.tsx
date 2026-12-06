import { type CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import { Chart } from "@/components/Chart";
import { usePlayerChart } from "@/components/PlayerChartLayout";
import { RelationalGuide } from "@/components/RelationalGuide";
import { ACTION_NAME, ACTION_VERB, MOVE_OWNER } from "@/copy/encounter";
import { ENCOUNTER_RULES } from "@/copy/encounter-openings";
import { INSTRUCTION } from "@/copy/instruction";
import { Instruction } from "@/components/Instruction";
import { TermText } from "@/components/TermText";
import { useFirstGuide } from "@/components/useFirstGuide";
import { PlanetBands } from "@/components/PlanetBands";
import { EncounterContinue } from "@/components/EncounterContinue";
import { useNecessityAnimation } from "@/components/useNecessityAnimation";
import { hashString, mulberry32 } from "@/game/rng";
import { relationalTurnRng, resolveTurn, type TurnResult } from "@/game/turn";
import { runChart } from "@/game/chart";
import { PLANETS } from "@/game/data";
import { playUISound, setTheme } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { encounterRuler } from "@/game/encounter";
import { RULER_RULES, scoreBeats, scoringActors, scoringPolarity } from "@/game/score";
import { unlockedPlanets } from "@/game/unlocks";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { computeProjectedEffects, type ProjectedEffect } from "@/game/projections";
import { getAspects } from "@/game/aspects";
import { directAmount, getEffectiveStats } from "@/game/relational";
import { isCombusted } from "@/game/combust";
import { NEUTRAL, PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";
import type { PlanetStatsActions } from "@/components/PlanetStatsPanel";
import {
  EMPTY_EFFECT_MAP,
  EMPTY_PLANET_SET,
  EMPTY_PROPAGATION_KEYS,
  useRelationalAnimation,
} from "@/components/useRelationalAnimation";
import type {
  RelationalEncounter,
  PlanetName,
  Polarity,
  Prince,
  Run,
  TurnLogEntry,
} from "@/game/types";

interface RelationalScreenProps {
  run: Run;
  prince: Prince;
  encounter: RelationalEncounter;
  /** Resolves and persists a turn; returns null if the click was rejected
   *  (e.g. encounter resolved). */
  onCommitTurn: (planet: PlanetName, valence: Polarity, rng: () => number) => TurnResult | null;
  /** Clear `run.encounter` and return to the map. */
  onClearEncounter: () => void;
  devUnlockAll: boolean;
  /** Dev only: show the animation console — fire any gesture on demand
   *  (planet, valence, forced combust) without playing real turns. */
  devAnimationControls?: boolean;
}

export function EncounterRelationalScreen(props: RelationalScreenProps) {
  const { run, prince, encounter, onCommitTurn, onClearEncounter, devUnlockAll } = props;
  const devAnimationControls = props.devAnimationControls ?? false;
  const { setActive } = useActivePlanet();
  // The run's chart: every stat, Resolve, preview and score here reads its gains.
  const playerChart = useMemo(() => runChart(prince.chart, run), [prince.chart, run.gains]);

  const [selected, setSelected] = useState<PlanetName | null>(null);
  const [hovered, setHovered] = useState<PlanetName | null>(null);
  // Study mode (the inspect "i") — sticky across inspections, so a learner can
  // sweep the chart without re-toggling. Commit-safe: a pure display flag.
  const [study, setStudy] = useState(false);
  const [previewAction, setPreviewAction] = useState<Polarity | null>(null);
  const [hoveredOpponent, setHoveredOpponent] = useState<PlanetName | null>(null);
  const [inspectedOpponent, setInspectedOpponent] = useState<PlanetName | null>(null);
  const [otherStudy, setOtherStudy] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const { animation, start: startAnimation, skip: skipAnimation } = useRelationalAnimation();
  const openingId = `${run.id}/${run.map.id}/${run.map.currentNodeId}/${encounter.id}`;
  // A wipe on entry still plays its opening; temporary dev playback must not restart it.
  const openingEnabled = encounter.turnIndex === 0 && encounter.log.length === 0;
  const selfOpening = useNecessityAnimation({
    id: openingId,
    chart: playerChart,
    state: run.state,
    necessity: encounter.selfNecessity,
    enabled: openingEnabled,
  });
  const otherOpening = useNecessityAnimation({
    id: openingId,
    chart: encounter.opponentChart,
    state: encounter.opponentState,
    necessity: encounter.necessity,
    enabled: openingEnabled,
  });

  const openingActive = selfOpening.active || otherOpening.active;

  useEffect(() => {
    setPreviewAction(null);
  }, [encounter.id, encounter.turnIndex]);

  const opponentTurn = encounter.sequence[encounter.turnIndex] ?? null;
  const displayOpponentTurn = animation?.opponentPlanet ?? opponentTurn;
  const displayTurnIndex = animation?.turnIndex ?? encounter.turnIndex;
  // Opponent's precommitted verb. `opponentAction` is this turn's (feeds the
  // live projection); `displayOpponentAction` follows the animation's turn
  // index — its slot isn't overwritten on advance, so it reads correctly
  // both pre-commit and mid-playback.
  const opponentAction: Polarity = encounter.opponentActions[encounter.turnIndex] ?? "Affliction";
  const displayOpponentAction = encounter.opponentActions[displayTurnIndex] ?? null;
  // Magnitude of the precommitted verb, for the announce line.
  const displayOpponentAmount =
    displayOpponentTurn && displayOpponentAction
      ? directAmount(
          getEffectiveStats(encounter.opponentChart, displayOpponentTurn),
          displayOpponentAction,
        )
      : null;
  const settled = encounter.resolved && !animation && !openingActive;
  const displayedRunLight = animation?.runningLight ?? run.light;
  const lightFlashEpoch = animation?.lightFlashEpoch ?? 0;
  // Tint each Light flash with the color of the planet resolving on that
  // beat, so the number flashes through the wave's planets rather than one hue.
  const lightFlashColor = animation?.lightFlashPlanet
    ? PLANET_PRIMARY[animation.lightFlashPlanet]
    : null;
  const displayPlayerState = animation?.selfState ?? selfOpening.state;
  const displayOpponentState = animation?.otherState ?? otherOpening.state;
  // The planets their acting planet has a line to, by the chart's own drawing
  // rule: both ends fielded, neither combusted.
  const opponentAspected = useMemo(() => {
    const drawn = (planet: PlanetName) =>
      encounter.roster.includes(planet) &&
      !isCombusted(encounter.opponentChart.planets[planet], displayOpponentState[planet]);
    if (!displayOpponentTurn || !drawn(displayOpponentTurn)) return [];
    return getAspects(encounter.opponentChart)
      .filter((aspect) => aspect.from === displayOpponentTurn && drawn(aspect.to))
      .map((aspect) => aspect.to);
  }, [displayOpponentTurn, displayOpponentState, encounter.opponentChart, encounter.roster]);
  const activePropagationKeys = animation?.activePropagationKeys ?? EMPTY_PROPAGATION_KEYS;
  const actionPulsePlayer = animation?.actionPulse.player ?? null;
  const actionPulseOpponent = animation?.actionPulse.opponent ?? null;
  const effectPlayer = animation?.effectPlanets.self ?? EMPTY_EFFECT_MAP;
  const effectOpponent = animation?.effectPlanets.other ?? EMPTY_EFFECT_MAP;
  const combustingPlayer = animation?.combustingPlanets.self ?? EMPTY_PLANET_SET;
  const combustingOpponent = animation?.combustingPlanets.other ?? EMPTY_PLANET_SET;
  const animationEpoch = animation?.epoch ?? encounter.turnIndex;
  // The edge bands' bright level: every planet taking an effect on this beat,
  // whether it blooms (effect) or combusts (ripple).
  const struckSelf = useMemo(
    () => new Set([...effectPlayer.keys(), ...combustingPlayer]),
    [effectPlayer, combustingPlayer],
  );
  const struckOther = useMemo(
    () => new Set([...effectOpponent.keys(), ...combustingOpponent]),
    [effectOpponent, combustingOpponent],
  );

  const playerUnlocked = useMemo(
    () => unlockedPlanets(prince.numRelationalEncounters, devUnlockAll),
    [prince.numRelationalEncounters, devUnlockAll],
  );
  const actable = useMemo(
    () => playerUnlocked.filter(
      (planet) => !isCombusted(playerChart.planets[planet], run.state[planet]),
    ),
    [playerUnlocked, playerChart, run.state],
  );

  // The encounter's ruler: the planet whose colour the node carried on the map,
  // and the one that says how you gain Light here (`score.ts` `RULER_RULES`).
  // The score (MUSIC.md) and the screen tint follow it too — relational plays the
  // ruler's theme at the up mix and glows the ruler's colour, both stable for
  // the whole fight. The per-turn actor is not repeated in the ambient layer:
  // the sentence, the corona and the resolution flashes already carry it.
  const ruler = encounterRuler(encounter);
  useEffect(() => {
    setTheme(ruler, "relational");
    setActive(ruler);
  }, [ruler, setActive]);

  // What the ruler's rule asks for this turn, from the scorer and on the
  // inputs the projected Light below is scored with: which of the player's
  // planets generate Light under the Moon or the Sun, and which action on the
  // Other does under the rest.
  const rulerTurn = useMemo(() => {
    const rule = RULER_RULES[ruler];
    return {
      planets: rule.actor
        ? scoringActors(rule.actor, { self: playerChart, selfState: run.state, roster: encounter.roster })
        : [],
      action: scoringPolarity(rule.polarity, opponentAction),
    };
  }, [ruler, playerChart, run.state, encounter.roster, opponentAction]);

  // Inspection pins the panel so its action buttons remain reachable.
  const inspected = selected;

  // Selection holds one planet's complete preview while its panel is open.
  const previewPlanet = selected ?? hovered;

  // Hover/focus supplies the action (`previewAction`). Without one only the
  // defensive preview is determined.
  const projection = useMemo(() => {
    if (animation || openingActive) return null;
    if (!previewPlanet || !opponentTurn) return null;
    if (isCombusted(playerChart.planets[previewPlanet], run.state[previewPlanet])) return null;
    const playerAspects = getAspects(playerChart);
    const opponentAspects = getAspects(encounter.opponentChart);
    return computeProjectedEffects({
      playerChart,
      opponentChart: encounter.opponentChart,
      playerPlanet: previewPlanet,
      opponentPlanet: opponentTurn,
      playerValence: previewAction ?? "Affliction",
      opponentValence: opponentAction,
      playerState: run.state,
      opponentState: encounter.opponentState,
      playerAspects,
      opponentAspects,
      roster: encounter.roster,
    });
  }, [animation, openingActive, previewPlanet, previewAction, opponentTurn, opponentAction, run.state, encounter.opponentState, encounter.opponentChart, encounter.roster, playerChart]);

  // What this gesture would add to Light, under the ruler's rule. Gated
  // like the other verb-dependent previews — nothing until a verb is indicated
  // — and shown at zero too: that a planet cannot score on this node is
  // determined information, not a blank.
  const projectedLight =
    !settled && previewAction && previewPlanet && projection
      ? {
          value: scoreBeats(ruler, projection.beats, {
            self: playerChart,
            other: encounter.opponentChart,
            selfState: run.state,
            roster: encounter.roster,
            playerPlanet: previewPlanet,
            opponentAction,
          }),
          color: VALENCE_COLOR[previewAction],
        }
      : null;

  // Projection-deltas to actually display, per side. Pre-commit: the live
  // projection, and nothing at all until a planet is under consideration.
  // Mid-animation: the snapshot captured at commit, with each planet filtered
  // out as its effect pulse fires (see useRelationalAnimation).
  //
  // Rejected: the precommit drawn on every candidate at rest (SCREENS.md
  // §3.5.1). It is determined information and it made the seven-way comparison
  // parallel, but the resting menu and the focused preview were the same mark
  // answering different questions, so focusing read as six threats vanishing.
  const displayProjection = useMemo(() => {
    const filterConsumed = (
      deltas: Partial<Record<PlanetName, ProjectedEffect>>,
      consumed: ReadonlySet<PlanetName>,
    ): Partial<Record<PlanetName, ProjectedEffect>> | undefined => {
      const out: Partial<Record<PlanetName, ProjectedEffect>> = {};
      let any = false;
      for (const planet of PLANETS) {
        const v = deltas[planet];
        if (v === undefined) continue;
        if (consumed.has(planet)) continue;
        out[planet] = v;
        any = true;
      }
      return any ? out : undefined;
    };
    if (animation?.projectedDeltas) {
      return {
        self: filterConsumed(animation.projectedDeltas.self, animation.consumedProjections.self),
        other: filterConsumed(animation.projectedDeltas.other, animation.consumedProjections.other),
      };
    }
    return {
      self: projection?.self,
      other: projection?.other,
    };
  }, [animation, projection]);

  // What each chart is about to take, drawn at its own centre (Chart
  // `incoming`). Yours is live from the top of the turn: their precommit is
  // drawn and its magnitude already fixed. Theirs waits for an indicated verb —
  // the same gate the projection above uses, and for the same reason, since
  // until you indicate one your outgoing amount isn't determined and a number
  // would assert a decision you haven't made. Both follow the animation rather
  // than clearing at commit, so the mark rides its own resolution — and that is
  // the phase the number earns its place in, since the panel closed at commit
  // and took the only other statement of your outgoing figure with it.
  const incomingSelf =
    !openingActive && !settled && displayOpponentAction && displayOpponentAmount != null
      ? { verb: displayOpponentAction, amount: displayOpponentAmount }
      : null;
  const outgoingPlanet = animation?.playerPlanet ?? previewPlanet;
  const outgoingVerb = animation?.playerValence ?? previewAction;
  // A planet their action combusts first never acts (MECHANICS §6), so
  // nothing lands on their chart.
  const outgoingPreempted = animation
    ? encounter.log.find((entry) => entry.turnIndex === animation.turnIndex)?.playerCombust
    : projection?.beats.some((b) => b.kind === "combust" && b.side === "self" && b.target === outgoingPlanet);
  const incomingOther =
    !openingActive && !settled && outgoingPlanet && outgoingVerb && !outgoingPreempted
      ? {
          verb: outgoingVerb,
          amount: directAmount(getEffectiveStats(playerChart, outgoingPlanet), outgoingVerb),
        }
      : null;

  // Planet activation opens inspection without committing a turn.
  const handlePlayerClick = useCallback(
    (planet: PlanetName) => {
      if (encounter.resolved || openingActive) return;
      if (animation) {
        skipAnimation();
        playUISound("dismiss");
        setSelected(null);
        setPreviewAction(null);
        return;
      }
      if (!playerUnlocked.includes(planet)) return;
      if (isCombusted(playerChart.planets[planet], run.state[planet])) return;
      if (selected !== planet) playUISound("select");
      setSelected(planet);
      setHovered(null);
      setPreviewAction(null);
    },
    [animation, openingActive, encounter.resolved, playerChart, run.state, playerUnlocked, skipAnimation, selected],
  );

  const handlePlayerHover = useCallback((planet: PlanetName | null) => {
    setHovered(planet);
  }, []);

  // Commit the chosen action for a specific planet (the one whose panel is open).
  const handleCommit = useCallback(
    (planet: PlanetName, action: Polarity) => {
      if (openingActive || animation || encounter.resolved || !opponentTurn) return;
      if (isCombusted(playerChart.planets[planet], run.state[planet])) return;
      const rng = relationalTurnRng(run, encounter);
      const previousRun = run;
      const previousEncounter = encounter;
      // Snapshot the projection for the *chosen* action so the arcs shown
      // during playback match the committed turn, independent of hover/focus.
      const projectionSnapshot = computeProjectedEffects({
        playerChart,
        opponentChart: encounter.opponentChart,
        playerPlanet: planet,
        opponentPlanet: opponentTurn,
        playerValence: action,
        opponentValence: opponentAction,
        playerState: run.state,
        opponentState: encounter.opponentState,
        playerAspects: getAspects(playerChart),
        opponentAspects: getAspects(encounter.opponentChart),
        roster: encounter.roster,
      });
      const committed = onCommitTurn(planet, action, rng);
      if (!committed) return;
      playUISound("commit");
      startAnimation({
        entry: committed.log,
        previousRun,
        previousEncounter,
        playerChart,
        projectedDeltas: projectionSnapshot,
      });
      setSelected(null);
      setInspectedOpponent(null);
      setHoveredOpponent(null);
      setHovered(null);
      setPreviewAction(null);
    },
    [openingActive, animation, encounter, run, opponentTurn, opponentAction, playerChart, onCommitTurn, startAnimation],
  );

  // Dev console: fire any gesture on demand. Resolves a real turn (so deltas and
  // propagation match the charts) but as a fresh single-turn snapshot, then
  // overrides the combust flag the scheduler reads — so a combust flare is
  // viewable on turn 0 without grinding tension. Non-committal: nothing is
  // dispatched, so it replays from the same baseline every time.
  const fireDevAnimation = useCallback(
    (cfg: {
      playerPlanet: PlanetName;
      opponentPlanet: PlanetName;
      valence: Polarity;
      combust: boolean;
    }) => {
      if (openingActive) return;
      if (animation) skipAnimation();
      const devEncounter: RelationalEncounter = {
        ...encounter,
        sequence: [cfg.opponentPlanet],
        opponentActions: [cfg.valence],
        turnIndex: 0,
        resolved: false,
      };
      const devRun: Run = { ...run, encounter: devEncounter };
      const rng = mulberry32((run.seed ^ hashString(cfg.opponentPlanet)) >>> 0);
      const result = resolveTurn(devRun, playerChart, cfg.playerPlanet, cfg.valence, rng);
      if (!result) return;
      const entry: TurnLogEntry = { ...result.log };
      playUISound("select");
      // opponentCombust = the player's action landing on the target planet
      // (phase 2) — that's the gesture you're evaluating.
      if (cfg.combust) entry.opponentCombust = true;
      startAnimation({
        entry,
        previousRun: devRun,
        previousEncounter: devEncounter,
        playerChart,
        projectedDeltas: null,
      });
    },
    [animation, openingActive, skipAnimation, encounter, run, playerChart, startAnimation],
  );

  // Actions belong to the inspected planet; activation supplies the verb.
  const playerActions: PlanetStatsActions | undefined =
    inspected && !openingActive && !animation && !encounter.resolved &&
    !isCombusted(playerChart.planets[inspected], run.state[inspected])
      ? {
          choices: [
            { verb: "Testimony", value: getEffectiveStats(playerChart, inspected).testimony },
            { verb: "Affliction", value: getEffectiveStats(playerChart, inspected).affliction },
          ],
          preview: previewAction,
          onChoose: (v) => handleCommit(inspected, v),
          onPreview: setPreviewAction,
        }
      : undefined;

  // Background clicks clear the selection only while choosing an action.
  const handleClearSelection = useCallback(() => {
    if (animation) return;
    if (selected !== null) {
      playUISound("dismiss");
      setSelected(null);
      setHovered(null);
      setPreviewAction(null);
    }
  }, [animation, selected]);

  const openGuide = useCallback(() => setGuideOpen(true), []);
  useFirstGuide("relational", !openingActive && !encounter.resolved, openGuide);
  // The choice the screen is waiting on, which the instruction names and the
  // guide walks through.
  const choosing = !openingActive && !animation && !encounter.resolved;

  usePlayerChart({
    props: {
      chart: playerChart,
      state: displayPlayerState,
      opening: selfOpening.opening,
      unlockedPlanets: playerUnlocked,
      selectedPlanet: selected,
      hoveredPlanet: encounter.resolved || selected ? null : hovered,
      passive: encounter.resolved || openingActive,
      side: "self",
      onPlanetClick: handlePlayerClick,
      onPlanetHover: !openingActive && !animation && !selected ? handlePlayerHover : undefined,
      projection: displayProjection.self ? { deltas: displayProjection.self } : undefined,
      activePlanet: animation?.playerPlanet ?? null,
      activePropagationKeys: activePropagationKeys.self,
      actionPulsePlanet: actionPulsePlayer,
      effectPlanets: effectPlayer,
      // The opening and a turn never play together, so the chart shows one or the other.
      combustingPlanets: animation ? combustingPlayer : selfOpening.combusting,
      incoming: incomingSelf,
      animationEpoch,
      statsPanelPlanet: previewPlanet,
      statsPanelActions: playerActions,
      statsPanelReserveActions: true,
      statsPanelStudy: study,
      onToggleStudy: () => {
        playUISound(study ? "dismiss" : "select");
        setStudy(!study);
        setPreviewAction(null);
      },
      inviteInteraction: !openingActive && !animation && !encounter.resolved,
      ringVerb: selected ? previewAction : null,
    },
    onBackgroundClick: handleClearSelection,
    dim: choosing ? "beside" : undefined,
    label: "Self",
    guideId: "chart-self",
  });

  return (
    <>
      {/* The mint's bands, struck per resolution beat — self down the left edge,
          other down the right, matching the two charts. */}
      <PlanetBands className="relational-bands is-self" on={animation?.consumedProjections.self} current={struckSelf} />
      <PlanetBands className="relational-bands is-other" on={animation?.consumedProjections.other} current={struckOther} />
      {/* A finished encounter leaves nothing to choose, so it has no guide. */}
      {!encounter.resolved && (
        <RelationalGuide
          open={guideOpen}
          choosing={choosing}
          selected={selected}
          actable={actable}
          opponentPlanet={displayOpponentTurn}
          opponentAction={displayOpponentAction}
          opponentAspected={opponentAspected}
          ruler={ruler}
          rulerTurn={rulerTurn}
          opponentAmount={displayOpponentAmount}
          onOpen={openGuide}
          onClose={() => setGuideOpen(false)}
        />
      )}
      {!guideOpen && choosing && (
        <Instruction text={selected ? INSTRUCTION.encounter.verb : INSTRUCTION.encounter.planet} />
      )}
      <div className="relational-content">
        {/* What is fixed for the whole encounter, above the wheels: the planet
            that rules it — the colour its node carried on the map — and the
            rule it sets. What moves (the turn, the score, the other's move)
            reads below the wheels. */}
        <div className="relational-rulerbar">
          <p className="relational-rule" data-guide="rule">
            <TermText text={ENCOUNTER_RULES[ruler].lead} /> <span style={{ color: PLANET_PRIMARY[ruler] }}>{ENCOUNTER_RULES[ruler].rule}</span>
          </p>
          <div className="relational-ruler" data-guide="ruler">
            <span className="eyebrow">Ruler</span>
            <span className="relational-ruler-v" style={{ color: PLANET_PRIMARY[ruler] }}>
              {ruler}
            </span>
          </div>
        </div>
        <div className="relational-turnbar" data-guide="turn-bar">
          {/* The sentence is the caption that teaches the marks — the ring's
              colour and the bites on the candidates say the same thing wordlessly,
              and nothing else says which of them is Saturn. Once the encounter
              settles the slot holds the way out instead. */}
          <div className="relational-announce">
            {openingActive ? (
              <p className="relational-announce-line">
                <span style={{ color: NEUTRAL.gold }}>Necessity</span> settles
              </p>
            ) : settled ? (
              <EncounterContinue className="relational-continue" onContinue={onClearEncounter} />
            ) : displayOpponentTurn && displayOpponentAction && (
              // Keyed by turn, so each turn's move fades in rather than replacing
              // the last in the frame its playback ends.
              <p key={displayTurnIndex} className="relational-announce-line anim-announce-in" data-guide="opponent-move">
                {MOVE_OWNER}{" "}
                <span style={{ color: PLANET_PRIMARY[displayOpponentTurn] }}>
                  {displayOpponentTurn}
                </span>{" "}
                <span style={{ color: VALENCE_COLOR[displayOpponentAction] }}>
                  {ACTION_VERB[displayOpponentAction]}
                  {displayOpponentAmount != null && ` ${displayOpponentAmount}`}
                </span>
              </p>
            )}
          </div>
          <div className="relational-readouts">
            {/* Position in the encounter's turn sequence. Unlike Light this has
                a real denominator — the sequence length — so a fraction states it
                exactly rather than inventing a ceiling. Live, the numerator is the
                turn being answered; settled, it is the turns actually taken, so an
                encounter that ended early (every opposing planet combust before
                the sequence ran out) reads 2 of 3 rather than 3 of 3.
                Rejected: a row of pips, filled per turn spent and ringed on the
                current one. They separated spent / current / remaining, which a
                fraction cannot, but at three turns that distinction bought little
                and cost the strip a second visual language — the pips carried no
                baseline of their own, so they could not sit with the type beside
                them. */}
            <div className="relational-turns">
              <span className="eyebrow">Turn</span>
              <span className="relational-turns-v">
                {encounter.resolved && !animation
                  ? displayTurnIndex
                  : Math.min(displayTurnIndex + 1, encounter.sequence.length)}
                <span className="relational-turns-sep">/</span>
                {encounter.sequence.length}
              </span>
            </div>
            {/* The score, plainly. Light has no upper bound, so the numeral is
                the one rendering that invents nothing: no denominator, no ceiling,
                nothing to decode. It reads the same here as on the narrative
                screen.
                Rejected: the doublings track (a tick per doubling banked plus a
                bar for the run at the current one, `game/light-scale.ts`). It also
                implied no ceiling, but it stated the score in a code that had to
                be learned before it said anything, and the bar read as progress
                toward a maximum regardless — the exact misread it was built to
                avoid. */}
            <div className="relational-light">
              <span className="eyebrow"><TermText text="Light" /></span>
              <span
                className="relational-light-v"
                style={
                  lightFlashColor
                    ? ({ "--flash-color": lightFlashColor } as CSSProperties)
                    : undefined
                }
              >
                {/* The per-beat gain pulse — the only feedback that Light moved
                    during resolution, tinted by the planet resolving on it. */}
                {lightFlashEpoch > 0 && (
                  <span
                    key={lightFlashEpoch}
                    className="relational-light-flash anim-light-flash"
                    aria-hidden
                  />
                )}
                <span
                  key={`n-${lightFlashEpoch}`}
                  className={
                    lightFlashEpoch > 0
                      ? "relational-light-n anim-light-pop"
                      : "relational-light-n"
                  }
                >
                  {Math.round(displayedRunLight)}
                </span>
                {/* What the indicated gesture would add. */}
                {projectedLight && (
                  <span className="relational-light-delta" data-guide-part style={{ color: projectedLight.color }}>
                    +{projectedLight.value}
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="relational-side" data-guide="chart-other">
          <div className="relational-side-label">Other</div>
          <Chart
            chart={encounter.opponentChart}
            state={displayOpponentState}
            opening={otherOpening.opening}
            unlockedPlanets={encounter.roster}
            activePlanet={openingActive || inspectedOpponent || hoveredOpponent ? null : displayOpponentTurn}
            ringVerb={openingActive || inspectedOpponent || hoveredOpponent ? null : displayOpponentAction}
            selectedPlanet={inspectedOpponent}
            hoveredPlanet={inspectedOpponent ? null : hoveredOpponent}
            side="other"
            onPlanetHover={!openingActive && !animation && !inspectedOpponent ? setHoveredOpponent : undefined}
            onPlanetClick={!openingActive && !animation ? (planet) => {
              playUISound(inspectedOpponent === planet ? "dismiss" : "select");
              setInspectedOpponent(inspectedOpponent === planet ? null : planet);
              setHoveredOpponent(null);
            } : undefined}
            statsPanelPlanet={!openingActive && !animation ? inspectedOpponent ?? hoveredOpponent : null}
            statsPanelStudy={otherStudy}
            onToggleStudy={() => {
              playUISound(otherStudy ? "dismiss" : "select");
              setOtherStudy(!otherStudy);
            }}
            // Offense chips need an indicated verb (or committed playback) —
            // selection alone hasn't chosen one, so this side would assert an
            // outcome of a decision not yet made. Until then the preview is the
            // defensive (self) side only.
            projection={
              (previewAction || animation) && displayProjection.other
                ? { deltas: displayProjection.other }
                : undefined
            }
            passive={openingActive || !!animation}
            activePropagationKeys={activePropagationKeys.other}
            actionPulsePlanet={actionPulseOpponent}
            effectPlanets={effectOpponent}
            combustingPlanets={animation ? combustingOpponent : otherOpening.combusting}
            incoming={incomingOther}
            animationEpoch={animationEpoch}
          />
        </div>
      </div>

      {devAnimationControls && (
        <DevAnimationPanel
          playerPlanets={playerUnlocked}
          opponentPlanets={PLANETS}
          animating={animation !== null}
          onFire={fireDevAnimation}
          onSkip={skipAnimation}
        />
      )}
    </>
  );
}

// ─── Dev animation console ────────────────────────────────────────────────
// Fires a chosen gesture through the real resolver (see `fireDevAnimation`).
// Styled like the Page picker — `.anim-console-*` classes in layout.css.

function DevAnimationPanel({
  playerPlanets, opponentPlanets, animating, onFire, onSkip,
}: {
  playerPlanets: PlanetName[];
  opponentPlanets: PlanetName[];
  animating: boolean;
  onFire: (cfg: {
    playerPlanet: PlanetName; opponentPlanet: PlanetName;
    valence: Polarity; combust: boolean;
  }) => void;
  onSkip: () => void;
}) {
  const [playerPlanet, setPlayerPlanet] = useState<PlanetName>(playerPlanets[0] ?? "Sun");
  const [opponentPlanet, setOpponentPlanet] = useState<PlanetName>(opponentPlanets[0] ?? "Sun");
  const [valence, setValence] = useState<Polarity>("Affliction");
  const [combust, setCombust] = useState(false);
  const [collapsed, setCollapsed] = useState(true);

  return (
    <div className="anim-console" onClick={(e) => e.stopPropagation()}>
      <button className="anim-console-header" onPointerEnter={playHoverSound} onFocus={playFocusSound} onClick={() => {
        playUISound(collapsed ? "select" : "dismiss");
        setCollapsed(!collapsed);
      }}>
        <span className="anim-console-caret" aria-hidden>{collapsed ? "▸" : "▾"}</span>
        <span>Animation Console</span>
      </button>
      {collapsed ? null : (
        <>
          <label className="anim-console-row">
            <span className="anim-console-label">Player</span>
            <select className="anim-console-select" value={playerPlanet} onPointerEnter={playHoverSound} onFocus={playFocusSound} onChange={(e) => {
              playUISound("select");
              setPlayerPlanet(e.target.value as PlanetName);
            }}>
              {playerPlanets.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label className="anim-console-row">
            <span className="anim-console-label">Target</span>
            <select className="anim-console-select" value={opponentPlanet} onPointerEnter={playHoverSound} onFocus={playFocusSound} onChange={(e) => {
              playUISound("select");
              setOpponentPlanet(e.target.value as PlanetName);
            }}>
              {opponentPlanets.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <div className="anim-console-row">
            <span className="anim-console-label">Verb</span>
            <div className="anim-console-segs">
              <button className={`anim-console-seg${valence === "Testimony" ? " is-on" : ""}`} onPointerEnter={playHoverSound} onFocus={playFocusSound} onClick={() => {
                if (valence !== "Testimony") playUISound("select");
                setValence("Testimony");
              }}>{ACTION_NAME.Testimony}</button>
              <button className={`anim-console-seg${valence === "Affliction" ? " is-on" : ""}`} onPointerEnter={playHoverSound} onFocus={playFocusSound} onClick={() => {
                if (valence !== "Affliction") playUISound("select");
                setValence("Affliction");
              }}>{ACTION_NAME.Affliction}</button>
            </div>
          </div>
          <div className="anim-console-checks">
            <label className="anim-console-check"><input type="checkbox" checked={combust} onPointerEnter={playHoverSound} onFocus={playFocusSound} onChange={(e) => {
              playUISound("select");
              setCombust(e.target.checked);
            }} />Combust</label>
          </div>
          <div className="anim-console-actions">
            <button className="anim-console-btn is-primary" onPointerEnter={playHoverSound} onFocus={playFocusSound} onClick={() => onFire({ playerPlanet, opponentPlanet, valence, combust })}>Fire</button>
            <button className="anim-console-btn" disabled={!animating} onPointerEnter={playHoverSound} onFocus={playFocusSound} onClick={() => {
              playUISound("dismiss");
              onSkip();
            }}>Skip</button>
          </div>
        </>
      )}
    </div>
  );
}
