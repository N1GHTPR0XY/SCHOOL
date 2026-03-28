"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";
import { allowRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  message: z.string().min(10),
});

export type InquiryState = { ok: boolean; error?: string } | null;

export async function submitInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? "") || undefined,
    message: String(formData.get("message") ?? ""),
  };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Please check all fields." };
  }

  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "unknown";
  if (!allowRateLimit(`inquiry:${ip}`, 8, 60 * 60 * 1000)) {
    return { ok: false, error: "Too many submissions. Please try again later." };
  }

  await prisma.inquiry.create({ data: parsed.data });

  await sendMail({
    to: parsed.data.email,
    subject: "We received your message",
    text: `Hi ${parsed.data.name},\n\nThanks for contacting Riverside Academy. A staff member will reply soon.\n\nYour message:\n${parsed.data.message}`,
  }).catch(() => undefined);

  revalidatePath("/dashboard/admin/inquiries");
  return { ok: true };
}
