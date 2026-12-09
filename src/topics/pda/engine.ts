export interface PdaTransition {
  from: string;
  input: string; // terminal or 'λ'
  pop: string;   // stack symbol e.g. 'Z0', 'a'
  to: string;
  push: string[]; // stack symbols with top on LEFT; [] means pop without pushing (λ)
}

export interface PdaMachine {
  id: string;
  name: string;
  note?: string;
  states: string[];
  inputAlphabet: string[];
  stackAlphabet: string[];
  initial: string;
  stackStart: string;
  accepting: string[];
  acceptanceMode: 'final-z0' | 'empty-stack';
  transitions: PdaTransition[];
}

export interface PdaStep {
  state: string;
  remainingInput: string;
  stack: string[];
  ruleApplied: string | null;
  activeEdge: { from: string; to: string } | null;
  idString: string;
  explanation: string;
}

export interface PdaRunResult {
  input: string;
  accepted: boolean;
  steps: PdaStep[];
}

export const PDA_PRESETS: { machine: PdaMachine; sample: string }[] = [
  {
    sample: 'aabb',
    machine: {
      id: 'anbn',
      name: 'aⁿbⁿ (n ≥ 1)',
      states: ['q0', 'q1', 'qf'],
      inputAlphabet: ['a', 'b'],
      stackAlphabet: ['a', 'Z0'],
      initial: 'q0',
      stackStart: 'Z0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      transitions: [
        { from: 'q0', input: 'a', pop: 'Z0', to: 'q0', push: ['a', 'Z0'] },
        { from: 'q0', input: 'a', pop: 'a', to: 'q0', push: ['a', 'a'] },
        { from: 'q0', input: 'b', pop: 'a', to: 'q1', push: [] },
        { from: 'q1', input: 'b', pop: 'a', to: 'q1', push: [] },
        { from: 'q1', input: 'λ', pop: 'Z0', to: 'qf', push: ['Z0'] },
      ],
    },
  },
  {
    sample: 'abab',
    machine: {
      id: 'wrong-merge',
      name: 'Deliberately wrong merge (aⁿbⁿ bug)',
      note: 'Merging q0 and q1 wrongly accepts "abab"! Compare with the valid 3-state PDA.',
      states: ['q0', 'qf'],
      inputAlphabet: ['a', 'b'],
      stackAlphabet: ['a', 'Z0'],
      initial: 'q0',
      stackStart: 'Z0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      transitions: [
        { from: 'q0', input: 'a', pop: 'Z0', to: 'q0', push: ['a', 'Z0'] },
        { from: 'q0', input: 'a', pop: 'a', to: 'q0', push: ['a', 'a'] },
        { from: 'q0', input: 'b', pop: 'a', to: 'q0', push: [] },
        { from: 'q0', input: 'λ', pop: 'Z0', to: 'qf', push: ['Z0'] },
      ],
    },
  },
  {
    sample: 'aabbbb',
    machine: {
      id: 'anb2n',
      name: 'aⁿb²ⁿ (n ≥ 1)',
      states: ['q0', 'q1', 'qf'],
      inputAlphabet: ['a', 'b'],
      stackAlphabet: ['a', 'Z0'],
      initial: 'q0',
      stackStart: 'Z0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      transitions: [
        { from: 'q0', input: 'a', pop: 'Z0', to: 'q0', push: ['a', 'a', 'Z0'] },
        { from: 'q0', input: 'a', pop: 'a', to: 'q0', push: ['a', 'a', 'a'] },
        { from: 'q0', input: 'b', pop: 'a', to: 'q1', push: [] },
        { from: 'q1', input: 'b', pop: 'a', to: 'q1', push: [] },
        { from: 'q1', input: 'λ', pop: 'Z0', to: 'qf', push: ['Z0'] },
      ],
    },
  },
  {
    sample: 'abcba',
    machine: {
      id: 'wcwr',
      name: 'wcwᴿ (w ∈ {a, b}*)',
      states: ['q0', 'q1', 'qf'],
      inputAlphabet: ['a', 'b', 'c'],
      stackAlphabet: ['a', 'b', 'Z0'],
      initial: 'q0',
      stackStart: 'Z0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      transitions: [
        { from: 'q0', input: 'a', pop: 'Z0', to: 'q0', push: ['a', 'Z0'] },
        { from: 'q0', input: 'b', pop: 'Z0', to: 'q0', push: ['b', 'Z0'] },
        { from: 'q0', input: 'a', pop: 'a', to: 'q0', push: ['a', 'a'] },
        { from: 'q0', input: 'b', pop: 'a', to: 'q0', push: ['b', 'a'] },
        { from: 'q0', input: 'a', pop: 'b', to: 'q0', push: ['a', 'b'] },
        { from: 'q0', input: 'b', pop: 'b', to: 'q0', push: ['b', 'b'] },
        { from: 'q0', input: 'c', pop: 'Z0', to: 'q1', push: ['Z0'] },
        { from: 'q0', input: 'c', pop: 'a', to: 'q1', push: ['a'] },
        { from: 'q0', input: 'c', pop: 'b', to: 'q1', push: ['b'] },
        { from: 'q1', input: 'a', pop: 'a', to: 'q1', push: [] },
        { from: 'q1', input: 'b', pop: 'b', to: 'q1', push: [] },
        { from: 'q1', input: 'λ', pop: 'Z0', to: 'qf', push: ['Z0'] },
      ],
    },
  },
  {
    sample: 'abba',
    machine: {
      id: 'wwr',
      name: 'wwᴿ (NPDA even palindrome)',
      states: ['q0', 'q1', 'qf'],
      inputAlphabet: ['a', 'b'],
      stackAlphabet: ['a', 'b', 'Z0'],
      initial: 'q0',
      stackStart: 'Z0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      transitions: [
        { from: 'q0', input: 'a', pop: 'Z0', to: 'q0', push: ['a', 'Z0'] },
        { from: 'q0', input: 'b', pop: 'Z0', to: 'q0', push: ['b', 'Z0'] },
        { from: 'q0', input: 'a', pop: 'a', to: 'q0', push: ['a', 'a'] },
        { from: 'q0', input: 'b', pop: 'a', to: 'q0', push: ['b', 'a'] },
        { from: 'q0', input: 'a', pop: 'b', to: 'q0', push: ['a', 'b'] },
        { from: 'q0', input: 'b', pop: 'b', to: 'q0', push: ['b', 'b'] },
        { from: 'q0', input: 'λ', pop: 'Z0', to: 'q1', push: ['Z0'] },
        { from: 'q0', input: 'λ', pop: 'a', to: 'q1', push: ['a'] },
        { from: 'q0', input: 'λ', pop: 'b', to: 'q1', push: ['b'] },
        { from: 'q1', input: 'a', pop: 'a', to: 'q1', push: [] },
        { from: 'q1', input: 'b', pop: 'b', to: 'q1', push: [] },
        { from: 'q1', input: 'λ', pop: 'Z0', to: 'qf', push: ['Z0'] },
      ],
    },
  },
  {
    sample: 'baba',
    machine: {
      id: 'na-eq-nb',
      name: 'na(w) = nb(w)',
      states: ['q0', 'qf'],
      inputAlphabet: ['a', 'b'],
      stackAlphabet: ['a', 'b', 'Z0'],
      initial: 'q0',
      stackStart: 'Z0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      transitions: [
        { from: 'q0', input: 'a', pop: 'Z0', to: 'q0', push: ['a', 'Z0'] },
        { from: 'q0', input: 'a', pop: 'a', to: 'q0', push: ['a', 'a'] },
        { from: 'q0', input: 'a', pop: 'b', to: 'q0', push: [] },
        { from: 'q0', input: 'b', pop: 'Z0', to: 'q0', push: ['b', 'Z0'] },
        { from: 'q0', input: 'b', pop: 'b', to: 'q0', push: ['b', 'b'] },
        { from: 'q0', input: 'b', pop: 'a', to: 'q0', push: [] },
        { from: 'q0', input: 'λ', pop: 'Z0', to: 'qf', push: ['Z0'] },
      ],
    },
  },
];

export function formatRule(t: PdaTransition): string {
  const pushStr = t.push.length === 0 ? 'λ' : t.push.join('');
  return `δ(${t.from}, ${t.input}, ${t.pop}) → (${t.to}, ${pushStr})`;
}

export function formatId(state: string, rem: string, stack: string[]): string {
  return `(${state}, ${rem || 'λ'}, ${stack.length ? stack.join('') : 'λ'})`;
}

export function runPda(machine: PdaMachine, rawInput: string, maxConfigs = 700): PdaRunResult {
  const input = rawInput.trim().replace(/[λε]/g, '');

  interface Config {
    state: string;
    pos: number;
    stack: string[];
    parent: number;
    rule: PdaTransition | null;
  }

  const isAccepting = (c: Config): boolean => {
    if (c.pos !== input.length) return false;
    if (machine.acceptanceMode === 'empty-stack') return c.stack.length === 0;
    return (
      machine.accepting.includes(c.state) &&
      c.stack.length === 1 &&
      c.stack[0] === machine.stackStart
    );
  };

  const configs: Config[] = [
    { state: machine.initial, pos: 0, stack: [machine.stackStart], parent: -1, rule: null },
  ];
  const visited = new Set<string>([`${machine.initial}|0|${machine.stackStart}`]);

  let acceptingIdx = -1;
  let deepestIdx = 0;

  let head = 0;
  while (head < configs.length && configs.length < maxConfigs) {
    const cur = configs[head];
    if (cur.pos > configs[deepestIdx].pos) deepestIdx = head;

    if (isAccepting(cur)) {
      acceptingIdx = head;
      break;
    }

    const top = cur.stack[0];
    if (top !== undefined) {
      const nextSym = cur.pos < input.length ? input[cur.pos] : null;
      for (const t of machine.transitions) {
        if (t.from !== cur.state || t.pop !== top) continue;
        if (t.input !== 'λ' && t.input !== nextSym) continue;

        const nextPos = t.input === 'λ' ? cur.pos : cur.pos + 1;
        const nextStack = [...t.push, ...cur.stack.slice(1)];
        const key = `${t.to}|${nextPos}|${nextStack.join(',')}`;
        if (!visited.has(key)) {
          visited.add(key);
          configs.push({ state: t.to, pos: nextPos, stack: nextStack, parent: head, rule: t });
        }
      }
    }
    head++;
  }

  const chosenIdx = acceptingIdx >= 0 ? acceptingIdx : deepestIdx;
  const chain: Config[] = [];
  let ptr = chosenIdx;
  while (ptr >= 0) {
    chain.push(configs[ptr]);
    ptr = configs[ptr].parent;
  }
  chain.reverse();

  const steps: PdaStep[] = chain.map((c, idx) => {
    const rem = input.slice(c.pos);
    const prev = idx > 0 ? chain[idx - 1] : null;
    return {
      state: c.state,
      remainingInput: rem,
      stack: c.stack,
      ruleApplied: c.rule ? formatRule(c.rule) : null,
      activeEdge: c.rule && prev ? { from: prev.state, to: c.state } : null,
      idString: formatId(c.state, rem, c.stack),
      explanation: c.rule
        ? `Apply ${formatRule(c.rule)} → ${formatId(c.state, rem, c.stack)}`
        : `Start configuration: ${formatId(c.state, rem, c.stack)}`,
    };
  });

  return { input, accepted: acceptingIdx >= 0, steps };
}