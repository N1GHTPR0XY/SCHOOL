import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/academics", label: "Academics" },
  { href: "/admissions", label: "Admissions" },
  { href: "/news", label: "News" },
  { href: "/contact", label: "Contact" },
];

export function MarketingHeader() {
  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight text-teal-800 dark:text-teal-300">
          CSMS Campus
        </Link>
        <nav className="hidden flex-wrap items-center gap-4 text-sm font-medium text-zinc-700 md:flex dark:text-zinc-300">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-teal-700 dark:hover:text-teal-400">
              {l.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="rounded-full bg-teal-700 px-4 py-1.5 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            Portal login
          </Link>
        </nav>
      </div>
    </header>
  );
}
