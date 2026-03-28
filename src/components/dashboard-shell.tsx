import Link from "next/link";
import type { Role } from "@/generated/prisma/enums";
import { SignOutButton } from "@/components/sign-out-button";

const nav: Record<Role, { href: string; label: string }[]> = {
  ADMIN: [
    { href: "/dashboard/notifications", label: "Notifications" },
    { href: "/dashboard/messages", label: "Messages" },
    { href: "/dashboard/admin", label: "Overview" },
    { href: "/dashboard/admin/users", label: "Users" },
    { href: "/dashboard/admin/structure", label: "Classes" },
    { href: "/dashboard/admin/subjects", label: "Subjects" },
    { href: "/dashboard/admin/announcements", label: "Announcements" },
    { href: "/dashboard/admin/content", label: "Site content" },
    { href: "/dashboard/admin/inquiries", label: "Inquiries" },
    { href: "/dashboard/admin/fees", label: "Fees" },
  ],
  TEACHER: [
    { href: "/dashboard/notifications", label: "Notifications" },
    { href: "/dashboard/messages", label: "Messages" },
    { href: "/dashboard/teacher", label: "Overview" },
    { href: "/dashboard/teacher/attendance", label: "Attendance" },
    { href: "/dashboard/teacher/assignments", label: "Assignments" },
    { href: "/dashboard/teacher/grades", label: "Grades" },
    { href: "/dashboard/teacher/announcements", label: "Class posts" },
  ],
  STUDENT: [
    { href: "/dashboard/notifications", label: "Notifications" },
    { href: "/dashboard/messages", label: "Messages" },
    { href: "/dashboard/student", label: "Overview" },
    { href: "/dashboard/student/assignments", label: "Assignments" },
    { href: "/dashboard/student/fees", label: "Fees" },
  ],
  PARENT: [
    { href: "/dashboard/notifications", label: "Notifications" },
    { href: "/dashboard/messages", label: "Messages" },
    { href: "/dashboard/parent", label: "Overview" },
    { href: "/dashboard/parent/children", label: "Children" },
  ],
};

export function DashboardShell({
  role,
  name,
  children,
}: {
  role: Role;
  name: string | null | undefined;
  children: React.ReactNode;
}) {
  const items = nav[role] ?? [];

  return (
    <div className="flex min-h-[calc(100vh-0px)] flex-col md:flex-row">
      <aside className="w-full border-b border-zinc-200 bg-zinc-50 md:w-56 md:border-b-0 md:border-r dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-1 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Signed in</p>
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">{name || "User"}</p>
          <p className="text-xs text-zinc-500">{role.toLowerCase()}</p>
          <div className="my-2 h-px bg-zinc-200 dark:bg-zinc-800" />
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-2 py-2 text-sm text-zinc-700 hover:bg-white hover:text-teal-800 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-teal-300"
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-4">
            <SignOutButton />
          </div>
          <Link href="/" className="mt-2 text-xs text-zinc-500 hover:text-teal-700">
            ← Public site
          </Link>
        </div>
      </aside>
      <main className="flex-1 bg-zinc-50/50 p-6 dark:bg-zinc-950">{children}</main>
    </div>
  );
}
