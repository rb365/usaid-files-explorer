import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl">
      <h1 className="font-heading text-3xl">That record is not in the ledger</h1>
      <p className="mt-3 text-sm">
        <Link href="/" className="text-primary underline-offset-4 hover:underline">
          Back to the overview
        </Link>
      </p>
    </section>
  );
}
