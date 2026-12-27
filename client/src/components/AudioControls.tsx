import { useSyncExternalStore, type CSSProperties } from "react";
import {
  getMusicVolume, getSoundVolume, setMusicVolume, setSoundVolume, subscribeVolume,
} from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { SETTINGS } from "@/copy/interface";

/** The menu and gallery control the same saved audio levels. */
export function AudioControls() {
  const sound = useSyncExternalStore(subscribeVolume, getSoundVolume);
  const music = useSyncExternalStore(subscribeVolume, getMusicVolume);

  return (
    <div className="audio-controls">
      <VolumeSlider label={SETTINGS.sound} volume={sound} onChange={setSoundVolume} />
      <VolumeSlider label={SETTINGS.music} volume={music} onChange={setMusicVolume} />
    </div>
  );
}

function VolumeSlider({ label, volume, onChange }: {
  label: string;
  volume: number;
  onChange: (volume: number) => void;
}) {
  const percent = Math.round(volume * 100);
  return (
    <label className="audio-control">
      <span className="audio-control-label">
        <span>{label}</span>
        <span className="audio-control-value">{percent}%</span>
      </span>
      <input
        type="range"
        aria-label={SETTINGS.volume(label)}
        aria-valuetext={percent === 0 ? SETTINGS.muted : `${percent}%`}
        min={0}
        max={100}
        step={10}
        value={percent}
        style={{ "--volume": `${percent}%` } as CSSProperties}
        onPointerEnter={playHoverSound}
        onFocus={playFocusSound}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
      />
    </label>
  );
}
