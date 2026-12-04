import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertCleanContent } from "@/lib/moderation";
import { loadMemberGate, memberHasBenefit, saveMemberGate } from "@/lib/membership-benefits";

export async function GET(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;

        const reward = await prisma.rewards.findUnique({
            where: { id },
            include: {
                campaigns: {
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        creatorId: true,
                        projectId: true,
                        currentAmount: true,
                        goalAmount: true,
                        endDate: true,
                        projects: { select: { id: true, title: true } },
                        imageUrl: true,
                        images: true,
                    },
                },
                projects: { select: { id: true, title: true, creatorId: true } },
                pledges: {
                    where: { status: "SUCCESS" },
                    select: { amount: true, createdAt: true },
                    orderBy: { amount: "desc" },
                    take: 1,
                },
                _count: {
                    select: {
                        pledges: { where: { status: "SUCCESS" } },
                    },
                },
            },
        });

        if (!reward) {
            return NextResponse.json({ error: "Reward not found" }, { status: 404 });
        }

        // Sản phẩm đặt gate PRODUCT chỉ trả chi tiết cho hội viên có quyền.
        const gate = await loadMemberGate("rewards", reward.id);
        if (gate === "PRODUCT") {
            const session = await auth();
            const viewer = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
            const creatorId = reward.campaigns?.creatorId || reward.projects?.creatorId || null;
            const isOwner = Boolean(
                viewer?.role === "ADMIN" ||
                viewer?.isAdmin === true ||
                (viewer?.id && creatorId && viewer.id === creatorId),
            );
            const allowed = isOwner || Boolean(
                viewer?.id && creatorId && await memberHasBenefit(viewer.id, creatorId, "PRODUCT"),
            );
            if (!allowed) {
                return NextResponse.json(
                    {
                        error: "This product is for members only",
                        code: "MEMBERS_ONLY",
                        gate: "PRODUCT",
                        creatorId,
                    },
                    { status: 403 },
                );
            }
        }

        return NextResponse.json(reward);
    } catch (error) {
        console.error("[GET /api/rewards/[id]]", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}

export async function PUT(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await context.params;
        const body = await req.json();
        const {
            title,
            description,
            minAmount,
            maxAmount,
            stock,
            productImages,
            productVideo,
            maxQuantity,
            deliveryDate,
            isActive,
            isIncludedInProject,
            availability,
            fulfillmentType,
            isPreorder,
            onlineDepositPercent,
            codDepositPercent,
            memberGate,
        } = body;

        try {
            await assertCleanContent([title, description]);
        } catch (error: any) {
            return NextResponse.json({ error: error.message || "Content contains banned words" }, { status: 400 });
        }

        const allowedFulfillmentTypes = ["PHYSICAL", "EMAIL", "DOWNLOAD", "LICENSE_KEY", "DIGITAL_COMIC"] as const;
        const normalizedFulfillmentType = fulfillmentType === undefined
            ? undefined
            : (allowedFulfillmentTypes.includes(fulfillmentType) ? fulfillmentType : "PHYSICAL");

        // Check if user owns the reward: campaign owner, project owner, or admin
        const reward = await prisma.rewards.findUnique({
            where: { id },
            include: {
                campaigns: {
                    select: {
                        creatorId: true,
                        projectId: true,
                    },
                },
                projects: {
                    select: {
                        creatorId: true,
                    },
                },
            },
        });

        if (!reward) {
            return NextResponse.json({ error: "Reward not found" }, { status: 404 });
        }

        const uid = (session.user as any).id;
        const isAdmin = (session.user as any).isAdmin === true;
        const ownerIds = [
            (reward.campaigns as any)?.creatorId,
            (reward.projects as any)?.creatorId,
        ].filter(Boolean);
        if (!isAdmin && !ownerIds.includes(uid)) {
            return NextResponse.json({ error: "Access denied" }, { status: 403 });
        }

        // Sync the project link with the isIncludedInProject toggle
        let updateProjectId: string | null | undefined = undefined;
        let updateIncludedInProject: boolean | undefined = undefined;
        if (isIncludedInProject !== undefined) {
            updateIncludedInProject = Boolean(isIncludedInProject);
            const campaignProjectId = (reward.campaigns as any)?.projectId;
            if (campaignProjectId && updateIncludedInProject) {
                updateProjectId = campaignProjectId;
            } else if (updateIncludedInProject && reward.projects) {
                // Standalone product: keep the current project
                updateProjectId = reward.projectId;
            } else {
                updateProjectId = null;
            }
        }

        const preorderEnabled = isPreorder === undefined ? reward.isPreorder : isPreorder === true;
        const parseDepositPercent = (value: unknown, fallback: number) => {
            if (value === undefined || value === null || value === '') return fallback;
            const parsed = Number(value);
            return Number.isInteger(parsed) && parsed >= 1 && parsed <= 99 ? parsed : null;
        };
        const normalizedOnlineDepositPercent = parseDepositPercent(onlineDepositPercent, reward.onlineDepositPercent);
        const normalizedCodDepositPercent = parseDepositPercent(codDepositPercent, reward.codDepositPercent);
        if (normalizedOnlineDepositPercent === null || normalizedCodDepositPercent === null) {
            return NextResponse.json({ error: "Deposit rate must be a whole number from 1% to 99%" }, { status: 400 });
        }
        const nextDeliveryDate = deliveryDate !== undefined
            ? (deliveryDate ? new Date(deliveryDate) : null)
            : reward.deliveryDate;
        if (preorderEnabled && (!nextDeliveryDate || Number.isNaN(nextDeliveryDate.getTime()) || nextDeliveryDate <= new Date())) {
            return NextResponse.json(
                { error: "A preorder product must have an expected delivery date in the future" },
                { status: 400 }
            );
        }

        const updatedReward = await prisma.rewards.update({
            where: { id },
            data: {
                title,
                description,
                minAmount: minAmount !== undefined ? parseFloat(minAmount) : undefined,
                maxAmount: maxAmount !== undefined ? (maxAmount ? parseFloat(maxAmount) : null) : undefined,
                stock: stock !== undefined ? (stock ? parseInt(stock) : null) : undefined,
                productImages: Array.isArray(productImages) ? JSON.stringify(productImages) : undefined,
                productVideo: productVideo !== undefined ? (productVideo || null) : undefined,
                maxQuantity: maxQuantity !== undefined ? (maxQuantity ? parseInt(maxQuantity) : null) : undefined,
                deliveryDate: preorderEnabled ? nextDeliveryDate : null,
                isPreorder: preorderEnabled,
                onlineDepositPercent: normalizedOnlineDepositPercent,
                codDepositPercent: normalizedCodDepositPercent,
                isActive: isActive !== undefined ? Boolean(isActive) : undefined,
                availability: availability !== undefined ? (availability === "DEVELOPMENT" ? "DEVELOPMENT" : "AVAILABLE") : undefined,
                fulfillmentType: normalizedFulfillmentType,
                ...(updateIncludedInProject !== undefined ? { isIncludedInProject: updateIncludedInProject, projectId: updateProjectId } : {}),
            },
        });
        if (memberGate !== undefined) {
            await saveMemberGate("rewards", id, typeof memberGate === "string" && memberGate ? memberGate : null);
        }

        return NextResponse.json(updatedReward);
    } catch (error) {
        console.error("[PUT /api/rewards/[id]]", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await context.params;

        // Check if user owns the reward: campaign owner, project owner, or admin
        const reward = await prisma.rewards.findUnique({
            where: { id },
            include: {
                campaigns: {
                    select: {
                        creatorId: true,
                    },
                },
                projects: {
                    select: {
                        creatorId: true,
                    },
                },
                _count: {
                    select: {
                        pledges: true,
                    },
                },
            },
        });

        if (!reward) {
            return NextResponse.json({ error: "Reward not found" }, { status: 404 });
        }

        const uid = (session.user as any).id;
        const isAdmin = (session.user as any).isAdmin === true;
        const ownerIds = [
            (reward.campaigns as any)?.creatorId,
            (reward.projects as any)?.creatorId,
        ].filter(Boolean);
        if (!isAdmin && !ownerIds.includes(uid)) {
            return NextResponse.json({ error: "Access denied" }, { status: 403 });
        }

        // Check if reward has pledges
        if (reward._count.pledges > 0) {
            return NextResponse.json(
                { error: "Cannot delete reward with existing pledges" },
                { status: 400 }
            );
        }

        // Delete reward
        await prisma.rewards.delete({
            where: { id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("[DELETE /api/rewards/[id]]", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}