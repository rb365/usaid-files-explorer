import { Link } from "react-router-dom";
import { NetworkGraph } from "../components/charts";
import { Failure, Loading } from "../components/shell";
import { CsvButton, Table, Td, Th } from "../components/ui";
import { formatNumber } from "../lib/format";
import { networkGraph } from "../lib/queries";
import { useAsync } from "../lib/use-async";

export function NetworkPage() {
  const state = useAsync(networkGraph, []);
  if (state.loading) return <Loading label="Building the co-occurrence graph…" />;
  if (state.error || !state.data) return <Failure message={state.error ?? "The network could not be loaded."} />;
  const graph = state.data;
  const labels = new Map(graph.nodes.map((node) => [node.id, node.label]));
  const edgeRows = graph.links.map((link) => ({
    source: labels.get(link.source) ?? link.source,
    target: labels.get(link.target) ?? link.target,
    documents: link.docs,
  }));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl">Who appears together</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            An edge means two organizations or people were extracted from the same file. The weight is the number of files, not a dollar amount. Offices such as USAID itself are left out so they do not connect every page. Pattern-only names need at least three files.
          </p>
        </div>
        <CsvButton filename="network.csv" rows={edgeRows} />
      </div>
      <NetworkGraph nodes={graph.nodes} links={graph.links} />
      <div>
        <h2 className="font-heading text-xl">Names in the diagram</h2>
        <ul className="mt-2 columns-1 gap-x-8 text-sm sm:columns-2 lg:columns-3">
          {graph.nodes
            .slice()
            .sort((a, b) => a.label.localeCompare(b.label))
            .map((node) => (
              <li key={node.id} className="py-0.5">
                <Link to={`/documents?q=${encodeURIComponent(node.label)}`} className="underline-offset-4 hover:underline">
                  {node.label}
                </Link>
                <span className="text-muted-foreground"> · {node.kind}</span>
              </li>
            ))}
        </ul>
      </div>
      <Table>
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Name</Th>
            <Th>Files</Th>
          </tr>
        </thead>
        <tbody>
          {graph.links.map((link) => (
            <tr key={`${link.source}-${link.target}`}>
              <Td>
                <Link to={`/documents?q=${encodeURIComponent(labels.get(link.source) ?? "")}`}>{labels.get(link.source)}</Link>
              </Td>
              <Td>
                <Link to={`/documents?q=${encodeURIComponent(labels.get(link.target) ?? "")}`}>{labels.get(link.target)}</Link>
              </Td>
              <Td>{formatNumber(link.docs)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
