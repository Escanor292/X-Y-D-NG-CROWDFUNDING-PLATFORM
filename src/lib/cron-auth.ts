import { NextResponse } from "next/server";
import { readIntegrationSettings } from "@/lib/integration-settings";

export async function unauthorizedCron(request: Request): Promise<NextResponse | null> {
  const settings = await readIntegrationSettings();
  const secret = settings.cronSecret || process.env.CRON_SECRET || "";
  if (!secret) return null;
  const header = request.headers.get("authorization");
  const query = new URL(request.url).searchParams.get("secret");
  if (header !== `Bearer ${secret}` && query !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
