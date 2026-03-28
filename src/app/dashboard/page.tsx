import { redirect } from "next/navigation";
import { Role } from "@/generated/prisma/enums";
import { requireUser } from "@/lib/session";

export default async function DashboardIndexPage() {
  const user = await requireUser();
  if (user.role === Role.ADMIN) redirect("/dashboard/admin");
  if (user.role === Role.TEACHER) redirect("/dashboard/teacher");
  if (user.role === Role.STUDENT) redirect("/dashboard/student");
  if (user.role === Role.PARENT) redirect("/dashboard/parent");
  redirect("/login");
}
