import { auth } from "@/lib/auth";
import { addUserAddress, listUserAddresses } from "@/lib/user-addresses";
import { MAX_SAVED_ADDRESSES } from "@/lib/profile-addresses";
import { parseAddressLine } from "@/lib/vn-address";
import { NextResponse } from "next/server";

async function userId() {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  return id || null;
}

export async function GET() {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Log in required" }, { status: 401 });
  const addresses = await listUserAddresses(id);
  return NextResponse.json({ addresses, limit: MAX_SAVED_ADDRESSES });
}

export async function POST(request: Request) {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Log in required" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const parsed = parseAddressLine(body.line);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const result = await addUserAddress(id, parsed.line, {
    isPublic: body.isPublic === true,
    makeDefault: body.makeDefault === true,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ addresses: result.addresses, limit: MAX_SAVED_ADDRESSES });
}
