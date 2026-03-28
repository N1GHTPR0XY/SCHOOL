"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";
import { audit } from "@/lib/audit";

const createSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(8),
  role: z.nativeEnum(Role),
});

export async function createUserAction(input: unknown) {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid user data." };

  const email = parsed.data.email.toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return { ok: false as const, error: "Email already in use." };

  const passwordHash = bcrypt.hashSync(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      name: parsed.data.name,
      passwordHash,
      role: parsed.data.role,
      schoolId: me.schoolId,
    },
  });

  if (parsed.data.role === Role.TEACHER) {
    await prisma.teacherProfile.create({ data: { userId: user.id } });
  } else if (parsed.data.role === Role.STUDENT) {
    await prisma.studentProfile.create({ data: { userId: user.id } });
  } else if (parsed.data.role === Role.PARENT) {
    await prisma.parentProfile.create({ data: { userId: user.id } });
  }

  await audit({
    actorId: admin.id,
    action: "USER_CREATE",
    entity: "User",
    entityId: user.id,
    meta: { role: user.role },
  });

  revalidatePath("/dashboard/admin/users");
  return { ok: true as const };
}

export async function createUserFormAction(formData: FormData): Promise<void> {
  await createUserAction({
    email: String(formData.get("email") ?? ""),
    name: String(formData.get("name") ?? ""),
    password: String(formData.get("password") ?? ""),
    role: String(formData.get("role") ?? "") as Role,
  });
}

export async function setUserActiveAction(userId: string, active: boolean) {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });
  await prisma.user.update({
    where: { id: userId, schoolId: me.schoolId },
    data: { active },
  });
  await audit({ actorId: admin.id, action: "USER_ACTIVE", entity: "User", entityId: userId, meta: { active } });
  revalidatePath("/dashboard/admin/users");
  return { ok: true as const };
}

export async function setUserActiveFormAction(formData: FormData): Promise<void> {
  const userId = String(formData.get("userId") ?? "");
  const active = String(formData.get("active") ?? "") === "true";
  await setUserActiveAction(userId, active);
}
