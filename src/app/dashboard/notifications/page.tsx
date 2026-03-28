import { markNotificationReadFormAction } from "@/actions/notifications";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Notifications</h1>
      <p className="mt-1 text-sm text-zinc-500">In-app alerts for assignments, fees, and announcements.</p>
      <ul className="mt-8 space-y-4">
        {items.map((n) => (
          <li
            key={n.id}
            className={`rounded-xl border p-4 dark:border-zinc-800 ${n.read ? "border-zinc-200 bg-white dark:bg-zinc-900" : "border-teal-200 bg-teal-50/50 dark:border-teal-900 dark:bg-teal-950/20"}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs uppercase text-zinc-500">{n.type}</p>
                <h2 className="font-medium text-zinc-900 dark:text-zinc-50">{n.title}</h2>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{n.body}</p>
                <p className="mt-2 text-xs text-zinc-400">{n.createdAt.toLocaleString()}</p>
              </div>
              {!n.read ? (
                <form action={markNotificationReadFormAction}>
                  <input type="hidden" name="id" value={n.id} />
                  <button
                    type="submit"
                    className="rounded-lg border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-600"
                  >
                    Mark read
                  </button>
                </form>
              ) : null}
            </div>
          </li>
        ))}
        {items.length === 0 ? <li className="text-zinc-500">No notifications yet.</li> : null}
      </ul>
    </div>
  );
}
