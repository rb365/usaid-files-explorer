import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { dbStatus } from "../lib/db";

const LINKS = [
  ["Overview", "/"],
  ["Awards", "/awards"],
  ["Recipients", "/recipients"],
  ["Documents", "/documents"],
  ["Network", "/network"],
  ["SQL", "/sql"],
  ["Data notes", "/notes"],
  ["About", "/about"],
];

export function Shell({ children }: { children: ReactNode }) {
  const status = dbStatus();
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-border bg-[#fffdf8]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <Link to="/" className="font-heading text-2xl tracking-tight text-ink">
              USAID Files ledger
            </Link>
            <p className="text-xs text-muted-foreground sm:text-sm">November 2026 release × USAspending</p>
          </div>
          <nav className="flex flex-wrap gap-1 text-sm">
            {LINKS.map(([label, href]) => (
              <NavLink
                key={href}
                to={href}
                end={href === "/"}
                className={({ isActive }) =>
                  `rounded-md px-2.5 py-1 ${isActive ? "bg-accent text-accent-foreground" : "text-foreground/80 hover:bg-accent"}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      <footer className="border-t border-border px-4 py-4 text-xs text-muted-foreground sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <p>Award amounts and outlays are USAspending fields. Document dollars stay attached to a page. Source files stay on usaid.gov.</p>
          <p>DuckDB-WASM {status.wasm || "1.33"} · tables built with {status.builtWith || "DuckDB 2.0.1"}</p>
        </div>
      </footer>
    </div>
  );
}

export function Loading({ label = "Loading the tables into DuckDB-WASM…" }: { label?: string }) {
  return <p className="text-sm text-muted-foreground">{label}</p>;
}

export function Failure({ message }: { message: string }) {
  return <p className="rounded-md bg-[#f6e6e1] px-3 py-2 text-sm text-[#8d3f2b]">{message}</p>;
}
