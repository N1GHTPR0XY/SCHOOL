import Link from "next/link";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-zinc-950">
      <LoginForm />
      <Link href="/" className="mt-8 text-sm text-teal-700 hover:underline dark:text-teal-400">
        ← Back to public site
      </Link>
    </div>
  );
}
