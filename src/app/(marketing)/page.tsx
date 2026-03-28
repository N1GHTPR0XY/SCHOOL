import Link from "next/link";
import { getSiteContentByKey } from "@/lib/site-content";

export default async function HomePage() {
  const hero = await getSiteContentByKey("home.hero");

  return (
    <div>
      <section className="border-b border-zinc-200 bg-gradient-to-b from-teal-50/80 to-white py-20 dark:border-zinc-800 dark:from-teal-950/30 dark:to-zinc-950">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-sm font-medium uppercase tracking-wider text-teal-800 dark:text-teal-300">
            Centralized School Management
          </p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {hero?.title ?? "One campus platform"}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-zinc-600 dark:text-zinc-400">{hero?.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/admissions"
              className="rounded-full bg-teal-700 px-6 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
            >
              Admissions
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-zinc-300 px-6 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
              Staff & family login
            </Link>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-3">
        {[
          {
            title: "Academics",
            body: "Assignments, exams, and grades flow through a single official record.",
            href: "/academics",
          },
          {
            title: "Transparency",
            body: "Parents follow attendance, fees, and results without fragmented tools.",
            href: "/about",
          },
          {
            title: "Operations",
            body: "Admins configure structure, fees, and communications from one dashboard.",
            href: "/contact",
          },
        ].map((c) => (
          <Link
            key={c.title}
            href={c.href}
            className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm transition hover:border-teal-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-teal-800"
          >
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{c.title}</h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{c.body}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
