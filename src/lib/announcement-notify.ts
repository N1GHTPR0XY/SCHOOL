import { AnnouncementAudience, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { notifyUsers } from "@/lib/notify";

export async function dispatchAnnouncementNotifications(params: {
  schoolId: string;
  audience: AnnouncementAudience;
  classSectionId?: string | null;
  title: string;
  body: string;
}) {
  const { schoolId, audience, classSectionId, title, body } = params;
  const snippet = body.slice(0, 280);

  if (audience === AnnouncementAudience.ALL) {
    const all = await prisma.user.findMany({
      where: { schoolId, active: true },
      select: { id: true },
    });
    await notifyUsers(
      all.map((u) => u.id),
      title,
      snippet,
      "ANNOUNCEMENT",
    );
    return;
  }

  if (audience === AnnouncementAudience.CLASS && classSectionId) {
    const enrollments = await prisma.enrollment.findMany({
      where: { classSectionId },
      include: { student: true },
    });
    const studentUserIds = enrollments.map((e) => e.student.userId);
    const parentLinks = await prisma.parentStudent.findMany({
      where: { studentId: { in: enrollments.map((e) => e.studentId) } },
      include: { parent: true },
    });
    const parentUserIds = parentLinks.map((p) => p.parent.userId);
    await notifyUsers(
      [...studentUserIds, ...parentUserIds],
      title,
      snippet,
      "ANNOUNCEMENT",
    );
    return;
  }

  if (audience === AnnouncementAudience.CLASS && !classSectionId) {
    return;
  }

  const role =
    audience === AnnouncementAudience.STUDENTS
      ? Role.STUDENT
      : audience === AnnouncementAudience.PARENTS
        ? Role.PARENT
        : Role.TEACHER;

  const users = await prisma.user.findMany({
    where: { schoolId, active: true, role },
    select: { id: true },
  });
  await notifyUsers(
    users.map((u) => u.id),
    title,
    snippet,
    "ANNOUNCEMENT",
  );
}
