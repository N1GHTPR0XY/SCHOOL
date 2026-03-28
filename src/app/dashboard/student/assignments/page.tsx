import { submitAssignmentFormAction } from "@/actions/student";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "My assignments" };

export default async function StudentAssignmentsPage() {
  const user = await requireRoles([Role.STUDENT]);
  const student = await prisma.studentProfile.findUniqueOrThrow({
    where: { userId: user.id },
    include: {
      enrollments: { select: { classSectionId: true } },
    },
  });
  const classIds = student.enrollments.map((e) => e.classSectionId);
  const assignments = await prisma.assignment.findMany({
    where: { classSectionId: { in: classIds } },
    orderBy: { dueAt: "asc" },
    include: {
      submissions: { where: { studentId: student.id } },
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Assignments</h1>
      <p className="mt-1 text-sm text-zinc-500">Submit work and track feedback from teachers.</p>
      <ul className="mt-8 space-y-8">
        {assignments.map((a) => {
          const sub = a.submissions[0];
          return (
            <li key={a.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{a.title}</p>
              <p className="text-xs text-zinc-500">Due {a.dueAt.toLocaleString()}</p>
              {a.description ? <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{a.description}</p> : null}
              {sub ? (
                <div className="mt-4 rounded-lg bg-zinc-50 p-3 text-sm dark:bg-zinc-950">
                  <p className="text-zinc-500">Your submission ({sub.status})</p>
                  <p className="mt-1 whitespace-pre-wrap">{sub.content}</p>
                  {sub.score != null ? <p className="mt-2 text-teal-800 dark:text-teal-300">Score: {sub.score}</p> : null}
                  {sub.feedback ? <p className="mt-1 text-zinc-600">Feedback: {sub.feedback}</p> : null}
                </div>
              ) : null}
              <form action={submitAssignmentFormAction} className="mt-4 space-y-2">
                <input type="hidden" name="assignmentId" value={a.id} />
                <textarea
                  name="content"
                  placeholder="Your answer or submission notes"
                  required
                  rows={4}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
                  defaultValue={sub?.content}
                />
                <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-sm text-white">
                  {sub ? "Update submission" : "Submit"}
                </button>
              </form>
            </li>
          );
        })}
        {assignments.length === 0 ? <li className="text-zinc-500">No assignments.</li> : null}
      </ul>
    </div>
  );
}
