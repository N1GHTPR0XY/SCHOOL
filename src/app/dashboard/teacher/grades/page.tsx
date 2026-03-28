import { createExamFormAction, upsertExamGradeFormAction } from "@/actions/teacher";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Exam grades" };

export default async function TeacherGradesPage() {
  const user = await requireRoles([Role.TEACHER]);
  const profile = await prisma.teacherProfile.findUniqueOrThrow({
    where: { userId: user.id },
    include: {
      classSubjects: {
        include: {
          classSection: {
            include: {
              academicYear: true,
              schoolGrade: true,
              enrollments: { include: { student: { include: { user: true } } } },
              exams: true,
            },
          },
        },
      },
    },
  });

  const classOptions = profile.classSubjects.map((cs) => ({
    id: cs.classSectionId,
    label: `${cs.classSection.academicYear.label} ${cs.classSection.schoolGrade.name}-${cs.classSection.sectionName}`,
    enrollments: cs.classSection.enrollments,
    exams: cs.classSection.exams,
  }));

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Exams & results</h1>
        <p className="mt-1 text-sm text-zinc-500">Define exams and post scores to student and parent portals.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Create exam</h2>
        <form action={createExamFormAction} className="mt-4 grid max-w-xl gap-3">
          <select name="classSectionId" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value="">Class</option>
            {classOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <input name="name" placeholder="Exam name" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="term" placeholder="Term (optional)" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="maxScore" type="number" placeholder="Max score (default 100)" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="heldAt" type="datetime-local" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Create exam
          </button>
        </form>
      </section>

      {classOptions.map((c) => (
        <section key={c.id} className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">{c.label}</h2>
          {c.exams.map((exam) => (
            <div key={exam.id} className="mt-6 border-t border-zinc-100 pt-6 dark:border-zinc-800">
              <p className="text-sm font-medium">{exam.name}</p>
              <p className="text-xs text-zinc-500">Max {exam.maxScore}</p>
              <ul className="mt-4 space-y-3">
                {c.enrollments.map((e) => (
                  <li key={e.studentId} className="flex flex-wrap items-end gap-2 text-sm">
                    <span className="min-w-[140px]">{e.student.user.name}</span>
                    <form action={upsertExamGradeFormAction} className="flex flex-wrap gap-2">
                      <input type="hidden" name="examId" value={exam.id} />
                      <input type="hidden" name="studentProfileId" value={e.studentId} />
                      <input name="score" type="number" step="0.1" placeholder="Score" required className="w-24 rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950" />
                      <input name="remarks" placeholder="Remarks" className="flex-1 rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950" />
                      <button type="submit" className="rounded-lg bg-teal-700 px-3 py-1 text-xs text-white">
                        Save
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {c.exams.length === 0 ? <p className="mt-2 text-sm text-zinc-500">No exams for this class yet.</p> : null}
        </section>
      ))}
    </div>
  );
}
