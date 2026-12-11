import { useEffect, useId, useMemo, useRef, useState } from 'react';

export interface GraphNode {
  id: string;
  label: string;
  initial?: boolean;
  accepting?: boolean;
  active?: boolean;
}

export interface GraphEdge {
  from: string;
  to: string;
  label: string;
  active?: boolean;
}

interface Props {
  nodes: GraphNode[];
  edges: GraphEdge[];
  emptyMessage?: string;
}

interface Point {
  x: number;
  y: number;
}

interface MergedEdge {
  from: string;
  to: string;
  labels: string[];
  active: boolean;
}

const NODE_R = 25;

function computeAutoLayout(nodes: GraphNode[], edges: GraphEdge[]): Record<string, Point> {
  if (nodes.length === 0) return {};

  const initial = nodes.find((n: GraphNode) => n.initial)?.id ?? nodes[0].id;
  const depthMap = new Map<string, number>([[initial, 0]]);
  const queue: string[] = [initial];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const d = depthMap.get(curr) ?? 0;
    for (const e of edges) {
      if (e.from === curr && !depthMap.has(e.to)) {
        depthMap.set(e.to, d + 1);
        queue.push(e.to);
      }
    }
  }

  let nextDepth = depthMap.size;
  for (const n of nodes) {
    if (!depthMap.has(n.id)) depthMap.set(n.id, nextDepth++);
  }

  const columns = new Map<number, GraphNode[]>();
  for (const n of nodes) {
    const col = depthMap.get(n.id) ?? 0;
    if (!columns.has(col)) columns.set(col, []);
    columns.get(col)!.push(n);
  }

  const maxPerRow = 5;
  const xStep = 148;
  const yStep = 122;
  const pos: Record<string, Point> = {};

  for (const colIdx of Array.from(columns.keys()).sort((a: number, b: number) => a - b)) {
    const group = columns.get(colIdx)!;
    const rowBand = Math.floor(colIdx / maxPerRow);
    const colInBand = colIdx % maxPerRow;
    const bandY = 120 + rowBand * (yStep * 1.45);
    group.forEach((n: GraphNode, i: number) => {
      pos[n.id] = {
        x: 92 + colInBand * xStep,
        y: bandY + (i - (group.length - 1) / 2) * yStep,
      };
    });
  }

  const ys = Object.values(pos).map((p: Point) => p.y);
  const minY = Math.min(...ys);
  if (minY < 76) {
    const shift = 76 - minY;
    for (const id of Object.keys(pos)) {
      pos[id] = { x: pos[id].x, y: pos[id].y + shift };
    }
  }
  return pos;
}

export function StateGraph({ nodes, edges, emptyMessage = 'No states to display.' }: Props) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [customPos, setCustomPos] = useState<Record<string, Point>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const nodeSig = nodes.map((n: GraphNode) => n.id).join('|');
  useEffect(() => {
    setCustomPos({});
  }, [nodeSig]);

  const autoPos = useMemo(() => computeAutoLayout(nodes, edges), [nodes, edges]);
  const positions = useMemo(() => {
    const out: Record<string, Point> = {};
    for (const n of nodes) out[n.id] = customPos[n.id] ?? autoPos[n.id] ?? { x: 100, y: 120 };
    return out;
  }, [nodes, customPos, autoPos]);

  const merged = useMemo(() => {
    const grouped = new Map<string, MergedEdge>();
    for (const e of edges) {
      const key = `${e.from}-->${e.to}`;
      const existing = grouped.get(key);
      if (existing) {
        if (!existing.labels.includes(e.label)) existing.labels.push(e.label);
        existing.active = existing.active || Boolean(e.active);
      } else {
        grouped.set(key, { from: e.from, to: e.to, labels: [e.label], active: Boolean(e.active) });
      }
    }
    return { list: Array.from(grouped.values()), keys: new Set(grouped.keys()) };
  }, [edges]);

  const bounds = useMemo(() => {
    const pts = Object.values(positions);
    if (pts.length === 0) return { w: 580, h: 250 };
    return {
      w: Math.max(540, Math.max(...pts.map((p: Point) => p.x)) + 90),
      h: Math.max(250, Math.max(...pts.map((p: Point) => p.y)) + 85),
    };
  }, [positions]);

  if (nodes.length === 0) {
    return <p className="text-sm text-mist-400">{emptyMessage}</p>;
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * bounds.w;
    const y = ((e.clientY - rect.top) / rect.height) * bounds.h;
    setCustomPos((prev) => ({
      ...prev,
      [draggingId]: {
        x: Math.max(50, Math.min(bounds.w - 50, x)),
        y: Math.max(50, Math.min(bounds.h - 50, y)),
      },
    }));
  };

  const arrId = `arr-${uid}`;
  const arrActId = `arr-act-${uid}`;
  const orbBlue = `orb-blue-${uid}`;
  const orbIris = `orb-iris-${uid}`;
  const orbVolt = `orb-volt-${uid}`;
  const shadowId = `orb-shadow-${uid}`;

  return (
    <div className="overflow-hidden rounded-xl border border-ink-600/80 bg-ink-950/90 shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/70 bg-ink-900/75 px-3 py-1.5 text-[11px] text-mist-400">
        <div className="flex flex-wrap items-center gap-3">
          <span><span className="font-mono text-volt-400">→</span> Start</span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-volt-400" /> Final
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-iris-400 shadow-[0_0_8px_rgba(165,139,255,0.9)]" /> Active
          </span>
        </div>
        {Object.keys(customPos).length > 0 && (
          <button
            type="button"
            onClick={() => setCustomPos({})}
            className="rounded border border-ink-600 bg-ink-800 px-2 py-0.5 text-[10px] text-mist-200 hover:border-iris-400"
          >
            Reset 3D layout
          </button>
        )}
      </div>

      <div
        className="overflow-x-auto"
        style={{
          backgroundImage: 'radial-gradient(rgba(150, 165, 210, 0.14) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${bounds.w} ${bounds.h}`}
          role="img"
          aria-label="State transition diagram"
          className="h-auto min-h-[245px] w-full select-none touch-none"
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingId(null)}
          onPointerLeave={() => setDraggingId(null)}
        >
          <defs>
            <marker id={arrId} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M0 1 L10 5 L0 9 z" fill="#97a3c7" />
            </marker>
            <marker id={arrActId} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
              <path d="M0 1 L10 5 L0 9 z" fill="#a58bff" />
            </marker>
            <radialGradient id={orbBlue} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#263c75" />
              <stop offset="65%" stopColor="#111a33" />
              <stop offset="100%" stopColor="#070c1a" />
            </radialGradient>
            <radialGradient id={orbVolt} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#2c5ba8" />
              <stop offset="65%" stopColor="#112244" />
              <stop offset="100%" stopColor="#070e1f" />
            </radialGradient>
            <radialGradient id={orbIris} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#6f52eb" />
              <stop offset="65%" stopColor="#261957" />
              <stop offset="100%" stopColor="#120c2c" />
            </radialGradient>
            <filter id={shadowId} x="-35%" y="-35%" width="170%" height="170%">
              <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#020617" floodOpacity="0.65" />
            </filter>
          </defs>

          {merged.list.map((edge) => {
            const p1 = positions[edge.from];
            const p2 = positions[edge.to];
            if (!p1 || !p2) return null;

            const stroke = edge.active ? '#a58bff' : '#7f8db5';
            const strokeWidth = edge.active ? 2.6 : 1.7;
            const marker = `url(#${edge.active ? arrActId : arrId})`;
            const label = edge.labels.join(', ');

            if (edge.from === edge.to) {
              const sx = p1.x - 10;
              const sy = p1.y - NODE_R + 2;
              const ex = p1.x + 10;
              const ey = p1.y - NODE_R + 2;
              const d = `M ${sx} ${sy} C ${p1.x - 32} ${p1.y - NODE_R - 46}, ${p1.x + 32} ${p1.y - NODE_R - 46}, ${ex} ${ey}`;
              const lx = p1.x;
              const ly = p1.y - NODE_R - 42;
              const pw = Math.max(26, label.length * 7.2 + 12);

              return (
                <g key={`${edge.from}-${edge.to}`}>
                  {edge.active && <path d={d} fill="none" stroke="#a58bff" strokeOpacity={0.25} strokeWidth={7} />}
                  <path
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    strokeDasharray={edge.active ? '6 4' : undefined}
                    markerEnd={marker}
                  >
                    {edge.active && (
                      <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.7s" repeatCount="indefinite" />
                    )}
                  </path>
                  <rect x={lx - pw / 2} y={ly - 10} width={pw} height={18} rx={5} fill="#090e1d" stroke={edge.active ? '#a58bff' : '#334155'} strokeWidth={1} />
                  <text x={lx} y={ly + 3} fill={edge.active ? '#ffffff' : '#d2daf0'} fontSize="11.5" fontWeight="600" textAnchor="middle">
                    {label}
                  </text>
                </g>
              );
            }

            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;
            const nx = -uy;
            const ny = ux;

            const hasReverse = merged.keys.has(`${edge.to}-->${edge.from}`);
            const isLongRowJump = Math.abs(dy) < 12 && Math.abs(dx) > 165;
            const curve = hasReverse ? 28 : isLongRowJump ? (dx < 0 ? 48 : -44) : 0;

            const sx = p1.x + ux * (NODE_R + 2) + nx * (curve * 0.16);
            const sy = p1.y + uy * (NODE_R + 2) + ny * (curve * 0.16);
            const ex = p2.x - ux * (NODE_R + 6) + nx * (curve * 0.16);
            const ey = p2.y - uy * (NODE_R + 6) + ny * (curve * 0.16);
            const mx = (p1.x + p2.x) / 2 + nx * curve;
            const my = (p1.y + p2.y) / 2 + ny * curve;

            const d = curve === 0 ? `M ${sx} ${sy} L ${ex} ${ey}` : `M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`;
            const lx = curve === 0 ? (sx + ex) / 2 : 0.25 * sx + 0.5 * mx + 0.25 * ex;
            const ly = curve === 0 ? (sy + ey) / 2 : 0.25 * sy + 0.5 * my + 0.25 * ey;
            const pw = Math.max(24, label.length * 7.2 + 12);

            return (
              <g key={`${edge.from}-${edge.to}`}>
                {edge.active && <path d={d} fill="none" stroke="#a58bff" strokeOpacity={0.25} strokeWidth={7} />}
                <path
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={edge.active ? '6 4' : undefined}
                  markerEnd={marker}
                >
                  {edge.active && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.7s" repeatCount="indefinite" />
                  )}
                </path>
                <rect x={lx - pw / 2} y={ly - 10} width={pw} height={18} rx={5} fill="#090e1d" stroke={edge.active ? '#a58bff' : '#334155'} strokeWidth={1} />
                <text x={lx} y={ly + 3} fill={edge.active ? '#ffffff' : '#d2daf0'} fontSize="11.5" fontWeight="600" textAnchor="middle">
                  {label}
                </text>
              </g>
            );
          })}

          {nodes.map((node: GraphNode) => {
            const p = positions[node.id];
            if (!p) return null;
            const stroke = node.active ? '#a58bff' : node.accepting ? '#4d8dff' : '#64748b';
            const fill = node.active ? `url(#${orbIris})` : node.accepting ? `url(#${orbVolt})` : `url(#${orbBlue})`;

            return (
              <g
                key={node.id}
                transform={`translate(${p.x}, ${p.y})`}
                onPointerDown={(ev) => {
                  ev.stopPropagation();
                  setDraggingId(node.id);
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                {node.initial && (
                  <line
                    x1={-NODE_R - 28}
                    y1={0}
                    x2={-NODE_R - 4}
                    y2={0}
                    stroke="#4d8dff"
                    strokeWidth="2.2"
                    markerEnd={`url(#${arrId})`}
                  />
                )}
                {node.active && (
                  <circle r={NODE_R + 7} fill="none" stroke="#a58bff" strokeWidth={2}>
                    <animate attributeName="r" values={`${NODE_R + 4};${NODE_R + 11};${NODE_R + 4}`} dur="1.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.85;0.15;0.85" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle r={NODE_R} fill={fill} stroke={stroke} strokeWidth={node.active ? 2.8 : 2} filter={`url(#${shadowId})`} />
                {node.accepting && <circle r={NODE_R - 5} fill="none" stroke={stroke} strokeWidth={1.6} />}
                <text y={4} fill="#f1f5ff" fontSize={node.label.length > 5 ? '11' : '13'} fontWeight="700" textAnchor="middle" className="pointer-events-none">
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}