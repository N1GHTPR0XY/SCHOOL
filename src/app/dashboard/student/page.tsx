import Link from "next/link";
import { Role } from "@/generated/prisma/enums";
import { announcementsForStudentUser } from "@/lib/announcement-feed";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Student overview" };

export default async function StudentHomePage() {
  const user = await requireRoles([Role.STUDENT]);
  const [student, notices, grades] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: {
        enrollments: {
          include: {
            classSection: {
              include: {
                academicYear: true,
                schoolGrade: true,
                timetableSlots: {
                  include: { subject: true },
                  orderBy: [{ dayOfWeek: "asc" }, { period: "asc" }],
                },
              },
            },
          },
        },
        attendances: { take: 10, orderBy: { date: "desc" } },
      },
    }),
    announcementsForStudentUser(user.id, 8),
    prisma.grade.findMany({
      where: { student: { userId: user.id } },
      orderBy: { id: "desc" },
      take: 8,
      include: { exam: true },
    }),
  ]);

  const enrollment = student?.enrollments[0];
  const cs = enrollment?.classSection;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Student dashboard</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Your class, timetable, attendance, grades, and notices. Use the{" "}
          <strong className="font-medium text-teal-800 dark:text-teal-300">chat button</strong> (bottom-right) for
          the AI homework assistant.
        </p>
      </div>

      {cs ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">Class</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {cs.academicYear.label} · {cs.schoolGrade.name} · Section {cs.sectionName}
          </p>
        </section>
      ) : null}

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-medium text-zinc-900 dark:text-zinc-50">Timetable highlights</h2>
        <ul className="mt-3 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
          {cs?.timetableSlots.map((t) => (
            <li key={t.id}>
              Day {t.dayOfWeek} · P{t.period} · {t.subject.name} ({t.startTime}–{t.endTime})
            </li>
          ))}
          {!cs?.timetableSlots.length ? <li className="text-zinc-500">No slots configured.</li> : null}
        </ul>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-medium text-zinc-900 dark:text-zinc-50">Recent attendance</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {student?.attendances.map((a) => (
            <li key={a.id} className="flex justify-between border-b border-zinc-100 py-2 dark:border-zinc-800">
              <span>{a.date.toLocaleDateString()}</span>
              <span className="text-teal-800 dark:text-teal-300">{a.status}</span>
            </li>
          ))}
          {!student?.attendances.length ? <li className="text-zinc-500">No records yet.</li> : null}
        </ul>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">Recent grades</h2>
          <Link href="/dashboard/student/assignments" className="text-sm text-teal-700 hover:underline dark:text-teal-400">
            Assignments
          </Link>
        </div>
        <ul className="mt-3 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
          {grades.map((g) => (
            <li key={g.id} className="flex justify-between border-b border-zinc-100 py-2 dark:border-zinc-800">
              <span>{g.exam.name}</span>
              <span className="font-medium text-teal-800 dark:text-teal-300">{g.score}</span>
            </li>
          ))}
          {!grades.length ? <li className="text-zinc-500">No exam grades yet.</li> : null}
        </ul>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">Notices</h2>
          <Link href="/news" className="text-sm text-teal-700 hover:underline dark:text-teal-400">
            Public news
          </Link>
        </div>
        <ul className="mt-3 space-y-4 text-sm">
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
    </div>
  );
}
