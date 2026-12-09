import { eliminateLambda, eliminateUnit, formatCfgRules, parseCfgText, type CfgRule, type GnfStep } from '../gnf/engine';
import { isVariable } from '../regular-languages/engine';

export interface CnfResult {
  valid: boolean;
  error?: string;
  startSymbol: string;
  steps: GnfStep[];
  finalRules: CfgRule[];
}

export const CNF_PRESETS = [
  { id: 'anbn', name: 'Balanced aⁿbⁿ', text: 'S -> aSb | ab' },
  { id: 'arith', name: 'Simple expressions', text: 'E -> E+T | T\nT -> T*F | F\nF -> (E) | a' },
  { id: 'pal', name: 'Even palindromes', text: 'S -> aSa | bSb | λ' },
];

export function convertToCnf(rawText: string): CnfResult {
  const parsed = parseCfgText(rawText);
  if (!parsed.ok) return { valid: false, error: parsed.error, startSymbol: 'S', steps: [], finalRules: [] };

  const steps: GnfStep[] = [
    { title: 'Step 1: Original CFG', description: 'Initial context-free grammar.', rules: parsed.rules },
  ];

  // 1. Add S0 -> S if S appears on any RHS
  let start = parsed.start;
  let rules = parsed.rules;
  if (rules.some((r) => r.rhs.includes(start))) {
    start = `${parsed.start}0`;
    rules = [{ lhs: start, rhs: [parsed.start] }, ...rules];
    steps.push({
      title: 'Step 2: New start symbol',
      description: `${parsed.start} appeared on a right-hand side, so we added ${start} → ${parsed.start}.`,
      rules,
    });
  } else {
    steps.push({
      title: 'Step 2: Start symbol check',
      description: `${start} does not appear on any RHS, so no new start variable is needed.`,
      rules,
    });
  }

  // 2. Remove λ-productions
  const lam = eliminateLambda(rules, start);
  steps.push({
    title: 'Step 3: Remove λ-productions',
    description:
      lam.nullable.length > 0
        ? `Nullable variables: {${lam.nullable.join(', ')}}.`
        : 'No nullable variables.',
    rules: lam.rules,
  });

  // 3. Remove unit productions
  const unit = eliminateUnit(lam.rules);
  steps.push({
    title: 'Step 4: Remove unit productions',
    description:
      unit.unitCount > 0 ? `Removed ${unit.unitCount} unit production(s).` : 'No unit productions found.',
    rules: unit.rules,
  });

  // 4. Replace terminals in rules with |RHS| >= 2
  const termVars = new Map<string, string>();
  const termRules: CfgRule[] = [];
  let tIdx = 1;
  const noMixed = unit.rules.map((r) => {
    if (r.rhs.length <= 1) return r;
    const nextRhs = r.rhs.map((tok) => {
      if (isVariable(tok)) return tok;
      let v = termVars.get(tok);
      if (!v) {
        v = `T${tIdx++}`;
        termVars.set(tok, v);
        termRules.push({ lhs: v, rhs: [tok] });
      }
      return v;
    });
    return { lhs: r.lhs, rhs: nextRhs };
  });

  const step5Rules = [...noMixed, ...termRules];
  steps.push({
    title: 'Step 5: Isolate terminals',
    description:
      termRules.length > 0
        ? `Introduced ${termRules.map((r) => `${r.lhs} → ${r.rhs[0]}`).join(', ')} so length ≥ 2 rules contain only variables.`
        : 'No mixed terminal/variable productions.',
    rules: step5Rules,
  });

  // 5. Binarize rules of length >= 3
  let xIdx = 1;
  const binRules: CfgRule[] = [];
  for (const r of step5Rules) {
    if (r.rhs.length <= 2) {
      binRules.push(r);
      continue;
    }
    let curLhs = r.lhs;
    for (let i = 0; i < r.rhs.length - 2; i++) {
      const nextVar = `X${xIdx++}`;
      binRules.push({ lhs: curLhs, rhs: [r.rhs[i], nextVar] });
      curLhs = nextVar;
    }
    binRules.push({ lhs: curLhs, rhs: [r.rhs[r.rhs.length - 2], r.rhs[r.rhs.length - 1]] });
  }

  steps.push({
    title: 'Step 6: Binarize long productions (CNF complete)',
    description: 'Every production is now A → BC or A → a (plus S₀ → λ if λ ∈ L).',
    rules: binRules,
  });

  return { valid: true, startSymbol: start, steps, finalRules: binRules };
}

export function testCykMembership(rules: CfgRule[], start: string, rawInput: string): boolean {
  const w = rawInput.trim().replace(/[λε]/g, '');
  if (w.length === 0) {
    return rules.some((r) => r.lhs === start && r.rhs.length === 0);
  }
  const n = w.length;
  const table: Set<string>[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => new Set<string>()),
  );

  for (let i = 0; i < n; i++) {
    for (const r of rules) {
      if (r.rhs.length === 1 && r.rhs[0] === w[i]) table[i][i].add(r.lhs);
    }
  }

  for (let len = 2; len <= n; len++) {
    for (let i = 0; i <= n - len; i++) {
      const j = i + len - 1;
      for (let k = i; k < j; k++) {
        for (const r of rules) {
          if (r.rhs.length === 2 && table[i][k].has(r.rhs[0]) && table[k + 1][j].has(r.rhs[1])) {
            table[i][j].add(r.lhs);
          }
        }
      }
    }
  }
  return table[0][n - 1].has(start);
}

export { formatCfgRules };