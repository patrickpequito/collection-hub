import { NextResponse, type NextRequest } from "next/server";
import { loadEmblemNameplates } from "@/lib/recap/load";
import { getFreshSession } from "@/lib/session-access";

/** Emblem nameplate art (secondaryIcon) for up to 10 emblem hashes. */
export async function GET(request: NextRequest) {
  const session = await getFreshSession();
  if (!session) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const hashes = (request.nextUrl.searchParams.get("h") ?? "")
    .split(",")
    .map(Number)
    .filter((hash) => Number.isInteger(hash) && hash > 0)
    .slice(0, 10);
  // Manifest art never changes for a hash: the browser may keep it for a day.
  return NextResponse.json(await loadEmblemNameplates(session, hashes), {
    headers: { "Cache-Control": "private, max-age=86400" },
  });
}
