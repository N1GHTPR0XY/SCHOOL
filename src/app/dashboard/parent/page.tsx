import Link from "next/link";
import { Role } from "@/generated/prisma/enums";
import { announcementsForParentUser } from "@/lib/announcement-feed";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Parent overview" };

export default async function ParentHomePage() {
  const user = await requireRoles([Role.PARENT]);
  const [parent, notices] = await Promise.all([
    prisma.parentProfile.findUnique({
      where: { userId: user.id },
      include: {
        students: {
          include: {
            student: {
              include: {
                user: true,
                enrollments: {
                  include: {
                    classSection: { include: { academicYear: true, schoolGrade: true } },
                  },
                },
                grades: { take: 5, orderBy: { id: "desc" }, include: { exam: true } },
              },
            },
          },
        },
      },
    }),
    announcementsForParentUser(user.id, 8),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Family overview</h1>
      <p className="mt-1 text-sm text-zinc-500">Linked students and recent academic signals.</p>

      <section className="mt-8 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-50">School notices</h2>
          <Link href="/news" className="text-sm text-teal-700 hover:underline dark:text-teal-400">
            Public news
          </Link>
        </div>
        <ul className="mt-4 space-y-4 text-sm">
          {notices.map((n) => (
            <li key={n.id} className="border-b border-zinc-100 pb-3 last:border-0 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">
                {n.publishedAt.toLocaleDateString()} · {n.author.name ?? "Staff"}
              </p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{n.title}</p>
              <p className="mt-1 line-clamp-3 text-zinc-600 dark:text-zinc-400">{n.body}</p>
            </li>
          ))}
          {!notices.length ? <li className="text-zinc-500">No announcements for you yet.</li> : null}
        </ul>
      </section>

      <div className="mt-8 space-y-8">
        {parent?.students.map((link) => {
          const s = link.student;
          const en = s.enrollments[0]?.classSection;
          return (
            <section key={s.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-50">{s.user.name}</h2>
              <p className="text-sm text-zinc-500">Admission {s.admissionNo}</p>
              {en ? (
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  Class: {en.academicYear.label} {en.schoolGrade.name}-{en.sectionName}
                </p>
              ) : null}
              <h3 className="mt-4 text-sm font-medium text-zinc-800 dark:text-zinc-200">Recent exam grades</h3>
              <ul className="mt-2 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                {s.grades.map((g) => (
                  <li key={g.id}>
                    {g.exam.name}: {g.score}
                  </li>
                ))}
                {!s.grades.length ? <li>No grades posted yet.</li> : null}
              </ul>
            </section>
          );
        })}
        {!parent?.students.length ? <p className="text-zinc-500">No linked students. Ask an admin to connect your account.</p> : null}
      </div>
    </div>
  );
}
