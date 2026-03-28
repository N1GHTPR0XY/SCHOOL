import { upsertSiteContentFormAction } from "@/actions/admin-content";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/session";

export const metadata = { title: "Site content" };

export default async function AdminContentPage() {
  const admin = await requireRoles([Role.ADMIN]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: admin.id },
    select: { schoolId: true },
  });
  const blocks = await prisma.siteContent.findMany({
    where: { schoolId: me.schoolId },
    orderBy: { key: "asc" },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Site content</h1>
        <p className="mt-1 text-sm text-zinc-500">CMS keys power the public marketing pages.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Upsert block</h2>
        <form action={upsertSiteContentFormAction} className="mt-4 grid max-w-xl gap-3">
          <input name="key" placeholder="Key e.g. home.hero" required className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <input name="title" placeholder="Title (optional)" className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <textarea name="body" placeholder="Body" required rows={6} className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950" />
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Save
          </button>
        </form>
      </section>

      <ul className="space-y-4 text-sm">
        {blocks.map((b) => (
          <li key={b.id} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="font-mono text-teal-800 dark:text-teal-300">{b.key}</p>
            {b.title ? <p className="mt-1 font-medium">{b.title}</p> : null}
            <p className="mt-2 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">{b.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
