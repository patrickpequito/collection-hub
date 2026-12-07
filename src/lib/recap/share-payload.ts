import type { RecapExotic, RecapRelease } from "@/lib/recap/page-data";
import type { RecapResult } from "@/lib/recap/types";
import type { SealSummary } from "@/lib/triumphs/hub";
import { sealProgress } from "@/lib/triumphs/seal-progress";
import type { RecordInstance } from "@/types/triumph";

/** Share-image formats: Instagram/Facebook/WhatsApp story and Instagram/Facebook post. */
export const SHARE_FORMATS = {
  story: { width: 1080, height: 1920 },
  post: { width: 1080, height: 1350 },
} as const;
export type ShareFormat = keyof typeof SHARE_FORMATS;
export type ShareVariant = "single" | "set";
export const SHARE_SET_PAGES = 4;

/** Everything a share image shows, built in the browser from the recap and sent to the server. */
export type SharePayload = {
  year: number;
  player: { name: string; guardianRank: number | null };
  time: Pick<
    RecapResult["time"],
    "seconds" | "activities" | "daysPlayed" | "longestStreak" | "monthHours" | "busiestMonth" | "playStyle" | "peakWindow" | "classShare"
  >;
  favorites: RecapResult["favorites"];
  hoursByKind: RecapResult["hoursByKind"];
  combat: RecapResult["combat"];
  moments: RecapResult["moments"];
  seals: { name: string; iconPath: string; completed: number; total: number; complete: boolean }[];
  collection: {
    releases: { name: string; owned: number; total: number }[];
    exotics: { iconPath: string; owned: boolean }[];
  };
};

export function buildSharePayload(input: {
  result: RecapResult;
  player: { displayName: string; guardianRank: number | null };
  seals: SealSummary[];
  instances: Record<string, RecordInstance>;
  releases: (RecapRelease & { owned: number })[];
  exotics: RecapExotic[];
  owned: Set<string>;
}): SharePayload {
  const { result } = input;
  const { seconds, activities, daysPlayed, longestStreak, monthHours, busiestMonth, playStyle, peakWindow, classShare } = result.time;
  return {
    year: result.year,
    player: { name: input.player.displayName.split("#")[0], guardianRank: input.player.guardianRank },
    time: { seconds, activities, daysPlayed, longestStreak, monthHours, busiestMonth, playStyle, peakWindow, classShare },
    favorites: result.favorites,
    hoursByKind: result.hoursByKind,
    combat: result.combat,
    moments: result.moments,
    seals: input.seals.map((seal) => {
      const progress = sealProgress(seal, input.instances);
      return {
        name: seal.guardianTitle,
        iconPath: seal.iconPath,
        completed: progress.base.completed,
        total: progress.base.total,
        complete: progress.tier !== "none",
      };
    }),
    collection: {
      releases: input.releases.map((release) => ({ name: release.name, owned: release.owned, total: release.groups.length })),
      exotics: input.exotics.map((exotic) => ({
        iconPath: exotic.iconPath,
        owned: exotic.hashes.some((hash) => input.owned.has(hash)),
      })),
    },
  };
}
