"use client";

import { sankey, sankeyLinkHorizontal, type SankeyLink, type SankeyNode } from "d3-sankey";
import { formatUsd } from "@/lib/format";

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
  if (!links.length) {
    return <p className="text-sm text-muted-foreground">No positive Award Amount is available for this diagram.</p>;
  }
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
