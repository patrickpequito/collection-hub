import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import { loadShareFonts } from "@/lib/share/assets";
import { destinyLogo, recapHeroArt, type HeroSpec } from "@/lib/recap/share-art";
import { postSet, postSingle, storySet, storySingle } from "@/lib/recap/share-images";
import { SHARE_FORMATS, SHARE_SET_PAGES, type ShareFormat, type SharePayload } from "@/lib/recap/share-payload";
import { getFreshSession } from "@/lib/session-access";

// Hero crops per layout (from the approved sketches): story single / cover, post single / cover.
const HERO: Record<ShareFormat, { single: HeroSpec; cover: HeroSpec }> = {
  story: {
    single: { width: 1080, height: 540, top: 580 },
    cover: { width: 1080, height: 900, top: 330, logo: { cx: 540, cy: 262, width: 250 } },
  },
  post: {
    single: { width: 1080, height: 400, top: 650 },
    cover: { width: 1080, height: 620, top: 420, logo: { cx: 540, cy: 186, width: 190 } },
  },
};

/**
 * One recap share image as JPEG. The page posts the player's recap (built in the browser) and
 * picks the format (story 9:16 or post 4:5), the variant (single image or set of four) and the
 * page of the set.
 */
export async function POST(request: NextRequest) {
  const session = await getFreshSession();
  if (!session) return new Response("Not signed in", { status: 401 });
  const params = request.nextUrl.searchParams;
  const format = params.get("format") as ShareFormat;
  const variant = params.get("variant");
  const page = Number(params.get("page") ?? 0);
  if (!(format in SHARE_FORMATS) || (variant !== "single" && variant !== "set") || !(page >= 0 && page < SHARE_SET_PAGES)) {
    return new Response("Bad request", { status: 400 });
  }
  const payload = (await request.json().catch(() => null)) as SharePayload | null;
  if (!payload?.time || !payload.player || !Array.isArray(payload.moments)) return new Response("Bad payload", { status: 400 });

  const needsHero = variant === "single" || page === 0;
  const [hero, logo, fonts] = await Promise.all([
    needsHero ? recapHeroArt(variant === "single" ? HERO[format].single : HERO[format].cover) : Promise.resolve(""),
    destinyLogo(300),
    loadShareFonts(),
  ]);
  const art = { hero, logo };
  const element =
    format === "story"
      ? variant === "single"
        ? storySingle(payload, art)
        : storySet(payload, art, page)
      : variant === "single"
        ? postSingle(payload, art)
        : postSet(payload, art, page);
  const { width, height } = SHARE_FORMATS[format];
  const png = new ImageResponse(element, { width, height, fonts });
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 92 }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" },
  });
}
