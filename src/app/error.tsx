"use client";

import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <section className="mx-auto max-w-xl rounded-xl bg-card p-6 ring-1 ring-foreground/10">
      <h1 className="font-heading text-3xl">This page could not be read</h1>
      <p className="mt-3 text-sm leading-6">{error.message}</p>
      <Button type="button" className="mt-4" onClick={() => reset()}>
        Try again
      </Button>
    </section>
  );
}
