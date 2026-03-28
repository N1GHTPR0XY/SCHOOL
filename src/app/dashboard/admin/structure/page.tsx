import {
  createAcademicYearFormAction,
  createClassSectionFormAction,
  createSchoolGradeFormAction,
} from "@/actions/admin-structure";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Classes & years" };

export default async function AdminStructurePage() {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });

  const [years, grades, sections] = await Promise.all([
    prisma.academicYear.findMany({ where: { schoolId: me.schoolId }, orderBy: { startsOn: "desc" } }),
    prisma.schoolGrade.findMany({ where: { schoolId: me.schoolId }, orderBy: { order: "asc" } }),
    prisma.classSection.findMany({
      where: { academicYear: { schoolId: me.schoolId } },
      include: { academicYear: true, schoolGrade: true },
      orderBy: [{ academicYear: { label: "desc" } }, { schoolGrade: { order: "asc" } }],
    }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Academic structure</h1>
        <p className="mt-1 text-sm text-zinc-500">Years, grades, and class sections for enrollments.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Academic year</h2>
        <form action={createAcademicYearFormAction} className="mt-4 grid max-w-lg gap-3">
          <input name="label" placeholder="Label e.g. 2025-2026" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="startsOn" type="date" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="endsOn" type="date" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <label className="flex items-center gap-2 text-sm">
            <input name="isCurrent" type="checkbox" /> Set as current year
          </label>
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Add year
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">School grade</h2>
        <form action={createSchoolGradeFormAction} className="mt-4 grid max-w-lg gap-3">
          <input name="name" placeholder="e.g. Grade 10" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="order" type="number" placeholder="Sort order (optional)" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Add grade
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Class section</h2>
        <form action={createClassSectionFormAction} className="mt-4 grid max-w-lg gap-3">
          <input name="sectionName" placeholder="Section e.g. A" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <select name="academicYearId" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value="">Academic year</option>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {y.label}
              </option>
            ))}
          </select>
          <select name="schoolGradeId" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value="">Grade</option>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Add section
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Existing sections</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {sections.map((s) => (
            <li key={s.id} className="rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-800">
              {s.academicYear.label} · {s.schoolGrade.name} · Section {s.sectionName}{" "}
              <span className="text-zinc-400">({s.id.slice(0, 8)}…)</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
