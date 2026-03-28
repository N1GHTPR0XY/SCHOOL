"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AnnouncementAudience, AttendanceStatus, Role, SubmissionStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";
import { notifyUser, notifyParentsOfStudent } from "@/lib/notify";
import { audit } from "@/lib/audit";
import { dispatchAnnouncementNotifications } from "@/lib/announcement-notify";

async function teacherContext() {
  const user = await requireRoles([Role.TEACHER]);
  const profile = await prisma.teacherProfile.findUniqueOrThrow({
    where: { userId: user.id },
    select: { id: true },
  });
  return { userId: user.id, teacherId: profile.id };
}

export async function setAttendanceAction(input: unknown) {
  const { userId, teacherId } = await teacherContext();
  const schema = z.object({
    studentProfileId: z.string(),
    classSectionId: z.string(),
    date: z.string(),
    status: z.nativeEnum(AttendanceStatus),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid attendance." };

  const teaches = await prisma.classSectionSubject.findFirst({
    where: { teacherId, classSectionId: parsed.data.classSectionId },
  });
  if (!teaches) return { ok: false as const, error: "You do not teach this class." };

  const student = await prisma.studentProfile.findFirst({
    where: {
      id: parsed.data.studentProfileId,
      enrollments: { some: { classSectionId: parsed.data.classSectionId } },
    },
  });
  if (!student) return { ok: false as const, error: "Student not in class." };

  await prisma.attendance.upsert({
    where: {
      studentId_classSectionId_date: {
        studentId: student.id,
        classSectionId: parsed.data.classSectionId,
        date: new Date(parsed.data.date),
      },
    },
    create: {
      studentId: student.id,
      classSectionId: parsed.data.classSectionId,
      date: new Date(parsed.data.date),
      status: parsed.data.status,
      markedById: userId,
    },
    update: { status: parsed.data.status, markedById: userId },
  });

  await notifyParentsOfStudent(
    student.id,
    "Attendance update",
    `Status for ${parsed.data.date}: ${parsed.data.status}`,
    "ATTENDANCE",
  );

  await audit({ actorId: userId, action: "ATTENDANCE_SET", entity: "Attendance" });
  revalidatePath("/dashboard/teacher/attendance");
  revalidatePath("/dashboard/student");
  revalidatePath("/dashboard/parent");
  return { ok: true as const };
}

export async function createAssignmentAction(input: unknown) {
  const { userId, teacherId } = await teacherContext();
  const schema = z.object({
    classSectionId: z.string(),
    title: z.string().min(1),
    description: z.string().optional(),
    dueAt: z.string(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid assignment." };

  const teaches = await prisma.classSectionSubject.findFirst({
    where: { teacherId, classSectionId: parsed.data.classSectionId },
  });
  if (!teaches) return { ok: false as const, error: "You do not teach this class." };

  const a = await prisma.assignment.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      dueAt: new Date(parsed.data.dueAt),
      classSectionId: parsed.data.classSectionId,
      teacherId,
    },
  });

  const enrollments = await prisma.enrollment.findMany({
    where: { classSectionId: parsed.data.classSectionId },
    include: { student: true },
  });
  for (const e of enrollments) {
    await notifyUser({
      userId: e.student.userId,
      title: "New assignment",
      body: `${parsed.data.title} — due ${parsed.data.dueAt}`,
      type: "ASSIGNMENT",
    });
  }

  await audit({ actorId: userId, action: "ASSIGNMENT_CREATE", entity: "Assignment", entityId: a.id });
  revalidatePath("/dashboard/teacher/assignments");
  revalidatePath("/dashboard/student");
  return { ok: true as const };
}

export async function gradeSubmissionAction(input: unknown) {
  const { userId, teacherId } = await teacherContext();
  const schema = z.object({
    submissionId: z.string(),
    score: z.coerce.number().min(0),
    feedback: z.string().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid grade." };

  const sub = await prisma.submission.findFirst({
    where: { id: parsed.data.submissionId },
    include: { assignment: true, student: true },
  });
  if (!sub || sub.assignment.teacherId !== teacherId) {
    return { ok: false as const, error: "Submission not found." };
  }

  await prisma.submission.update({
    where: { id: sub.id },
    data: {
      score: parsed.data.score,
      feedback: parsed.data.feedback,
      status: SubmissionStatus.GRADED,
    },
  });

  await notifyUser({
    userId: sub.student.userId,
    title: "Assignment graded",
    body: `${sub.assignment.title}: score ${parsed.data.score}`,
    type: "GRADE",
  });
  await notifyParentsOfStudent(
    sub.studentId,
    "Assignment graded",
    `${sub.assignment.title}: score ${parsed.data.score}`,
    "GRADE",
  );

  await audit({ actorId: userId, action: "SUBMISSION_GRADE", entity: "Submission", entityId: sub.id });
  revalidatePath("/dashboard/teacher/assignments");
  revalidatePath("/dashboard/student");
  return { ok: true as const };
}

export async function upsertExamGradeAction(input: unknown) {
  const { userId, teacherId } = await teacherContext();
  const schema = z.object({
    examId: z.string(),
    studentProfileId: z.string(),
    score: z.coerce.number().min(0),
    remarks: z.string().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid exam grade." };

  const exam = await prisma.exam.findFirst({
    where: { id: parsed.data.examId },
    include: {
      classSection: {
        include: { classSubjects: { where: { teacherId } } },
      },
    },
  });
  if (!exam || exam.classSection.classSubjects.length === 0) {
    return { ok: false as const, error: "Exam not found for your classes." };
  }

  const student = await prisma.studentProfile.findFirst({
    where: {
      id: parsed.data.studentProfileId,
      enrollments: { some: { classSectionId: exam.classSectionId } },
    },
  });
  if (!student) return { ok: false as const, error: "Student not in exam class." };

  await prisma.grade.upsert({
    where: { studentId_examId: { studentId: student.id, examId: exam.id } },
    create: {
      examId: exam.id,
      studentId: student.id,
      score: parsed.data.score,
      remarks: parsed.data.remarks,
    },
    update: { score: parsed.data.score, remarks: parsed.data.remarks },
  });

  await notifyUser({
    userId: student.userId,
    title: "Exam result posted",
    body: `${exam.name}: ${parsed.data.score}`,
    type: "EXAM",
  });
  await notifyParentsOfStudent(
    student.id,
    "Exam result posted",
    `${exam.name}: ${parsed.data.score}`,
    "EXAM",
  );

  await audit({ actorId: userId, action: "EXAM_GRADE", entity: "Grade", entityId: exam.id });
  revalidatePath("/dashboard/teacher/grades");
  revalidatePath("/dashboard/student");
  revalidatePath("/dashboard/parent");
  return { ok: true as const };
}

export async function createExamAction(input: unknown) {
  const { userId, teacherId } = await teacherContext();
  const schema = z.object({
    classSectionId: z.string(),
    name: z.string().min(1),
    term: z.string().optional(),
    maxScore: z.coerce.number().positive().optional(),
    heldAt: z.string().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid exam." };

  const teaches = await prisma.classSectionSubject.findFirst({
    where: { teacherId, classSectionId: parsed.data.classSectionId },
  });
  if (!teaches) return { ok: false as const, error: "You do not teach this class." };

  const section = await prisma.classSection.findUniqueOrThrow({
    where: { id: parsed.data.classSectionId },
    select: { academicYearId: true },
  });

  const exam = await prisma.exam.create({
    data: {
      name: parsed.data.name,
      term: parsed.data.term,
      maxScore: parsed.data.maxScore ?? 100,
      heldAt: parsed.data.heldAt ? new Date(parsed.data.heldAt) : null,
      classSectionId: parsed.data.classSectionId,
      academicYearId: section.academicYearId,
    },
  });

  await audit({ actorId: userId, action: "EXAM_CREATE", entity: "Exam", entityId: exam.id });
  revalidatePath("/dashboard/teacher/grades");
  return { ok: true as const };
}

export async function createTeacherClassAnnouncementAction(input: unknown) {
  const { userId, teacherId } = await teacherContext();
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { schoolId: true },
  });
  const schema = z.object({
    classSectionId: z.string(),
    title: z.string().min(1),
    body: z.string().min(1),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid announcement." };

  const teaches = await prisma.classSectionSubject.findFirst({
    where: { teacherId, classSectionId: parsed.data.classSectionId },
  });
  if (!teaches) return { ok: false as const, error: "You do not teach this class." };

  const cs = await prisma.classSection.findFirst({
    where: { id: parsed.data.classSectionId, academicYear: { schoolId: me.schoolId } },
  });
  if (!cs) return { ok: false as const, error: "Invalid class section." };

  await prisma.announcement.create({
    data: {
      title: parsed.data.title,
      body: parsed.data.body,
      audience: AnnouncementAudience.CLASS,
      authorId: userId,
      classSectionId: parsed.data.classSectionId,
    },
  });

  await dispatchAnnouncementNotifications({
    schoolId: me.schoolId,
    audience: AnnouncementAudience.CLASS,
    classSectionId: parsed.data.classSectionId,
    title: parsed.data.title,
    body: parsed.data.body,
  });

  await audit({ actorId: userId, action: "TEACHER_ANNOUNCEMENT", entity: "Announcement" });
  revalidatePath("/dashboard/teacher/announcements");
  revalidatePath("/news");
  revalidatePath("/dashboard/student");
  revalidatePath("/dashboard/parent");
  return { ok: true as const };
}

export async function createTeacherClassAnnouncementFormAction(formData: FormData): Promise<void> {
  await createTeacherClassAnnouncementAction({
    classSectionId: String(formData.get("classSectionId") ?? ""),
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
  });
}

export async function setAttendanceFormAction(formData: FormData): Promise<void> {
  await setAttendanceAction({
    studentProfileId: String(formData.get("studentProfileId") ?? ""),
    classSectionId: String(formData.get("classSectionId") ?? ""),
    date: String(formData.get("date") ?? ""),
    status: String(formData.get("status") ?? "") as AttendanceStatus,
  });
}

export async function createAssignmentFormAction(formData: FormData): Promise<void> {
  await createAssignmentAction({
    classSectionId: String(formData.get("classSectionId") ?? ""),
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? "") || undefined,
    dueAt: String(formData.get("dueAt") ?? ""),
  });
}

export async function gradeSubmissionFormAction(formData: FormData): Promise<void> {
  await gradeSubmissionAction({
    submissionId: String(formData.get("submissionId") ?? ""),
    score: Number(formData.get("score")),
    feedback: String(formData.get("feedback") ?? "") || undefined,
  });
}

export async function upsertExamGradeFormAction(formData: FormData): Promise<void> {
  await upsertExamGradeAction({
    examId: String(formData.get("examId") ?? ""),
    studentProfileId: String(formData.get("studentProfileId") ?? ""),
    score: Number(formData.get("score")),
    remarks: String(formData.get("remarks") ?? "") || undefined,
  });
}

export async function createExamFormAction(formData: FormData): Promise<void> {
  await createExamAction({
    classSectionId: String(formData.get("classSectionId") ?? ""),
    name: String(formData.get("name") ?? ""),
    term: String(formData.get("term") ?? "") || undefined,
    maxScore: formData.get("maxScore") ? Number(formData.get("maxScore")) : undefined,
    heldAt: String(formData.get("heldAt") ?? "") || undefined,
  });
}
