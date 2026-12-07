/**
 * Builds data/recap-activities.json for the Yearly Recap: every activity hash with its base
 * name, kind (raid, dungeon, lost sector…), difficulty, destination and PGCR art, plus the
 * activity mode names (Crucible playlists and the like) and the emblem nameplates used by
 * the fireteam list.
 *
 * Usage: node scripts/generate-recap-activities.mjs
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  try {
    const raw = readFileSync(resolve(root, ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // optional
  }
}

loadEnv();

const API_KEY = process.env.BUNGIE_API_KEY;
if (!API_KEY) {
  console.error("Missing BUNGIE_API_KEY in .env.local");
  process.exit(1);
}

async function fetchJson(path) {
  const url = `https://www.bungie.net${path}`;
  const res = await fetch(url, { headers: { "X-API-Key": API_KEY } });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json();
}

/** Activity type name (DestinyActivityTypeDefinition) → recap kind. */
const KIND_BY_TYPE = [
  [/^raid$/i, "raid"],
  [/^dungeon$/i, "dungeon"],
  // Lost sectors are played from the Solo Ops portal since The Edge of Fate.
  [/lost sector|^solo ops$/i, "lostsector"],
  [/^exotic mission$/i, "exoticmission"],
  [/^trials|^osiris/i, "trials"],
  [/^iron banner/i, "ironbanner"],
  [/^gambit/i, "gambit"],
  [/crucible|^control|^clash|^rumble|^elimination|^survival|supremacy|^showdown|^momentum|^mayhem|^countdown|^breakthrough|^lockdown|^doubles|^classic mix|^labs|^private match/i, "crucible"],
  [/strike|nightfall|vanguard op|onslaught/i, "ops"],
  [/^explore|lawless frontier/i, "patrol"],
  [/^story|^mission/i, "story"],
];

/** Mode type fallbacks when the activity type name is blank. */
const KIND_BY_MODE = { 4: "raid", 82: "dungeon", 87: "lostsector", 84: "trials", 19: "ironbanner", 63: "gambit", 5: "crucible", 6: "patrol", 3: "ops", 18: "ops", 46: "ops", 2: "story" };

const DIFFICULTY = /\b(Master|Epic|Expert|Legend|Grandmaster|Contest|Hero|Legendary|Ultimatum)\b/i;

function baseName(name) {
  return name
    .replace(/\s*\((Epic|Expert|Master|Legend|Legendary)\)/gi, "")
    .replace(/:\s*(Standard|Normal|Master|Legend|Contest|Customize|Matchmade|Expert|Epic|Hero|Legendary|Ultimatum|Grandmaster)$/i, "")
    .trim();
}

async function main() {
  const paths = (await fetchJson("/Platform/Destiny2/Manifest/")).Response.jsonWorldComponentContentPaths.en;
  const [activities, types, modes, destinations, places] = await Promise.all([
    fetchJson(paths.DestinyActivityDefinition),
    fetchJson(paths.DestinyActivityTypeDefinition),
    fetchJson(paths.DestinyActivityModeDefinition),
    fetchJson(paths.DestinyDestinationDefinition),
    fetchJson(paths.DestinyPlaceDefinition),
  ]);

  const out = {};
  const kinds = {};
  for (const activity of Object.values(activities)) {
    const fullName = activity.displayProperties?.name?.trim() ?? "";
    if (!fullName) continue;
    const typeName = types[activity.activityTypeHash]?.displayProperties?.name ?? "";
    const modeTypes = [activity.directActivityModeType, ...(activity.activityModeTypes ?? [])].filter((m) => m != null);
    let kind = KIND_BY_TYPE.find(([pattern]) => pattern.test(typeName))?.[1];
    if (!kind) kind = modeTypes.map((m) => KIND_BY_MODE[m]).find(Boolean) ?? "other";
    const selection = activity.selectionScreenDisplayProperties?.name ?? "";
    const difficulty = (fullName.match(DIFFICULTY) ?? selection.match(DIFFICULTY))?.[1] ?? null;
    const destination =
      destinations[activity.destinationHash]?.displayProperties?.name ||
      places[activity.placeHash]?.displayProperties?.name ||
      "";
    const image = activity.pgcrImage && !/placeholder/.test(activity.pgcrImage) ? activity.pgcrImage : null;
    out[activity.hash] = {
      n: baseName(fullName),
      k: kind,
      ...(difficulty ? { d: difficulty[0].toUpperCase() + difficulty.slice(1).toLowerCase() } : {}),
      ...(destination ? { p: destination } : {}),
      ...(image ? { i: image } : {}),
    };
    kinds[kind] = (kinds[kind] ?? 0) + 1;
  }

  const modeNames = {};
  for (const mode of Object.values(modes)) {
    const name = mode.displayProperties?.name;
    if (name && mode.modeType != null && !modeNames[mode.modeType]) {
      modeNames[mode.modeType] = { n: name, ...(mode.displayProperties?.icon ? { i: mode.displayProperties.icon } : {}) };
    }
  }

  const file = resolve(root, "data/recap-activities.json");
  writeFileSync(file, `${JSON.stringify({ generatedAt: new Date().toISOString(), activities: out, modes: modeNames })}\n`);
  console.log(`Wrote ${Object.keys(out).length} activities (${JSON.stringify(kinds)}) and ${Object.keys(modeNames).length} modes → data/recap-activities.json`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
