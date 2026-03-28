import { prisma } from "@/lib/prisma";

export async function audit(params: {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId ?? undefined,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId ?? undefined,
      meta: params.meta as object | undefined,
    },
  });
}
