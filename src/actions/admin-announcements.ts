"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AnnouncementAudience, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";
import { audit } from "@/lib/audit";
import { dispatchAnnouncementNotifications } from "@/lib/announcement-notify";

export async function createAnnouncementAction(input: unknown) {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });

  const schema = z
    .object({
      title: z.string().min(1),
      body: z.string().min(1),
      audience: z.nativeEnum(AnnouncementAudience),
      classSectionId: z.string().optional(),
    })
    .refine(
      (d) => d.audience !== AnnouncementAudience.CLASS || Boolean(d.classSectionId?.trim()),
      { message: "Class section is required for class-scoped announcements." },
    );
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid announcement." };

  if (parsed.data.classSectionId) {
    const cs = await prisma.classSection.findFirst({
      where: { id: parsed.data.classSectionId, academicYear: { schoolId: me.schoolId } },
    });
    if (!cs) return { ok: false as const, error: "Invalid class section." };
  }

  await prisma.announcement.create({
    data: {
      title: parsed.data.title,
      body: parsed.data.body,
      audience: parsed.data.audience,
      authorId: admin.id,
      classSectionId: parsed.data.classSectionId,
    },
  });

  await dispatchAnnouncementNotifications({
    schoolId: me.schoolId,
    audience: parsed.data.audience,
    classSectionId: parsed.data.classSectionId,
    title: parsed.data.title,
    body: parsed.data.body,
  });

  await audit({ actorId: admin.id, action: "ANNOUNCEMENT_CREATE", entity: "Announcement" });
  revalidatePath("/dashboard/admin/announcements");
  revalidatePath("/news");
  return { ok: true as const };
}

export async function createAnnouncementFormAction(formData: FormData): Promise<void> {
  const classId = String(formData.get("classSectionId") ?? "").trim();
  await createAnnouncementAction({
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
    audience: String(formData.get("audience") ?? "") as AnnouncementAudience,
    classSectionId: classId || undefined,
  });
}
