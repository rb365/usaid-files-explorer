import Link from "next/link";

const LINKS = [
  ["Overview", "/"],
  ["Awards", "/awards"],
  ["Recipients", "/recipients"],
  ["Documents", "/documents"],
  ["Network", "/network"],
  ["SQL", "/sql"],
  ["About", "/about"],
];

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-[#fffdf8]">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <Link href="/" className="font-heading text-2xl tracking-tight text-ink">
            USAID Files ledger
          </Link>
          <p className="text-xs text-muted-foreground sm:text-sm">November 2026 release × USAspending</p>
        </div>
        <nav className="flex flex-wrap gap-1 text-sm">
          {LINKS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="rounded-md px-2.5 py-1 text-foreground/80 hover:bg-accent hover:text-accent-foreground"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
