import path from "node:path";
import sharp from "sharp";

/**
 * Hero art for the recap share images: a crop of the Traveler key art, with the Destiny logo
 * blended in "overlay" mode on the sphere where the layout asks for it. next/og cannot blend,
 * so the logo is baked into the crop with sharp. Crops follow the approved sketches: the art is
 * scaled to 2160 px wide and shifted 540 px left, `top` px up.
 */

const root = process.cwd();
const HERO = path.join(root, "public/images/headers/recap-2026-header.webp");
const LOGO = path.join(root, "public/images/share/destiny-white.png");
const ART_WIDTH = 2160;
const SHIFT_LEFT = 540;
const VOID = { r: 11, g: 13, b: 16, alpha: 1 };

export type HeroSpec = {
  width: number;
  height: number;
  /** How far the scaled art is moved up (sketch `top: -N px`). */
  top: number;
  /** Destiny logo in overlay: centre and width on the crop. */
  logo?: { cx: number; cy: number; width: number };
};

const cache = new Map<string, Promise<string>>();

async function logoBuffer(width: number) {
  const { data, info } = await sharp(LOGO).resize({ width }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // Sketch: opacity .85 on the blended logo.
  for (let index = 3; index < data.length; index += 4) data[index] = Math.round(data[index] * 0.85);
  return { buffer: await sharp(data, { raw: info }).png().toBuffer(), height: info.height };
}

async function render(spec: HeroSpec): Promise<string> {
  const scaled = await sharp(HERO).resize({ width: ART_WIDTH }).toBuffer({ resolveWithObject: true });
  const available = scaled.info.height - spec.top;
  const height = Math.min(spec.height, available);
  let crop = sharp(scaled.data).extract({ left: SHIFT_LEFT, top: spec.top, width: spec.width, height });
  if (height < spec.height) crop = sharp(await crop.toBuffer()).extend({ bottom: spec.height - height, background: VOID });
  let image = await crop.toBuffer();
  if (spec.logo) {
    const logo = await logoBuffer(spec.logo.width);
    image = await sharp(image)
      .composite([
        {
          input: logo.buffer,
          left: Math.round(spec.logo.cx - spec.logo.width / 2),
          top: Math.round(spec.logo.cy - logo.height / 2),
          blend: "overlay",
        },
      ])
      .toBuffer();
  }
  const jpeg = await sharp(image).jpeg({ quality: 88 }).toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

/** Data URI of the hero crop (cached per spec for the life of the server). */
export function recapHeroArt(spec: HeroSpec): Promise<string> {
  const key = JSON.stringify(spec);
  let promise = cache.get(key);
  if (!promise) {
    promise = render(spec);
    cache.set(key, promise);
    promise.catch(() => cache.delete(key));
  }
  return promise;
}

/** The white Destiny logo as a PNG data URI (next to "2026" on the single images). */
export async function destinyLogo(width: number): Promise<string> {
  const buffer = await sharp(LOGO).resize({ width }).png().toBuffer();
  return `data:image/png;base64,${buffer.toString("base64")}`;
}
