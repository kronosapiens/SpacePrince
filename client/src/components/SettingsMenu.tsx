import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AudioControls } from "./AudioControls";
import { Codex } from "./Codex";
import { Credits } from "./Credits";
import { InfoCard } from "./InfoCard";
import { PrinceArtwork } from "./PrinceArtwork";
import { usePrince } from "@/state/PrinceStore";
import { ABOUT } from "@/copy/about";
import { CREDITS } from "@/copy/credits";
import { SETTINGS } from "@/copy/settings";
import { setDevMode, useDevMode } from "@/state/settings";
import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";

export function SettingsMenu() {
  const prince = usePrince();
  const devMode = useDevMode();
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"settings" | "prince" | "codex" | "about" | "credits" | null>(null);
  const close = useCallback(() => setView(null), []);
  const inspecting = view === "prince" && !!prince;
  const openView = (next: "prince" | "codex" | "about") => {
    playUISound("select");
    triggerRef.current?.focus();
    setView(next);
  };
  const arrow = (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M8 12h8m-4-4 4 4-4 4" />
    </svg>
  );

  useEffect(() => {
    if (view !== "settings") return;
    panelRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setView(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      playUISound("dismiss");
      setView(null);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [view]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="screen-settings-button"
        aria-label={view === "settings" ? "Close settings" : "Open settings"}
        aria-haspopup="dialog"
        aria-expanded={view === "settings"}
        aria-controls={view === "settings" ? panelId : undefined}
        onPointerEnter={playHoverSound}
        onFocus={playFocusSound}
        onClick={(event) => {
          event.stopPropagation();
          playUISound(view === "settings" ? "dismiss" : "select");
          setView(view === "settings" ? null : "settings");
        }}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <circle cx="12" cy="12" r="6.5" />
          <circle cx="12" cy="12" r="2.5" />
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1="12" y1="2.5" x2="12" y2="5.5" transform={`rotate(${i * 45} 12 12)`} />
          ))}
        </svg>
      </button>
      {inspecting && (
        <InfoCard ariaLabel="Prince" className="prince-modal" onClose={close}>
          <PrinceArtwork prince={prince} draft />
        </InfoCard>
      )}
      {view === "codex" && (
        <InfoCard ariaLabel={SETTINGS.codex} className="codex-modal" onClose={close}>
          <Codex />
        </InfoCard>
      )}
      {view === "about" && (
        <InfoCard ariaLabel={ABOUT.title} className="about-modal" onClose={close}>
          <article className="about">
            <h2>{ABOUT.title}</h2>
            {ABOUT.paragraphs.map((text, i) => <p key={i}>{text}</p>)}
            <button
              type="button"
              className="about-credits"
              onPointerEnter={playHoverSound}
              onFocus={playFocusSound}
              onClick={() => { playUISound("select"); setView("credits"); }}
            >
              {CREDITS.title}
            </button>
          </article>
        </InfoCard>
      )}
      {view === "credits" && (
        <InfoCard ariaLabel={CREDITS.title} className="about-modal" onClose={close}>
          <Credits />
        </InfoCard>
      )}
      {view === "settings" && (
        <div
          ref={panelRef}
          id={panelId}
          className="settings-dropdown settings-content anim-info-card-fade"
          role="dialog"
          aria-label={SETTINGS.title}
          tabIndex={-1}
          onKeyDown={(event) => event.stopPropagation()}
          onBlur={(event) => {
            const target = event.relatedTarget as Node | null;
            if (target && !event.currentTarget.contains(target) && !triggerRef.current?.contains(target)) setView(null);
          }}
        >
          <h2>{SETTINGS.title}</h2>
          <AudioControls />
          <div className="settings-menu">
            <button
              type="button"
              className="settings-menu-button"
              onPointerEnter={playHoverSound}
              onFocus={playFocusSound}
              onClick={() => openView("codex")}
            >
              <span>{SETTINGS.codex}</span>
              {arrow}
            </button>
            <button
              type="button"
              className="settings-menu-button"
              disabled={!prince}
              onPointerEnter={playHoverSound}
              onFocus={playFocusSound}
              onClick={() => openView("prince")}
            >
              <span>{SETTINGS.inspectPrince}</span>
              {arrow}
            </button>
            {!prince && <p>{SETTINGS.inspectPrinceHint}</p>}
            <button
              type="button"
              className="settings-menu-button"
              onPointerEnter={playHoverSound}
              onFocus={playFocusSound}
              onClick={() => openView("about")}
            >
              <span>{ABOUT.title}</span>
              {arrow}
            </button>
            <label className="settings-toggle">
              <span>{SETTINGS.devMode}</span>
              <input
                type="checkbox"
                checked={devMode}
                onPointerEnter={playHoverSound}
                onFocus={playFocusSound}
                onChange={(event) => {
                  playUISound("select");
                  setDevMode(event.target.checked);
                }}
              />
            </label>
          </div>
          <p className="settings-version">{SETTINGS.version(__COMMIT__)}</p>
        </div>
      )}
    </>
  );
}
