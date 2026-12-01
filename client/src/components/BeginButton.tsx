import { useEffect, useRef, type ButtonHTMLAttributes } from "react";
import { playFocusSound, playHoverSound } from "@/audio/interaction";

/** Controls that answer Enter themselves while they hold focus. */
const ANSWERS_ENTER = 'a[href], button, input, select, textarea, [role="button"], [tabindex="0"]';

export function BeginButton({
  children,
  className = "",
  type = "button",
  onPointerEnter,
  onFocus,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useRef<HTMLButtonElement>(null);
  // Enter presses the button from anywhere on its screen, except while another
  // control holds focus or a card is open over it. Captured, because a card
  // keeps its key events to itself.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const button = ref.current;
      if (event.key !== "Enter" || event.repeat || !button || button.disabled) return;
      if (document.activeElement?.matches(ANSWERS_ENTER)) return;
      const card = document.querySelector('[aria-modal="true"]');
      if (card && !card.contains(button)) return;
      event.preventDefault();
      button.click();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  return (
    <button
      ref={ref}
      className={`begin-btn invite-text ${className}`}
      type={type}
      {...props}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        playHoverSound(e);
      }}
      onFocus={(e) => {
        onFocus?.(e);
        playFocusSound(e);
      }}
    >
      {children}
    </button>
  );
}
