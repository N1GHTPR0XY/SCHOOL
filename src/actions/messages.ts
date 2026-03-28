"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { audit } from "@/lib/audit";
import { notifyUser } from "@/lib/notify";

export async function sendMessageAction(input: unknown) {
  const sender = await requireUser();
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: sender.id },
    select: { schoolId: true },
  });

  const schema = z.object({
    recipientEmail: z.string().email(),
    body: z.string().min(1).max(8000),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid message." };

  const recipient = await prisma.user.findFirst({
    where: {
      email: parsed.data.recipientEmail.toLowerCase(),
      schoolId: me.schoolId,
      active: true,
    },
  });
  if (!recipient) return { ok: false as const, error: "Recipient not found in your school." };
  if (recipient.id === sender.id) return { ok: false as const, error: "Cannot message yourself." };

  const msg = await prisma.message.create({
    data: {
      body: parsed.data.body,
      senderId: sender.id,
      recipientId: recipient.id,
    },
  });

  await notifyUser({
    userId: recipient.id,
    title: "New message",
    body: parsed.data.body.slice(0, 200),
    type: "MESSAGE",
  });

  await audit({
    actorId: sender.id,
    action: "MESSAGE_SEND",
    entity: "Message",
    entityId: msg.id,
  });

  revalidatePath("/dashboard/messages");
  return { ok: true as const };
}

export async function sendMessageFormAction(formData: FormData): Promise<void> {
  await sendMessageAction({
    recipientEmail: String(formData.get("recipientEmail") ?? ""),
    body: String(formData.get("body") ?? ""),
  });
}

export async function markMessageReadFormAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  await prisma.message.updateMany({
    where: { id, recipientId: user.id },
    data: { read: true },
  });
  revalidatePath("/dashboard/messages");
}
