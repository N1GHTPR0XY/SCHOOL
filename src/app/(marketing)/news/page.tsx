import { prisma } from "@/lib/prisma";

export const metadata = { title: "News & announcements" };

export default async function NewsPage() {
  const items = await prisma.announcement.findMany({
    orderBy: { publishedAt: "desc" },
    take: 30,
    include: { author: { select: { name: true } } },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">News & announcements</h1>
      <p className="mt-2 text-sm text-zinc-500">Published from the centralized admin console.</p>
      <ul className="mt-10 space-y-8">
        {items.map((a) => (
          <li key={a.id} className="border-b border-zinc-200 pb-8 dark:border-zinc-800">
            <p className="text-xs text-zinc-500">
              {a.publishedAt.toLocaleDateString()} · {a.author.name ?? "Staff"}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-zinc-900 dark:text-zinc-50">{a.title}</h2>
            <p className="mt-3 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">{a.body}</p>
          </li>
        ))}
        {items.length === 0 ? <li className="text-zinc-500">No announcements yet.</li> : null}
      </ul>
    </div>
  );
}
