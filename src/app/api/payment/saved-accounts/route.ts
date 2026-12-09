import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  checkSavedAccount,
  deleteSavedAccount,
  listSavedAccounts,
  saveAccount,
  setDefaultAccount,
} from "@/lib/payment/saved-accounts";

function userIdFrom(session: { user?: { id?: string } } | null) {
  return session?.user?.id || "";
}

export async function GET() {
  const session = await auth();
  const userId = userIdFrom(session);
  if (!userId) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const accounts = await listSavedAccounts(userId);
  return NextResponse.json({ accounts });
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = userIdFrom(session);
  if (!userId) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  const body = await request.json().catch(() => ({}));

  if (body.action === "default") {
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "Missing account." }, { status: 400 });
    const owned = (await listSavedAccounts(userId)).some((row) => row.id === id);
    if (!owned) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    await setDefaultAccount(userId, id);
    return NextResponse.json({ accounts: await listSavedAccounts(userId) });
  }

  const input = {
    label: body.label,
    bankName: String(body.bankName || ""),
    accountNumber: String(body.accountNumber || ""),
    accountHolder: String(body.accountHolder || ""),
    isDefault: body.isDefault === true,
    kind: body.kind === "WALLET" ? ("WALLET" as const) : ("BANK" as const),
  };
  const check = checkSavedAccount(input);
  if (!check.account) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const saved = await saveAccount(userId, input);
  if (!saved) {
    return NextResponse.json({ error: "Could not save the account. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ account: saved, accounts: await listSavedAccounts(userId) });
}

export async function DELETE(request: Request) {
  const session = await auth();
  const userId = userIdFrom(session);
  if (!userId) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Missing account." }, { status: 400 });
  await deleteSavedAccount(userId, id);
  return NextResponse.json({ accounts: await listSavedAccounts(userId) });
}
