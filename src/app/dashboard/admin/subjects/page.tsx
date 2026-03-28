import { createSubjectFormAction } from "@/actions/admin-structure";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Subjects" };

export default async function AdminSubjectsPage() {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });
  const subjects = await prisma.subject.findMany({
    where: { schoolId: me.schoolId },
    orderBy: { code: "asc" },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Subjects</h1>
        <p className="mt-1 text-sm text-zinc-500">Catalog used for timetables and teacher assignments.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Add subject</h2>
        <form action={createSubjectFormAction} className="mt-4 flex max-w-lg flex-wrap gap-3">
          <input name="code" placeholder="Code" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="name" placeholder="Name" required className="flex-1 rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-sm text-white">
            Add
          </button>
        </form>
      </section>

      <ul className="space-y-2 text-sm">
        {subjects.map((s) => (
          <li key={s.id} className="rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-800">
            <span className="font-mono text-teal-800 dark:text-teal-300">{s.code}</span> — {s.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
