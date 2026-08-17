import { Prisma } from "../generated/prisma/client";
import { prisma } from "./prisma";
import { requestContext } from "./request";

type AuditInput = {
  request: Request;
  action: string;
  entityType: string;
  entityId?: string | null;
  actorUserId?: string | null;
  actorEmail?: string | null;
  metadata?: Record<string, unknown>;
};

export async function writeAudit(input: AuditInput) {
  const context = requestContext(input.request);
  await prisma.auditLog.create({
    data: {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      actorUserId: input.actorUserId,
      actorEmail: input.actorEmail,
      metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      ...context,
    },
  });
}
