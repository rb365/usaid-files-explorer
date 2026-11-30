import type { Metadata } from "next";
import { Fraunces, Public_Sans } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { ledgerStatus } from "@/lib/db";
import "./globals.css";

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  title: {
    default: "USAID Files ledger",
    template: "%s · USAID Files ledger",
  },
  description:
    "Read the November 2026 USAID Files release beside USAspending award records. Every figure is cited to an award field or a document page.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const status = await ledgerStatus();
  return (
    <html lang="en" className={`${publicSans.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
        <footer className="border-t border-border px-4 py-4 text-xs text-muted-foreground sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <p>Award amounts and outlays are USAspending fields. Document dollars stay attached to a page.</p>
            <p>{status.ready ? `DuckDB ${status.version}` : "DuckDB 2.0.1 · database not loaded"}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
