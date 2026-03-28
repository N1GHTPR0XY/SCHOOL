import { AnnouncementAudience } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export async function announcementsForStudentUser(userId: string, take = 15) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    include: { enrollments: { select: { classSectionId: true } } },
  });
  const classIds = student?.enrollments.map((e) => e.classSectionId) ?? [];

  const orConditions: Prisma.AnnouncementWhereInput[] = [
    { audience: AnnouncementAudience.ALL },
    { audience: AnnouncementAudience.STUDENTS },
  ];
  if (classIds.length > 0) {
    orConditions.push({
      audience: AnnouncementAudience.CLASS,
      classSectionId: { in: classIds },
    });
  }

  return prisma.announcement.findMany({
    where: { OR: orConditions },
    orderBy: { publishedAt: "desc" },
    take,
    include: { author: { select: { name: true } } },
  });
}

export async function announcementsForParentUser(userId: string, take = 15) {
  const parent = await prisma.parentProfile.findUnique({
    where: { userId },
    include: {
      students: {
        include: {
          student: { include: { enrollments: { select: { classSectionId: true } } } },
        },
      },
    },
  });
  const classIds = [
    ...new Set(
      parent?.students.flatMap((l) => l.student.enrollments.map((e) => e.classSectionId)) ?? [],
    ),
  ];

  const orConditions: Prisma.AnnouncementWhereInput[] = [
    { audience: AnnouncementAudience.ALL },
    { audience: AnnouncementAudience.PARENTS },
  ];
  if (classIds.length > 0) {
    orConditions.push({
      audience: AnnouncementAudience.CLASS,
      classSectionId: { in: classIds },
    });
  }

  return prisma.announcement.findMany({
    where: { OR: orConditions },
    orderBy: { publishedAt: "desc" },
    take,
    include: { author: { select: { name: true } } },
  });
}
