/** Yearly Recap: data the server sends (history, daily stats, carnage reports) and what the page shows. */

/** Recap kind of an activity (from data/recap-activities.json). */
export type RecapActivityKind =
  | "raid"
  | "dungeon"
  | "lostsector"
  | "exoticmission"
  | "trials"
  | "ironbanner"
  | "gambit"
  | "crucible"
  | "ops"
  | "patrol"
  | "story"
  | "other";

/** Catalog entry: base name, kind, difficulty, destination (place) and PGCR art path. */
export type RecapActivityInfo = { n: string; k: RecapActivityKind; d?: string; p?: string; i?: string };

/** One activity from the player's history, trimmed to what the recap needs. */
export type RecapActivity = {
  /** Instance id (carnage report id). */
  id: string;
  /** Activity hash (referenceId). */
  h: number;
  /** Activity mode. */
  m: number;
  /** Character index in RecapBase.characters. */
  c: number;
  /** Start time, epoch seconds. */
  t: number;
  /** Activity length and time this player spent in it, seconds. */
  dur: number;
  tp: number;
  kills: number;
  deaths: number;
  completed: boolean;
  playerCount: number;
  /** PvP: true when the player's team won. */
  won?: boolean;
};

/** Daily totals (UTC day) summed over characters and modes. */
export type RecapDay = {
  kills: number;
  deaths: number;
  precision: number;
  revives: number;
  publicEvents: number;
  heroicEvents: number;
};

export type RecapCharacter = { id: string; classType: number };

/** Everything the server sends first (no carnage reports yet). */
export type RecapBase = {
  year: number;
  membershipId: string;
  displayName: string;
  /** Last played character's emblem nameplate and equipped title. */
  emblemPath: string | null;
  title: string | null;
  guardianRank?: number | null;
  characters: RecapCharacter[];
  activities: RecapActivity[];
  days: Record<string, RecapDay>;
  /** Catalog entries for the activity hashes in `activities`. */
  activityInfo: Record<string, RecapActivityInfo>;
  /** Mode names for the modes in `activities`. */
  modes: Record<string, { n: string; i?: string }>;
  /** Activities whose carnage report the recap reads (flawless, fireteam, lost sector tier). */
  reportIds: string[];
  generatedAt: string;
};

export type RecapReportPlayer = {
  membershipId: string;
  name: string;
  /** Bungie name code (#1234), when known. */
  code?: number;
  emblemHash?: number;
  fireteamId?: number;
  deaths: number;
  completed: boolean;
};

/** Trimmed carnage report. */
export type RecapReport = {
  id: string;
  startedFromBeginning: boolean;
  difficultyTier?: number;
  players: RecapReportPlayer[];
};

// ---------------------------------------------------------------- what the page shows

export type RecapFavorite = {
  kind: "raid" | "dungeon" | "exoticmission" | "crucible" | "ops" | "destination";
  name: string;
  value: number;
  /** "clears", "matches", "runs" or "hours". */
  unit: string;
  image?: string;
};

export type RecapMoment = {
  id: string;
  tier: "gold" | "silver";
  /** Activity mode icon key: raid, dungeon, trials, crucible, ops, lostsector, explore, social. */
  icon: string;
  stat: string;
  title: string;
  detail: string;
  /** Date line ("Mar 14", "First: Feb 2", "All year"). */
  date: string;
};

export type RecapFireteamMate = {
  membershipId: string;
  name: string;
  code?: number;
  emblemHash?: number;
  activities: number;
};

export type PlayStyle = "Early riser" | "Daytime" | "Prime time" | "Night owl" | "Weekend warrior";

export type RecapResult = {
  year: number;
  time: {
    seconds: number;
    activities: number;
    daysPlayed: number;
    longestStreak: number;
    /** Hours per month, Jan..Dec. */
    monthHours: number[];
    busiestMonth: number;
    /** Share of time per class (0 Titan, 1 Hunter, 2 Warlock). */
    classShare: Record<number, number>;
    playStyle: PlayStyle;
    /** Share of time per local hour (0–23). */
    hourShare: number[];
    /** Busiest 5-hour window, e.g. [18, 23]. */
    peakWindow: [number, number];
  };
  favorites: RecapFavorite[];
  /** Hours per kind of activity, most played first (up to six). */
  hoursByKind: { label: string; hours: number }[];
  combat: {
    kills: number;
    deaths: number;
    precisionKills: number;
    revives: number;
    biggestDay: { kills: number; date: string } | null;
    mostKillsActivity: { kills: number; name: string; date: string } | null;
  };
  moments: RecapMoment[];
  fireteam: RecapFireteamMate[];
};
