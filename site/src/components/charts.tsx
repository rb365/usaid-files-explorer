import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from "d3-force";
import { sankey, sankeyLinkHorizontal, type SankeyLink, type SankeyNode } from "d3-sankey";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { asNumber, formatShare, formatUsd, formatUsdShort } from "../lib/format";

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

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(1, max - 1))}…`;
}

function isRecipientNode(id: string): boolean {
  return id.startsWith("prime:") || id === "other-primes";
}

type Tip = { x: number; y: number; lines: string[] };

type DrawnNode = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  anchor: "start" | "end";
  labelX: number;
  labelY: number;
  name: string;
  money: string;
  lines: string[];
};

type DrawnLink = {
  key: string;
  d: string;
  stroke: string;
  strokeWidth: number;
  short: string;
  lines: string[];
  labelX: number;
  labelY: number;
  pillWidth: number;
  showLabel: boolean;
};

function layoutSankey(nodes: GraphNode[], links: GraphLink[], cssWidth: number) {
  const layoutWidth = Math.max(cssWidth || 1040, 760);
  const narrow = layoutWidth < 980;
  const marginLeft = narrow ? 156 : 220;
  const marginRight = narrow ? 168 : 236;
  const height = Math.max(760, nodes.length * (narrow ? 42 : 46));
  const layout = sankey<GraphNode, GraphLink>()
    .nodeId((node) => node.id)
    .nodeWidth(14)
    .nodePadding(narrow ? 34 : 40)
    .extent([
      [marginLeft, 20],
      [layoutWidth - marginRight, height - 20],
    ]);
  const graph = layout({
    nodes: nodes.map((node) => ({ ...node })),
    links: links.map((link) => ({ ...link })),
  });
  const path = sankeyLinkHorizontal<GraphNode, GraphLink>();
  const placed = graph.nodes as Node[];
  const minX = Math.min(...placed.map((node) => node.x0 ?? 0));
  const maxX = Math.max(...placed.map((node) => node.x0 ?? 0));
  const agency = placed.find((node) => String(node.id) === "agency");
  const total = agency?.value ?? links.filter((link) => link.source === "agency").reduce((sum, link) => sum + link.value, 0);
  const drawnNodes: DrawnNode[] = placed.map((node) => {
    const id = String(node.id);
    const x = node.x0 ?? 0;
    const y = node.y0 ?? 0;
    const tall = Math.max((node.y1 ?? 0) - y, 1);
    const value = node.value ?? 0;
    const share = isRecipientNode(id) ? formatShare(value, total) : null;
    const side = x <= minX + 1 ? "left" : x >= maxX - 1 ? "right" : "middle";
    const labelX = side === "left" ? x - 8 : (node.x1 ?? 0) + 8;
    const nextColumn = placed
      .map((item) => item.x0 ?? 0)
      .filter((column) => column > x + 4)
      .sort((left, right) => left - right)[0];
    const room =
      side === "left"
        ? x - 12
        : side === "right"
          ? layoutWidth - (node.x1 ?? 0) - 12
          : (nextColumn ?? layoutWidth) - (node.x1 ?? 0) - 16;
    const textRoom = side === "middle" ? Math.max(72, room - 62) : room;
    const money = share && textRoom >= 96 ? `${formatUsdShort(value)} · ${share}` : formatUsdShort(value);
    const lines = [node.label, formatUsd(value)];
    if (share) lines.push(`${share} of Award Amount`);
    return {
      id,
      x,
      y,
      width: (node.x1 ?? 0) - x,
      height: tall,
      fill: colorFor(id),
      anchor: side === "left" ? "end" : "start",
      labelX,
      labelY: y + tall / 2,
      name: truncate(node.label, Math.max(10, Math.floor(textRoom / 6.2))),
      money,
      lines,
    };
  });
  const byColumn = new Map<number, DrawnNode[]>();
  for (const node of drawnNodes) {
    const key = Math.round(node.x / 8);
    const column = byColumn.get(key) ?? [];
    column.push(node);
    byColumn.set(key, column);
  }
  for (const column of byColumn.values()) {
    column.sort((left, right) => left.y - right.y);
    let previousBottom = -Infinity;
    for (const node of column) {
      const labelHeight = 30;
      if (node.labelY - labelHeight / 2 < previousBottom + 3) node.labelY = previousBottom + 3 + labelHeight / 2;
      previousBottom = node.labelY + labelHeight / 2;
    }
  }
  const largestInto = new Map<string, number>();
  for (const link of graph.links as Link[]) {
    const target = String((link.target as Node).id);
    largestInto.set(target, Math.max(largestInto.get(target) ?? 0, link.value));
  }
  const occupied: { x: number; y: number; w: number }[] = [];
  const drawnLinks: DrawnLink[] = (graph.links as Link[]).map((link, index) => {
    const source = link.source as Node;
    const target = link.target as Node;
    const value = link.value;
    const strokeWidth = Math.max(1, link.width ?? 1);
    const short = formatUsdShort(value);
    const pillWidth = short.length * 7.1 + 14;
    const gapLeft = (source.x1 ?? 0) + 8;
    const gapRight = (target.x0 ?? 0) - 8;
    const labelX =
      gapRight - pillWidth / 2 - 2 > gapLeft + pillWidth / 2
        ? gapRight - pillWidth / 2 - 2
        : ((source.x1 ?? 0) + (target.x0 ?? 0)) / 2;
    const labelY = Math.min(height - 12, Math.max(12, ((link.y0 ?? 0) + (link.y1 ?? 0)) / 2));
    const targetId = String(target.id);
    const worthShowing = value >= total * 0.012 || value === largestInto.get(targetId);
    const collides = occupied.some(
      (item) => Math.abs(item.x - labelX) < (item.w + pillWidth) / 2 && Math.abs(item.y - labelY) < 16,
    );
    const showLabel = worthShowing && !collides && gapRight - gapLeft > pillWidth * 0.55;
    if (showLabel) occupied.push({ x: labelX, y: labelY, w: pillWidth });
    return {
      key: `${source.id}-${target.id}-${index}`,
      d: path(link) ?? "",
      stroke: colorFor(String(source.id)),
      strokeWidth,
      short,
      lines: [`${source.label} → ${target.label}`, formatUsd(value)],
      labelX,
      labelY,
      pillWidth,
      showLabel,
    };
  });
  return { layoutWidth, height, drawnNodes, drawnLinks, total };
}

export function SankeyChart({ nodes, links }: { nodes: GraphNode[]; links: GraphLink[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [cssWidth, setCssWidth] = useState(0);
  const [tip, setTip] = useState<Tip | null>(null);
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const update = () => setCssWidth(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const model = useMemo(() => (links.length ? layoutSankey(nodes, links, cssWidth) : null), [nodes, links, cssWidth]);

  const showTip = (event: ReactPointerEvent, lines: string[]) => {
    setTip({
      x: Math.min(Math.max(8, event.clientX + 14), window.innerWidth - 248),
      y: Math.min(Math.max(8, event.clientY + 14), window.innerHeight - 88),
      lines,
    });
  };

  if (!model) return <p className="text-sm text-muted-foreground">No positive Award Amount is available for this diagram.</p>;
  return (
    <div ref={containerRef} className="relative overflow-x-auto">
      {tip ? (
        <div
          className="pointer-events-none fixed z-30 max-w-[260px] rounded-md bg-[#1c1916] px-2.5 py-1.5 text-xs leading-5 text-[#f6f4ef] shadow-lg"
          style={{ left: tip.x, top: tip.y }}
        >
          {tip.lines.map((line, index) => (
            <div key={index} className={index === 0 ? "font-medium" : undefined}>
              {line}
            </div>
          ))}
        </div>
      ) : null}
      <svg
        viewBox={`0 0 ${model.layoutWidth} ${model.height}`}
        width={model.layoutWidth}
        height={model.height}
        role="img"
        aria-label="Award amount flow. Each node and link is labeled with a dollar amount, and recipients include their share of the total."
        style={{ fontFamily: "Public Sans, ui-sans-serif, sans-serif" }}
        onPointerLeave={() => setTip(null)}
      >
        {model.drawnLinks.map((link) => (
          <path
            key={link.key}
            d={link.d}
            fill="none"
            stroke={link.stroke}
            strokeOpacity={0.38}
            strokeWidth={link.strokeWidth}
            onPointerEnter={(event) => showTip(event, link.lines)}
            onPointerMove={(event) => showTip(event, link.lines)}
          >
            <title>{link.lines.join("\n")}</title>
          </path>
        ))}
        {model.drawnNodes.map((node) => (
          <rect
            key={`${node.id}-bar`}
            x={node.x}
            y={node.y}
            width={node.width}
            height={node.height}
            fill={node.fill}
            onPointerEnter={(event) => showTip(event, node.lines)}
            onPointerMove={(event) => showTip(event, node.lines)}
          >
            <title>{node.lines.join("\n")}</title>
          </rect>
        ))}
        {model.drawnLinks.filter((link) => link.showLabel).map((link) => (
          <g key={`${link.key}-label`} onPointerEnter={(event) => showTip(event, link.lines)} onPointerMove={(event) => showTip(event, link.lines)}>
            <rect
              x={link.labelX - link.pillWidth / 2}
              y={link.labelY - 8}
              width={link.pillWidth}
              height={16}
              rx={4}
              fill="#f3efe6"
              stroke="#ddd6c8"
              strokeWidth={0.5}
            />
            <text x={link.labelX} y={link.labelY} textAnchor="middle" dominantBaseline="middle" fill="#1c1916" fontSize={10} fontWeight={600}>
              <title>{link.lines.join("\n")}</title>
              {link.short}
            </text>
          </g>
        ))}
        {model.drawnNodes.map((node) => (
          <text
            key={`${node.id}-label`}
            x={node.labelX}
            y={node.labelY}
            textAnchor={node.anchor}
            fill="#1c1916"
            fontSize={11}
            stroke="#f3efe6"
            strokeWidth={3}
            paintOrder="stroke"
            onPointerEnter={(event) => showTip(event, node.lines)}
            onPointerMove={(event) => showTip(event, node.lines)}
          >
            <title>{node.lines.join("\n")}</title>
            <tspan x={node.labelX} dy="-0.45em">
              {node.name}
            </tspan>
            <tspan x={node.labelX} dy="1.2em" fill="#0e5f58" fontWeight={600} stroke="#f3efe6">
              {node.money}
            </tspan>
          </text>
        ))}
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
