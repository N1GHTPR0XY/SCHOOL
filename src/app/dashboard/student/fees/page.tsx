import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Fees" };

export default async function StudentFeesPage() {
  const user = await requireRoles([Role.STUDENT]);
  const student = await prisma.studentProfile.findUniqueOrThrow({
    where: { userId: user.id },
    include: {
      invoices: { include: { payments: true }, orderBy: { dueDate: "desc" } },
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Fees</h1>
      <p className="mt-1 text-sm text-zinc-500">Invoices and payments on your centralized account.</p>
      <ul className="mt-8 space-y-6">
        {student.invoices.map((inv) => {
          const paid = inv.payments.reduce((s, p) => s + p.amountCents, 0);
          return (
            <li key={inv.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{inv.label}</p>
              <p className="text-sm text-zinc-500">
                Due {inv.dueDate.toLocaleDateString()} · {inv.status}
              </p>
              <p className="mt-2 text-sm">
                Total ${(inv.amountCents / 100).toFixed(2)} · Paid ${(paid / 100).toFixed(2)} · Balance $
                {((inv.amountCents - paid) / 100).toFixed(2)}
              </p>
            </li>
          );
        })}
        {student.invoices.length === 0 ? <li className="text-zinc-500">No invoices.</li> : null}
      </ul>
    </div>
  );
}
