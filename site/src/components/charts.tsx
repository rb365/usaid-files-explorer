import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from "d3-force";
import { sankey, sankeyLinkHorizontal, type SankeyLink, type SankeyNode } from "d3-sankey";
import { useMemo } from "react";
import { asNumber, formatUsd } from "../lib/format";

type GraphNode = { id: string; label: string };
type GraphLink = { source: string; target: string; value: number };
type Node = SankeyNode<GraphNode, GraphLink>;
type Link = SankeyLink<GraphNode, GraphLink>;

function colorFor(id: string): string {
  if (id === "agency") return "#1c1916";
  if (id.startsWith("office:")) return "#3d5a4c";
  if (id.startsWith("prime:")) return "#0e5f58";
  if (id.startsWith("sub:")) return "#8a6a2f";
  if (id === "remainder") return "#8d3f2b";
  return "#5c564e";
}

export function SankeyChart({ nodes, links }: { nodes: GraphNode[]; links: GraphLink[] }) {
  if (!links.length) return <p className="text-sm text-muted-foreground">No positive Award Amount is available for this diagram.</p>;
  const width = 1100;
  const height = Math.max(520, nodes.length * 28);
  const layout = sankey<GraphNode, GraphLink>()
    .nodeId((node) => node.id)
    .nodeWidth(14)
    .nodePadding(18)
    .extent([
      [190, 12],
      [width - 210, height - 12],
    ]);
  const graph = layout({
    nodes: nodes.map((node) => ({ ...node })),
    links: links.map((link) => ({ ...link })),
  });
  const path = sankeyLinkHorizontal<GraphNode, GraphLink>();
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[760px]" role="img" aria-label="Award amount flow">
        {graph.links.map((link: Link, index) => {
          const source = link.source as Node;
          const target = link.target as Node;
          return (
            <path
              key={`${source.id}-${target.id}-${index}`}
              d={path(link) ?? ""}
              fill="none"
              stroke={colorFor(String(source.id))}
              strokeOpacity={0.35}
              strokeWidth={Math.max(1, link.width ?? 1)}
            >
              <title>{`${source.label} → ${target.label}: ${formatUsd(link.value)}`}</title>
            </path>
          );
        })}
        {graph.nodes.map((node: Node) => {
          const x = node.x0 ?? 0;
          const y = node.y0 ?? 0;
          const tall = (node.y1 ?? 0) - y;
          const minX = Math.min(...graph.nodes.map((item) => item.x0 ?? 0));
          const maxX = Math.max(...graph.nodes.map((item) => item.x0 ?? 0));
          const side = x <= minX + 1 ? "left" : x >= maxX - 1 ? "right" : "middle";
          const label = node.label.length > 32 ? `${node.label.slice(0, 30)}…` : node.label;
          const labelX = side === "left" ? x - 8 : (node.x1 ?? 0) + 8;
          return (
            <g key={node.id}>
              <rect x={x} y={y} width={(node.x1 ?? 0) - x} height={Math.max(tall, 1)} fill={colorFor(String(node.id))}>
                <title>{`${node.label}: ${formatUsd(node.value)}`}</title>
              </rect>
              <text
                x={labelX}
                y={y + tall / 2}
                dy="0.35em"
                textAnchor={side === "left" ? "end" : "start"}
                className="fill-[#1c1916] text-[11px]"
                stroke="#f3efe6"
                strokeWidth={3}
                paintOrder="stroke"
              >
                <title>{node.label}</title>
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function TimeChart({ rows }: { rows: Record<string, unknown>[] }) {
  const points = rows
    .map((row) => ({ year: Number(row.fiscal_year), amount: asNumber(row.aggregated_amount) ?? 0 }))
    .filter((row) => Number.isFinite(row.year));
  if (!points.length) return <p className="text-sm text-muted-foreground">USAspending returned no spending_over_time rows for this selection.</p>;
  const max = Math.max(...points.map((point) => point.amount), 1);
  const width = 880;
  const height = 240;
  const bar = width / points.length;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Obligations by fiscal year">
      {points.map((point, index) => {
        const h = (point.amount / max) * (height - 36);
        const x = index * bar;
        return (
          <g key={point.year}>
            <rect x={x + 4} y={height - 24 - h} width={Math.max(bar - 8, 2)} height={h} fill="#0e5f58">
              <title>{`FY${point.year}: ${formatUsd(point.amount)}`}</title>
            </rect>
            {points.length <= 24 ? (
              <text x={x + bar / 2} y={height - 8} textAnchor="middle" className="fill-[#5c564e] text-[10px]">
                {point.year}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

type InputNode = { id: string; label: string; kind: string };
type InputLink = { source: string; target: string; docs: number };
type Placed = InputNode & { x: number; y: number };

export function NetworkGraph({ nodes, links }: { nodes: InputNode[]; links: InputLink[] }) {
  const { placed, edges } = useMemo(() => {
    const simNodes: Placed[] = nodes.map((node) => ({ ...node, x: 0, y: 0 }));
    const simLinks = links.map((link) => ({ ...link }));
    const simulation = forceSimulation(simNodes)
      .force(
        "link",
        forceLink<Placed, { source: string | Placed; target: string | Placed; docs: number }>(simLinks)
          .id((node) => node.id)
          .distance(120),
      )
      .force("charge", forceManyBody().strength(-220))
      .force("center", forceCenter(420, 280))
      .force("collide", forceCollide(36));
    simulation.stop();
    for (let tick = 0; tick < 280; tick += 1) simulation.tick();
    return {
      placed: simNodes,
      edges: simLinks.map((link) => ({
        source: link.source as unknown as Placed,
        target: link.target as unknown as Placed,
        docs: link.docs,
      })),
    };
  }, [nodes, links]);
  if (!nodes.length) return <p className="text-sm text-muted-foreground">No co-occurring organizations or people were found.</p>;
  const base = import.meta.env.BASE_URL;
  return (
    <svg viewBox="0 0 840 560" className="w-full rounded-xl bg-card ring-1 ring-foreground/10" role="img" aria-label="Entity co-occurrence">
      {edges.map((edge, index) => (
        <line
          key={index}
          x1={edge.source.x}
          y1={edge.source.y}
          x2={edge.target.x}
          y2={edge.target.y}
          stroke="#0e5f58"
          strokeOpacity={0.35}
          strokeWidth={Math.min(6, 0.6 + edge.docs)}
        >
          <title>{`${edge.source.label} and ${edge.target.label}: ${edge.docs} documents`}</title>
        </line>
      ))}
      {placed.map((node) => (
        <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
          <a href={`${base}documents?q=${encodeURIComponent(node.label)}`}>
            <circle r={6} fill={node.kind === "person" ? "#8d3f2b" : node.kind === "company" ? "#8a6a2f" : "#0e5f58"}>
              <title>{`${node.label} (${node.kind})`}</title>
            </circle>
            <text x={10} y={4} className="fill-[#1c1916] text-[10px]" stroke="#fffdf8" strokeWidth={3} paintOrder="stroke">
              {node.label.length > 28 ? `${node.label.slice(0, 26)}…` : node.label}
            </text>
          </a>
        </g>
      ))}
    </svg>
  );
}
