import { useActiveRun } from "@/state/PrinceStore";
import { useTuning } from "@/svg/tuning";

/** The player's next step, named at the top of a gameplay screen. Shown on
 *  each run's first map only; later maps play without it, unless the dev
 *  console holds it up. */
export function Instruction({ text }: { text: string }) {
  const run = useActiveRun();
  const { instructionOnEveryMap } = useTuning();
  if (!run || (run.mapsCompleted > 0 && !instructionOnEveryMap)) return null;
  return <p className="instruction eyebrow">{text}</p>;
}
