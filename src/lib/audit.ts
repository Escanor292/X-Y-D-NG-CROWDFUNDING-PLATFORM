import { prisma } from "@/lib/prisma";
export type AuditAction = string;
import { activityLogService } from "@/services/db/activity-log.service";
interface CreateAuditLogParams {
  userId?: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  oldValue?: any;
  newValue?: any;
  changes?: any;
  ipAddress?: string | null;
  userAgent?: string | null;
  reason?: string | null;
  metadata?: any;
}

/**
 * Write an audit log so important changes can be tracked
 */
export async function createAuditLog(params: CreateAuditLogParams) {
  try {
    const auditLog = await prisma.audit_logs.create({
      data: {
        id: crypto.randomUUID(),
        userId: params.userId || null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        oldValue: params.oldValue || null,
        newValue: params.newValue || null,
        changes: params.changes || null,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
        reason: params.reason || null,
        metadata: params.metadata || null,
      },
    });

    // Activity log for the timeline
    activityLogService.log({
      userId: params.userId || undefined,
      action: params.action as any,
      entityType: params.entityType,
      entityId: params.entityId,
      details: params.changes || params.newValue,
      metadata: {
        ...(params.metadata || {}),
        ipAddress: params.ipAddress || undefined,
        userAgent: params.userAgent || undefined,
      }
    });

    console.log(`[AUDIT] ${params.action} ${params.entityType}:${params.entityId} by ${params.userId || "SYSTEM"}`);

    return auditLog;
  } catch (error) {
    console.error("[AUDIT ERROR]", error);
    // Do not throw, so a logging failure does not affect business logic
    return null;
  }
}

/**
 * Load audit logs for one entity
 */
export async function getAuditLogs(entityType: string, entityId: string) {
  return await prisma.audit_logs.findMany({
    where: {
      entityType,
      entityId,
    },
    include: {
      users: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

/**
 * Compute the changes between the old and new values
 */
export function calculateChanges(oldValue: any, newValue: any): any {
  if (!oldValue || !newValue) return null;

  const changes: any = {};
  const allKeys = new Set([...Object.keys(oldValue), ...Object.keys(newValue)]);

  for (const key of allKeys) {
    if (oldValue[key] !== newValue[key]) {
      changes[key] = {
        from: oldValue[key],
        to: newValue[key],
      };
    }
  }

  return Object.keys(changes).length > 0 ? changes : null;
}
