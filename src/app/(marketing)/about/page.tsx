import { getSiteContentByKey } from "@/lib/site-content";

export const metadata = { title: "About" };

export default async function AboutPage() {
  const block = await getSiteContentByKey("about.mission");
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">{block?.title ?? "About us"}</h1>
      <p className="mt-6 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">{block?.body}</p>
    </div>
  );
}
