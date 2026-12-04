import { handlers } from "@/lib/auth";
import type { NextRequest } from "next/server";

function ignoreLocalAuthUrl(request: NextRequest) {
  const configured = process.env.AUTH_URL || process.env.NEXTAUTH_URL || "";
  if (!configured) return;
  let host = "";
  try {
    host = new URL(configured).hostname.toLowerCase();
  } catch {
    return;
  }
  if (host !== "localhost" && host !== "127.0.0.1") return;
  const requestHost = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "")
    .split(",")[0]
    .trim()
    .split(":")[0]
    .toLowerCase();
  if (!requestHost || requestHost === "localhost" || requestHost === "127.0.0.1") return;
  // Auth.js rewrites every redirect from NEXTAUTH_URL. A localhost value on the live site
  // sends Google and the callback back to the dev machine.
  delete process.env.NEXTAUTH_URL;
  delete process.env.AUTH_URL;
}

export function GET(request: NextRequest) {
  ignoreLocalAuthUrl(request);
  return handlers.GET(request);
}

export function POST(request: NextRequest) {
  ignoreLocalAuthUrl(request);
  return handlers.POST(request);
}

