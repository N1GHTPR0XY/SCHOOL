import { getSiteContentByKey } from "@/lib/site-content";

export const metadata = { title: "Admissions" };

export default async function AdmissionsPage() {
  const block = await getSiteContentByKey("admissions.process");
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">{block?.title ?? "Admissions"}</h1>
      <p className="mt-6 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">{block?.body}</p>
    </div>
  );
}
