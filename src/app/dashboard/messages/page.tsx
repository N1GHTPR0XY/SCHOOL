import { markMessageReadFormAction, sendMessageFormAction } from "@/actions/messages";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const user = await requireUser();
  const [inbox, sent] = await Promise.all([
    prisma.message.findMany({
      where: { recipientId: user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { sender: { select: { name: true, email: true } } },
    }),
    prisma.message.findMany({
      where: { senderId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { recipient: { select: { name: true, email: true } } },
    }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Messages</h1>
        <p className="mt-1 text-sm text-zinc-500">Internal mail between users in the same school directory.</p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-medium">Compose</h2>
        <form action={sendMessageFormAction} className="mt-4 grid max-w-xl gap-3">
          <input
            name="recipientEmail"
            type="email"
            required
            placeholder="Recipient email (must be a user in your school)"
            className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
          <textarea
            name="body"
            required
            rows={4}
            placeholder="Message"
            className="rounded-lg border px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
          <button type="submit" className="rounded-xl bg-teal-700 py-2 text-sm text-white">
            Send
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Inbox</h2>
        <ul className="mt-4 space-y-4 text-sm">
          {inbox.map((m) => (
            <li
              key={m.id}
              className={`rounded-xl border p-4 dark:border-zinc-800 ${m.read ? "border-zinc-200 bg-white dark:bg-zinc-900" : "border-teal-200 bg-teal-50/40 dark:border-teal-900 dark:bg-teal-950/20"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-zinc-500">
                    From {m.sender.name ?? m.sender.email} · {m.createdAt.toLocaleString()}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">{m.body}</p>
                </div>
                {!m.read ? (
                  <form action={markMessageReadFormAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className="rounded-lg border px-2 py-1 text-xs dark:border-zinc-600">
                      Mark read
                    </button>
                  </form>
                ) : null}
              </div>
            </li>
          ))}
          {inbox.length === 0 ? <li className="text-zinc-500">No messages.</li> : null}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-medium">Sent</h2>
        <ul className="mt-4 space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
          {sent.map((m) => (
            <li key={m.id} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">
                To {m.recipient.name ?? m.recipient.email} · {m.createdAt.toLocaleString()}
              </p>
              <p className="mt-1 whitespace-pre-wrap">{m.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
