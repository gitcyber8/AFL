import { formatCfgRules, parseCfgText, type CfgRule } from '../gnf/engine';
import { isVariable } from '../regular-languages/engine';

export type CflOp = 'union' | 'concat' | 'star' | 'reversal';

export interface CombinedCfl {
  valid: boolean;
  error?: string;
  startSymbol: string;
  rules: CfgRule[];
  formatted: string[];
  samples: string[];
  explanation: string;
}

export const CFL_DEFAULT_G1 = 'S -> aSb | λ';
export const CFL_DEFAULT_G2 = 'S -> aSa | bSb | λ';

function renameVars(rules: CfgRule[], suffix: string): { start: string; rules: CfgRule[] } {
  const vars = new Set<string>();
  for (const r of rules) {
    vars.add(r.lhs);
    for (const tok of r.rhs) if (isVariable(tok)) vars.add(tok);
  }
  const rename = (t: string) => (vars.has(t) ? `${t}${suffix}` : t);
  return {
    start: rename(rules[0].lhs),
    rules: rules.map((r) => ({ lhs: rename(r.lhs), rhs: r.rhs.map(rename) })),
  };
}

export function generateSamples(rules: CfgRule[], start: string, maxSamples = 8): string[] {
  const byLhs = new Map<string, string[][]>();
  for (const r of rules) {
    const list = byLhs.get(r.lhs) ?? [];
    list.push(r.rhs);
    byLhs.set(r.lhs, list);
  }

  const results = new Set<string>();
  const queue: string[][] = [[start]];
  const visited = new Set<string>([start]);
  let iterations = 0;

  while (queue.length > 0 && results.size < maxSamples && iterations < 400) {
    iterations++;
    const sentential = queue.shift()!;
    const firstVarIdx = sentential.findIndex(isVariable);
    if (firstVarIdx === -1) {
      results.add(sentential.length === 0 ? 'λ' : sentential.join(''));
      continue;
    }
    if (sentential.length > 10) continue;
    const varName = sentential[firstVarIdx];
    for (const rhs of byLhs.get(varName) ?? []) {
      const next = [...sentential.slice(0, firstVarIdx), ...rhs, ...sentential.slice(firstVarIdx + 1)];
      const key = next.join(' ');
      if (!visited.has(key)) {
        visited.add(key);
        queue.push(next);
      }
    }
  }
  return Array.from(results);
}

export function combineCfls(g1Text: string, g2Text: string, op: CflOp): CombinedCfl {
  const p1 = parseCfgText(g1Text);
  if (!p1.ok) {
    return { valid: false, error: `G₁ error: ${p1.error}`, startSymbol: 'S3', rules: [], formatted: [], samples: [], explanation: '' };
  }

  if (op === 'star') {
    const r1 = renameVars(p1.rules, '1');
    const rules: CfgRule[] = [{ lhs: 'S2', rhs: [r1.start, 'S2'] }, { lhs: 'S2', rhs: [] }, ...r1.rules];
    return {
      valid: true,
      startSymbol: 'S2',
      rules,
      formatted: formatCfgRules(rules),
      samples: generateSamples(rules, 'S2'),
      explanation: `Added fresh start S2 → ${r1.start}S2 | λ to generate L(G₁)*.`,
    };
  }

  if (op === 'reversal') {
    const revRules = p1.rules.map((r) => ({ lhs: r.lhs, rhs: [...r.rhs].reverse() }));
    return {
      valid: true,
      startSymbol: p1.start,
      rules: revRules,
      formatted: formatCfgRules(revRules),
      samples: generateSamples(revRules, p1.start),
      explanation: 'Reversed the right-hand side of every production A → α to A → αᴿ.',
    };
  }

  const p2 = parseCfgText(g2Text);
  if (!p2.ok) {
    return { valid: false, error: `G₂ error: ${p2.error}`, startSymbol: 'S3', rules: [], formatted: [], samples: [], explanation: '' };
  }

  const r1 = renameVars(p1.rules, '1');
  const r2 = renameVars(p2.rules, '2');
  const combined: CfgRule[] =
    op === 'union'
      ? [{ lhs: 'S3', rhs: [r1.start] }, { lhs: 'S3', rhs: [r2.start] }, ...r1.rules, ...r2.rules]
      : [{ lhs: 'S3', rhs: [r1.start, r2.start] }, ...r1.rules, ...r2.rules];

  return {
    valid: true,
    startSymbol: 'S3',
    rules: combined,
    formatted: formatCfgRules(combined),
    samples: generateSamples(combined, 'S3'),
    explanation:
      op === 'union'
        ? `Renamed variables to be disjoint and added S3 → ${r1.start} | ${r2.start}.`
        : `Renamed variables to be disjoint and added S3 → ${r1.start}${r2.start}.`,
  };
}

export function checkIntersectionCounterexample(w: string) {
  const cleaned = w.trim().replace(/[λε]/g, '');
  const m = cleaned.match(/^(a*)(b*)(c*)$/);
  if (!m) return { inL1: false, inL2: false, inIntersection: false };
  const na = m[1].length;
  const nb = m[2].length;
  const nc = m[3].length;
  const inL1 = na === nb; // a^n b^n c^m
  const inL2 = nb === nc; // a^n b^m c^m
  return { inL1, inL2, inIntersection: inL1 && inL2 };
}