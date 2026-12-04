import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { permissionDenied, userHasPermission } from '@/lib/permissions';
import {
  REPORT_TARGET_LABELS,
  REPORT_TARGET_TYPES,
  resolveReportTarget,
  validateReportEvidence,
  type ReportTargetType,
} from '@/lib/content-report';

const REASONS = new Set(['FRAUD', 'INAPPROPRIATE', 'MISLEADING', 'SCAM', 'INTELLECTUAL_PROPERTY', 'OTHER']);

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Log in to submit a report' }, { status: 401 });
  }
  if (!(await userHasPermission(session.user as any, 'report.submit'))) {
    return NextResponse.json(permissionDenied('This account cannot submit reports.'), { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const targetType = body.targetType as ReportTargetType;
  const targetId = typeof body.targetId === 'string' ? body.targetId.trim() : '';
  const reason = typeof body.reason === 'string' ? body.reason : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';

  if (!REPORT_TARGET_TYPES.includes(targetType) || !targetId) {
    return NextResponse.json({ error: 'Invalid report target' }, { status: 400 });
  }
  if (!REASONS.has(reason) || description.length < 20) {
    return NextResponse.json({ error: 'Please choose a reason and enter at least 20 characters' }, { status: 400 });
  }

  const evidence = validateReportEvidence(body.imageUrls, body.occurredAt);
  if (!evidence.ok) {
    return NextResponse.json({ error: evidence.error }, { status: 400 });
  }

  const target = await resolveReportTarget(targetType, targetId);
  if (!target) {
    return NextResponse.json({ error: `Not found ${REPORT_TARGET_LABELS[targetType]}` }, { status: 404 });
  }

  const userId = (session.user as any).id;
  const existing = await prisma.campaign_reports.findFirst({
    where: { targetType, targetId: target.targetId, userId },
  });
  if (existing) {
    return NextResponse.json({ error: 'You already reported this item' }, { status: 409 });
  }

  const report = await prisma.campaign_reports.create({
    data: {
      id: crypto.randomUUID(),
      campaignId: target.campaignId,
      targetType,
      targetId: target.targetId,
      targetTitle: target.targetTitle,
      targetHref: target.targetHref,
      userId,
      reason,
      description,
      imageUrls: JSON.stringify(evidence.images || []),
      occurredAt: evidence.occurredAt,
      status: 'PENDING',
      updatedAt: new Date(),
    },
  });

  return NextResponse.json({ message: 'Your report was sent successfully', report }, { status: 201 });
}
