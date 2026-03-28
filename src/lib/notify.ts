import { prisma } from "@/lib/prisma";

export async function notifyUser(input: {
  userId: string;
  title: string;
  body: string;
  type: string;
}) {
  await prisma.notification.create({ data: input });
}

export async function notifyUsers(userIds: string[], title: string, body: string, type: string) {
  const unique = [...new Set(userIds)].filter(Boolean);
  if (unique.length === 0) return;
  await prisma.notification.createMany({
    data: unique.map((userId) => ({ userId, title, body, type })),
  });
}

export async function notifyClassStudents(classSectionId: string, title: string, body: string, type: string) {
  const enrollments = await prisma.enrollment.findMany({
    where: { classSectionId },
    include: { student: true },
  });
  const ids = enrollments.map((e) => e.student.userId);
  await notifyUsers(ids, title, body, type);
}

export async function notifyParentsOfStudent(studentProfileId: string, title: string, body: string, type: string) {
  const links = await prisma.parentStudent.findMany({
    where: { studentId: studentProfileId },
    include: { parent: true },
  });
  const ids = links.map((l) => l.parent.userId);
  await notifyUsers(ids, title, body, type);
}
