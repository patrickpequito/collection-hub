import { loadAllLootCatalog } from "@/lib/all-loot/search";
import { collectAllLootItemHashes } from "@/lib/all-loot/item-hashes";
import { RECAP_RELEASES, RECAP_SEALS } from "@/lib/recap/years";
import { summarizeSeal, type SealSummary } from "@/lib/triumphs/hub";
import { getTitleEntry, loadTriumphCatalog } from "@/lib/triumphs/load";

export type RecapRelease = { name: string; groups: string[][] };
export type RecapExotic = { name: string; iconPath: string; hashes: string[] };
export type RecapPageData = { seals: SealSummary[]; releases: RecapRelease[]; exotics: RecapExotic[] };

/** Seals and collection of the year's releases (owned state is read in the browser). */
export async function loadRecapPageData(year: number): Promise<RecapPageData> {
  const [triumphs, catalog] = await Promise.all([loadTriumphCatalog(), loadAllLootCatalog()]);
  const seals = (RECAP_SEALS[year] ?? [])
    .map((slug) => getTitleEntry(triumphs, slug))
    .filter((title): title is NonNullable<typeof title> => Boolean(title))
    .map(summarizeSeal);
  const releases = RECAP_RELEASES[year] ?? [];
  // New gear only: reissues (an older version from another release) don't count.
  const items = catalog.items.filter(
    (item) => item.obtainable !== false && !item.versions?.some((version) => version.seasonLabel !== item.seasonLabel),
  );
  return {
    seals,
    releases: releases.map((release) => ({
      name: release.name,
      groups: items.filter((item) => item.seasonLabel === release.label).map(collectAllLootItemHashes),
    })),
    exotics: items
      .filter((item) => item.rarity === "Exotic" && releases.some((release) => release.label === item.seasonLabel))
      .filter((item) => item.type === "Weapon" || item.type === "Armor")
      .map((item) => ({ name: item.name, iconPath: item.iconPath, hashes: collectAllLootItemHashes(item) })),
  };
}
