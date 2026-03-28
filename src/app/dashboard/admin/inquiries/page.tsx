import { setInquiryStatusFormAction } from "@/actions/admin-inquiries";
import { InquiryStatus, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Inquiries" };

export default async function AdminInquiriesPage() {
  await requireRoles([Role.ADMIN]);
  const items = await prisma.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 50 });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Admissions inquiries</h1>
      <p className="mt-1 text-sm text-zinc-500">Contact form submissions from the public site.</p>
      <ul className="mt-8 space-y-6">
        {items.map((q) => (
          <li key={q.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{q.name}</p>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">{q.status}</span>
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              {q.email}
              {q.phone ? ` · ${q.phone}` : ""}
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{q.message}</p>
            <p className="mt-2 text-xs text-zinc-400">{q.createdAt.toLocaleString()}</p>
            <form action={setInquiryStatusFormAction} className="mt-4 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={q.id} />
              <input type="hidden" name="status" value={InquiryStatus.IN_PROGRESS} />
              <button type="submit" className="rounded-lg border px-3 py-1 text-xs dark:border-zinc-600">
                In progress
              </button>
            </form>
            <form action={setInquiryStatusFormAction} className="mt-2 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={q.id} />
              <input type="hidden" name="status" value={InquiryStatus.CLOSED} />
              <button type="submit" className="rounded-lg border px-3 py-1 text-xs dark:border-zinc-600">
                Close
              </button>
            </form>
          </li>
        ))}
        {items.length === 0 ? <li className="text-zinc-500">No inquiries yet.</li> : null}
      </ul>
    </div>
  );
}
