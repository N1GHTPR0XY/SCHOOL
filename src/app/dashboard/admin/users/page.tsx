import { createUserFormAction, setUserActiveFormAction } from "@/actions/admin-users";
import { linkParentStudentFormAction } from "@/actions/admin-structure";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Users" };

export default async function AdminUsersPage() {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });
  const users = await prisma.user.findMany({
    where: { schoolId: me.schoolId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Users</h1>
        <p className="mt-1 text-sm text-zinc-500">Create accounts and manage access for your school.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Add user</h2>
        <form action={createUserFormAction} className="mt-4 grid max-w-lg gap-3">
          <input
            name="name"
            placeholder="Full name"
            required
            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
          <input
            name="email"
            type="email"
            placeholder="Email"
            required
            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
          <input
            name="password"
            type="password"
            placeholder="Password (min 8)"
            required
            minLength={8}
            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
          <select name="role" className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value={Role.ADMIN}>Admin</option>
            <option value={Role.TEACHER}>Teacher</option>
            <option value={Role.STUDENT}>Student</option>
            <option value={Role.PARENT}>Parent</option>
          </select>
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm font-medium text-white">
            Create user
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Link parent to student</h2>
        <form action={linkParentStudentFormAction} className="mt-4 grid max-w-lg gap-3">
          <input
            name="parentEmail"
            type="email"
            placeholder="Parent email"
            required
            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
          <input
            name="studentAdmissionNo"
            placeholder="Student admission number"
            required
            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
          <button type="submit" className="rounded-xl border border-zinc-300 py-2 text-sm dark:border-zinc-600">
            Link records
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Directory</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-zinc-50 dark:bg-zinc-900">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2">Active</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="px-4 py-2">{u.name}</td>
                  <td className="px-4 py-2">{u.email}</td>
                  <td className="px-4 py-2">{u.role}</td>
                  <td className="px-4 py-2">{u.active ? "Yes" : "No"}</td>
                  <td className="px-4 py-2">
                    {u.id !== admin.id ? (
                      <form action={setUserActiveFormAction} className="inline">
                        <input type="hidden" name="userId" value={u.id} />
                        <input type="hidden" name="active" value={u.active ? "false" : "true"} />
                        <button type="submit" className="text-teal-700 hover:underline dark:text-teal-400">
                          {u.active ? "Deactivate" : "Activate"}
                        </button>
                      </form>
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
