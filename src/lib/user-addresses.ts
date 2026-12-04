import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  addSavedAddress,
  defaultAddressLine,
  removeSavedAddress,
  updateSavedAddress,
  type SavedAddress,
} from "@/lib/profile-addresses";

const order = { createdAt: "asc" as const };

async function readRows(userId: string, tx: Prisma.TransactionClient | typeof prisma): Promise<SavedAddress[]> {
  return tx.user_addresses.findMany({
    where: { userId },
    orderBy: order,
    select: { id: true, line: true, isDefault: true, isPublic: true },
  });
}

async function writeRows(userId: string, rows: SavedAddress[], tx: Prisma.TransactionClient) {
  const now = new Date();
  await tx.user_addresses.updateMany({
    where: { userId },
    data: { isDefault: false, updatedAt: now },
  });
  const existing = await tx.user_addresses.findMany({ where: { userId }, select: { id: true } });
  const keep = new Set(rows.map((row) => row.id));
  const remove = existing.filter((row) => !keep.has(row.id)).map((row) => row.id);
  if (remove.length) await tx.user_addresses.deleteMany({ where: { id: { in: remove } } });
  for (const row of [...rows].sort((a, b) => a.id.localeCompare(b.id))) {
    await tx.user_addresses.upsert({
      where: { id: row.id },
      create: {
        id: row.id,
        userId,
        line: row.line,
        isDefault: row.isDefault,
        isPublic: row.isPublic,
        updatedAt: now,
      },
      update: {
        line: row.line,
        isDefault: row.isDefault,
        isPublic: row.isPublic,
        updatedAt: now,
      },
    });
  }
  await tx.users.update({
    where: { id: userId },
    data: { shippingAddress: defaultAddressLine(rows) },
  });
}

async function change(userId: string, apply: (rows: SavedAddress[]) => { ok: true; rows: SavedAddress[] } | { ok: false; error: string }) {
  return prisma.$transaction(async (tx) => {
    const current = await readRows(userId, tx);
    const result = apply(current);
    if (!result.ok) return result;
    await writeRows(userId, result.rows, tx);
    return { ok: true as const, addresses: result.rows };
  });
}

export async function listUserAddresses(userId: string) {
  return readRows(userId, prisma);
}

export async function addUserAddress(userId: string, line: unknown, options: { isPublic?: boolean; makeDefault?: boolean }) {
  return change(userId, (rows) => addSavedAddress(rows, line, { id: crypto.randomUUID(), ...options }));
}

export async function updateUserAddress(userId: string, id: string, patch: { line?: unknown; isPublic?: boolean; makeDefault?: boolean }) {
  return change(userId, (rows) => updateSavedAddress(rows, id, patch));
}

export async function removeUserAddress(userId: string, id: string) {
  return change(userId, (rows) => removeSavedAddress(rows, id));
}
