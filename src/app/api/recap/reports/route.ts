import { NextResponse, type NextRequest } from "next/server";
import { loadRecapReports } from "@/lib/recap/load";
import { RECAP_REPORT_BATCH } from "@/lib/recap/years";
import { getFreshSession } from "@/lib/session-access";

const NO_STORE = { "Cache-Control": "private, no-store" };
export const maxDuration = 60;

/** Trimmed carnage reports for a batch of activity instance ids. */
export async function POST(request: NextRequest) {
  const session = await getFreshSession();
  if (!session) return NextResponse.json({ error: "Not signed in" }, { status: 401, headers: NO_STORE });
  const body = (await request.json().catch(() => null)) as { ids?: unknown } | null;
  const ids = Array.isArray(body?.ids) ? body.ids.filter((id): id is string => typeof id === "string" && /^\d{1,20}$/.test(id)) : [];
  if (ids.length === 0 || ids.length > RECAP_REPORT_BATCH) {
    return NextResponse.json({ error: "Bad batch" }, { status: 400, headers: NO_STORE });
  }
  return NextResponse.json({ reports: await loadRecapReports(session, ids) }, { headers: NO_STORE });
}
