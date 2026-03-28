"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Role, SubmissionStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";
import { audit } from "@/lib/audit";

export async function submitAssignmentAction(input: unknown) {
  const user = await requireRoles([Role.STUDENT]);
  const student = await prisma.studentProfile.findUniqueOrThrow({
    where: { userId: user.id },
    select: { id: true },
  });

  const schema = z.object({
    assignmentId: z.string(),
    content: z.string().min(1),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid submission." };

  const assignment = await prisma.assignment.findFirst({
    where: { id: parsed.data.assignmentId },
    include: { classSection: { include: { enrollments: { where: { studentId: student.id } } } } },
  });
  if (!assignment || assignment.classSection.enrollments.length === 0) {
    return { ok: false as const, error: "Assignment not available." };
  }

  await prisma.submission.upsert({
    where: {
      assignmentId_studentId: { assignmentId: assignment.id, studentId: student.id },
    },
    create: {
      assignmentId: assignment.id,
      studentId: student.id,
      content: parsed.data.content,
      status: SubmissionStatus.SUBMITTED,
    },
    update: {
      content: parsed.data.content,
      status: SubmissionStatus.SUBMITTED,
      submittedAt: new Date(),
    },
  });

  await audit({ actorId: user.id, action: "ASSIGNMENT_SUBMIT", entity: "Submission", entityId: assignment.id });
  revalidatePath("/dashboard/student/assignments");
  revalidatePath("/dashboard/teacher/assignments");
  return { ok: true as const };
}

export async function submitAssignmentFormAction(formData: FormData): Promise<void> {
  await submitAssignmentAction({
    assignmentId: String(formData.get("assignmentId") ?? ""),
    content: String(formData.get("content") ?? ""),
  });
}
