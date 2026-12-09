
import { useId } from 'react';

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

interface MergedEdge {
  from: string;
  to: string;
  labels: string[];
  active: boolean;
}

export function StateGraph({ nodes, edges, emptyMessage = 'No states to display.' }: Props) {
  const uid = useId().replace(/:/g, '');
  if (nodes.length === 0) {
    return <p className="text-sm text-mist-400">{emptyMessage}</p>;
  }

  const W = 560;
  const H = 310;
  const cx = W / 2;
  const cy = H / 2;
  const R = 23;
  const layoutRx = nodes.length <= 2 ? 125 : Math.min(200, 95 + nodes.length * 16);
  const layoutRy = nodes.length <= 2 ? 50 : Math.min(104, 65 + nodes.length * 7);

  const pos = new Map<string, { x: number; y: number }>();
  nodes.forEach((n, i) => {
    if (nodes.length === 1) {
      pos.set(n.id, { x: cx, y: cy + 16 });
    } else if (nodes.length === 2) {
      pos.set(n.id, { x: cx + (i === 0 ? -115 : 115), y: cy });
    } else {
      const angle = Math.PI + (2 * Math.PI * i) / nodes.length;
      pos.set(n.id, {
        x: cx + layoutRx * Math.cos(angle),
        y: cy + layoutRy * Math.sin(angle),
      });
    }
  });

  // Group parallel edges between the same (from, to) pair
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
  const merged = Array.from(grouped.values());

  const arrId = `arr-${uid}`;
  const arrActiveId = `arr-act-${uid}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="State transition diagram"
      className="h-auto max-h-[21rem] w-full select-none"
    >
      <defs>
        <marker id={arrId} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="#97a3c7" />
        </marker>
        <marker id={arrActiveId} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="#a58bff" />
        </marker>
      </defs>

      {merged.map((edge) => {
        const p1 = pos.get(edge.from);
        const p2 = pos.get(edge.to);
        if (!p1 || !p2) return null;

        const stroke = edge.active ? '#a58bff' : '#7f8db5';
        const strokeWidth = edge.active ? 2.6 : 1.6;
        const marker = `url(#${edge.active ? arrActiveId : arrId})`;
        const label = edge.labels.join(', ');

        if (edge.from === edge.to) {
          const outAngle = nodes.length === 1 ? -Math.PI / 2 : Math.atan2(p1.y - cy, p1.x - cx);
          const a1 = outAngle - 0.45;
          const a2 = outAngle + 0.45;
          const sx = p1.x + R * Math.cos(a1);
          const sy = p1.y + R * Math.sin(a1);
          const ex = p1.x + (R + 2) * Math.cos(a2);
          const ey = p1.y + (R + 2) * Math.sin(a2);
          const c1x = p1.x + (R + 48) * Math.cos(outAngle - 0.52);
          const c1y = p1.y + (R + 48) * Math.sin(outAngle - 0.52);
          const c2x = p1.x + (R + 48) * Math.cos(outAngle + 0.52);
          const c2y = p1.y + (R + 48) * Math.sin(outAngle + 0.52);
          const lx = p1.x + (R + 45) * Math.cos(outAngle);
          const ly = p1.y + (R + 45) * Math.sin(outAngle);

          return (
            <g key={`${edge.from}-${edge.to}`}>
              <path
                d={`M ${sx} ${sy} C ${c1x} ${c1y} ${c2x} ${c2y} ${ex} ${ey}`}
                fill="none"
                stroke={stroke}
                strokeWidth={strokeWidth}
                markerEnd={marker}
              />
              <rect x={lx - label.length * 4 - 4} y={ly - 10} width={label.length * 8 + 8} height={17} rx={4} fill="#0b1224" fillOpacity={0.85} />
              <text x={lx} y={ly + 3} fill={edge.active ? '#ffffff' : '#c7cfe6'} fontSize="12" textAnchor="middle">
                {label}
              </text>
            </g>
          );
        }

        const hasReverse = grouped.has(`${edge.to}-->${edge.from}`);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;
        const nx = -uy;
        const ny = ux;
        const curve = hasReverse ? 24 : 0;

        const mx = (p1.x + p2.x) / 2 + nx * curve;
        const my = (p1.y + p2.y) / 2 + ny * curve;

        // Angle at start and end to trim to circle boundary
        const angStart = Math.atan2(my - p1.y, mx - p1.x);
        const angEnd = Math.atan2(my - p2.y, mx - p2.x);
        const sx = p1.x + R * Math.cos(angStart);
        const sy = p1.y + R * Math.sin(angStart);
        const ex = p2.x + (R + 2) * Math.cos(angEnd);
        const ey = p2.y + (R + 2) * Math.sin(angEnd);

        const lx = 0.25 * sx + 0.5 * mx + 0.25 * ex + nx * (hasReverse ? 10 : 12);
        const ly = 0.25 * sy + 0.5 * my + 0.25 * ey + ny * (hasReverse ? 10 : 12);

        return (
          <g key={`${edge.from}-${edge.to}`}>
            <path
              d={`M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`}
              fill="none"
              stroke={stroke}
              strokeWidth={strokeWidth}
              markerEnd={marker}
            />
            <rect x={lx - label.length * 3.8 - 4} y={ly - 10} width={label.length * 7.6 + 8} height={17} rx={4} fill="#0b1224" fillOpacity={0.85} />
            <text x={lx} y={ly + 3} fill={edge.active ? '#ffffff' : '#c7cfe6'} fontSize="12" textAnchor="middle">
              {label}
            </text>
          </g>
        );
      })}

      {nodes.map((node) => {
        const p = pos.get(node.id)!;
        const stroke = node.active ? '#a58bff' : '#4d8dff';
        const fill = node.active ? '#241b4b' : '#111a33';
        const initAngle = nodes.length === 1 ? Math.PI : Math.atan2(p.y - cy, p.x - cx);
        const ix1 = p.x + (R + 30) * Math.cos(initAngle);
        const iy1 = p.y + (R + 30) * Math.sin(initAngle);
        const ix2 = p.x + (R + 3) * Math.cos(initAngle);
        const iy2 = p.y + (R + 3) * Math.sin(initAngle);

        return (
          <g key={node.id}>
            {node.initial && (
              <line x1={ix1} y1={iy1} x2={ix2} y2={iy2} stroke="#4d8dff" strokeWidth="2" markerEnd={`url(#${arrId})`} />
            )}
            <circle cx={p.x} cy={p.y} r={R} fill={fill} stroke={stroke} strokeWidth={node.active ? 3 : 2} />
            {node.accepting && <circle cx={p.x} cy={p.y} r={R - 5} fill="none" stroke={stroke} strokeWidth={1.6} />}
            <text x={p.x} y={p.y + 4} fill="#e8ecf8" fontSize={node.label.length > 5 ? '11' : '13'} fontWeight="600" textAnchor="middle">
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}