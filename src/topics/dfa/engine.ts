export interface DfaMachine {
  id: string;
  name: string;
  states: string[];
  alphabet: string[];
  initial: string;
  accepting: string[];
  transitions: Record<string, Record<string, string>>;
}

export interface DfaTraceStep {
  index: number;
  prevState: string | null;
  symbol: string | null;
  state: string;
  remaining: string;
  consumed: string;
  explanation: string;
}

export interface DfaRunResult {
  valid: boolean;
  error?: string;
  input: string;
  accepted: boolean;
  steps: DfaTraceStep[];
  latexTrace: string;
}

export interface MinimizationStep {
  stepNumber: number;
  title: string;
  partitions: string[][];
  explanation: string;
}

export interface MinimizationResult {
  unreachable: string[];
  steps: MinimizationStep[];
  minimized: DfaMachine;
}

export const DFA_PRESETS: DfaMachine[] = [
  {
    id: 'ends-010',
    name: 'Ends with 010',
    states: ['q0', 'q1', 'q2', 'q3'],
    alphabet: ['0', '1'],
    initial: 'q0',
    accepting: ['q3'],
    transitions: {
      q0: { '0': 'q1', '1': 'q0' },
      q1: { '0': 'q1', '1': 'q2' },
      q2: { '0': 'q3', '1': 'q0' },
      q3: { '0': 'q1', '1': 'q2' },
    },
  },
  {
    id: 'starts-010',
    name: 'Starts with 010',
    states: ['q0', 'q1', 'q2', 'q3', 'qd'],
    alphabet: ['0', '1'],
    initial: 'q0',
    accepting: ['q3'],
    transitions: {
      q0: { '0': 'q1', '1': 'qd' },
      q1: { '0': 'qd', '1': 'q2' },
      q2: { '0': 'q3', '1': 'qd' },
      q3: { '0': 'q3', '1': 'q3' },
      qd: { '0': 'qd', '1': 'qd' },
    },
  },
  {
    id: 'div-by-3',
    name: 'Binary divisible by 3',
    states: ['q0', 'q1', 'q2'],
    alphabet: ['0', '1'],
    initial: 'q0',
    accepting: ['q0'],
    transitions: {
      q0: { '0': 'q0', '1': 'q1' },
      q1: { '0': 'q2', '1': 'q0' },
      q2: { '0': 'q1', '1': 'q2' },
    },
  },
  {
    id: 'even-a-even-b',
    name: "Even a's and even b's",
    states: ['q00', 'q10', 'q01', 'q11'],
    alphabet: ['a', 'b'],
    initial: 'q00',
    accepting: ['q00'],
    transitions: {
      q00: { a: 'q10', b: 'q01' },
      q10: { a: 'q00', b: 'q11' },
      q01: { a: 'q11', b: 'q00' },
      q11: { a: 'q01', b: 'q10' },
    },
  },
  {
    id: 'min-demo',
    name: 'Redundant DFA (for minimization)',
    states: ['A', 'B', 'C', 'D', 'E', 'F'],
    alphabet: ['0', '1'],
    initial: 'A',
    accepting: ['C', 'D', 'E'],
    transitions: {
      A: { '0': 'B', '1': 'C' },
      B: { '0': 'A', '1': 'D' },
      C: { '0': 'E', '1': 'F' },
      D: { '0': 'E', '1': 'F' },
      E: { '0': 'E', '1': 'F' },
      F: { '0': 'F', '1': 'F' },
    },
  },
];

export function normalizeInput(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === 'λ' || trimmed === 'ε') return '';
  return trimmed.replace(/[λε]/g, '');
}

export function runDfa(machine: DfaMachine, rawInput: string): DfaRunResult {
  const input = normalizeInput(rawInput);
  for (const ch of input) {
    if (!machine.alphabet.includes(ch)) {
      return {
        valid: false,
        error: `Symbol "${ch}" is not in Σ = {${machine.alphabet.join(', ')}}.`,
        input,
        accepted: false,
        steps: [],
        latexTrace: '',
      };
    }
  }

  const steps: DfaTraceStep[] = [
    {
      index: 0,
      prevState: null,
      symbol: null,
      state: machine.initial,
      consumed: '',
      remaining: input,
      explanation: `Start at initial state ${machine.initial} with input ${input === '' ? 'λ' : `"${input}"`}.`,
    },
  ];

  let current = machine.initial;
  for (let i = 0; i < input.length; i++) {
    const sym = input[i];
    const next = machine.transitions[current]?.[sym];
    if (!next || !machine.states.includes(next)) {
      return {
        valid: false,
        error: `Missing transition δ(${current}, ${sym}). A DFA must be complete.`,
        input,
        accepted: false,
        steps,
        latexTrace: '',
      };
    }
    steps.push({
      index: i + 1,
      prevState: current,
      symbol: sym,
      state: next,
      consumed: input.slice(0, i + 1),
      remaining: input.slice(i + 1),
      explanation: `Read "${sym}": δ(${current}, ${sym}) = ${next}.`,
    });
    current = next;
  }

  const accepted = machine.accepting.includes(current);
  const wLabel = input === '' ? String.raw`\lambda` : input;
  const latexTrace = String.raw`\delta^*(${machine.initial},\, ${wLabel}) = ${current} ${accepted ? String.raw`\in F` : String.raw`\notin F`}`;

  return { valid: true, input, accepted, steps, latexTrace };
}

export function minimizeDfa(machine: DfaMachine): MinimizationResult {
  // 1. Find reachable states via BFS
  const reachableSet = new Set<string>([machine.initial]);
  const queue = [machine.initial];
  while (queue.length > 0) {
    const q = queue.shift()!;
    for (const sym of machine.alphabet) {
      const next = machine.transitions[q]?.[sym];
      if (next && !reachableSet.has(next)) {
        reachableSet.add(next);
        queue.push(next);
      }
    }
  }

  const reachable = machine.states.filter((s) => reachableSet.has(s));
  const unreachable = machine.states.filter((s) => !reachableSet.has(s));

  const fSet = new Set(machine.accepting);
  const accGroup = reachable.filter((s) => fSet.has(s));
  const nonAccGroup = reachable.filter((s) => !fSet.has(s));

  let partitions: string[][] = [];
  if (nonAccGroup.length > 0) partitions.push(nonAccGroup);
  if (accGroup.length > 0) partitions.push(accGroup);

  const steps: MinimizationStep[] = [
    {
      stepNumber: 0,
      title: '0-equivalence (P₀): Final vs non-final states',
      partitions: partitions.map((g) => [...g]),
      explanation:
        unreachable.length > 0
          ? `Removed unreachable state(s): ${unreachable.join(', ')}. Split remaining states into non-accepting and accepting blocks.`
          : 'All states are reachable. Split states into non-accepting (Q − F) and accepting (F) blocks.',
    },
  ];

  const blockIndexOf = (parts: string[][], state: string) => parts.findIndex((g) => g.includes(state));

  let k = 1;
  while (true) {
    const nextPartitions: string[][] = [];
    for (const group of partitions) {
      const buckets = new Map<string, string[]>();
      for (const s of group) {
        const sig = machine.alphabet
          .map((sym) => {
            const target = machine.transitions[s]?.[sym];
            return String(blockIndexOf(partitions, target));
          })
          .join('|');
        const list = buckets.get(sig) ?? [];
        list.push(s);
        buckets.set(sig, list);
      }
      for (const sub of buckets.values()) nextPartitions.push(sub);
    }

    const changed = nextPartitions.length !== partitions.length;
    partitions = nextPartitions;

    steps.push({
      stepNumber: k,
      title: `${k}-equivalence (P${k})${changed ? '' : ' — converged'}`,
      partitions: partitions.map((g) => [...g]),
      explanation: changed
        ? `Split distinguishable states whose transitions on some symbol land in different blocks of P${k - 1}.`
        : `P${k} equals P${k - 1}: every pair in each block is indistinguishable. Minimization is complete.`,
    });

    if (!changed) break;
    k += 1;
  }

  // Construct minimized DFA
  const blockNames = partitions.map((g) => (g.length === 1 ? g[0] : `{${g.join(',')}}`));
  const stateToBlockName = new Map<string, string>();
  partitions.forEach((g, idx) => {
    for (const s of g) stateToBlockName.set(s, blockNames[idx]);
  });

  const minTransitions: Record<string, Record<string, string>> = {};
  partitions.forEach((g, idx) => {
    const rep = g[0];
    const bName = blockNames[idx];
    minTransitions[bName] = {};
    for (const sym of machine.alphabet) {
      const target = machine.transitions[rep]?.[sym];
      minTransitions[bName][sym] = stateToBlockName.get(target) ?? bName;
    }
  });

  const minAccepting = blockNames.filter((_, idx) => partitions[idx].some((s) => fSet.has(s)));

  const minimized: DfaMachine = {
    id: `${machine.id}-min`,
    name: `${machine.name} (minimized)`,
    states: blockNames,
    alphabet: [...machine.alphabet],
    initial: stateToBlockName.get(machine.initial)!,
    accepting: minAccepting,
    transitions: minTransitions,
  };

  return { unreachable, steps, minimized };
}
