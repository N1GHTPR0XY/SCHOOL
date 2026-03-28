"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function markNotificationReadAction(id: string) {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { read: true },
  });
  revalidatePath("/dashboard/notifications");
  return { ok: true as const };
}

export async function markNotificationReadFormAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  await markNotificationReadAction(id);
}
