import { isVariable, tokenizeRhs } from '../regular-languages/engine';

export interface CfgRule {
  lhs: string;
  rhs: string[]; // [] represents λ
}

export interface GnfStep {
  title: string;
  description: string;
  rules: CfgRule[];
}

export interface GnfConversionResult {
  valid: boolean;
  error?: string;
  steps: GnfStep[];
  pdaTransitions: string[];
}

export interface GnfPreset {
  id: string;
  name: string;
  text: string;
}

export const GNF_PRESETS: GnfPreset[] = [
  {
    id: 'endsem-ex1',
    name: 'Endsem p.68: Already in GNF',
    text: 'S -> aSA | a\nA -> bB\nB -> b',
  },
  {
    id: 'endsem-ex2',
    name: 'Endsem p.70: S → abSb | λ',
    text: 'S -> abSb | λ',
  },
  {
    id: 'endsem-ex3',
    name: 'Endsem p.71: Substitute leading & unit rules',
    text: 'S -> ABa | aAA\nA -> aBb | b\nB -> bBa | A',
  },
];

export function formatCfgRules(rules: CfgRule[]): string[] {
  const grouped = new Map<string, string[]>();
  for (const r of rules) {
    const str = r.rhs.length === 0 ? 'λ' : r.rhs.join('');
    const list = grouped.get(r.lhs) ?? [];
    if (!list.includes(str)) list.push(str);
    grouped.set(r.lhs, list);
  }
  return Array.from(grouped.entries()).map(([lhs, rhs]) => `${lhs} → ${rhs.join(' | ')}`);
}

function dedupeRules(rules: CfgRule[]): CfgRule[] {
  const seen = new Set<string>();
  const out: CfgRule[] = [];
  for (const r of rules) {
    const key = `${r.lhs}->${r.rhs.join(',')}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(r);
    }
  }
  return out;
}

export function parseCfgText(raw: string): { ok: true; start: string; rules: CfgRule[] } | { ok: false; error: string } {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { ok: false, error: 'Enter at least one production.' };

  const rules: CfgRule[] = [];
  for (const line of lines) {
    const norm = line.replace(/→/g, '->');
    const idx = norm.indexOf('->');
    if (idx === -1) return { ok: false, error: `Line "${line}" is missing "->".` };
    const lhs = norm.slice(0, idx).trim();
    if (!isVariable(lhs)) return { ok: false, error: `Invalid variable "${lhs}".` };
    for (const part of norm.slice(idx + 2).split('|')) {
      rules.push({ lhs, rhs: tokenizeRhs(part) });
    }
  }
  return { ok: true, start: rules[0].lhs, rules: dedupeRules(rules) };
}

export function eliminateLambda(rules: CfgRule[], start: string): { rules: CfgRule[]; nullable: string[] } {
  const nullable = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of rules) {
      if (!nullable.has(r.lhs) && (r.rhs.length === 0 || r.rhs.every((t) => nullable.has(t)))) {
        nullable.add(r.lhs);
        changed = true;
      }
    }
  }

  const out: CfgRule[] = [];
  for (const r of rules) {
    if (r.rhs.length === 0) continue;
    const nullPos = r.rhs.map((t, i) => (nullable.has(t) ? i : -1)).filter((i) => i >= 0);
    const combos = 1 << Math.min(nullPos.length, 6);
    for (let mask = 0; mask < combos; mask++) {
      const drop = new Set<number>();
      nullPos.forEach((pos, bit) => {
        if ((mask & (1 << bit)) !== 0) drop.add(pos);
      });
      const nextRhs = r.rhs.filter((_, i) => !drop.has(i));
      if (nextRhs.length > 0) out.push({ lhs: r.lhs, rhs: nextRhs });
    }
  }
  if (nullable.has(start)) {
    out.push({ lhs: start, rhs: [] });
  }
  return { rules: dedupeRules(out), nullable: Array.from(nullable) };
}

export function eliminateUnit(rules: CfgRule[]): { rules: CfgRule[]; unitCount: number } {
  const unitEdges = new Map<string, Set<string>>();
  let unitCount = 0;
  for (const r of rules) {
    if (r.rhs.length === 1 && isVariable(r.rhs[0])) {
      unitCount++;
      const s = unitEdges.get(r.lhs) ?? new Set<string>();
      s.add(r.rhs[0]);
      unitEdges.set(r.lhs, s);
    }
  }

  const reachableFrom = (v: string) => {
    const vis = new Set<string>([v]);
    const st = [v];
    while (st.length > 0) {
      const cur = st.pop()!;
      for (const nxt of unitEdges.get(cur) ?? []) {
        if (!vis.has(nxt)) {
          vis.add(nxt);
          st.push(nxt);
        }
      }
    }
    return vis;
  };

  const nonUnit = rules.filter((r) => !(r.rhs.length === 1 && isVariable(r.rhs[0])));
  const vars = Array.from(new Set(rules.map((r) => r.lhs)));
  const out: CfgRule[] = [];
  for (const v of vars) {
    const reach = reachableFrom(v);
    for (const r of nonUnit) {
      if (reach.has(r.lhs)) out.push({ lhs: v, rhs: r.rhs });
    }
  }
  return { rules: dedupeRules(out), unitCount };
}

export function convertToGnf(rawText: string): GnfConversionResult {
  const parsed = parseCfgText(rawText);
  if (!parsed.ok) return { valid: false, error: parsed.error, steps: [], pdaTransitions: [] };

  const steps: GnfStep[] = [
    {
      title: 'Step 1: Original CFG',
      description: 'Start from the given context-free productions.',
      rules: parsed.rules,
    },
  ];

  // 1. Remove λ-productions
  const lam = eliminateLambda(parsed.rules, parsed.start);
  steps.push({
    title: 'Step 2: Remove λ-productions',
    description:
      lam.nullable.length > 0
        ? `Nullable variable(s): {${lam.nullable.join(', ')}}. Expanded productions (keeping ${parsed.start} → λ if ${parsed.start} is nullable).`
        : 'No nullable variables found.',
    rules: lam.rules,
  });

  // 2. Remove unit productions
  const unit = eliminateUnit(lam.rules);
  steps.push({
    title: 'Step 3: Remove unit productions',
    description:
      unit.unitCount > 0
        ? `Replaced ${unit.unitCount} unit production(s) A → B with B's non-unit productions.`
        : 'No unit productions found.',
    rules: unit.rules,
  });

  // 3. Substitute leading variables (bounded passes for acyclic leading vars)
  let current = unit.rules;
  let substituted = false;
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    const next: CfgRule[] = [];
    for (const r of current) {
      if (r.rhs.length > 0 && isVariable(r.rhs[0])) {
        const lead = r.rhs[0];
        if (lead === r.lhs) {
          return {
            valid: false,
            error: `Direct left recursion detected (${r.lhs} → ${r.rhs.join('')}). Notes cover non-left-recursive grammars only.`,
            steps,
            pdaTransitions: [],
          };
        }
        const leadRules = current.filter((x) => x.lhs === lead);
        if (leadRules.length > 0) {
          changed = true;
          substituted = true;
          for (const lr of leadRules) {
            next.push({ lhs: r.lhs, rhs: [...lr.rhs, ...r.rhs.slice(1)] });
          }
          continue;
        }
      }
      next.push(r);
    }
    current = dedupeRules(next);
    if (!changed) break;
  }

  steps.push({
    title: 'Step 4: Substitute leading variables',
    description: substituted
      ? 'Replaced leading variables A → Bγ so every non-λ production starts with a terminal.'
      : 'Every non-λ production already starts with a terminal.',
    rules: current,
  });

  // 4. Replace inner terminals (index >= 1) by V1, V2, ...
  const termVarMap = new Map<string, string>();
  const extraRules: CfgRule[] = [];
  let vIdx = 1;
  const gnfRules: CfgRule[] = current.map((r) => {
    if (r.rhs.length <= 1) return r;
    const newRhs = r.rhs.map((tok, idx) => {
      if (idx === 0 || isVariable(tok)) return tok;
      let vName = termVarMap.get(tok);
      if (!vName) {
        vName = `V${vIdx++}`;
        termVarMap.set(tok, vName);
        extraRules.push({ lhs: vName, rhs: [tok] });
      }
      return vName;
    });
    return { lhs: r.lhs, rhs: newRhs };
  });

  const finalRules = dedupeRules([...gnfRules, ...extraRules]);
  steps.push({
    title: 'Step 5: Replace inner terminals (GNF complete)',
    description:
      extraRules.length > 0
        ? `Introduced ${extraRules.map((r) => `${r.lhs} → ${r.rhs[0]}`).join(', ')} for terminals after position 0.`
        : 'Every RHS already has the form aα (one terminal followed by variables).',
    rules: finalRules,
  });

  const pdaTransitions: string[] = [
    `δ(q0, λ, Z0) = (q1, ${parsed.start}Z0)`,
    ...finalRules
      .filter((r) => r.rhs.length > 0)
      .map((r) => {
        const tail = r.rhs.slice(1).join('') || 'λ';
        return `δ(q1, ${r.rhs[0]}, ${r.lhs}) = (q1, ${tail})`;
      }),
    ...(finalRules.some((r) => r.lhs === parsed.start && r.rhs.length === 0)
      ? [`δ(q1, λ, ${parsed.start}) = (q1, λ)`]
      : []),
    'δ(q1, λ, Z0) = (qf, Z0)',
  ];

  return { valid: true, steps, pdaTransitions };
}