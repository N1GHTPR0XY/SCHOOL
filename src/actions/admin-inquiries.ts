"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { InquiryStatus, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";
import { audit } from "@/lib/audit";

export async function setInquiryStatusAction(input: unknown) {
  const admin = await requireRoles([Role.ADMIN]);
  const schema = z.object({
    id: z.string(),
    status: z.nativeEnum(InquiryStatus),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid update." };

  await prisma.inquiry.update({
    where: { id: parsed.data.id },
    data: { status: parsed.data.status },
  });
  await audit({
    actorId: admin.id,
    action: "INQUIRY_STATUS",
    entity: "Inquiry",
    entityId: parsed.data.id,
    meta: { status: parsed.data.status },
  });
  revalidatePath("/dashboard/admin/inquiries");
  return { ok: true as const };
}

export async function setInquiryStatusFormAction(formData: FormData): Promise<void> {
  await setInquiryStatusAction({
    id: String(formData.get("id") ?? ""),
    status: String(formData.get("status") ?? "") as InquiryStatus,
  });
}
