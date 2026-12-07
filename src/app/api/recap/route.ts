import { NextResponse, type NextRequest } from "next/server";
import { loadRecapBase } from "@/lib/recap/load";
import { RECAP_YEARS } from "@/lib/recap/years";
import { getFreshSession } from "@/lib/session-access";

const NO_STORE = { "Cache-Control": "private, no-store" };

// Reading a whole year of history can take a while for very active players.
export const maxDuration = 60;

/** Signed-in player's activity history and daily totals for one recap year. */
export async function GET(request: NextRequest) {
  const year = Number(request.nextUrl.searchParams.get("year"));
  if (!RECAP_YEARS.includes(year)) return NextResponse.json({ error: "Unknown year" }, { status: 400, headers: NO_STORE });
  const session = await getFreshSession();
  if (!session) return NextResponse.json({ error: "Not signed in" }, { status: 401, headers: NO_STORE });
  try {
    const base = await loadRecapBase(session, year);
    if (!base) return NextResponse.json({ error: "No Destiny account" }, { status: 404, headers: NO_STORE });
    return NextResponse.json(base, { headers: NO_STORE });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load" },
      { status: 502, headers: NO_STORE },
    );
  }
}
