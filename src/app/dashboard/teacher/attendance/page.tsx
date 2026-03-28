import { setAttendanceFormAction } from "@/actions/teacher";
import { AttendanceStatus, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Attendance" };

export default async function TeacherAttendancePage() {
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
            },
          },
        },
      },
    },
  });

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Attendance</h1>
      <p className="mt-1 text-sm text-zinc-500">Mark daily attendance for students in your classes.</p>

      <div className="mt-8 space-y-10">
        {profile.classSubjects.map((cs) => (
          <section key={cs.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-medium text-zinc-900 dark:text-zinc-50">
              {cs.classSection.academicYear.label} {cs.classSection.schoolGrade.name}-{cs.classSection.sectionName}
            </h2>
            <ul className="mt-4 space-y-4">
              {cs.classSection.enrollments.map((e) => (
                <li key={e.id} className="flex flex-wrap items-end gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <div className="min-w-[160px] flex-1">
                    <p className="text-sm font-medium">{e.student.user.name}</p>
                    <p className="text-xs text-zinc-500">{e.student.admissionNo}</p>
                  </div>
                  <form action={setAttendanceFormAction} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="studentProfileId" value={e.studentId} />
                    <input type="hidden" name="classSectionId" value={cs.classSectionId} />
                    <label className="text-xs text-zinc-500">
                      Date
                      <input name="date" type="date" defaultValue={today} className="ml-1 rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950" />
                    </label>
                    <select name="status" className="rounded border px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950">
                      <option value={AttendanceStatus.PRESENT}>Present</option>
                      <option value={AttendanceStatus.ABSENT}>Absent</option>
                      <option value={AttendanceStatus.LATE}>Late</option>
                      <option value={AttendanceStatus.EXCUSED}>Excused</option>
                    </select>
                    <button type="submit" className="rounded-lg bg-teal-700 px-3 py-1 text-xs text-white">
                      Save
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
