import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Teacher overview" };

export default async function TeacherHomePage() {
  const user = await requireRoles([Role.TEACHER]);
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: {
      classSubjects: {
        include: {
          classSection: { include: { academicYear: true, schoolGrade: true } },
          subject: true,
        },
      },
      assignments: { take: 5, orderBy: { createdAt: "desc" } },
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Teacher workspace</h1>
      <p className="mt-1 text-sm text-zinc-500">Your assigned classes and recent assignments.</p>

      <section className="mt-8">
        <h2 className="text-lg font-medium">My classes</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {profile?.classSubjects.map((cs) => (
            <li key={cs.id} className="rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-800">
              {cs.classSection.academicYear.label} {cs.classSection.schoolGrade.name}-{cs.classSection.sectionName} ·{" "}
              {cs.subject.name}
            </li>
          ))}
          {!profile?.classSubjects.length ? <li className="text-zinc-500">No class assignments yet.</li> : null}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-medium">Recent assignments</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {profile?.assignments.map((a) => (
            <li key={a.id} className="rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-800">
              {a.title} — due {a.dueAt.toLocaleDateString()}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
