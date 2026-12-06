import { useSyncExternalStore } from "react";

const SETTINGS_KEY = "sp:settings:v1";

export interface DevSettings {
  /** Show the dev chrome: the key legend, its shortcuts, and the console. */
  devMode: boolean;
  /** Reveal every planet on charts regardless of the run's unlock tier. */
  unlockAll: boolean;
  /** Force the next rolled node to a narrative of this house (dev steering). */
  forceNarrativeHouse: number | null;
  /** Force the next rolled node to a relational encounter (dev steering). */
  forceRelational: boolean;
}

const DEFAULT: DevSettings = {
  devMode: import.meta.env.DEV,
  unlockAll: false,
  forceNarrativeHouse: null,
  forceRelational: false,
};

export function loadDevSettings(): DevSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT };
    return { ...DEFAULT, ...(JSON.parse(raw) as Partial<DevSettings>) };
  } catch {
    return { ...DEFAULT };
  }
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function saveDevSettings(settings: DevSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  for (const listener of listeners) listener();
}

export function useDevMode(): boolean {
  return useSyncExternalStore(subscribe, () => loadDevSettings().devMode);
}

export function setDevMode(devMode: boolean): void {
  saveDevSettings({ ...loadDevSettings(), devMode });
}
