import { NextResponse } from "next/server";

/** When CRON_SECRET is set, require Bearer or ?secret=. If it is not configured, the job still runs, like the existing crons. */
export function unauthorizedCron(request: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return null;
  const header = request.headers.get("authorization");
  const query = new URL(request.url).searchParams.get("secret");
  if (header !== `Bearer ${secret}` && query !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
