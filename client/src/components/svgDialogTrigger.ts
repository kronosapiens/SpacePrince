import type { SVGAttributes } from "react";
import { playFocusSound, playHoverSound } from "@/audio/interaction";

export function svgDialogTrigger(label: string, open: () => void): SVGAttributes<SVGGElement> {
  return {
    role: "button",
    tabIndex: 0,
    "aria-haspopup": "dialog",
    "aria-label": label,
    onPointerEnter: playHoverSound,
    onFocus: playFocusSound,
    onClick(event) {
      event.currentTarget.focus();
      open();
    },
    onKeyDown(event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) open();
    },
  };
}
