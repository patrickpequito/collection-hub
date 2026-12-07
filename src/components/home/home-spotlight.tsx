import Link from "@/components/app-link";
import { HomeSearchLoot, MonumentSpotlightProgress } from "@/components/home/home-spotlight-parts";
import { MONUMENT_OF_TRIUMPH_HUB } from "@/data/activities/monument-of-triumph";
import { resolveMonumentOfTriumph } from "@/lib/activities/monument-of-triumph";
import { armorPieces, ownershipGroups } from "@/lib/activities/playlist-page";
import { PAGE_HEADERS } from "@/lib/page-headers";
import { summarizeSeal } from "@/lib/triumphs/hub";
import { getTitleEntry, loadTriumphCatalog } from "@/lib/triumphs/load";

const TAG = "border px-1.5 py-0.5 font-display text-[10.5px] uppercase tracking-[0.14em] bg-void/60";

const RECAP_GOLD = "#e3c15a";
const yearStyle = {
  background: `linear-gradient(180deg,#fff 35%,${RECAP_GOLD} 100%)`,
  WebkitBackgroundClip: "text",
  color: "transparent",
} as const;

/** Full-width invitation to the yearly recap, above the Spotlight cards. */
function RecapBanner() {
  const tags = (
    <span className="flex gap-1.5">
      <span className={`${TAG} border-[#e8c860]/60 text-[#e8c860]`}>New</span>
      <span className={`${TAG} border-white/30 text-[#c7cad0]`}>Year in review</span>
    </span>
  );
  const title = (size: string) => (
    <span className="flex items-end gap-3 sm:gap-4">
      <span className={`font-display font-semibold leading-[0.9] ${size}`} style={yearStyle}>
        2026
      </span>
      <span className="pb-1 font-display text-xl font-semibold uppercase leading-[1.02] tracking-[0.05em] text-bone sm:text-[26px]">
        Your year
        <br />
        in Destiny
      </span>
    </span>
  );
  const pitch = "Hours played, favorites, moments of the year and seals, ready to share.";
  const cta = (
    <span
      className="inline-flex min-h-[44px] items-center justify-center gap-2.5 px-5 font-display text-sm uppercase tracking-[0.16em] whitespace-nowrap text-void transition group-hover:brightness-110"
      style={{ background: RECAP_GOLD }}
    >
      See your recap →
    </span>
  );
  return (
    <Link
      href="/recap/2026"
      className="group relative mb-3 block overflow-hidden border border-[#e3c15a]/55 bg-void transition hover:border-[#e3c15a]"
    >
      {/* Mobile: the sphere's lit edge as a strip, then the copy and a full-width button. */}
      <span className="block sm:hidden">
        <span className="relative block h-[78px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/banners/recap-2026-banner-mobile.webp" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
          <span aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,#0b0d10_0,rgba(11,13,16,0.05)_75%)]" />
        </span>
        <span className="relative -mt-2 flex flex-col px-4 pb-4">
          {tags}
          <span className="mt-2">{title("text-[52px]")}</span>
          <span className="mt-2.5 text-[13px] leading-[1.35] text-[#c7cad0]">{pitch}</span>
          <span className="mt-3.5 flex [&>span]:w-full">{cta}</span>
        </span>
      </span>
      {/* Desktop: one 132 px band, copy on the left, pitch and button on the right. */}
      <span className="relative hidden h-[132px] items-center justify-between gap-6 px-7 sm:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/banners/recap-2026-banner.webp" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
        <span
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,#0b0d10_0,rgba(11,13,16,0.88)_24%,rgba(11,13,16,0.25)_46%,rgba(11,13,16,0.25)_58%,rgba(11,13,16,0.9)_78%,#0b0d10_100%)]"
        />
        <span className="relative flex flex-col">
          {tags}
          <span className="mt-2">{title("text-[72px]")}</span>
        </span>
        <span className="relative flex items-center gap-[22px]">
          <span className="hidden max-w-[280px] text-right text-sm leading-[1.4] text-[#c7cad0] lg:block">{pitch}</span>
          {cta}
        </span>
      </span>
    </Link>
  );
}

/** Spotlight: the yearly recap banner, the current update (Monument of Triumph), the set bonuses guide and loot search. */
export async function HomeSpotlight() {
  const [data, catalog] = await Promise.all([resolveMonumentOfTriumph(), loadTriumphCatalog()]);
  const title = getTitleEntry(catalog, MONUMENT_OF_TRIUMPH_HUB.titleSlug);
  const armorGroups = ownershipGroups(armorPieces(data.armorSets.flatMap((set) => set.rows)));
  const rewardGroups = ownershipGroups([
    ...armorPieces(data.ornamentSets.flatMap((set) => set.rows)),
    ...Object.values(data.singles).flat(),
    ...armorPieces(data.rewardsPassSets.flatMap((set) => set.rows)),
    ...data.cosmetics.flatMap((section) => section.items),
  ]);

  return (
    <section className="mx-auto max-w-[1360px] px-4 pt-9 sm:px-6">
      <div className="mb-3.5 flex items-baseline justify-between gap-3 border-b border-white/[0.14] pb-2.5">
        <h2 className="text-2xl font-semibold uppercase tracking-[0.06em] text-bone">Spotlight</h2>
      </div>
      <RecapBanner />
      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <Link
          href={`/activities/${MONUMENT_OF_TRIUMPH_HUB.slug}`}
          className="group relative flex min-h-[300px] flex-col justify-end gap-2 overflow-hidden border border-white/[0.16] bg-panel px-5 py-5 transition hover:border-bone/60 sm:px-6"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={MONUMENT_OF_TRIUMPH_HUB.headerImageUrl}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
          <span
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(0deg,rgba(11,13,16,0.92)_8%,rgba(11,13,16,0.25)_65%,rgba(11,13,16,0.05))]"
          />
          <span className="relative flex gap-2">
            <span className={`${TAG} border-[#e8c860]/60 text-[#e8c860]`}>Now</span>
            <span className={`${TAG} border-white/30 text-[#c7cad0]`}>Update</span>
          </span>
          <span className="text-on-art relative font-display text-4xl font-semibold uppercase leading-none tracking-[0.05em] text-white sm:text-[40px]">
            {MONUMENT_OF_TRIUMPH_HUB.title}
          </span>
          <span className="text-on-art relative max-w-[520px] text-sm text-[#c7cad0]">
            Playlist armor sets, Monument ornaments and cosmetics, and the Immortal seal.
          </span>
          <MonumentSpotlightProgress armorGroups={armorGroups} rewardGroups={rewardGroups} seal={title ? summarizeSeal(title) : null} />
        </Link>
        <div className="grid gap-3 lg:grid-rows-[1fr_auto]">
          <Link
            href="/sets/bonuses"
            className="group relative flex min-h-[144px] flex-col justify-end gap-1 overflow-hidden border border-owned/50 bg-panel px-4 py-3.5 transition hover:border-owned"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={PAGE_HEADERS.armorSetsHeader}
              alt=""
              aria-hidden
              className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
            <span
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(0deg,rgba(11,13,16,0.92)_8%,rgba(11,13,16,0.25)_65%,rgba(11,13,16,0.05))]"
            />
            <span className="ui-label text-on-art relative text-[11px]! text-[#e8c860]!">Guide</span>
            <span className="text-on-art relative font-display text-[22px] font-semibold uppercase leading-tight tracking-[0.05em] text-white">
              Armor set bonuses
            </span>
            <span className="text-on-art relative text-[12.5px] text-[#c7cad0]">
              Every 2 and 4-piece bonus, searchable by effect
            </span>
          </Link>
          <HomeSearchLoot />
        </div>
      </div>
    </section>
  );
}
