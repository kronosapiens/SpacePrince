/** Instruction copy — the one line at the top of each gameplay screen naming
 *  the player's next step. Each screen picks the entry for its current step
 *  and shows nothing while no input is waited on (openings, resolution, a
 *  finished run) or while its guide is open.
 *  Register: a plain imperative naming the thing to click. */

export const INSTRUCTION = {
  encounter: {
    planet: "Choose a planet to respond",
    verb: "Choose Damage or Heal",
  },
  narrative: {
    target: "Choose a planet",
    exchange: "Choose a response",
    first: "Choose the first planet",
    second: "Choose the second planet",
    student: "Choose a student",
    teacher: "Choose a teacher",
    ready: "Press Continue to confirm",
  },
  map: {
    node: "Choose where to go next",
  },
} as const;
