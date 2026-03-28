import { createAnnouncementFormAction } from "@/actions/admin-announcements";
import { AnnouncementAudience, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Announcements" };

export default async function AdminAnnouncementsPage() {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });
  const [items, sections] = await Promise.all([
    prisma.announcement.findMany({
      orderBy: { publishedAt: "desc" },
      take: 20,
      where: { author: { schoolId: me.schoolId } },
    }),
    prisma.classSection.findMany({
      where: { academicYear: { schoolId: me.schoolId } },
      include: { academicYear: true, schoolGrade: true },
    }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Announcements</h1>
        <p className="mt-1 text-sm text-zinc-500">Publish to the public news feed and notify selected roles.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Compose</h2>
        <form action={createAnnouncementFormAction} className="mt-4 grid max-w-xl gap-3">
          <input name="title" placeholder="Title" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <textarea name="body" placeholder="Body" required rows={5} className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <select name="audience" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value={AnnouncementAudience.ALL}>Everyone</option>
            <option value={AnnouncementAudience.STUDENTS}>Students</option>
            <option value={AnnouncementAudience.PARENTS}>Parents</option>
            <option value={AnnouncementAudience.TEACHERS}>Teachers</option>
            <option value={AnnouncementAudience.CLASS}>Single class</option>
          </select>
          <select name="classSectionId" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value="">Class (for “Single class” only)</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.academicYear.label} {s.schoolGrade.name}-{s.sectionName}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Publish
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Recent</h2>
        <ul className="mt-4 space-y-4 text-sm">
          {items.map((a) => (
            <li key={a.id} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">
                {a.publishedAt.toLocaleString()} · {a.audience}
              </p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{a.title}</p>
              <p className="mt-2 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">{a.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
