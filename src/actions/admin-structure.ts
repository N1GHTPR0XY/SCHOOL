"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";
import { audit } from "@/lib/audit";

async function schoolIdForAdmin() {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });
  return { adminId: admin.id, schoolId: me.schoolId };
}

export async function createAcademicYearAction(input: unknown) {
  const { adminId, schoolId } = await schoolIdForAdmin();
  const schema = z.object({
    label: z.string().min(1),
    startsOn: z.string(),
    endsOn: z.string(),
    isCurrent: z.boolean().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid year." };

  if (parsed.data.isCurrent) {
    await prisma.academicYear.updateMany({ where: { schoolId }, data: { isCurrent: false } });
  }

  await prisma.academicYear.create({
    data: {
      label: parsed.data.label,
      startsOn: new Date(parsed.data.startsOn),
      endsOn: new Date(parsed.data.endsOn),
      isCurrent: parsed.data.isCurrent ?? false,
      schoolId,
    },
  });
  await audit({ actorId: adminId, action: "YEAR_CREATE", entity: "AcademicYear" });
  revalidatePath("/dashboard/admin/structure");
  return { ok: true as const };
}

export async function createSchoolGradeAction(input: unknown) {
  const { adminId, schoolId } = await schoolIdForAdmin();
  const schema = z.object({ name: z.string().min(1), order: z.coerce.number().optional() });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid grade." };
  await prisma.schoolGrade.create({
    data: { name: parsed.data.name, order: parsed.data.order ?? 0, schoolId },
  });
  await audit({ actorId: adminId, action: "GRADE_CREATE", entity: "SchoolGrade" });
  revalidatePath("/dashboard/admin/structure");
  return { ok: true as const };
}

export async function createClassSectionAction(input: unknown) {
  const { adminId, schoolId } = await schoolIdForAdmin();
  const schema = z.object({
    sectionName: z.string().min(1),
    academicYearId: z.string(),
    schoolGradeId: z.string(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid class." };

  const year = await prisma.academicYear.findFirst({
    where: { id: parsed.data.academicYearId, schoolId },
  });
  const grade = await prisma.schoolGrade.findFirst({
    where: { id: parsed.data.schoolGradeId, schoolId },
  });
  if (!year || !grade) return { ok: false as const, error: "Invalid references." };

  await prisma.classSection.create({
    data: {
      sectionName: parsed.data.sectionName,
      academicYearId: year.id,
      schoolGradeId: grade.id,
    },
  });
  await audit({ actorId: adminId, action: "CLASS_CREATE", entity: "ClassSection" });
  revalidatePath("/dashboard/admin/structure");
  return { ok: true as const };
}

export async function createSubjectAction(input: unknown) {
  const { adminId, schoolId } = await schoolIdForAdmin();
  const schema = z.object({ code: z.string().min(1), name: z.string().min(1) });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid subject." };
  await prisma.subject.create({
    data: { code: parsed.data.code.toUpperCase(), name: parsed.data.name, schoolId },
  });
  await audit({ actorId: adminId, action: "SUBJECT_CREATE", entity: "Subject" });
  revalidatePath("/dashboard/admin/subjects");
  return { ok: true as const };
}

export async function linkParentStudentAction(input: unknown) {
  const { adminId, schoolId } = await schoolIdForAdmin();
  const schema = z.object({ parentEmail: z.string().email(), studentAdmissionNo: z.string().min(1) });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid link data." };

  const parentUser = await prisma.user.findFirst({
    where: { email: parsed.data.parentEmail.toLowerCase(), schoolId, role: Role.PARENT },
    include: { parentProfile: true },
  });
  const student = await prisma.studentProfile.findFirst({
    where: {
      admissionNo: parsed.data.studentAdmissionNo,
      user: { schoolId },
    },
  });
  if (!parentUser?.parentProfile || !student) {
    return { ok: false as const, error: "Parent or student not found in this school." };
  }

  const existing = await prisma.parentStudent.findUnique({
    where: {
      parentId_studentId: { parentId: parentUser.parentProfile.id, studentId: student.id },
    },
  });
  if (!existing) {
    await prisma.parentStudent.create({
      data: { parentId: parentUser.parentProfile.id, studentId: student.id },
    });
  }
  await audit({
    actorId: adminId,
    action: "PARENT_LINK",
    entity: "ParentStudent",
    meta: { parentId: parentUser.parentProfile.id, studentId: student.id },
  });
  revalidatePath("/dashboard/admin/users");
  return { ok: true as const };
}

export async function createAcademicYearFormAction(formData: FormData): Promise<void> {
  await createAcademicYearAction({
    label: String(formData.get("label") ?? ""),
    startsOn: String(formData.get("startsOn") ?? ""),
    endsOn: String(formData.get("endsOn") ?? ""),
    isCurrent: formData.get("isCurrent") === "on",
  });
}

export async function createSchoolGradeFormAction(formData: FormData): Promise<void> {
  await createSchoolGradeAction({
    name: String(formData.get("name") ?? ""),
    order: formData.get("order") ? Number(formData.get("order")) : undefined,
  });
}

export async function createClassSectionFormAction(formData: FormData): Promise<void> {
  await createClassSectionAction({
    sectionName: String(formData.get("sectionName") ?? ""),
    academicYearId: String(formData.get("academicYearId") ?? ""),
    schoolGradeId: String(formData.get("schoolGradeId") ?? ""),
  });
}

export async function createSubjectFormAction(formData: FormData): Promise<void> {
  await createSubjectAction({
    code: String(formData.get("code") ?? ""),
    name: String(formData.get("name") ?? ""),
  });
}

export async function linkParentStudentFormAction(formData: FormData): Promise<void> {
  await linkParentStudentAction({
    parentEmail: String(formData.get("parentEmail") ?? ""),
    studentAdmissionNo: String(formData.get("studentAdmissionNo") ?? ""),
  });
}
