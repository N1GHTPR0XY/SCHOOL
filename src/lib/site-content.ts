import { prisma } from "@/lib/prisma";

export async function getSiteContentByKey(key: string) {
  return prisma.siteContent.findUnique({ where: { key } });
}

export async function getSchoolIdForUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { schoolId: true },
  });
  return user?.schoolId ?? null;
}
