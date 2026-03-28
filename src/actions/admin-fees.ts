"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FeeInvoiceStatus, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";
import { notifyUser } from "@/lib/notify";
import { audit } from "@/lib/audit";

async function assertStudentInSchool(studentProfileId: string, schoolId: string) {
  const sp = await prisma.studentProfile.findFirst({
    where: { id: studentProfileId, user: { schoolId } },
  });
  return sp;
}

export async function createFeeInvoiceAction(input: unknown) {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });

  const schema = z.object({
    studentProfileId: z.string(),
    label: z.string().min(1),
    amountDollars: z.coerce.number().positive(),
    dueDate: z.string(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid invoice." };

  const student = await assertStudentInSchool(parsed.data.studentProfileId, me.schoolId);
  if (!student) return { ok: false as const, error: "Student not found." };

  const amountCents = Math.round(parsed.data.amountDollars * 100);
  const inv = await prisma.feeInvoice.create({
    data: {
      label: parsed.data.label,
      amountCents,
      dueDate: new Date(parsed.data.dueDate),
      studentId: student.id,
      status: FeeInvoiceStatus.PENDING,
    },
  });

  await notifyUser({
    userId: student.userId,
    title: "New fee invoice",
    body: `${parsed.data.label}: $${(amountCents / 100).toFixed(2)} due ${parsed.data.dueDate}`,
    type: "FEE",
  });

  await audit({ actorId: admin.id, action: "FEE_CREATE", entity: "FeeInvoice", entityId: inv.id });
  revalidatePath("/dashboard/admin/fees");
  revalidatePath("/dashboard/student/fees");
  return { ok: true as const };
}

export async function recordPaymentAction(input: unknown) {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });

  const schema = z.object({
    invoiceId: z.string(),
    amountDollars: z.coerce.number().positive(),
    method: z.string().optional(),
    reference: z.string().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid payment." };

  const invoice = await prisma.feeInvoice.findFirst({
    where: { id: parsed.data.invoiceId, student: { user: { schoolId: me.schoolId } } },
    include: { payments: true, student: true },
  });
  if (!invoice) return { ok: false as const, error: "Invoice not found." };

  const payCents = Math.round(parsed.data.amountDollars * 100);
  await prisma.payment.create({
    data: {
      invoiceId: invoice.id,
      amountCents: payCents,
      method: parsed.data.method,
      reference: parsed.data.reference,
    },
  });

  const paidTotal =
    invoice.payments.reduce((s, p) => s + p.amountCents, 0) + payCents;
  let status: FeeInvoiceStatus = FeeInvoiceStatus.PENDING;
  if (paidTotal >= invoice.amountCents) status = FeeInvoiceStatus.PAID;
  else if (paidTotal > 0) status = FeeInvoiceStatus.PARTIAL;

  await prisma.feeInvoice.update({
    where: { id: invoice.id },
    data: { status },
  });

  await notifyUser({
    userId: invoice.student.userId,
    title: "Payment recorded",
    body: `$${(payCents / 100).toFixed(2)} applied to ${invoice.label}.`,
    type: "FEE",
  });

  await audit({ actorId: admin.id, action: "PAYMENT_CREATE", entity: "Payment", entityId: invoice.id });
  revalidatePath("/dashboard/admin/fees");
  revalidatePath("/dashboard/student/fees");
  return { ok: true as const };
}

export async function createFeeInvoiceFormAction(formData: FormData): Promise<void> {
  await createFeeInvoiceAction({
    studentProfileId: String(formData.get("studentProfileId") ?? ""),
    label: String(formData.get("label") ?? ""),
    amountDollars: Number(formData.get("amountDollars")),
    dueDate: String(formData.get("dueDate") ?? ""),
  });
}

export async function recordPaymentFormAction(formData: FormData): Promise<void> {
  await recordPaymentAction({
    invoiceId: String(formData.get("invoiceId") ?? ""),
    amountDollars: Number(formData.get("amountDollars")),
    method: String(formData.get("method") ?? "") || undefined,
    reference: String(formData.get("reference") ?? "") || undefined,
  });
}
