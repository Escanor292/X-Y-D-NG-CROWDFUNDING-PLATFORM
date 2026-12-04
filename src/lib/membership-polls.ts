import { prisma } from "@/lib/prisma";
import { toDialect } from "@/lib/sql/dialect";
import { ensureBenefitColumn, memberHasBenefit } from "@/lib/membership-benefits";

type PollRow = { id: string; question: string; options: unknown; createdAt: Date };

function exec(sql: string, ...params: unknown[]) {
  return prisma.$executeRawUnsafe(toDialect(sql, "sqlserver"), ...params);
}

function query<T>(sql: string, ...params: unknown[]) {
  return prisma.$queryRawUnsafe<T>(toDialect(sql, "sqlserver"), ...params);
}

function optionsOf(value: unknown) {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item)).filter((item) => item.trim()).slice(0, 4);
}

export async function getOpenPoll(creatorId: string, userId?: string | null) {
  await ensureBenefitColumn();
  try {
    const polls = await query<PollRow[]>(
      `SELECT id, question, options, "createdAt" FROM creator_polls WHERE "creatorId" = $1 AND "closedAt" IS NULL ORDER BY "createdAt" DESC LIMIT 1`,
      creatorId,
    );
    const poll = polls[0];
    if (!poll) return null;
    const options = optionsOf(poll.options);
    const counts = await query<Array<{ optionIndex: number; total: number }>>(
      `SELECT "optionIndex", COUNT(*)::int AS total FROM creator_poll_votes WHERE "pollId" = $1 GROUP BY "optionIndex"`,
      poll.id,
    );
    let myVote: number | null = null;
    if (userId) {
      const mine = await query<Array<{ optionIndex: number }>>(
        `SELECT "optionIndex" FROM creator_poll_votes WHERE "pollId" = $1 AND "userId" = $2`,
        poll.id,
        userId,
      );
      myVote = mine[0]?.optionIndex ?? null;
    }
    const canVote = Boolean(userId) && await memberHasBenefit(userId || "", creatorId, "POLL");
    return {
      id: poll.id,
      question: poll.question,
      options: options.map((label, index) => ({
        index,
        label,
        votes: Number(counts.find((row) => row.optionIndex === index)?.total || 0),
      })),
      myVote,
      canVote,
    };
  } catch {
    return null;
  }
}

export async function createCreatorPoll(creatorId: string, question: string, options: string[]) {
  await ensureBenefitColumn();
  const cleanQuestion = question.trim().slice(0, 160);
  const cleanOptions = options.map((item) => item.trim().slice(0, 80)).filter(Boolean).slice(0, 4);
  if (cleanQuestion.length < 3 || cleanOptions.length < 2) {
    return { ok: false as const, error: "A question and at least 2 choices are required" };
  }
  const id = crypto.randomUUID();
  await exec(
    `UPDATE creator_polls SET "closedAt" = NOW() WHERE "creatorId" = $1 AND "closedAt" IS NULL`,
    creatorId,
  );
  await exec(
    `INSERT INTO creator_polls (id, "creatorId", question, options) VALUES ($1, $2, $3, $4::jsonb)`,
    id,
    creatorId,
    cleanQuestion,
    JSON.stringify(cleanOptions),
  );
  return { ok: true as const, id };
}

export async function voteCreatorPoll(userId: string, pollId: string, optionIndex: number) {
  await ensureBenefitColumn();
  const polls = await query<PollRow[]>(
    `SELECT id, question, options, "createdAt" FROM creator_polls WHERE id = $1 AND "closedAt" IS NULL`,
    pollId,
  );
  const poll = polls[0];
  if (!poll) return { ok: false as const, status: 404, error: "No open polls" };
  const options = optionsOf(poll.options);
  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= options.length) {
    return { ok: false as const, status: 400, error: "Invalid choice" };
  }
  const rows = await query<Array<{ creatorId: string }>>(
    `SELECT "creatorId" FROM creator_polls WHERE id = $1`,
    pollId,
  );
  const creatorId = rows[0]?.creatorId;
  if (!creatorId || !(await memberHasBenefit(userId, creatorId, "POLL"))) {
    return { ok: false as const, status: 403, error: "Only members with voting rights can vote" };
  }
  await exec(
    `INSERT INTO creator_poll_votes ("pollId", "userId", "optionIndex") VALUES ($1, $2, $3)
     ON CONFLICT ("pollId", "userId") DO UPDATE SET "optionIndex" = EXCLUDED."optionIndex"`,
    pollId,
    userId,
    optionIndex,
  );
  return { ok: true as const };
}
