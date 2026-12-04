import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/**
 * GET /api/transactions/[txId]
 * Look up a public transaction by reference code (transactionId or id)
 */
export async function GET(_req: NextRequest, context: { params: Promise<{ txId: string }> }) {
  try {
    const { txId } = await context.params;

    if (!txId || txId.length < 4) {
      return NextResponse.json(
        { error: "Invalid transaction code" },
        { status: 400 }
      );
    }

    // In the current schema, payment details live on Pledge
    const pledge = await prisma.pledges.findFirst({
      where: { transactionId: txId },
      select: {
        id: true,
        transactionId: true,
        amount: true,
        status: true,
        createdAt: true,
        displayName: true,
        isAnonymous: true,
        paymentProvider: true,
        campaigns: {
          select: {
            id: true,
            title: true,
            slug: true,
            imageUrl: true,
          },
        },
      },
    });

    if (!pledge) {
      return NextResponse.json(
        { error: "Transaction not found for this code" },
        { status: 404 }
      );
    }

    // Hide the name for anonymous support
    const responseData = {
      ...pledge,
      displayName: pledge.isAnonymous ? "Anonymous user" : pledge.displayName,
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("[GET /api/transactions/[txId]]", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
