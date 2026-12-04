import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notificationService } from "@/services/db/notification.service";

/**
 * POST /api/campaigns/[slug]/follow
 * Follow a campaign
 */
export async function POST(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
    try {
        const { slug } = await context.params;
        const session = await auth();
        const { email } = await req.json();

        // Get campaign
        const campaign = await prisma.campaigns.findUnique({
            where: { slug },
            select: { id: true, title: true, slug: true, creatorId: true }
        });

        if (!campaign) {
            return NextResponse.json(
                { error: "Campaign not found" },
                { status: 404 }
            );
        }

        // Check if already following
        const existingFollow = await prisma.campaign_followers.findFirst({
            where: {
                campaignId: campaign.id,
                OR: [
                    { userId: session?.user?.id || null },
                    { email: email || null }
                ]
            }
        });

        if (existingFollow) {
            return NextResponse.json(
                { message: "You are already following this project", isFollowing: true },
                { status: 200 }
            );
        }

        // Create follow
        await prisma.campaign_followers.create({
            data: {
                id: crypto.randomUUID(),
                campaignId: campaign.id,
                userId: session?.user?.id || null,
                email: !session?.user?.id ? email : null
            }
        });

        if (session?.user?.id && session.user.id !== campaign.creatorId) {
            notificationService.send({
                userId: campaign.creatorId,
                type: "CAMPAIGN_FOLLOWED",
                title: "Someone is interested in the campaign",
                message: `${session.user.name || "Someone"} added the campaign “${campaign.title}” to their following list.`,
                payload: { href: `/campaigns/${campaign.slug}`, campaignId: campaign.id },
            });
        }

        return NextResponse.json({
            message: "Added to your favorites",
            isFollowing: true
        });
    } catch (error) {
        console.error("[POST /api/campaigns/[slug]/follow]", error);
        return NextResponse.json(
            { error: "Server error while following the campaign" },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/campaigns/[slug]/follow
 * Unfollow a campaign
 */
export async function DELETE(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
    try {
        const { slug } = await context.params;
        const session = await auth();
        const { searchParams } = new URL(req.url);
        const email = searchParams.get("email");

        // Get campaign
        const campaign = await prisma.campaigns.findUnique({
            where: { slug },
            select: { id: true }
        });

        if (!campaign) {
            return NextResponse.json(
                { error: "Campaign not found" },
                { status: 404 }
            );
        }

        // Delete follow
        await prisma.campaign_followers.deleteMany({
            where: {
                campaignId: campaign.id,
                OR: [
                    { userId: session?.user?.id || undefined },
                    { email: email || undefined }
                ]
            }
        });

        return NextResponse.json({
            message: "Removed from favorites",
            isFollowing: false
        });
    } catch (error) {
        console.error("[DELETE /api/campaigns/[slug]/follow]", error);
        return NextResponse.json(
            { error: "Server error while unfollowing the campaign" },
            { status: 500 }
        );
    }
}

/**
 * GET /api/campaigns/[slug]/follow
 * Check if user is following this campaign
 */
export async function GET(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
    try {
        const { slug } = await context.params;
        const session = await auth();
        const { searchParams } = new URL(req.url);
        const email = searchParams.get("email");

        // Get campaign
        const campaign = await prisma.campaigns.findUnique({
            where: { slug },
            select: { id: true }
        });

        if (!campaign) {
            return NextResponse.json(
                { error: "Campaign not found" },
                { status: 404 }
            );
        }

        // Check if following
        const isFollowing = await prisma.campaign_followers.findFirst({
            where: {
                campaignId: campaign.id,
                OR: [
                    { userId: session?.user?.id || null },
                    { email: email || null }
                ]
            }
        });

        // Get total followers count
        const followersCount = await prisma.campaign_followers.count({
            where: { campaignId: campaign.id }
        });

        return NextResponse.json({
            isFollowing: !!isFollowing,
            followersCount
        });
    } catch (error) {
        console.error("[GET /api/campaigns/[slug]/follow]", error);
        return NextResponse.json(
            { error: "Server error while checking follow status" },
            { status: 500 }
        );
    }
}