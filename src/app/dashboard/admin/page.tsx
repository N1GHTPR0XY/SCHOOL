import { FeeInvoiceStatus, InquiryStatus, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Admin overview" };

export default async function AdminOverviewPage() {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });
  const schoolId = me.schoolId;

  const [users, classes, inquiries, invoices] = await Promise.all([
    prisma.user.count({ where: { schoolId } }),
    prisma.classSection.count({
      where: { academicYear: { schoolId } },
    }),
    prisma.inquiry.count({ where: { status: InquiryStatus.NEW } }),
    prisma.feeInvoice.count({
      where: { student: { user: { schoolId } }, status: { not: FeeInvoiceStatus.PAID } },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Admin overview</h1>
      <p className="mt-1 text-sm text-zinc-500">Centralized metrics for your school tenant.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Users", value: users },
          { label: "Class sections", value: classes },
          { label: "New inquiries", value: inquiries },
          { label: "Open fee invoices", value: invoices },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <p className="text-sm text-zinc-500">{c.label}</p>
            <p className="mt-2 text-3xl font-semibold text-teal-800 dark:text-teal-300">{c.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
