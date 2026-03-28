import { createAssignmentFormAction, gradeSubmissionFormAction } from "@/actions/teacher";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Assignments" };

export default async function TeacherAssignmentsPage() {
  const user = await requireRoles([Role.TEACHER]);
  const profile = await prisma.teacherProfile.findUniqueOrThrow({
    where: { userId: user.id },
    include: {
      classSubjects: {
        include: {
          classSection: { include: { academicYear: true, schoolGrade: true } },
        },
      },
      assignments: {
        orderBy: { createdAt: "desc" },
        include: {
          submissions: { include: { student: { include: { user: true } } } },
        },
      },
    },
  });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Assignments</h1>
        <p className="mt-1 text-sm text-zinc-500">Create tasks and grade student submissions.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">New assignment</h2>
        <form action={createAssignmentFormAction} className="mt-4 grid max-w-xl gap-3">
          <select name="classSectionId" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value="">Class</option>
            {profile.classSubjects.map((cs) => (
              <option key={cs.id} value={cs.classSectionId}>
                {cs.classSection.academicYear.label} {cs.classSection.schoolGrade.name}-{cs.classSection.sectionName}
              </option>
            ))}
          </select>
          <input name="title" placeholder="Title" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <textarea name="description" placeholder="Description" rows={3} className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="dueAt" type="datetime-local" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Publish assignment
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Submissions</h2>
        <div className="mt-4 space-y-8">
          {profile.assignments.map((a) => (
            <div key={a.id} className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{a.title}</p>
              <p className="text-xs text-zinc-500">Due {a.dueAt.toLocaleString()}</p>
              <ul className="mt-4 space-y-4 text-sm">
                {a.submissions.map((s) => (
                  <li key={s.id} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
                    <p className="font-medium">{s.student.user.name}</p>
                    <p className="mt-1 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">{s.content}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Status: {s.status}
                      {s.score != null ? ` · Score: ${s.score}` : ""}
                    </p>
                    <form action={gradeSubmissionFormAction} className="mt-3 flex flex-wrap gap-2">
                      <input type="hidden" name="submissionId" value={s.id} />
                      <input name="score" type="number" step="0.1" placeholder="Score" required className="w-24 rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950" />
                      <input name="feedback" placeholder="Feedback" className="flex-1 rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950" />
                      <button type="submit" className="rounded-lg bg-teal-700 px-3 py-1 text-xs text-white">
                        Grade
                      </button>
                    </form>
                  </li>
                ))}
                {a.submissions.length === 0 ? <li className="text-zinc-500">No submissions yet.</li> : null}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
