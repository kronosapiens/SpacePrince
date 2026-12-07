import type { CSSProperties, ReactNode } from "react";
import { TermText } from "@/components/TermText";

interface LightStackProps {
  /** The run's Light. */
  light: number;
  /** What the indicated gesture would add, in its verb's colour. */
  gain?: { value: number; color: string } | null;
  /** The pulse behind the digits, replayed whenever its epoch changes. */
  pulse?: { epoch: number; color: string } | null;
  /** A row above Light (the encounter's turn dots). */
  above?: ReactNode;
  /** The button row's content; the row keeps its height when empty. */
  children?: ReactNode;
  /** The screen's entry motion. */
  className?: string;
  guide?: string;
}

/** Light at the bottom centre of the screen, with a button row under it. The
 *  stack takes no clicks itself, so where it overlaps the wheels' bottom edges
 *  only its content does. */
export function LightStack({ light, gain, pulse, above, children, className = "", guide }: LightStackProps) {
  return (
    <div className={`light-stack ${className}`} data-guide={guide}>
      {above}
      {/* The score, plainly. Light has no upper bound, so the numeral is the one
          rendering that invents nothing: no denominator, no ceiling, nothing to
          decode. */}
      <div className="light-readout">
        <span className="eyebrow"><TermText text="Light" /></span>
        <span
          className="light-readout-v"
          style={pulse ? ({ "--flash-color": pulse.color } as CSSProperties) : undefined}
        >
          {pulse && <span key={`f-${pulse.epoch}`} className="light-readout-flash anim-light-flash" aria-hidden />}
          <span key={`n-${pulse?.epoch ?? 0}`} className={pulse ? "light-readout-n anim-light-pop" : "light-readout-n"}>
            {Math.round(light)}
          </span>
          {gain && (
            <span className="light-readout-delta" data-guide-part style={{ color: gain.color }}>
              +{gain.value}
            </span>
          )}
        </span>
      </div>
      <div className="light-stack-row">{children}</div>
    </div>
  );
}

/** One dot per turn: filled for turns taken, a ring for the turn being
 *  answered, faint for turns to come. */
export function TurnDots({ turns, taken, answering }: {
  turns: number;
  taken: number;
  /** The dot after the taken ones is the turn being answered. */
  answering: boolean;
}) {
  return (
    <svg className="turn-dots" style={{ "--turns": turns } as CSSProperties} aria-hidden>
      {Array.from({ length: turns }, (_, i) => (
        <circle
          key={i}
          className={i < taken ? "turn-dot is-taken" : answering && i === taken ? "turn-dot is-current" : "turn-dot"}
          cx={`${((i + 0.5) / turns) * 100}%`}
          cy="50%"
        />
      ))}
    </svg>
  );
}
