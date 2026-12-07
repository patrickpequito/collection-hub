import type {
  PlayStyle,
  RecapActivity,
  RecapActivityInfo,
  RecapBase,
  RecapFavorite,
  RecapFireteamMate,
  RecapMoment,
  RecapReport,
  RecapResult,
} from "@/lib/recap/types";
import { RECAP_NEW_ACTIVITIES } from "@/lib/recap/years";

/**
 * Builds the recap from the server data and the carnage reports read so far. Pure: runs in the
 * browser, so days, months and hours follow the player's local time zone.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MOMENT_COUNT = 6;
/** A gap longer than this between activities ends a play session. */
const SESSION_GAP_SECONDS = 30 * 60;
/** Trials weekend reset: Friday 17:00 UTC. */
const TRIALS_RESET_OFFSET = Date.UTC(2026, 0, 2, 17) / 1000;
const WEEK = 7 * 24 * 3600;

const localDate = (t: number) => {
  const date = new Date(t * 1000);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const shortDate = (t: number) => {
  const date = new Date(t * 1000);
  return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
};
const utcShortDate = (day: string) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
}
const formatSession = (seconds: number) => `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
const nameList = (names: string[]) => {
  const unique = [...new Set(names)];
  return unique.length > 3 ? `${unique.slice(0, 3).join(" · ")} +${unique.length - 3}` : unique.join(" · ");
};
const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

export function computeRecap(base: RecapBase, reports: Record<string, RecapReport>): RecapResult {
  const info = (activity: RecapActivity): RecapActivityInfo | undefined => base.activityInfo[activity.h];
  const kind = (activity: RecapActivity) => info(activity)?.k ?? "other";
  const name = (activity: RecapActivity) => info(activity)?.n ?? base.modes[activity.m]?.n ?? "Activity";
  const of = (...kinds: string[]) => base.activities.filter((activity) => kinds.includes(kind(activity)));
  const activities = base.activities.filter((activity) => activity.tp > 0);

  // ---- Time in the Light
  let seconds = 0;
  const monthSeconds = new Array(12).fill(0);
  const hourSeconds = new Array(24).fill(0);
  const classSeconds: Record<number, number> = {};
  let weekendSeconds = 0;
  const dates = new Set<string>();
  for (const activity of activities) {
    seconds += activity.tp;
    const start = new Date(activity.t * 1000);
    monthSeconds[start.getMonth()] += activity.tp;
    dates.add(localDate(activity.t));
    const classType = base.characters[activity.c]?.classType ?? -1;
    classSeconds[classType] = (classSeconds[classType] ?? 0) + activity.tp;
    if (start.getDay() === 0 || start.getDay() === 6) weekendSeconds += activity.tp;
    // Spread the time over the hours it covered.
    let cursor = activity.t;
    let left = activity.tp;
    while (left > 0) {
      const hour = new Date(cursor * 1000).getHours();
      const toNextHour = 3600 - (cursor % 3600);
      const chunk = Math.min(left, toNextHour);
      hourSeconds[hour] += chunk;
      cursor += chunk;
      left -= chunk;
    }
  }
  const sortedDates = [...dates].sort();
  let longestStreak = 0;
  let streak = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    const previous = i > 0 ? Date.parse(sortedDates[i - 1]) : NaN;
    streak = Date.parse(sortedDates[i]) - previous === 86_400_000 ? streak + 1 : 1;
    longestStreak = Math.max(longestStreak, streak);
  }
  const hourShare = hourSeconds.map((value) => (seconds ? value / seconds : 0));
  let peakStart = 0;
  let peakValue = -1;
  for (let start = 0; start < 24; start++) {
    const sum = [0, 1, 2, 3, 4].reduce((total, offset) => total + hourSeconds[(start + offset) % 24], 0);
    if (sum > peakValue) {
      peakValue = sum;
      peakStart = start;
    }
  }
  const bucket = (from: number, to: number) => hourSeconds.slice(from, to).reduce((a, b) => a + b, 0);
  const styles: [PlayStyle, number][] = [
    ["Night owl", bucket(0, 5)],
    ["Early riser", bucket(5, 10)],
    ["Daytime", bucket(10, 17)],
    ["Prime time", bucket(17, 24)],
  ];
  const playStyle: PlayStyle =
    seconds && weekendSeconds / seconds > 0.55 ? "Weekend warrior" : styles.sort((a, b) => b[1] - a[1])[0][0];
  const classShare: Record<number, number> = {};
  for (const [classType, value] of Object.entries(classSeconds)) {
    if (Number(classType) >= 0) classShare[Number(classType)] = seconds ? value / seconds : 0;
  }

  // ---- Favorites
  const favorites: RecapFavorite[] = [];
  const top = (list: RecapActivity[], key: (a: RecapActivity) => string | undefined, weight: (a: RecapActivity) => number) => {
    const totals = new Map<string, { value: number; image?: string }>();
    for (const activity of list) {
      const id = key(activity);
      if (!id) continue;
      const entry = totals.get(id) ?? { value: 0 };
      entry.value += weight(activity);
      entry.image ??= info(activity)?.i;
      totals.set(id, entry);
    }
    const best = [...totals.entries()].sort((a, b) => b[1].value - a[1].value)[0];
    return best && best[1].value > 0 ? { name: best[0], ...best[1] } : null;
  };
  const completedOf = (...kinds: string[]) => of(...kinds).filter((activity) => activity.completed);
  const raid = top(completedOf("raid"), name, () => 1);
  if (raid) favorites.push({ kind: "raid", name: raid.name, value: raid.value, unit: plural(raid.value, "clear", "clears"), image: raid.image });
  const dungeon = top(completedOf("dungeon"), name, () => 1);
  if (dungeon) favorites.push({ kind: "dungeon", name: dungeon.name, value: dungeon.value, unit: plural(dungeon.value, "clear", "clears"), image: dungeon.image });
  const exotic = top(completedOf("exoticmission"), name, () => 1);
  if (exotic) favorites.push({ kind: "exoticmission", name: exotic.name, value: exotic.value, unit: plural(exotic.value, "clear", "clears"), image: exotic.image });
  const crucible = top(of("crucible"), (a) => base.modes[a.m]?.n.replace(/:\s*(Quickplay|Competitive|Matchmade)$/i, ""), () => 1);
  if (crucible) favorites.push({ kind: "crucible", name: crucible.name, value: crucible.value, unit: plural(crucible.value, "match", "matches"), image: crucible.image });
  const ops = top(of("ops"), name, () => 1);
  if (ops) favorites.push({ kind: "ops", name: ops.name, value: ops.value, unit: plural(ops.value, "run", "runs"), image: ops.image });
  const destination = top(of("patrol"), (a) => info(a)?.p, (a) => a.tp);
  if (destination) {
    const hours = Math.round(destination.value / 3600);
    favorites.push({ kind: "destination", name: destination.name, value: hours, unit: "h on patrol", image: destination.image });
  }

  // ---- Where the hours went (by kind of activity)
  const kindLabels: Record<string, string> = {
    patrol: "Patrol",
    raid: "Raids",
    dungeon: "Dungeons",
    crucible: "Crucible & Trials",
    trials: "Crucible & Trials",
    ironbanner: "Crucible & Trials",
    ops: "Fireteam Ops",
    exoticmission: "Exotic missions",
    gambit: "Gambit",
    lostsector: "Lost sectors",
    story: "Story missions",
  };
  const kindSeconds = new Map<string, number>();
  for (const activity of activities) {
    const label = kindLabels[kind(activity)];
    if (label) kindSeconds.set(label, (kindSeconds.get(label) ?? 0) + activity.tp);
  }
  const hoursByKind = [...kindSeconds.entries()]
    .map(([label, value]) => ({ label, hours: Math.round(value / 3600) }))
    .filter((entry) => entry.hours > 0)
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 6);

  // ---- Combat record
  let kills = 0;
  let deaths = 0;
  let precisionKills = 0;
  let revives = 0;
  let publicEvents = 0;
  let heroicEvents = 0;
  let biggestDay: RecapResult["combat"]["biggestDay"] = null;
  for (const [day, values] of Object.entries(base.days)) {
    kills += values.kills;
    deaths += values.deaths;
    precisionKills += values.precision;
    revives += values.revives;
    publicEvents += values.publicEvents;
    heroicEvents += values.heroicEvents;
    if (!biggestDay || values.kills > biggestDay.kills) biggestDay = { kills: values.kills, date: utcShortDate(day) };
  }
  const mostKills = [...base.activities].sort((a, b) => b.kills - a.kills)[0];
  const mostKillsActivity = mostKills?.kills ? { kills: mostKills.kills, name: name(mostKills), date: shortDate(mostKills.t) } : null;

  // ---- Moments of the year: rare (gold) first in priority order, then everyday (silver).
  const self = base.membershipId;
  const report = (activity: RecapActivity) => reports[activity.id];
  const flawless = (activity: RecapActivity) => {
    const r = report(activity);
    return Boolean(activity.completed && r?.startedFromBeginning && r.players.length > 0 && r.players.every((p) => p.deaths === 0));
  };
  const firstDate = (list: RecapActivity[]) => (list.length > 1 ? `First: ${shortDate(list[0].t)}` : shortDate(list[0].t));
  const gold: RecapMoment[] = [];
  const silver: RecapMoment[] = [];
  const add = (target: RecapMoment[], moment: Omit<RecapMoment, "tier">) =>
    target.push({ ...moment, tier: target === gold ? "gold" : "silver" });

  const flawlessRaids = completedOf("raid").filter(flawless);
  if (flawlessRaids.length) {
    add(gold, {
      id: "flawless-raids",
      icon: "raid",
      stat: `×${flawlessRaids.length}`,
      title: plural(flawlessRaids.length, "Flawless raid", "Flawless raids"),
      detail: nameList(flawlessRaids.map(name)),
      date: firstDate(flawlessRaids),
    });
  }
  const flawlessDungeons = completedOf("dungeon").filter(flawless);
  if (flawlessDungeons.length) {
    const solo = flawlessDungeons.filter((a) => report(a)?.players.length === 1);
    const allSolo = solo.length === flawlessDungeons.length;
    add(gold, {
      id: "flawless-dungeons",
      icon: "dungeon",
      stat: `×${flawlessDungeons.length}`,
      title: allSolo
        ? plural(solo.length, "Solo flawless dungeon", "Solo flawless dungeons")
        : plural(flawlessDungeons.length, "Flawless dungeon", "Flawless dungeons"),
      detail: allSolo || !solo.length ? nameList(flawlessDungeons.map(name)) : `${solo.length} of them solo · ${nameList(solo.map(name))}`,
      date: firstDate(flawlessDungeons),
    });
  }
  // Trials: seven wins in a row on one character within one weekend.
  let flawlessCards = 0;
  let firstCard: number | null = null;
  base.characters.forEach((_, index) => {
    let wins = 0;
    let week = -1;
    for (const match of of("trials").filter((a) => a.c === index)) {
      const matchWeek = Math.floor((match.t - TRIALS_RESET_OFFSET) / WEEK);
      if (matchWeek !== week) {
        week = matchWeek;
        wins = 0;
      }
      if (match.won) {
        wins += 1;
        if (wins === 7) {
          flawlessCards += 1;
          firstCard = firstCard === null ? match.t : Math.min(firstCard, match.t);
          wins = 0;
        }
      } else {
        wins = 0;
      }
    }
  });
  if (flawlessCards && firstCard !== null) {
    add(gold, {
      id: "flawless-trials",
      icon: "trials",
      stat: `×${flawlessCards}`,
      title: plural(flawlessCards, "Flawless Trials card", "Flawless Trials cards"),
      detail: plural(flawlessCards, "A trip to the Lighthouse", "Trips to the Lighthouse"),
      date: flawlessCards > 1 ? `First: ${shortDate(firstCard)}` : shortDate(firstCard),
    });
  }
  const masterLostSectors = completedOf("lostsector").filter(
    (a) =>
      a.playerCount === 1 &&
      a.deaths === 0 &&
      // Only activities named Master: the report's difficulty tier has no fixed scale.
      info(a)?.d === "Master",
  );
  if (masterLostSectors.length) {
    add(gold, {
      id: "solo-flawless-master-lost-sectors",
      icon: "lostsector",
      stat: `×${masterLostSectors.length}`,
      title: "Solo flawless Master lost sectors",
      detail: nameList(masterLostSectors.map(name)),
      date: firstDate(masterLostSectors),
    });
  }
  const lowmanRaids = completedOf("raid").filter((a) => {
    const size = report(a)?.players.length ?? 0;
    return size > 0 && size <= 3;
  });
  if (lowmanRaids.length) {
    add(gold, {
      id: "lowman-raids",
      icon: "raid",
      stat: `×${lowmanRaids.length}`,
      title: plural(lowmanRaids.length, "Low-man raid", "Low-man raids"),
      detail: nameList(lowmanRaids.map(name)),
      date: firstDate(lowmanRaids),
    });
  }
  const soloDungeons = completedOf("dungeon").filter((a) => report(a)?.players.length === 1 && !flawless(a));
  if (soloDungeons.length) {
    add(gold, {
      id: "solo-dungeons",
      icon: "dungeon",
      stat: `×${soloDungeons.length}`,
      title: plural(soloDungeons.length, "Solo dungeon", "Solo dungeons"),
      detail: nameList(soloDungeons.map(name)),
      date: firstDate(soloDungeons),
    });
  }
  const hardRaids = completedOf("raid").filter((a) => info(a)?.d === "Epic" || info(a)?.d === "Master");
  if (hardRaids.length) {
    const epic = hardRaids.some((a) => info(a)?.d === "Epic");
    const master = hardRaids.some((a) => info(a)?.d === "Master");
    const raids = plural(hardRaids.length, "raid", "raids");
    add(gold, {
      id: "epic-master-raids",
      icon: "raid",
      stat: `×${hardRaids.length}`,
      title: epic && master ? "Epic & Master raids" : epic ? `Epic ${raids}` : `Master ${raids}`,
      detail: nameList(hardRaids.map((a) => (info(a)?.d === "Epic" ? `${name(a)} (Epic)` : name(a)))),
      date: firstDate(hardRaids),
    });
  }
  const newActivities = RECAP_NEW_ACTIVITIES[base.year] ?? [];
  const firstNew = completedOf("raid", "dungeon").find((a) => newActivities.includes(name(a)));
  if (firstNew) {
    add(gold, { id: "first-clear", icon: kind(firstNew), stat: "1st", title: "First clear", detail: name(firstNew), date: shortDate(firstNew.t) });
  }

  const fullRuns = (list: RecapActivity[]) => list.filter((a) => a.dur > 0 && report(a)?.startedFromBeginning);
  const fastestRaid = fullRuns(completedOf("raid")).sort((a, b) => a.dur - b.dur)[0];
  const fastestDungeon = fullRuns(completedOf("dungeon")).sort((a, b) => a.dur - b.dur)[0];
  const fastest = fastestRaid ?? fastestDungeon;
  if (fastest) {
    add(silver, {
      id: "fastest-clear",
      icon: kind(fastest),
      stat: formatDuration(fastest.dur),
      title: fastestRaid ? "Fastest raid clear" : "Fastest dungeon clear",
      detail: name(fastest),
      date: shortDate(fastest.t),
    });
  }
  const bestMatch = of("crucible", "trials", "ironbanner", "gambit").sort((a, b) => b.kills - a.kills)[0];
  if (bestMatch?.kills) {
    const isGambit = kind(bestMatch) === "gambit";
    add(silver, {
      id: "best-match",
      icon: isGambit ? "gambit" : "crucible",
      stat: String(bestMatch.kills),
      title: isGambit ? "Best Gambit match" : "Best Crucible match",
      detail: `Kills · ${base.modes[bestMatch.m]?.n ?? "Crucible"} on ${name(bestMatch)}`,
      date: shortDate(bestMatch.t),
    });
  }
  const raidClears = completedOf("raid");
  if (raidClears.length) {
    add(silver, {
      id: "raid-clears",
      icon: "raid",
      stat: `×${raidClears.length}`,
      title: plural(raidClears.length, "Raid clear", "Raid clears"),
      detail: `First of the year: ${name(raidClears[0])}`,
      date: shortDate(raidClears[0].t),
    });
  }
  const opsRuns = completedOf("ops");
  if (opsRuns.length) {
    const quickest = opsRuns.filter((a) => a.dur > 0).sort((a, b) => a.dur - b.dur)[0];
    add(silver, {
      id: "ops",
      icon: "ops",
      stat: `×${opsRuns.length}`,
      title: "Fireteam Ops",
      detail: quickest ? `Fastest: ${name(quickest)} · ${formatDuration(quickest.dur)}` : "Completed",
      date: "All year",
    });
  }
  if (publicEvents) {
    add(silver, {
      id: "public-events",
      icon: "explore",
      stat: `×${publicEvents}`,
      title: "Public events",
      detail: heroicEvents ? `${heroicEvents} of them heroic` : "Completed",
      date: "All year",
    });
  }
  const lostSectors = completedOf("lostsector");
  if (lostSectors.length) {
    const masters = lostSectors.filter((a) => info(a)?.d === "Master").length;
    const quickest = lostSectors.filter((a) => a.dur > 0).sort((a, b) => a.dur - b.dur)[0];
    add(silver, {
      id: "lost-sectors",
      icon: "lostsector",
      stat: `×${lostSectors.length}`,
      title: plural(lostSectors.length, "Lost sector", "Lost sectors"),
      detail: masters ? `All difficulties · ${masters} on Master` : quickest ? `Fastest: ${name(quickest)} · ${formatDuration(quickest.dur)}` : "All difficulties",
      date: "All year",
    });
  }
  let longestSession = { seconds: 0, start: 0 };
  let sessionStart = 0;
  let sessionEnd = 0;
  for (const activity of activities) {
    if (!sessionStart || activity.t > sessionEnd + SESSION_GAP_SECONDS) sessionStart = activity.t;
    sessionEnd = Math.max(sessionEnd, activity.t + activity.tp);
    if (sessionEnd - sessionStart > longestSession.seconds) longestSession = { seconds: sessionEnd - sessionStart, start: sessionStart };
  }
  if (longestSession.seconds >= 3600) {
    add(silver, {
      id: "longest-session",
      icon: "social",
      stat: formatSession(longestSession.seconds),
      title: "Longest session",
      detail: "Without a break",
      date: shortDate(longestSession.start),
    });
  }
  const places = new Set(of("patrol").map((a) => info(a)?.p).filter(Boolean));
  if (places.size) {
    add(silver, {
      id: "destinations",
      icon: "explore",
      stat: `×${places.size}`,
      title: plural(places.size, "Destination visited", "Destinations visited"),
      detail: destination ? `Most time on ${destination.name}` : "On patrol",
      date: "All year",
    });
  }
  const perDay = new Map<string, number>();
  for (const activity of activities) perDay.set(localDate(activity.t), (perDay.get(localDate(activity.t)) ?? 0) + 1);
  const busiest = [...perDay.entries()].sort((a, b) => b[1] - a[1])[0];
  if (busiest) {
    add(silver, {
      id: "busiest-day",
      icon: "social",
      stat: String(busiest[1]),
      title: "Busiest day",
      detail: plural(busiest[1], "Activity in one day", "Activities in one day"),
      date: utcShortDate(busiest[0]),
    });
  }
  const moments = [...gold, ...silver].slice(0, MOMENT_COUNT);

  // ---- Fireteam: players in your own fireteam (same fireteam id) in the reports read.
  const mates = new Map<string, RecapFireteamMate>();
  for (const r of Object.values(reports)) {
    const me = r.players.find((p) => p.membershipId === self);
    if (!me || me.fireteamId === undefined) continue;
    for (const player of r.players) {
      if (player.membershipId === self || player.fireteamId !== me.fireteamId) continue;
      const mate = mates.get(player.membershipId) ?? { membershipId: player.membershipId, name: player.name, activities: 0 };
      mate.activities += 1;
      mate.name = player.name;
      if (player.code) mate.code = player.code;
      if (player.emblemHash) mate.emblemHash = player.emblemHash;
      mates.set(player.membershipId, mate);
    }
  }
  const fireteam = [...mates.values()].sort((a, b) => b.activities - a.activities).slice(0, 5);

  return {
    year: base.year,
    time: {
      seconds,
      activities: activities.length,
      daysPlayed: dates.size,
      longestStreak,
      monthHours: monthSeconds.map((value) => Math.round(value / 3600)),
      busiestMonth: monthSeconds.indexOf(Math.max(...monthSeconds)),
      classShare,
      playStyle,
      hourShare,
      peakWindow: [peakStart, (peakStart + 5) % 24],
    },
    favorites,
    hoursByKind,
    combat: { kills, deaths, precisionKills, revives, biggestDay, mostKillsActivity },
    moments,
    fireteam,
  };
}
