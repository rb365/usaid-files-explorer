export function Waiting({ message, tail }: { message: string; tail: string | null }) {
  return (
    <section className="mx-auto max-w-2xl rounded-xl bg-card p-6 ring-1 ring-foreground/10">
      <h1 className="font-heading text-3xl">The ledger is not ready</h1>
      <p className="mt-3 text-sm leading-6">{message}</p>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Ingest downloads the files published at usaid.gov, extracts text, and loads USAID award records from USAspending.
        Refresh this page when it finishes.
      </p>
      {tail ? (
        <pre className="mt-4 overflow-x-auto rounded-md bg-secondary p-3 text-xs leading-5">{tail}</pre>
      ) : null}
    </section>
  );
}
