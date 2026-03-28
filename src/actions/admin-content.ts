"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";
import { audit } from "@/lib/audit";

export async function upsertSiteContentAction(input: unknown) {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });

  const schema = z.object({
    key: z.string().min(1),
    title: z.string().optional(),
    body: z.string().min(1),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid content." };

  await prisma.siteContent.upsert({
    where: { key: parsed.data.key },
    create: {
      key: parsed.data.key,
      title: parsed.data.title,
      body: parsed.data.body,
      schoolId: me.schoolId,
    },
    update: { title: parsed.data.title, body: parsed.data.body },
  });

  await audit({ actorId: admin.id, action: "SITE_CONTENT_UPSERT", entity: "SiteContent", entityId: parsed.data.key });
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/academics");
  revalidatePath("/admissions");
  revalidatePath("/dashboard/admin/content");
  return { ok: true as const };
}

export async function upsertSiteContentFormAction(formData: FormData): Promise<void> {
  await upsertSiteContentAction({
    key: String(formData.get("key") ?? ""),
    title: String(formData.get("title") ?? "") || undefined,
    body: String(formData.get("body") ?? ""),
  });
}
