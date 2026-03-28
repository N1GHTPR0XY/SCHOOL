import { createTeacherClassAnnouncementFormAction } from "@/actions/teacher";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Class announcements" };

export default async function TeacherAnnouncementsPage() {
  const user = await requireRoles([Role.TEACHER]);
  const profile = await prisma.teacherProfile.findUniqueOrThrow({
    where: { userId: user.id },
    include: {
      classSubjects: {
        include: {
          classSection: { include: { academicYear: true, schoolGrade: true } },
        },
      },
    },
  });

  const recent = await prisma.announcement.findMany({
    where: { authorId: user.id },
    orderBy: { publishedAt: "desc" },
    take: 15,
  });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Class announcements</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Post updates to a class you teach. Students and linked parents are notified.
        </p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">New announcement</h2>
        <form action={createTeacherClassAnnouncementFormAction} className="mt-4 grid max-w-xl gap-3">
          <select name="classSectionId" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value="">Select class</option>
            {profile.classSubjects.map((cs) => (
              <option key={cs.id} value={cs.classSectionId}>
                {cs.classSection.academicYear.label} {cs.classSection.schoolGrade.name}-{cs.classSection.sectionName}
              </option>
            ))}
          </select>
          <input name="title" placeholder="Title" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <textarea name="body" placeholder="Message" required rows={5} className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Publish to class
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Your recent posts</h2>
        <ul className="mt-4 space-y-4 text-sm">
          {recent.map((a) => (
            <li key={a.id} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">{a.publishedAt.toLocaleString()}</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{a.title}</p>
              <p className="mt-2 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">{a.body}</p>
            </li>
          ))}
          {recent.length === 0 ? <li className="text-zinc-500">No announcements yet.</li> : null}
        </ul>
      </section>
    </div>
  );
}
