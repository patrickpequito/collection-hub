/** Recap years the site offers (each opens at the end of November). */
export const RECAP_YEARS = [2026];

/** Activities and dungeons new this recap year ("First clear" moments). */
export const RECAP_NEW_ACTIVITIES: Record<number, string[]> = {
  // Renegades (Dec 2 2025) and Season: Lawless count as 2026 content.
  2026: ["Equilibrium", "Pantheon"],
};

/** Carnage reports per request: the page sends them in batches and shows the progress. */
export const RECAP_REPORT_BATCH = 25;

/** Seals of the year (triumph title slugs), in display order. */
export const RECAP_SEALS: Record<number, string[]> = {
  2026: ["monument-of-triumph", "the-pantheon", "renegades", "equilibrium", "the-desert-perpetual", "heavy-metal"],
};

/** This year's releases for the collection chapter: catalog season label → display name. */
export const RECAP_RELEASES: Record<number, { label: string; name: string }[]> = {
  2026: [
    { label: "Renegades", name: "Renegades" },
    { label: "S28 Season: Lawless", name: "Season: Lawless" },
    { label: "Monument of Triumph", name: "Monument of Triumph" },
  ],
};
