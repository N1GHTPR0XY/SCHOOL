import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Children" };

export default async function ParentChildrenPage() {
  const user = await requireRoles([Role.PARENT]);
  const parent = await prisma.parentProfile.findUnique({
    where: { userId: user.id },
    include: {
      students: {
        include: {
          student: {
            include: {
              user: true,
              attendances: { take: 14, orderBy: { date: "desc" } },
              invoices: { include: { payments: true } },
            },
          },
        },
      },
    },
  });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Children</h1>
        <p className="mt-1 text-sm text-zinc-500">Attendance and fee snapshot per child.</p>
      </div>
      {parent?.students.map((link) => {
        const s = link.student;
        return (
          <section key={s.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-medium">{s.user.name}</h2>
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Attendance</h3>
                <ul className="mt-2 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {s.attendances.map((a) => (
                    <li key={a.id} className="flex justify-between">
                      <span>{a.date.toLocaleDateString()}</span>
                      <span>{a.status}</span>
                    </li>
                  ))}
                  {!s.attendances.length ? <li className="text-zinc-500">No records.</li> : null}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Fees</h3>
                <ul className="mt-2 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {s.invoices.map((inv) => {
                    const paid = inv.payments.reduce((x, p) => x + p.amountCents, 0);
                    return (
                      <li key={inv.id}>
                        {inv.label}: {inv.status} · ${(paid / 100).toFixed(2)} / ${(inv.amountCents / 100).toFixed(2)}
                      </li>
                    );
                  })}
                  {!s.invoices.length ? <li className="text-zinc-500">No invoices.</li> : null}
                </ul>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
