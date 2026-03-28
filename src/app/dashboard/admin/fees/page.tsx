import { createFeeInvoiceFormAction, recordPaymentFormAction } from "@/actions/admin-fees";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Fees" };

export default async function AdminFeesPage() {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });

  const [students, invoices] = await Promise.all([
    prisma.studentProfile.findMany({
      where: { user: { schoolId: me.schoolId } },
      include: { user: true },
    }),
    prisma.feeInvoice.findMany({
      where: { student: { user: { schoolId: me.schoolId } } },
      include: { payments: true, student: { include: { user: true } } },
      orderBy: { dueDate: "desc" },
    }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Fees & payments</h1>
        <p className="mt-1 text-sm text-zinc-500">Issue invoices and record payments against student accounts.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">New invoice</h2>
        <form action={createFeeInvoiceFormAction} className="mt-4 grid max-w-lg gap-3">
          <select name="studentProfileId" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950">
            <option value="">Student</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.user.name} ({s.admissionNo ?? s.id.slice(0, 6)})
              </option>
            ))}
          </select>
          <input name="label" placeholder="Label" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="amountDollars" type="number" step="0.01" placeholder="Amount (USD)" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="dueDate" type="date" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Create invoice
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Invoices</h2>
        <ul className="mt-4 space-y-6">
          {invoices.map((inv) => {
            const paid = inv.payments.reduce((s, p) => s + p.amountCents, 0);
            return (
              <li key={inv.id} className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{inv.label}</p>
                <p className="text-sm text-zinc-500">
                  {inv.student.user.name} · Due {inv.dueDate.toLocaleDateString()} · Status {inv.status}
                </p>
                <p className="mt-2 text-sm">
                  Total ${(inv.amountCents / 100).toFixed(2)} · Paid ${(paid / 100).toFixed(2)}
                </p>
                <form action={recordPaymentFormAction} className="mt-4 grid max-w-md gap-2 sm:grid-cols-2">
                  <input type="hidden" name="invoiceId" value={inv.id} />
                  <input name="amountDollars" type="number" step="0.01" placeholder="Payment amount" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
                  <input name="method" placeholder="Method" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
                  <input name="reference" placeholder="Reference" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 sm:col-span-2" />
                  <button type="submit" className="rounded-xl border border-zinc-300 py-2 text-sm dark:border-zinc-600">
                    Record payment
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
