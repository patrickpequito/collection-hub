import { readFile } from "node:fs/promises";
import path from "node:path";
import type { BungieUserSession } from "@/lib/bungie";
import { resolveDestinyMembership } from "@/lib/destiny-membership";
import { bungieGet } from "@/lib/destiny-records";
import { loadTriumphCatalog } from "@/lib/triumphs/load";
import type {
  RecapActivity,
  RecapActivityInfo,
  RecapBase,
  RecapDay,
  RecapReport,
  RecapReportPlayer,
} from "@/lib/recap/types";

type Stat = { basic?: { value?: number } };
type Values = Record<string, Stat | undefined>;
const num = (values: Values | undefined, key: string) => values?.[key]?.basic?.value ?? 0;

type HistoryEntry = {
  period: string;
  activityDetails: { mode: number; referenceId: number; instanceId: string };
  values: Values;
};

type RecapCatalog = {
  activities: Record<string, RecapActivityInfo>;
  modes: Record<string, { n: string; i?: string }>;
};

let catalogPromise: Promise<RecapCatalog> | null = null;
function loadCatalog(): Promise<RecapCatalog> {
  catalogPromise ??= readFile(path.join(process.cwd(), "data/recap-activities.json"), "utf8").then(
    (raw) => JSON.parse(raw) as RecapCatalog,
  );
  return catalogPromise;
}

/** Runs `task` over `items` with at most `limit` requests in flight. */
async function pool<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await task(items[index]);
      }
    }),
  );
  return results;
}

const PAGE_SIZE = 250;
/** Kinds whose carnage report the recap reads: flawless checks and the fireteam list. */
const REPORT_KINDS = new Set(["raid", "dungeon", "trials", "ops", "gambit", "exoticmission", "ironbanner"]);

/** History, daily totals and the list of carnage reports to read, for one calendar year. */
export async function loadRecapBase(session: BungieUserSession, year: number): Promise<RecapBase | null> {
  const membership = await resolveDestinyMembership(session);
  if (!membership) return null;
  const token = session.accessToken;
  const account = `/Platform/Destiny2/${membership.membershipType}/Account/${membership.membershipId}`;
  const [profile, catalog, triumphs] = await Promise.all([
    bungieGet<{
      profile?: { data?: { currentGuardianRank?: number } };
      characters?: {
        data?: Record<string, { classType: number; dateLastPlayed?: string; emblemBackgroundPath?: string; titleRecordHash?: number }>;
      };
    }>(
      `/Platform/Destiny2/${membership.membershipType}/Profile/${membership.membershipId}/?components=100,200`,
      token,
    ),
    loadCatalog(),
    loadTriumphCatalog(),
  ]);
  const latest = Object.values(profile.characters?.data ?? {}).sort(
    (a, b) => Date.parse(b.dateLastPlayed ?? "0") - Date.parse(a.dateLastPlayed ?? "0"),
  )[0];
  const title = latest?.titleRecordHash
    ? (triumphs.titles.find((entry) => entry.completionRecordHash === String(latest.titleRecordHash))?.guardianTitle ?? null)
    : null;
  const characters = Object.entries(profile.characters?.data ?? {}).map(([id, character]) => ({
    id,
    classType: character.classType,
  }));

  const yearStart = Date.UTC(year, 0, 1);
  const yearEnd = Date.UTC(year + 1, 0, 1);

  // Activity history, newest first: page until the entries are older than the year.
  const histories = await Promise.all(
    characters.map(async (character, index) => {
      const out: RecapActivity[] = [];
      for (let page = 0; page < 100; page++) {
        const response = await bungieGet<{ activities?: HistoryEntry[] }>(
          `${account}/Character/${character.id}/Stats/Activities/?mode=0&count=${PAGE_SIZE}&page=${page}`,
          token,
        );
        const list = response.activities ?? [];
        let older = false;
        for (const entry of list) {
          const time = Date.parse(entry.period);
          if (time >= yearEnd) continue;
          if (time < yearStart) {
            older = true;
            break;
          }
          const values = entry.values;
          const standing = values.standing?.basic?.value;
          out.push({
            id: entry.activityDetails.instanceId,
            h: entry.activityDetails.referenceId,
            m: entry.activityDetails.mode,
            c: index,
            t: Math.floor(time / 1000),
            dur: num(values, "activityDurationSeconds"),
            tp: num(values, "timePlayedSeconds"),
            kills: num(values, "kills"),
            deaths: num(values, "deaths"),
            // completionReason 0 = objective completed.
            completed: num(values, "completed") === 1 && num(values, "completionReason") === 0,
            playerCount: num(values, "playerCount"),
            ...(standing !== undefined ? { won: standing === 0 } : {}),
          });
        }
        if (older || list.length < PAGE_SIZE) break;
      }
      return out;
    }),
  );
  const activities = histories.flat().sort((a, b) => a.t - b.t);

  // Daily totals: Bungie only accepts ranges of up to a month.
  const lastMonth = new Date().getUTCFullYear() === year ? new Date().getUTCMonth() : 11;
  const months = Array.from({ length: lastMonth + 1 }, (_, month) => month);
  const requests = characters.flatMap((character) => months.map((month) => ({ character, month })));
  const days: Record<string, RecapDay> = {};
  await pool(requests, 8, async ({ character, month }) => {
    const start = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
    const response = await bungieGet<Record<string, { daily?: { period: string; values: Values }[] }>>(
      `${account}/Character/${character.id}/Stats/?periodType=1&modes=7,5,64&daystart=${start}&dayend=${end}`,
      token,
    );
    for (const group of Object.values(response)) {
      for (const day of group.daily ?? []) {
        const key = day.period.slice(0, 10);
        const target = (days[key] ??= { kills: 0, deaths: 0, precision: 0, revives: 0, publicEvents: 0, heroicEvents: 0 });
        target.kills += num(day.values, "kills");
        target.deaths += num(day.values, "deaths");
        target.precision += num(day.values, "precisionKills");
        target.revives += num(day.values, "resurrectionsPerformed");
        target.publicEvents += num(day.values, "publicEventsCompleted");
        target.heroicEvents += num(day.values, "heroicPublicEventsCompleted");
      }
    }
  });

  const activityInfo: Record<string, RecapActivityInfo> = {};
  const modes: RecapBase["modes"] = {};
  const reportIds: string[] = [];
  for (const activity of activities) {
    const info = catalog.activities[activity.h];
    if (info) activityInfo[activity.h] ??= info;
    if (catalog.modes[activity.m]) modes[activity.m] ??= catalog.modes[activity.m];
    const kind = info?.k ?? "other";
    // Lost sectors: only solo deathless clears (their difficulty tier is in the report).
    const soloFlawless = kind === "lostsector" && activity.completed && activity.playerCount === 1 && activity.deaths === 0;
    if ((REPORT_KINDS.has(kind) && activity.tp > 0) || soloFlawless) reportIds.push(activity.id);
  }

  return {
    year,
    membershipId: membership.membershipId,
    displayName: session.displayName,
    emblemPath: latest?.emblemBackgroundPath ?? null,
    guardianRank: profile.profile?.data?.currentGuardianRank ?? null,
    title,
    characters,
    activities,
    days,
    activityInfo,
    modes,
    reportIds,
    generatedAt: new Date().toISOString(),
  };
}

type CarnageEntry = {
  player?: {
    destinyUserInfo?: { membershipId?: string; displayName?: string; bungieGlobalDisplayName?: string; bungieGlobalDisplayNameCode?: number };
    emblemHash?: number;
  };
  values?: Values;
};
type CarnageReport = {
  activityWasStartedFromBeginning?: boolean;
  activityDifficultyTier?: number;
  entries?: CarnageEntry[];
};

/** Trimmed carnage reports (one entry per player, characters merged). */
export async function loadRecapReports(session: BungieUserSession, ids: string[]): Promise<RecapReport[]> {
  const reports = await pool(ids, 12, async (id): Promise<RecapReport | null> => {
    try {
      const report = await bungieGet<CarnageReport>(`/Platform/Destiny2/Stats/PostGameCarnageReport/${id}/`, session.accessToken);
      const players = new Map<string, RecapReportPlayer>();
      for (const entry of report.entries ?? []) {
        const info = entry.player?.destinyUserInfo;
        const membershipId = info?.membershipId;
        if (!membershipId) continue;
        const existing = players.get(membershipId);
        const deaths = num(entry.values, "deaths");
        const completed = num(entry.values, "completed") === 1;
        if (existing) {
          existing.deaths += deaths;
          existing.completed ||= completed;
          continue;
        }
        const fireteamId = entry.values?.fireteamId?.basic?.value;
        players.set(membershipId, {
          membershipId,
          name: info?.bungieGlobalDisplayName || info?.displayName || "Guardian",
          ...(info?.bungieGlobalDisplayNameCode ? { code: info.bungieGlobalDisplayNameCode } : {}),
          ...(entry.player?.emblemHash ? { emblemHash: entry.player.emblemHash } : {}),
          ...(fireteamId !== undefined ? { fireteamId } : {}),
          deaths,
          completed,
        });
      }
      return {
        id,
        startedFromBeginning: report.activityWasStartedFromBeginning === true,
        ...(report.activityDifficultyTier !== undefined ? { difficultyTier: report.activityDifficultyTier } : {}),
        players: [...players.values()],
      };
    } catch {
      return null;
    }
  });
  return reports.filter((report): report is RecapReport => report !== null);
}

/** Emblem nameplates (secondaryIcon) for the fireteam list. */
export async function loadEmblemNameplates(session: BungieUserSession, hashes: number[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  await pool(hashes, 6, async (hash) => {
    try {
      const item = await bungieGet<{ secondaryIcon?: string }>(
        `/Platform/Destiny2/Manifest/DestinyInventoryItemDefinition/${hash}/`,
        session.accessToken,
      );
      if (item.secondaryIcon) out[hash] = item.secondaryIcon;
    } catch {
      // Missing nameplate: the list falls back to a plain plate.
    }
  });
  return out;
}
