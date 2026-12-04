import { auth } from "@/lib/auth";
import { removeUserAddress, updateUserAddress } from "@/lib/user-addresses";
import { MAX_SAVED_ADDRESSES } from "@/lib/profile-addresses";
import { NextResponse } from "next/server";

async function userId() {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  return id || null;
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Log in required" }, { status: 401 });
  const { id: addressId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const result = await updateUserAddress(id, addressId, {
    ...(Object.prototype.hasOwnProperty.call(body, "line") ? { line: body.line } : {}),
    ...(typeof body.isPublic === "boolean" ? { isPublic: body.isPublic } : {}),
    ...(body.makeDefault === true ? { makeDefault: true } : {}),
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ addresses: result.addresses, limit: MAX_SAVED_ADDRESSES });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Log in required" }, { status: 401 });
  const { id: addressId } = await context.params;
  const result = await removeUserAddress(id, addressId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ addresses: result.addresses, limit: MAX_SAVED_ADDRESSES });
}
