import "server-only";
import { prisma } from "@/lib/prisma";
import { toDialect } from "@/lib/sql/dialect";

export function executeRaw(sql: string, ...params: unknown[]): Promise<number> {
  return prisma.$executeRawUnsafe(toDialect(sql, "sqlserver"), ...params);
}

export function queryRaw<T = unknown>(sql: string, ...params: unknown[]): Promise<T> {
  return prisma.$queryRawUnsafe<T>(toDialect(sql, "sqlserver"), ...params);
}
