import type { PlanetName } from "@/game/types";
import { strikeMidi } from "./pitches";
import { THEMES, type ThemeName } from "./themes";
import { createScore, type ThemeSurface } from "./score";
import { ALL_MUSIC_PARTS, type MusicPart, type MusicPartState } from "./music-parts";
import { BELL_VOICE, PLANET_VOICE } from "./voices";
import type { PropagationNote } from "./propagation-phrases";
import {
  DEFAULT_MUSIC_VOLUME, DEFAULT_SOUND_VOLUME, MASTER_VOLUME_DB, MUSIC_OUTPUT_GAIN,
  SCORE_VOLUME, FX_VOLUME_DB, UI_VOLUME_DB, COMBUST_THUD_DB, COMBUST_NOISE_DB,
  STRIKE_VELOCITY, COMBUST_NOTE_VELOCITY, STAR_VELOCITIES, UI_VELOCITIES, SOUND_REVERB_WET,
} from "./levels";

export type { ThemeSurface } from "./score";

/**
 * The sound layer: ruler-relative effect and propagation tones, the combustion
 * sound, the star bell, and quiet UI cues (MUSIC.md, VIBES.md §Sound Design).
 *
 * Module singleton, gesture-gated: Tone.js is imported and the AudioContext
 * started on the first pointer/key gesture (`installAudioUnlock`). Every
 * public call no-ops until then — and when its gate (music/sound) is off —
 * so callers never guard.
 */

type ToneModule = typeof import("tone");

let T: ToneModule | null = null;
let initPromise: Promise<void> | null = null;
let disposed = false;
const unlockCleanups = new Set<() => void>();

// Independent volumes: `music` is the score; `sound` is everything else —
// effects, propagation, combustion, the star bell, and UI cues.
const AUDIO_KEY = "sp:audio:v1";

let musicVolume = DEFAULT_MUSIC_VOLUME;
let soundVolume = DEFAULT_SOUND_VOLUME;
let musicOutput: import("tone").Gain | null = null;
let soundOutput: import("tone").Gain | null = null;
const volumeListeners = new Set<() => void>();

export function subscribeVolume(listener: () => void): () => void {
  volumeListeners.add(listener);
  return () => { volumeListeners.delete(listener); };
}

try {
  const raw = localStorage.getItem(AUDIO_KEY);
  if (raw) {
    const saved = JSON.parse(raw) as { music?: number | boolean; sound?: number | boolean };
    musicVolume = typeof saved.music === "number" ? saved.music : saved.music === false ? 0 : DEFAULT_MUSIC_VOLUME;
    soundVolume = typeof saved.sound === "number" ? saved.sound : saved.sound === false ? 0 : DEFAULT_SOUND_VOLUME;
  }
} catch {
  /* storage unavailable — session-only defaults */
}

function persistAudio(): void {
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify({ music: musicVolume, sound: soundVolume }));
  } catch {
    /* storage unavailable — session-only */
  }
  volumeListeners.forEach((listener) => listener());
}

export function getMusicVolume(): number {
  return musicVolume;
}

export function setMusicVolume(next: number): void {
  const previous = musicVolume;
  musicVolume = next;
  persistAudio();
  musicOutput?.gain.rampTo(next * MUSIC_OUTPUT_GAIN, 0.05);
  if (!T) return;
  if (next === 0) haltTheme(0.1);
  else if (previous === 0) applyTheme();
}

export function getSoundVolume(): number {
  return soundVolume;
}

export function setSoundVolume(next: number): void {
  soundVolume = next;
  persistAudio();
  soundOutput?.gain.rampTo(next, 0.05);
}

/** Install gesture listeners that boot the audio engine. They keep listening
 *  until the context is confirmed running — a single refused resume (stricter
 *  browsers time the gesture window tightly around a dynamic import) must not
 *  mean silence forever. */
export function installAudioUnlock(): () => void {
  if (typeof window === "undefined" || disposed) return () => {};
  const cleanup = () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    unlockCleanups.delete(cleanup);
  };
  const unlock = () => {
    ensureAudio()
      .then(() => {
        if (T && T.getContext().state === "running") {
          cleanup();
        }
      })
      .catch(() => {
        /* retried on the next gesture */
      });
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  unlockCleanups.add(cleanup);
  return cleanup;
}

/** Boot (or re-resume) the engine. Safe to call from any gesture handler. */
export async function ensureAudio(): Promise<void> {
  if (disposed) return;
  if (T) {
    // Built, but a prior resume may have been refused outside a gesture —
    // retry inside this one.
    if (T.getContext().state !== "running") await T.start();
    return;
  }
  return init();
}

async function init(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const tone = await import("tone");
    await tone.start();
    if (disposed) return;
    T = tone;
    T.getDestination().volume.value = MASTER_VOLUME_DB;
    musicOutput = new T.Gain(musicVolume * MUSIC_OUTPUT_GAIN).toDestination();
    soundOutput = new T.Gain(soundVolume).toDestination();
    // Event sounds have their own space; the score owns its mix and effects.
    reverb = new T.Reverb({ decay: 3.2, wet: SOUND_REVERB_WET }).connect(soundOutput);
    T.getTransport().start();
    applyTheme();
  })().catch((err) => {
    initPromise = null; // let the next gesture retry from scratch
    throw err;
  });
  return initPromise;
}

// ── Instruments ──────────────────────────────────────────────────────────

let reverb: import("tone").Reverb | null = null;

type AnyInstrument = {
  dispose: () => unknown;
  triggerAttackRelease: (
    note: number | string,
    duration: number,
    time?: number,
    velocity?: number,
  ) => unknown;
};

const instruments = new Map<string, AnyInstrument>();
const previewCleanups = new Set<() => void>();

function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Cached voices for encounter strikes and the star. */
function fxSynth(kind: "planet" | "star"): AnyInstrument | null {
  if (!T || !reverb) return null;
  const key = `_fx_${kind}`;
  const existing = instruments.get(key);
  if (existing) return existing;
  const voice = kind === "planet" ? PLANET_VOICE : BELL_VOICE;
  const inst = new T.PolySynth(T.FMSynth, { ...voice, volume: FX_VOLUME_DB }).connect(reverb);
  instruments.set(key, inst);
  return inst;
}

// ── Event playback ─────────────────────────────────────────────────────

export type UISound = keyof typeof UI_VELOCITIES;

const UI_SOUNDS: Record<UISound, { note: string; duration: number }> = {
  hover: { note: "D6", duration: 0.025 },
  select: { note: "A5", duration: 0.045 },
  commit: { note: "D5", duration: 0.09 },
  dismiss: { note: "A4", duration: 0.035 },
};
const UI_HOVER_COOLDOWN_S = 0.07;
let uiSynth: import("tone").PolySynth | null = null;
let lastUISoundAt = -Infinity;

/** Brief, dry cues; sweeping across targets never queues a trail of ticks. */
export function playUISound(cue: UISound): void {
  if (!T || soundVolume === 0 || T.getContext().state !== "running") return;
  const now = T.now();
  // A clicked control can be replaced under the pointer during navigation.
  if (cue === "hover" && now - lastUISoundAt < UI_HOVER_COOLDOWN_S) return;
  lastUISoundAt = now;
  uiSynth ??= new T.PolySynth(T.Synth, {
    oscillator: { type: "sine" },
    envelope: { attack: 0.003, decay: 0.055, sustain: 0.12, release: 0.045 },
    volume: UI_VOLUME_DB,
  }).connect(soundOutput!);
  const sound = UI_SOUNDS[cue];
  uiSynth.triggerAttackRelease(sound.note, sound.duration, now, UI_VELOCITIES[cue]);
}

/**
 * A strike is audible (MUSIC.md, "The strike grid"): the struck planet rings
 * its degree in the ruler's mode, in the shared octave, so the
 * whole encounter sounds in one mode.
 */
export function playStrike(ruler: PlanetName, target: PlanetName): void {
  if (!T || soundVolume === 0) return;
  const fx = fxSynth("planet");
  if (!fx) return;
  const now = T.now();
  const n = strikeMidi(ruler, target);
  fx.triggerAttackRelease(midiToFreq(n), 0.35, now, STRIKE_VELOCITY);
}

/** An isolated gallery phrase: cancellation also cuts scheduled notes and reverb. */
export function playPropagationPreview(
  notes: readonly PropagationNote[],
  onNote: (index: number | null) => void,
  onEnd: (error?: unknown) => void,
  sustain = false,
): () => void {
  if (!T || !soundOutput || soundVolume === 0 || T.getContext().state !== "running") {
    onEnd();
    return () => {};
  }
  const tone = T;
  const space = new tone.Reverb({ decay: 3.2, wet: SOUND_REVERB_WET }).connect(soundOutput);
  const voice = new tone.PolySynth(tone.FMSynth, {
    ...PLANET_VOICE,
    envelope: { ...PLANET_VOICE.envelope, sustain: sustain ? 0.2 : PLANET_VOICE.envelope.sustain },
    volume: FX_VOLUME_DB,
  }).connect(space);
  const timers: number[] = [];
  let cancelled = false;
  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    timers.forEach(window.clearTimeout);
    voice.dispose();
    space.dispose();
    previewCleanups.delete(cancel);
  };
  previewCleanups.add(cancel);
  void space.ready.then(() => {
    if (cancelled) return;
    const start = tone.now();
    const lookAhead = start - tone.immediate();
    const releaseAt = (notes.at(-1)?.at ?? 0) + (sustain ? 0.8 : 0.35);
    notes.forEach((note, index) => {
      voice.triggerAttackRelease(midiToFreq(note.midi), sustain ? releaseAt - note.at : 0.35, start + note.at, STRIKE_VELOCITY);
      timers.push(window.setTimeout(() => onNote(index), (lookAhead + note.at) * 1000));
    });
    const tailAt = lookAhead + releaseAt + PLANET_VOICE.envelope.release;
    timers.push(window.setTimeout(() => onNote(null), (sustain ? lookAhead + releaseAt : tailAt) * 1000));
    timers.push(window.setTimeout(() => { cancel(); onEnd(); }, (tailAt + 3.2) * 1000));
  }).catch((error: unknown) => {
    if (cancelled) return;
    cancel();
    onEnd(error);
  });
  return cancel;
}

/** One planetary note; its release fits inside the visual cadence. */
export function playNecessityNote(ruler: PlanetName, target: PlanetName, durationSeconds: number): () => void {
  if (!T || !soundOutput || soundVolume === 0 || T.getContext().state !== "running") return () => {};
  const release = Math.min(0.15, durationSeconds / 2);
  // A dedicated, dry voice can be silenced without cutting other effects or leaving a reverb tail.
  const voice = new T.FMSynth({
    ...PLANET_VOICE,
    volume: FX_VOLUME_DB,
    envelope: { ...PLANET_VOICE.envelope, release },
  }).connect(soundOutput);
  // Match the visual accent and disposal timer without the score's scheduling lookahead.
  voice.triggerAttackRelease(midiToFreq(strikeMidi(ruler, target)), durationSeconds - release, T.immediate(), STRIKE_VELOCITY);
  let disposed = false;
  const cancel = () => {
    window.clearTimeout(timer);
    if (disposed) return;
    disposed = true;
    voice.dispose();
  };
  const timer = window.setTimeout(cancel, durationSeconds * 1000);
  return cancel;
}

const COMBUST_SWEEP = { from: 5000, to: 150, seconds: 0.7 };
let combustVoices: {
  thud: import("tone").MembraneSynth;
  noise: import("tone").NoiseSynth;
  sweep: import("tone").Filter;
  note: import("tone").PolySynth;
} | null = null;

/**
 * Combustion, the loudest event sound: a low thud on the shared D, a noise
 * burst whose cutoff falls, and the planet's own degree in the ruler's mode
 * cut short.
 */
export function playCombust(ruler: PlanetName, target: PlanetName): void {
  if (!T || !reverb || !soundOutput || soundVolume === 0) return;
  if (!combustVoices) {
    const sweep = new T.Filter(COMBUST_SWEEP.from, "lowpass").connect(reverb);
    combustVoices = {
      // Dry, so the low end stays tight.
      thud: new T.MembraneSynth({
        pitchDecay: 0.12,
        octaves: 3,
        envelope: { attack: 0.001, decay: 0.8, sustain: 0, release: 0.2 },
        volume: COMBUST_THUD_DB,
      }).connect(soundOutput),
      noise: new T.NoiseSynth({
        noise: { type: "pink" },
        envelope: { attack: 0.005, decay: COMBUST_SWEEP.seconds, sustain: 0 },
        volume: COMBUST_NOISE_DB,
      }).connect(sweep),
      sweep,
      note: new T.PolySynth(T.FMSynth, {
        ...PLANET_VOICE,
        envelope: { ...PLANET_VOICE.envelope, release: 0.08 },
        volume: FX_VOLUME_DB,
      }).connect(reverb),
    };
  }
  const { thud, noise, sweep, note } = combustVoices;
  const now = T.now();
  thud.triggerAttackRelease("D2", 0.8, now);
  sweep.frequency.cancelScheduledValues(now);
  sweep.frequency.setValueAtTime(COMBUST_SWEEP.from, now);
  sweep.frequency.exponentialRampToValueAtTime(COMBUST_SWEEP.to, now + COMBUST_SWEEP.seconds);
  noise.triggerAttackRelease(COMBUST_SWEEP.seconds, now);
  note.triggerAttackRelease(midiToFreq(strikeMidi(ruler, target)), 0.08, now, COMBUST_NOTE_VELOCITY);
}

/** A run's star taking its place — a quiet high bell, far away. */
export function playStar(): void {
  if (!T || soundVolume === 0) return;
  const fx = fxSynth("star");
  if (!fx) return;
  const now = T.now();
  fx.triggerAttackRelease(midiToFreq(86), 1.2, now, STAR_VELOCITIES.upper); // D6
  fx.triggerAttackRelease(midiToFreq(81), 1.0, now + 0.18, STAR_VELOCITIES.lower); // A5 under it
}

// ── The score ───────────────────────────────────────────────────────────

const MIX_RAMP_S = 2.2;
const SWAP_FADE_S = 1.1;
const SEEK_FADE_S = 0.04;

let desired: { theme: ThemeName; surface: ThemeSurface } | null = null;
let playing: { theme: ThemeName; score: ReturnType<typeof createScore>; seekBeat?: number } | null = null;
let swapTimer: number | null = null;
const themeListeners = new Set<() => void>();
let musicParts = ALL_MUSIC_PARTS;
const partListeners = new Set<() => void>();

export function getMusicParts(): MusicPartState {
  return musicParts;
}

export function subscribeMusicParts(listener: () => void): () => void {
  partListeners.add(listener);
  return () => partListeners.delete(listener);
}

function setMusicParts(next: MusicPartState): void {
  musicParts = next;
  playing?.score.parts(next);
  for (const listener of partListeners) listener();
}

export function toggleMusicPart(part: MusicPart): void {
  const muted = musicParts.muted.includes(part)
    ? musicParts.muted.filter((value) => value !== part) : [...musicParts.muted, part];
  setMusicParts({ muted });
}

export function resetMusicParts(): void {
  setMusicParts(ALL_MUSIC_PARTS);
}

/** Change the mix in place for the same theme; fade between different themes. */
export function setTheme(theme: ThemeName | null, surface: ThemeSurface = "map"): void {
  desired = theme ? { theme, surface } : null;
  for (const listener of themeListeners) listener();
  if (T && musicVolume > 0) applyTheme();
}

/** The theme selected by the surface, even when music is disabled. */
export function currentTheme(): ThemeName | null {
  return desired?.theme ?? null;
}

/** Loop position; a committed seek stays still until the new audio starts. */
export function themeBeat(theme: ThemeName): number | null {
  if (!T || musicVolume === 0 || desired?.theme !== theme || playing?.theme !== theme
    || T.getContext().state !== "running" || T.getTransport().state !== "started") return null;
  if (swapTimer !== null && playing.seekBeat !== undefined) return playing.seekBeat;
  return playing.score.beat() ?? playing.seekBeat ?? null;
}

/** Replace this score at a loop position without moving the shared transport. */
export function seekTheme(theme: ThemeName, beat: number): void {
  if (themeBeat(theme) === null) return;
  const target = Math.max(0, Math.min(beat, THEMES[theme].beats));
  const surface = desired!.surface;
  cancelSwap();
  playing!.seekBeat = target;
  playing!.score.fade(0, SEEK_FADE_S);
  swapTimer = window.setTimeout(() => {
    swapTimer = null;
    playing?.score.dispose();
    startScore(theme, surface, target);
  }, (SEEK_FADE_S + T!.getContext().lookAhead) * 1000 + 20);
}

export function subscribeTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  return () => themeListeners.delete(listener);
}

function cancelSwap(): void {
  if (playing) delete playing.seekBeat;
  if (swapTimer === null) return;
  window.clearTimeout(swapTimer);
  swapTimer = null;
}

function applyTheme(): void {
  if (!T || musicVolume === 0) return;
  cancelSwap();
  if (!desired) {
    haltTheme(SWAP_FADE_S);
    return;
  }
  const { theme, surface } = desired;
  if (playing?.theme === theme) {
    playing.score.mix(surface, MIX_RAMP_S);
    playing.score.fade(SCORE_VOLUME, MIX_RAMP_S);
  } else if (playing) {
    playing.score.fade(0, SWAP_FADE_S);
    swapTimer = window.setTimeout(() => {
      swapTimer = null;
      playing?.score.dispose();
      startScore(theme, surface);
    }, SWAP_FADE_S * 1000 + 50);
  } else {
    startScore(theme, surface);
  }
}

function startScore(theme: ThemeName, surface: ThemeSurface, seekBeat?: number): void {
  if (!T) return;
  const score = createScore(T, THEMES[theme], surface, musicOutput!, seekBeat);
  score.parts(musicParts);
  playing = { theme, score, seekBeat };
  score.fade(SCORE_VOLUME, seekBeat === undefined ? SWAP_FADE_S : SEEK_FADE_S);
}

function haltTheme(fadeS: number): void {
  cancelSwap();
  if (!playing) return;
  playing.score.fade(0, fadeS);
  // Keep ownership through the fade so a new selection cannot overlap it.
  swapTimer = window.setTimeout(() => {
    swapTimer = null;
    playing?.score.dispose();
    playing = null;
  }, fadeS * 1000 + 100);
}

function disposeAudio(): void {
  if (disposed) return;
  disposed = true;
  cancelSwap();
  playing?.score.dispose();
  playing = null;
  for (const cleanup of previewCleanups) cleanup();
  for (const cleanup of unlockCleanups) cleanup();
  for (const instrument of instruments.values()) instrument.dispose();
  instruments.clear();
  uiSynth?.dispose();
  if (combustVoices) Object.values(combustVoices).forEach((voice) => voice.dispose());
  reverb?.dispose();
  musicOutput?.dispose();
  soundOutput?.dispose();
  T = null;
}

if (import.meta.hot?.data) {
  // Updates can propagate to a React boundary without disposing this module.
  // Retire the previous engine whenever this module is evaluated again.
  import.meta.hot.data.disposeAudio?.();
  import.meta.hot.data.disposeAudio = disposeAudio;
  import.meta.hot.dispose(disposeAudio);
}
