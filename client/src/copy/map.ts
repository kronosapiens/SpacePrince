/** The control under the map's numeral: crossing a finished map, or starting
 *  again once the run is over; the label of the run's Light on the card
 *  that opens over the map when a run ends; and the card beside a reachable
 *  node, which names the kind of encounter and carries the button that enters
 *  it. */
export const MAP_COPY = {
  continue: "Continue",
  newRun: "New Run",
  light: "Light",
  kind: {
    relational: "Relational encounter",
    narrative: "Narrative encounter",
  },
  enter: "Enter",
} as const;
