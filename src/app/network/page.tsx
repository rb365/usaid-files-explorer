import type { Metadata } from "next";
import Link from "next/link";
import { NetworkGraph } from "@/components/network-graph";
import { Waiting } from "@/components/waiting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ledgerStatus } from "@/lib/db";
import { formatNumber } from "@/lib/format";
import { networkGraph } from "@/lib/queries";

export const metadata: Metadata = { title: "Network" };

export default async function NetworkPage() {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const graph = await networkGraph();
  const labels = new Map(graph.nodes.map((node) => [node.id, node.label]));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl">Who appears together</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            An edge means two organizations or people were extracted from the same file. The weight is the number of files, not a dollar amount.
            Offices such as USAID itself are left out so they do not connect every page. Pattern-only names need at least three files.
          </p>
        </div>
        <Link href="/api/export?view=network" className="text-sm text-primary underline-offset-4 hover:underline">
          CSV
        </Link>
      </div>
      <NetworkGraph nodes={graph.nodes} links={graph.links} />
      <div>
        <h2 className="font-heading text-xl">Names in the diagram</h2>
        <ul className="mt-2 columns-1 gap-x-8 text-sm sm:columns-2 lg:columns-3">
          {graph.nodes
            .slice()
            .sort((a, b) => a.label.localeCompare(b.label))
            .map((node) => (
              <li key={node.id} className="break-inside-avoid py-0.5">
                <Link href={`/documents?q=${encodeURIComponent(node.label)}`} className="underline-offset-4 hover:underline">
                  {node.label}
                </Link>
                <span className="text-muted-foreground"> · {node.kind}</span>
              </li>
            ))}
        </ul>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Files</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {graph.links.map((link) => (
            <TableRow key={`${link.source}-${link.target}`}>
              <TableCell>
                <Link href={`/documents?q=${encodeURIComponent(labels.get(link.source) ?? "")}`} className="underline-offset-4 hover:underline">
                  {labels.get(link.source)}
                </Link>
              </TableCell>
              <TableCell>
                <Link href={`/documents?q=${encodeURIComponent(labels.get(link.target) ?? "")}`} className="underline-offset-4 hover:underline">
                  {labels.get(link.target)}
                </Link>
              </TableCell>
              <TableCell>{formatNumber(link.docs)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
