import { ContactForm } from "@/components/contact-form";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">Contact & inquiries</h1>
      <p className="mt-3 text-zinc-600 dark:text-zinc-400">
        Send a message to the registrar. Inquiries appear in the admin dashboard for follow-up.
      </p>
      <div className="mt-10">
        <ContactForm />
      </div>
    </div>
  );
}
