import { runDfa, type DfaMachine } from '../dfa/engine';

export type ClosureOp = 'union' | 'intersection' | 'difference' | 'complement' | 'reversal';

export interface ClosurePairPreset {
  id: string;
  label: string;
  m1: DfaMachine;
  m2: DfaMachine;
  sample: string;
}

export const CLOSURE_PAIR_PRESETS: ClosurePairPreset[] = [
  {
    id: 'starts0-ends0',
    label: 'L₁ = starts with 0, L₂ = ends with 0',
    sample: '0110',
    m1: {
      id: 'starts-0',
      name: 'Starts with 0',
      states: ['q0', 'q1', 'qd'],
      alphabet: ['0', '1'],
      initial: 'q0',
      accepting: ['q1'],
      transitions: {
        q0: { '0': 'q1', '1': 'qd' },
        q1: { '0': 'q1', '1': 'q1' },
        qd: { '0': 'qd', '1': 'qd' },
      },
    },
    m2: {
      id: 'ends-0',
      name: 'Ends with 0',
      states: ['r0', 'r1'],
      alphabet: ['0', '1'],
      initial: 'r0',
      accepting: ['r1'],
      transitions: {
        r0: { '0': 'r1', '1': 'r0' },
        r1: { '0': 'r1', '1': 'r0' },
      },
    },
  },
  {
    id: 'even-a-has-b',
    label: "L₁ = even a's, L₂ = contains b",
    sample: 'aab',
    m1: {
      id: 'even-a',
      name: "Even a's",
      states: ['q0', 'q1'],
      alphabet: ['a', 'b'],
      initial: 'q0',
      accepting: ['q0'],
      transitions: {
        q0: { a: 'q1', b: 'q0' },
        q1: { a: 'q0', b: 'q1' },
      },
    },
    m2: {
      id: 'has-b',
      name: 'Contains b',
      states: ['r0', 'r1'],
      alphabet: ['a', 'b'],
      initial: 'r0',
      accepting: ['r1'],
      transitions: {
        r0: { a: 'r0', b: 'r1' },
        r1: { a: 'r1', b: 'r1' },
      },
    },
  },
];

export function buildProductDfa(m1: DfaMachine, m2: DfaMachine, op: 'union' | 'intersection' | 'difference'): DfaMachine {
  const states: string[] = [];
  const accepting: string[] = [];
  const transitions: Record<string, Record<string, string>> = {};
  const pairName = (q: string, r: string) => `(${q},${r})`;

  for (const q of m1.states) {
    for (const r of m2.states) {
      const name = pairName(q, r);
      states.push(name);
      const inF1 = m1.accepting.includes(q);
      const inF2 = m2.accepting.includes(r);
      if (
        (op === 'union' && (inF1 || inF2)) ||
        (op === 'intersection' && inF1 && inF2) ||
        (op === 'difference' && inF1 && !inF2)
      ) {
        accepting.push(name);
      }
      transitions[name] = {};
      for (const sym of m1.alphabet) {
        const nq = m1.transitions[q][sym];
        const nr = m2.transitions[r][sym];
        transitions[name][sym] = pairName(nq, nr);
      }
    }
  }

  return {
    id: `${m1.id}-${op}-${m2.id}`,
    name: `Product (${op})`,
    states,
    alphabet: [...m1.alphabet],
    initial: pairName(m1.initial, m2.initial),
    accepting,
    transitions,
  };
}

export function buildComplementDfa(m: DfaMachine): DfaMachine {
  return {
    ...m,
    id: `${m.id}-comp`,
    name: `Complement of ${m.name}`,
    accepting: m.states.filter((s) => !m.accepting.includes(s)),
  };
}

export interface ReversalNfa {
  states: string[];
  alphabet: string[];
  initial: string;
  accepting: string[];
  transitions: { from: string; symbol: string; to: string }[];
}

export function buildReversalNfa(m: DfaMachine): ReversalNfa {
  const transitions: { from: string; symbol: string; to: string }[] = [];
  for (const q of m.states) {
    for (const sym of m.alphabet) {
      const target = m.transitions[q][sym];
      transitions.push({ from: target, symbol: sym, to: q });
    }
  }
  if (m.accepting.length === 1) {
    return {
      states: [...m.states],
      alphabet: [...m.alphabet],
      initial: m.accepting[0],
      accepting: [m.initial],
      transitions,
    };
  }
  const newInit = 'q_rev';
  for (const f of m.accepting) {
    transitions.push({ from: newInit, symbol: 'λ', to: f });
  }
  return {
    states: [newInit, ...m.states],
    alphabet: [...m.alphabet],
    initial: newInit,
    accepting: [m.initial],
    transitions,
  };
}

export function runReversalNfa(nfa: ReversalNfa, rawInput: string) {
  const input = rawInput.trim().replace(/[λε]/g, '');
  const closure = (seed: Iterable<string>) => {
    const vis = new Set(seed);
    const st = Array.from(vis);
    while (st.length > 0) {
      const q = st.pop()!;
      for (const t of nfa.transitions) {
        if (t.from === q && t.symbol === 'λ' && !vis.has(t.to)) {
          vis.add(t.to);
          st.push(t.to);
        }
      }
    }
    return Array.from(vis);
  };

  const steps: { index: number; symbol: string | null; activeStates: string[]; explanation: string }[] = [];
  let cur = closure([nfa.initial]);
  steps.push({
    index: 0,
    symbol: null,
    activeStates: cur,
    explanation: `Start at reversed initial state(s): {${cur.join(', ')}}.`,
  });

  for (let i = 0; i < input.length; i++) {
    const sym = input[i];
    const next = new Set<string>();
    for (const q of cur) {
      for (const t of nfa.transitions) {
        if (t.from === q && t.symbol === sym) next.add(t.to);
      }
    }
    cur = closure(next);
    steps.push({
      index: i + 1,
      symbol: sym,
      activeStates: cur,
      explanation: `Read "${sym}" along reversed transitions → {${cur.join(', ') || 'φ'}}.`,
    });
  }

  return {
    input,
    accepted: cur.some((s) => nfa.accepting.includes(s)),
    steps,
  };
}

export function runClosureOperation(preset: ClosurePairPreset, op: ClosureOp, input: string) {
  if (op === 'complement') {
    const dfa = buildComplementDfa(preset.m1);
    return { kind: 'dfa' as const, dfa, run: runDfa(dfa, input) };
  }
  if (op === 'reversal') {
    const nfa = buildReversalNfa(preset.m1);
    return { kind: 'nfa' as const, nfa, run: runReversalNfa(nfa, input) };
  }
  const dfa = buildProductDfa(preset.m1, preset.m2, op);
  return { kind: 'dfa' as const, dfa, run: runDfa(dfa, input) };
}