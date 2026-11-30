"use client";

import { useMemo } from "react";
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from "d3-force";

type InputNode = { id: string; label: string; kind: string };
type InputLink = { source: string; target: string; docs: number };
type Placed = InputNode & { x: number; y: number };

function layoutGraph(nodes: InputNode[], links: InputLink[]) {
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
}

export function NetworkGraph({ nodes, links }: { nodes: InputNode[]; links: InputLink[] }) {
  const { placed, edges } = useMemo(() => layoutGraph(nodes, links), [nodes, links]);

  if (!nodes.length) {
    return <p className="text-sm text-muted-foreground">No co-occurring organizations or people were found.</p>;
  }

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
          <a href={`/documents?q=${encodeURIComponent(node.label)}`}>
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
