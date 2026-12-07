"use client";

import type { ReactNode } from "react";
import { bungieIconUrl } from "@/lib/bungie-icon";
import type { RecapExotic, RecapRelease } from "@/lib/recap/page-data";
import type { RecapFavorite, RecapFireteamMate, RecapMoment, RecapResult } from "@/lib/recap/types";
import type { SealSummary } from "@/lib/triumphs/hub";
import { sealProgress } from "@/lib/triumphs/seal-progress";
import type { RecordInstance } from "@/types/triumph";

export const RECAP_GOLD = "#e3c15a";
const MONTH_LETTERS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const CLASS_NAMES: Record<number, string> = { 0: "Titan", 1: "Hunter", 2: "Warlock" };
const PLAY_STYLES = ["Early riser", "Daytime", "Prime time", "Night owl", "Weekend warrior"] as const;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

/** Activity mode icons (DestinyActivityModeDefinition) for the moment cards. */
const MODE_ICON = "/common/destiny2_content/icons/DestinyActivityModeDefinition_";
const MOMENT_ICONS: Record<string, string> = {
  raid: `${MODE_ICON}bfe80e3dafe6686a9dc42df0606bdc9b.png`,
  dungeon: `${MODE_ICON}f20ebb76bee675ca429e470cec58cc7b.png`,
  trials: `${MODE_ICON}e35792b49b249ca5dcdb1e7657ca42b6.png`,
  crucible: `${MODE_ICON}fb3e9149c43f7a2e8f8b66cbea7845fe.png`,
  gambit: `${MODE_ICON}96f7e9009d4f26e30cfd60564021925e.png`,
  ops: `${MODE_ICON}38e26baf417d26bb3548d97bf4872b54.png`,
  lostsector: `${MODE_ICON}7d11acd7d5a3daebc0a0c906452932d6.png`,
  explore: `${MODE_ICON}0aa1d7b0e0ac2c6820036b6b3dde3e5b.png`,
  social: `${MODE_ICON}f6de6d95f600f199c9a674c73cbefbcc.png`,
};
const FAVORITE_LABELS: Record<RecapFavorite["kind"], string> = {
  raid: "Favorite raid",
  dungeon: "Favorite dungeon",
  exoticmission: "Favorite exotic mission",
  crucible: "Favorite Crucible",
  ops: "Favorite Fireteam Ops",
  destination: "Favorite destination",
};

const fmt = (value: number) => value.toLocaleString("en-US");
const pct = (value: number) => `${Math.round(value * 100)}%`;

/** Destiny-style frame: thin border with bright corner ticks (top left, bottom right). */
const FRAME =
  "relative border bg-white/[0.025] before:pointer-events-none before:absolute before:-top-px before:-left-px before:size-2.5 before:border-t-2 before:border-l-2 before:content-[''] after:pointer-events-none after:absolute after:-right-px after:-bottom-px after:size-2.5 after:border-r-2 after:border-b-2 after:content-['']";
const FRAME_PLAIN = "border-white/[0.12] before:border-white/70 after:border-white/70";
const FRAME_GOLD = "border-[#e3c15a]/45 before:border-[#e3c15a] after:border-[#e3c15a]";

export function Frame({ children, gold = false, className = "" }: { children: ReactNode; gold?: boolean; className?: string }) {
  return <div className={`${FRAME} ${gold ? FRAME_GOLD : FRAME_PLAIN} ${className}`}>{children}</div>;
}

function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`font-display text-[10px] uppercase tracking-[0.18em] text-ash sm:text-xs ${className}`}>{children}</span>
  );
}

function Num({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`font-display font-semibold leading-[0.9] text-white ${className}`}>{children}</div>;
}

function Bar({ value, muted = false, className = "h-2" }: { value: number; muted?: boolean; className?: string }) {
  return (
    <div className={`bg-white/[0.08] ${className}`}>
      <span className="block h-full" style={{ width: `${Math.min(100, value * 100)}%`, background: muted ? "#8b9099" : RECAP_GOLD }} />
    </div>
  );
}

export function ChapterHeading({ index, title }: { index: number; title: string }) {
  return (
    <div className="mb-[18px] flex items-center gap-2.5 sm:mb-[26px] sm:gap-3.5">
      <span className="size-3 shrink-0 rotate-45 border-[1.5px]" style={{ borderColor: RECAP_GOLD }} />
      <span className="font-display text-xs tracking-[0.3em] sm:text-sm" style={{ color: RECAP_GOLD }}>
        {ROMAN[index]}
      </span>
      <h2 className="font-display text-2xl font-semibold uppercase tracking-[0.07em] whitespace-nowrap text-bone sm:text-[34px]">
        {title}
      </h2>
      <span className="h-px flex-1 bg-gradient-to-r from-white/25 to-transparent" />
    </div>
  );
}

// ---------------------------------------------------------------- I · Time in the Light

export function TimeChapter({ time }: { time: RecapResult["time"] }) {
  const hours = Math.round(time.seconds / 3600);
  const maxMonth = Math.max(...time.monthHours, 1);
  const maxHour = Math.max(...time.hourShare, 0.0001);
  const classes = Object.entries(time.classShare)
    .map(([classType, share]) => ({ name: CLASS_NAMES[Number(classType)] ?? "Guardian", share }))
    .sort((a, b) => b.share - a.share);
  const inPeak = (hour: number) => (hour - time.peakWindow[0] + 24) % 24 < 5;
  const pad = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

  return (
    <div className="grid items-stretch gap-2.5 lg:grid-cols-[1.05fr_1fr] lg:gap-7">
      <Frame className="p-[18px] lg:p-7">
        <Num className="text-[92px] lg:text-[140px]">
          {fmt(hours)}
          <span className="text-[30px] text-ash lg:text-[44px]"> hours</span>
        </Num>
        <p className="mt-2 text-[13px] text-ash lg:mt-3 lg:text-[15px]">
          That&apos;s {fmt(Math.round(hours / 24))} days without leaving the Tower.
        </p>
        <div className="mt-[18px] grid grid-cols-3 gap-2.5 lg:mt-[26px] lg:flex lg:gap-[34px]">
          {[
            [fmt(time.daysPlayed), "days played"],
            [fmt(time.longestStreak), "day streak"],
            [fmt(time.activities), "activities"],
          ].map(([value, label]) => (
            <div key={label}>
              <Num className="text-[28px] lg:text-[38px]">{value}</Num>
              <Label>{label}</Label>
            </div>
          ))}
        </div>
        <div className="mt-5 lg:mt-7">
          <Label>Time by class</Label>
          {classes.map((entry) => (
            <div key={entry.name} className="mt-2.5 grid grid-cols-[70px_1fr_40px] items-center gap-2.5 lg:mt-3 lg:grid-cols-[84px_1fr_48px] lg:gap-3.5">
              <span className="font-display text-[13px] uppercase tracking-[0.1em] lg:text-[15px]">{entry.name}</span>
              <Bar value={entry.share} />
              <Num className="text-right text-lg lg:text-[22px]">{pct(entry.share)}</Num>
            </div>
          ))}
        </div>
      </Frame>
      <div className="grid gap-2.5 lg:gap-3">
        <Frame className="p-4 lg:px-[22px] lg:pt-[22px] lg:pb-4">
          <div className="mb-3.5 flex justify-between lg:mb-4">
            <Label>Hours by month</Label>
            <Label className="!text-[#e3c15a]">
              {MONTH_NAMES[time.busiestMonth]} · {fmt(time.monthHours[time.busiestMonth])} h
            </Label>
          </div>
          <div className="flex items-end gap-[5px] lg:gap-[7px]">
            {time.monthHours.map((value, month) => {
              const top = month === time.busiestMonth;
              return (
                <div key={month} className="flex flex-1 flex-col items-center gap-1.5 lg:gap-2">
                  <div className="flex h-20 w-full items-end lg:h-[110px]">
                    <div
                      className="w-full"
                      style={{
                        height: `${Math.max(3, (value / maxMonth) * 100)}%`,
                        background: top ? RECAP_GOLD : "rgb(255 255 255 / 0.16)",
                        boxShadow: top ? "0 0 16px rgb(227 193 90 / 0.6)" : undefined,
                      }}
                    />
                  </div>
                  <span className={`font-display text-[10px] tracking-[0.05em] sm:text-[11px] ${top ? "text-bone" : "text-ash"}`}>
                    {MONTH_LETTERS[month]}
                  </span>
                </div>
              );
            })}
          </div>
        </Frame>
        <Frame gold className="p-4 lg:p-[22px]">
          <div className="flex justify-between">
            <Label>Your play style</Label>
            <Label>
              {pad(time.peakWindow[0])} – {pad(time.peakWindow[1])}
            </Label>
          </div>
          <Num className="mt-2 mb-3 text-4xl !text-[#e3c15a] lg:mt-2.5 lg:mb-3.5 lg:text-[44px]">{time.playStyle}</Num>
          <div className="flex h-11 items-end gap-0.5 lg:h-[54px] lg:gap-[3px]">
            {time.hourShare.map((share, hour) => (
              <span
                key={hour}
                className="flex-1"
                style={{
                  height: `${Math.max(4, (share / maxHour) * 100)}%`,
                  background: inPeak(hour) ? RECAP_GOLD : "rgb(255 255 255 / 0.2)",
                }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between">
            {["00", "06", "12", "18", "24"].map((tick) => (
              <Label key={tick} className="!text-[10px]">
                {tick}
              </Label>
            ))}
          </div>
          <div className="mt-3.5 flex flex-wrap gap-[5px] lg:mt-4 lg:flex-nowrap">
            {PLAY_STYLES.map((style) => (
              <span
                key={style}
                className="border px-1.5 py-1 font-display text-[10px] uppercase tracking-[0.12em] whitespace-nowrap"
                style={
                  style === time.playStyle
                    ? { borderColor: RECAP_GOLD, color: RECAP_GOLD }
                    : { borderColor: "rgb(255 255 255 / 0.14)", color: "#5d636c" }
                }
              >
                {style}
              </span>
            ))}
          </div>
        </Frame>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- II · Favorites

export function FavoritesChapter({
  favorites,
  hoursByKind,
}: {
  favorites: RecapFavorite[];
  hoursByKind: RecapResult["hoursByKind"];
}) {
  const most = hoursByKind[0]?.hours ?? 1;
  return (
    <>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 lg:gap-3">
      {favorites.map((favorite) => (
        <Frame key={favorite.kind} className="relative h-[170px] overflow-hidden lg:h-60">
          {favorite.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={bungieIconUrl(favorite.image)} alt="" className="absolute inset-0 size-full object-cover" />
          ) : null}
          <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(11_13_16/0.9)_0,rgb(11_13_16/0.45)_32%,transparent_62%)]" />
          <div className="absolute inset-x-3 bottom-3 lg:inset-x-5 lg:bottom-[18px]">
            <Label className="!text-[#e3c15a]">{FAVORITE_LABELS[favorite.kind]}</Label>
            <div className="mt-1 font-display text-base leading-[1.1] font-semibold tracking-[0.04em] text-white uppercase lg:mt-1.5 lg:text-2xl">
              {favorite.name}
            </div>
            <div className="mt-[3px] text-xs text-[#c7cad0] lg:mt-1 lg:text-sm">
              {fmt(favorite.value)} {favorite.unit}
            </div>
          </div>
        </Frame>
      ))}
    </div>
    {hoursByKind.length ? (
      <Frame className="mt-2 px-4 pt-4 pb-5 lg:mt-3 lg:px-[30px] lg:pt-6 lg:pb-7">
        <Label>Where your hours went</Label>
        {hoursByKind.map((entry) => (
          <div
            key={entry.label}
            className="mt-3.5 grid grid-cols-[112px_1fr_64px] items-center gap-3 lg:mt-5 lg:grid-cols-[220px_1fr_110px] lg:gap-5"
          >
            <span className="font-display text-xs tracking-[0.08em] uppercase lg:text-base">{entry.label}</span>
            <Bar value={entry.hours / most} className="h-2 lg:h-2.5" />
            <Num className="text-right text-2xl lg:text-[34px]">
              {fmt(entry.hours)}
              <span className="text-sm text-ash lg:text-lg"> h</span>
            </Num>
          </div>
        ))}
      </Frame>
    ) : null}
    </>
  );
}

// ---------------------------------------------------------------- III · Combat record

export function CombatChapter({ combat }: { combat: RecapResult["combat"] }) {
  const tiles = [
    [fmt(combat.kills), "Enemies defeated", "Mostly Taken. Sorry, Taken."],
    [fmt(combat.deaths), "Times you died", "Your Ghost revived you every time."],
    [fmt(combat.precisionKills), "Precision kills", "Right between the eyes."],
    [fmt(combat.revives), "Allies revived", "Nobody gets left behind."],
  ];
  const wide = [
    combat.mostKillsActivity
      ? [fmt(combat.mostKillsActivity.kills), "Most kills in one activity", combat.mostKillsActivity.name, combat.mostKillsActivity.date]
      : null,
    combat.biggestDay ? [fmt(combat.biggestDay.kills), "Biggest day", "Kills in a single day", combat.biggestDay.date] : null,
  ].filter((entry): entry is string[] => entry !== null);
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
      {tiles.map(([value, label, note]) => (
        <Frame key={label} className="px-3.5 py-4 lg:px-[22px] lg:pt-[26px] lg:pb-[22px]">
          <Num className="text-4xl lg:text-[58px]">{value}</Num>
          <div className="mt-2 font-display text-xs tracking-[0.1em] uppercase lg:mt-3 lg:text-[15px] lg:tracking-[0.12em]">{label}</div>
          <div className="mt-1 text-[11px] text-ash lg:mt-1.5 lg:text-[13px]">{note}</div>
        </Frame>
      ))}
      {wide.map(([value, label, note, date]) => (
        <Frame key={label} className="col-span-2 flex items-center gap-4 p-4 lg:gap-6 lg:px-6 lg:py-[22px]">
          <Num className="min-w-[86px] text-5xl lg:min-w-0 lg:text-7xl">{value}</Num>
          <div className="min-w-0">
            <div className="font-display text-sm tracking-[0.1em] uppercase lg:text-[17px] lg:tracking-[0.12em]">{label}</div>
            <div className="mt-[3px] text-xs text-ash lg:mt-1 lg:text-[13px]">{note}</div>
            <Label className="!text-[10px] sm:!text-[11px]">{date}</Label>
          </div>
        </Frame>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- IV · Moments of the year

function MomentCard({ moment }: { moment: RecapMoment }) {
  const gold = moment.tier === "gold";
  const color = gold ? RECAP_GOLD : "#e9e7e2";
  return (
    <Frame gold={gold} className="grid grid-cols-[44px_74px_1fr] items-center gap-3 p-3.5 lg:grid-cols-[56px_auto_1fr] lg:gap-[18px] lg:px-5 lg:py-[18px]">
      <span
        className="flex size-11 items-center justify-center border lg:size-14"
        style={{ borderColor: gold ? RECAP_GOLD : "rgb(255 255 255 / 0.25)", background: gold ? "rgb(227 193 90 / 0.12)" : "rgb(255 255 255 / 0.04)" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bungieIconUrl(MOMENT_ICONS[moment.icon] ?? MOMENT_ICONS.social)} alt="" className={`size-7 lg:size-9 ${gold ? "" : "opacity-85"}`} />
      </span>
      <Num className="text-[30px] whitespace-nowrap lg:text-[44px]" >
        <span style={{ color }}>{moment.stat}</span>
      </Num>
      <div className="min-w-0">
        <div className="font-display text-sm font-semibold tracking-[0.05em] uppercase lg:text-[17px] lg:tracking-[0.06em]" style={{ color }}>
          {moment.title}
        </div>
        <div className="mt-0.5 text-xs text-[#c7cad0] lg:text-[13px]">{moment.detail}</div>
        <Label className="!text-[10px] sm:!text-[11px]">{moment.date}</Label>
      </div>
    </Frame>
  );
}

export function MomentsChapter({ moments }: { moments: RecapMoment[] }) {
  return (
    <div className="grid gap-2 lg:grid-cols-2 lg:gap-3">
      {moments.map((moment) => (
        <MomentCard key={moment.id} moment={moment} />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- V · Seals of the year

export function SealsChapter({ seals, instances }: { seals: SealSummary[]; instances: Record<string, RecordInstance> }) {
  const rows = seals.map((seal) => {
    const progress = sealProgress(seal, instances);
    return { seal, progress: progress.base, complete: progress.tier !== "none" };
  });
  const completed = rows.filter((row) => row.complete).length;
  return (
    <Frame className="px-3 pt-[18px] pb-[18px] lg:px-[26px] lg:pt-[30px] lg:pb-[26px]">
      <div className="flex justify-center lg:justify-end">
        <Label className="!text-[#e3c15a]">
          {completed} completed · {rows.length - completed} in progress
        </Label>
      </div>
      <div className="mt-[18px] grid grid-cols-3 gap-x-2 gap-y-[18px] lg:mt-[26px] lg:grid-cols-6 lg:gap-3">
        {rows.map(({ seal, progress, complete }) => (
          <div key={seal.slug} className="flex flex-col items-center gap-[7px] text-center lg:gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bungieIconUrl(seal.iconPath)}
              alt=""
              className={`size-[76px] lg:size-[110px] ${complete ? "" : "opacity-50 grayscale-[0.7]"}`}
            />
            <span className="font-display text-xs tracking-[0.08em] uppercase lg:text-base lg:tracking-[0.12em]" style={{ color: complete ? RECAP_GOLD : "#c7cad0" }}>
              {seal.guardianTitle}
            </span>
            <div className="w-[84px] lg:w-[120px]">
              <Bar value={progress.total ? progress.completed / progress.total : 0} muted={!complete} className="h-1.5 lg:h-2" />
            </div>
            <Label className="!text-[10px] sm:!text-[11px]">{complete ? "Completed" : `${progress.completed} / ${progress.total}`}</Label>
          </div>
        ))}
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- VI · Collection

export function CollectionChapter({
  releases,
  exotics,
  owned,
}: {
  releases: (RecapRelease & { owned: number })[];
  exotics: RecapExotic[];
  owned: Set<string>;
}) {
  const total = releases.reduce((sum, release) => sum + release.groups.length, 0);
  const have = releases.reduce((sum, release) => sum + release.owned, 0);
  const ownedExotics = exotics.filter((exotic) => exotic.hashes.some((hash) => owned.has(hash))).length;
  return (
    <div className="grid items-stretch gap-2.5 lg:grid-cols-[1.1fr_1fr] lg:gap-3">
      <Frame className="p-[18px] lg:p-[26px]">
        <Label>This year&apos;s releases in your collection</Label>
        <Num className="mt-2.5 text-[54px] lg:mt-3 lg:text-7xl">
          {fmt(have)}
          <span className="text-[22px] text-ash lg:text-[30px]"> / {fmt(total)}</span>
        </Num>
        {releases.map((release) => (
          <div key={release.name} className="mt-3 lg:mt-3.5 lg:grid lg:grid-cols-[180px_1fr_96px] lg:items-center lg:gap-4">
            <div className="mb-1.5 flex items-baseline justify-between lg:contents">
              <span className="font-display text-[13px] tracking-[0.08em] uppercase lg:text-[15px] lg:tracking-[0.1em]">{release.name}</span>
              <Num className="text-base lg:order-last lg:text-right lg:text-xl">
                {fmt(release.owned)}
                <span className="text-xs text-ash lg:text-sm"> / {fmt(release.groups.length)}</span>
              </Num>
            </div>
            <Bar value={release.groups.length ? release.owned / release.groups.length : 0} />
          </div>
        ))}
      </Frame>
      <Frame className="p-[18px] lg:p-[26px]">
        <div className="flex justify-between">
          <Label>This year&apos;s exotics</Label>
          <Label>
            {ownedExotics} / {exotics.length}
          </Label>
        </div>
        <div className="mt-3.5 grid grid-cols-5 gap-1.5 lg:mt-[18px] lg:grid-cols-[repeat(5,58px)] lg:gap-2">
          {exotics.map((exotic) => {
            const has = exotic.hashes.some((hash) => owned.has(hash));
            return (
              <span
                key={exotic.hashes[0]}
                title={exotic.name}
                className="block aspect-square border"
                style={{ borderColor: has ? RECAP_GOLD : "rgb(255 255 255 / 0.18)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bungieIconUrl(exotic.iconPath)} alt={exotic.name} className={`block size-full ${has ? "" : "opacity-40"}`} />
              </span>
            );
          })}
        </div>
      </Frame>
    </div>
  );
}

// ---------------------------------------------------------------- VII · Fireteam

export function FireteamChapter({ fireteam, nameplates }: { fireteam: RecapFireteamMate[]; nameplates: Record<string, string> }) {
  const top = fireteam[0]?.activities ?? 1;
  return (
    <Frame className="px-3.5 py-1 lg:px-6 lg:py-2">
      {fireteam.map((mate, index) => {
        const plate = mate.emblemHash ? nameplates[mate.emblemHash] : undefined;
        return (
          <div
            key={mate.membershipId}
            className="grid grid-cols-[22px_1fr] items-center gap-3 border-white/[0.07] py-2.5 not-first:border-t lg:grid-cols-[44px_474px_1fr_150px] lg:gap-5"
          >
            <Num className="text-2xl lg:text-[34px]">
              <span style={{ color: index === 0 ? RECAP_GOLD : "#5d636c" }}>{index + 1}</span>
            </Num>
            <div className="min-w-0 lg:contents">
              <div
                className="relative h-[58px] bg-cover bg-left lg:h-[72px]"
                style={{ backgroundImage: plate ? `url(${bungieIconUrl(plate)})` : "linear-gradient(90deg,#2a2f3a,#14171c)" }}
              >
                <div className="absolute top-2.5 left-[66px] text-[15px] text-white [text-shadow:0_1px_2px_#000] lg:top-3.5 lg:left-[104px] lg:text-[19px]">
                  {mate.name}
                  {mate.code ? <span className="opacity-70">#{String(mate.code).padStart(4, "0")}</span> : null}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2.5 lg:contents">
                <Bar value={mate.activities / top} className="h-1.5 lg:h-2" />
                <span className="lg:text-right">
                  <Num className="inline text-lg lg:text-[30px]">{fmt(mate.activities)}</Num> <Label>activities</Label>
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </Frame>
  );
}
