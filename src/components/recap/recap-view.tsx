"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "@/components/app-link";
import {
  ChapterHeading,
  CollectionChapter,
  CombatChapter,
  FavoritesChapter,
  FireteamChapter,
  Frame,
  MomentsChapter,
  RECAP_GOLD,
  SealsChapter,
  TimeChapter,
} from "@/components/recap/recap-chapters";
import { useProfileInventory, useProfileRecordInstances } from "@/components/profile-progress-provider";
import { markOAuthPending } from "@/lib/app-navigation-stack";
import { bungieIconUrl } from "@/lib/bungie-icon";
import { countOwnedGroups } from "@/lib/expansions/expansion-progress";
import type { RecapPageData } from "@/lib/recap/page-data";
import { buildSharePayload } from "@/lib/recap/share-payload";
import { useRecap } from "@/lib/recap/use-recap";
import { RecapSharePanel } from "@/components/recap/recap-share-panel";

const HERO_IMAGE = "/images/headers/recap-2026-header.webp";

function ShareButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2.5 px-[18px] font-display text-sm tracking-[0.16em] whitespace-nowrap text-void uppercase transition hover:brightness-110 ${className}`}
      style={{ background: RECAP_GOLD }}
    >
      Share your recap →
    </button>
  );
}

function Hero({ year, children }: { year: number; children?: ReactNode }) {
  return (
    <section className="relative h-[720px] overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={HERO_IMAGE}
        alt=""
        aria-hidden
        className="absolute top-[-95px] left-1/2 w-[1100px] max-w-none -translate-x-1/2 lg:top-[-50px] lg:left-[calc(50%-420px)] lg:w-[1460px] lg:translate-x-0"
      />
      <div className="absolute inset-x-0 bottom-0 h-[470px] bg-[linear-gradient(0deg,#0b0d10_45%,rgb(11_13_16/0.6)_75%,transparent)] lg:hidden" />
      <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,#0b0d10_0,#0b0d10_18%,rgb(11_13_16/0.75)_34%,rgb(11_13_16/0.1)_60%,transparent_100%)] lg:block" />
      <div className="absolute inset-x-0 bottom-0 hidden h-[280px] bg-gradient-to-t from-void to-transparent lg:block" />
      <div className="absolute inset-x-0 bottom-[30px] mx-auto max-w-5xl px-4 sm:px-6 lg:top-[120px] lg:bottom-auto">
        <div className="flex items-center gap-2 lg:gap-3">
          <span className="size-2 rotate-45 lg:size-2.5" style={{ background: RECAP_GOLD }} />
          <span className="font-display text-[10px] tracking-[0.24em] uppercase lg:text-xs lg:tracking-[0.3em]" style={{ color: RECAP_GOLD }}>
            Celebrating Destiny · Year in review
          </span>
        </div>
        <h1
          className="mt-2.5 font-display text-[118px] leading-[0.9] font-semibold lg:mt-4 lg:text-[220px]"
          style={{ background: `linear-gradient(180deg,#fff 35%,${RECAP_GOLD} 100%)`, WebkitBackgroundClip: "text", color: "transparent" }}
        >
          {year}
        </h1>
        <p className="mt-2 font-display text-[22px] leading-tight tracking-[0.07em] uppercase lg:mt-3.5 lg:text-[34px] lg:tracking-[0.08em]">
          Eyes up, Guardian.
          <br />
          <span className="text-[#aab0b8]">This was your year.</span>
        </p>
        {children}
      </div>
    </section>
  );
}

function Nameplate({ name, emblemPath, title }: { name: string; emblemPath: string | null; title: string | null }) {
  const [bungieName, code] = name.split("#");
  return (
    <div
      className="relative h-[72px] w-full max-w-[474px] border border-white/25 bg-cover bg-center lg:h-24"
      style={{ backgroundImage: emblemPath ? `url(${bungieIconUrl(emblemPath)})` : "linear-gradient(90deg,#2a2f3a,#14171c)" }}
    >
      <div className="absolute top-3.5 left-[74px] lg:top-5 lg:left-24">
        <div className="text-lg text-white [text-shadow:0_1px_3px_#000] lg:text-[22px]">
          {bungieName}
          {code ? <span className="opacity-70">#{code}</span> : null}
        </div>
        {title ? (
          <div className="mt-[3px] font-display text-[11px] tracking-[0.16em] uppercase [text-shadow:0_1px_3px_#000] lg:mt-1 lg:text-[13px]" style={{ color: RECAP_GOLD }}>
            {title}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Section({ index, title, children }: { index: number; title: string; children: ReactNode }) {
  return (
    <section className={index === 0 ? "pt-9 lg:pt-[30px]" : "pt-14 lg:pt-[84px]"}>
      <ChapterHeading index={index} title={title} />
      {children}
    </section>
  );
}

/** The signed-in player's year: hero, then seven chapters, then the share call to action. */
export function RecapView({ year, data, oauthConfigured }: { year: number; data: RecapPageData; oauthConfigured: boolean }) {
  const { status, progress, result, nameplates, player, error } = useRecap(year);
  const { ownedItemHashes } = useProfileInventory();
  const instances = useProfileRecordInstances();
  const releases = useMemo(
    () => data.releases.map((release) => ({ ...release, owned: countOwnedGroups(release.groups, ownedItemHashes) })),
    [data.releases, ownedItemHashes],
  );
  const [sharing, setSharing] = useState(false);
  const payload = useMemo(
    () =>
      sharing && result && player
        ? buildSharePayload({
            result,
            player: { displayName: player.displayName, guardianRank: player.guardianRank },
            seals: data.seals,
            instances,
            releases,
            exotics: data.exotics,
            owned: ownedItemHashes,
          })
        : null,
    [sharing, result, player, data.seals, data.exotics, instances, releases, ownedItemHashes],
  );
  const openShare = () => setSharing(true);

  const panel = (children: ReactNode) => (
    <div className="mx-auto max-w-5xl px-4 pt-9 sm:px-6">
      <Frame className="p-6 text-center lg:p-10">{children}</Frame>
    </div>
  );

  let body: ReactNode;
  if (status === "signed-out") {
    body = panel(
      <>
        <p className="font-display text-2xl tracking-[0.06em] uppercase">Sign in to see your {year}</p>
        <p className="mt-2 text-sm text-ash">Your recap is built from your own activity history.</p>
        {oauthConfigured ? (
          <a
            href={`/api/auth/bungie?returnTo=${encodeURIComponent(`/recap/${year}`)}`}
            onClick={() => markOAuthPending()}
            className="mt-6 inline-flex min-h-[44px] items-center border px-5 font-display text-sm tracking-[0.14em] uppercase transition hover:bg-[#e3c15a] hover:text-void"
            style={{ borderColor: RECAP_GOLD, color: RECAP_GOLD }}
          >
            Sign in with Bungie
          </a>
        ) : null}
      </>,
    );
  } else if (status === "error") {
    body = panel(
      <>
        <p className="font-display text-2xl tracking-[0.06em] uppercase">Your recap couldn&apos;t load</p>
        <p className="mt-2 text-sm text-ash">{error ?? "Bungie didn't answer."}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex min-h-[44px] items-center border border-white/35 px-5 font-display text-sm tracking-[0.14em] uppercase"
        >
          Try again
        </button>
      </>,
    );
  } else if (status !== "ready" || !result) {
    const share = progress.total ? progress.done / progress.total : 0;
    body = panel(
      <>
        <p className="font-display text-2xl tracking-[0.06em] uppercase">Preparing your recap…</p>
        <p className="mt-2 text-sm text-ash">
          {status === "reports"
            ? `Reading your activity reports · ${progress.done.toLocaleString("en-US")} / ${progress.total.toLocaleString("en-US")}`
            : "Reading your year of activity history"}
        </p>
        <div className="mx-auto mt-6 h-2 max-w-md bg-white/[0.08]">
          <span
            className={`block h-full transition-[width] ${status === "reports" ? "" : "animate-pulse"}`}
            style={{ width: status === "reports" ? `${Math.max(4, share * 100)}%` : "100%", background: status === "reports" ? RECAP_GOLD : "rgb(255 255 255 / 0.12)" }}
          />
        </div>
      </>,
    );
  } else {
    body = (
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <Section index={0} title="Time in the Light">
          <TimeChapter time={result.time} />
        </Section>
        {result.favorites.length ? (
          <Section index={1} title="Your favorites">
            <FavoritesChapter favorites={result.favorites} hoursByKind={result.hoursByKind} />
          </Section>
        ) : null}
        <Section index={2} title="Combat record">
          <CombatChapter combat={result.combat} />
        </Section>
        {result.moments.length ? (
          <Section index={3} title="Moments of the year">
            <MomentsChapter moments={result.moments} />
          </Section>
        ) : null}
        {data.seals.length ? (
          <Section index={4} title="Seals of the year">
            <SealsChapter seals={data.seals} instances={instances} />
          </Section>
        ) : null}
        <Section index={5} title="Your collection">
          <CollectionChapter releases={releases} exotics={data.exotics} owned={ownedItemHashes} />
        </Section>
        {result.fireteam.length ? (
          <Section index={6} title="Your fireteam">
            <FireteamChapter fireteam={result.fireteam} nameplates={nameplates} />
          </Section>
        ) : null}
        <section className="pt-[70px] text-center lg:pt-[110px]">
          <div className="flex justify-center">
            <span className="size-3 rotate-45 border-[1.5px] lg:size-3.5" style={{ borderColor: RECAP_GOLD }} />
          </div>
          <p className="mt-[18px] font-display text-[28px] leading-tight tracking-[0.07em] uppercase lg:mt-[22px] lg:text-[44px] lg:tracking-[0.08em]">
            See you starside,
            <br className="lg:hidden" /> Guardian.
          </p>
          <div className="mt-[22px] grid gap-2.5 lg:mt-7 lg:flex lg:justify-center lg:gap-3">
            <ShareButton onClick={openShare} />
            <Link
              href="/profile"
              className="inline-flex min-h-[44px] items-center justify-center border border-white/35 px-[18px] font-display text-sm tracking-[0.16em] uppercase"
            >
              Back to profile
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="pb-[70px] lg:pb-[110px]">
      <Hero year={year}>
        {player ? (
          <div className="mt-[22px] flex flex-col items-stretch gap-6 lg:mt-[38px] lg:items-start lg:gap-7">
            <Nameplate name={player.displayName} emblemPath={player.emblemPath} title={player.title} />
            {status === "ready" ? <ShareButton onClick={openShare} className="lg:self-start" /> : null}
          </div>
        ) : null}
      </Hero>
      {body}
      {payload ? <RecapSharePanel year={year} payload={payload} onClose={() => setSharing(false)} /> : null}
    </div>
  );
}
