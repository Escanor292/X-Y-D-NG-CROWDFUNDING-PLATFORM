import { PrismaClient, Prisma } from "@prisma/client";
import { packWriteArgs, unpackRead } from "@/lib/db/adapt";

const WRITE_OPERATIONS = new Set([
  "create",
  "createMany",
  "update",
  "updateMany",
  "upsert",
]);

function createPrismaClient(): PrismaClient {
  const baseClient = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

  return (baseClient as any).$extends({
    query: {
      $allModels: {
        async $allOperations({ operation, args, query }: any) {
          const nextArgs = WRITE_OPERATIONS.has(operation)
            ? packWriteArgs(args)
            : args;
          const result = await query(nextArgs);
          return unpackRead(result);
        },
      },
    },
  }) as unknown as PrismaClient;
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export { Prisma };
export default prisma;
