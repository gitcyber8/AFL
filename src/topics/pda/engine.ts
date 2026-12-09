export interface PdaTransition {
  from: string;
  to: string;
  input: string;
  pop: string;
  push: string[];
}

export interface PdaMachine {
  id: string;
  name: string;
  states: string[];
  inputAlphabet: string[];
  stackAlphabet: string[];
  initial: string;
  accepting: string[];
  acceptanceMode: 'final-z0' | 'empty-stack';
  note?: string;
  transitions: PdaTransition[];
}

export interface PdaStep {
  state: string;
  stack: string[];
  remainingInput: string;
  idString: string;
  explanation: string;
  activeEdge?: { from: string; to: string };
}

export interface PdaRunResult {
  input: string;
  accepted: boolean;
  steps: PdaStep[];
}

export function formatRule(t: PdaTransition): string {
  const pushText = t.push.length > 0 ? t.push.join('') : 'λ';
  return `δ(${t.from}, ${t.input || 'λ'}, ${t.pop}) = (${t.to}, ${pushText})`;
}

export const PDA_PRESETS: { machine: PdaMachine; sample: string }[] = [
  {
    sample: 'aabb',
    machine: {
      id: 'pda-anbn',
      name: 'L = { aⁿbⁿ | n ≥ 1 }',
      states: ['q0', 'q1', 'qf'],
      inputAlphabet: ['a', 'b'],
      stackAlphabet: ['a', 'Z0'],
      initial: 'q0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      transitions: [
        { from: 'q0', to: 'q0', input: 'a', pop: 'Z0', push: ['a', 'Z0'] },
        { from: 'q0', to: 'q0', input: 'a', pop: 'a', push: ['a', 'a'] },
        { from: 'q0', to: 'q1', input: 'b', pop: 'a', push: [] },
        { from: 'q1', to: 'q1', input: 'b', pop: 'a', push: [] },
        { from: 'q1', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] },
      ],
    },
  },
  {
    sample: 'abcba',
    machine: {
      id: 'pda-wcwr',
      name: 'L = { w c wᴿ | w ∈ {a,b}* }',
      states: ['q0', 'q1', 'qf'],
      inputAlphabet: ['a', 'b', 'c'],
      stackAlphabet: ['a', 'b', 'Z0'],
      initial: 'q0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      transitions: [
        { from: 'q0', to: 'q0', input: 'a', pop: 'Z0', push: ['a', 'Z0'] },
        { from: 'q0', to: 'q0', input: 'b', pop: 'Z0', push: ['b', 'Z0'] },
        { from: 'q0', to: 'q0', input: 'a', pop: 'a', push: ['a', 'a'] },
        { from: 'q0', to: 'q0', input: 'a', pop: 'b', push: ['a', 'b'] },
        { from: 'q0', to: 'q0', input: 'b', pop: 'a', push: ['b', 'a'] },
        { from: 'q0', to: 'q0', input: 'b', pop: 'b', push: ['b', 'b'] },
        { from: 'q0', to: 'q1', input: 'c', pop: 'Z0', push: ['Z0'] },
        { from: 'q0', to: 'q1', input: 'c', pop: 'a', push: ['a'] },
        { from: 'q0', to: 'q1', input: 'c', pop: 'b', push: ['b'] },
        { from: 'q1', to: 'q1', input: 'a', pop: 'a', push: [] },
        { from: 'q1', to: 'q1', input: 'b', pop: 'b', push: [] },
        { from: 'q1', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] },
      ],
    },
  },
  {
    sample: 'abba',
    machine: {
      id: 'pda-wwr',
      name: 'L = { w wᴿ | w ∈ {a,b}* } (NPDA)',
      states: ['q0', 'q1', 'qf'],
      inputAlphabet: ['a', 'b'],
      stackAlphabet: ['a', 'b', 'Z0'],
      initial: 'q0',
      accepting: ['qf'],
      acceptanceMode: 'final-z0',
      note: 'Non-deterministic PDA: uses λ-transitions to guess the midpoint.',
      transitions: [
        { from: 'q0', to: 'q0', input: 'a', pop: 'Z0', push: ['a', 'Z0'] },
        { from: 'q0', to: 'q0', input: 'b', pop: 'Z0', push: ['b', 'Z0'] },
        { from: 'q0', to: 'q0', input: 'a', pop: 'a', push: ['a', 'a'] },
        { from: 'q0', to: 'q0', input: 'a', pop: 'b', push: ['a', 'b'] },
        { from: 'q0', to: 'q0', input: 'b', pop: 'a', push: ['b', 'a'] },
        { from: 'q0', to: 'q0', input: 'b', pop: 'b', push: ['b', 'b'] },
        { from: 'q0', to: 'q1', input: 'λ', pop: 'Z0', push: ['Z0'] },
        { from: 'q0', to: 'q1', input: 'λ', pop: 'a', push: ['a'] },
        { from: 'q0', to: 'q1', input: 'λ', pop: 'b', push: ['b'] },
        { from: 'q1', to: 'q1', input: 'a', pop: 'a', push: [] },
        { from: 'q1', to: 'q1', input: 'b', pop: 'b', push: [] },
        { from: 'q1', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] },
      ],
    },
  },
];

interface SearchNode {
  state: string;
  idx: number;
  stack: string[];
  parent: SearchNode | null;
  rule?: PdaTransition;
  explanation: string;
}

function makeIdString(state: string, remaining: string, stack: string[]): string {
  const rem = remaining || 'λ';
  const stk = stack.length > 0 ? stack.join('') : 'λ';
  return `(${state}, ${rem}, ${stk})`;
}

function isAcceptingConfig(
  machine: PdaMachine,
  state: string,
  idx: number,
  inputLen: number,
  stack: string[],
): boolean {
  if (idx !== inputLen) return false;
  if (machine.acceptanceMode === 'empty-stack') {
    return stack.length === 0;
  }
  return machine.accepting.includes(state) && stack.length === 1 && stack[0] === 'Z0';
}

export function runPda(machine: PdaMachine, rawInput: string): PdaRunResult {
  const input = rawInput.trim() === 'λ' ? '' : rawInput.trim();

  const startNode: SearchNode = {
    state: machine.initial,
    idx: 0,
    stack: ['Z0'],
    parent: null,
    explanation: `Start in initial state ${machine.initial} with stack [Z0].`,
  };

  if (isAcceptingConfig(machine, startNode.state, 0, input.length, startNode.stack)) {
    return {
      input,
      accepted: true,
      steps: [
        {
          state: startNode.state,
          stack: startNode.stack,
          remainingInput: input,
          idString: makeIdString(startNode.state, input, startNode.stack),
          explanation: startNode.explanation,
        },
      ],
    };
  }

  const queue: SearchNode[] = [startNode];
  const visited = new Set<string>([`${startNode.state}|0|Z0`]);
  let acceptedNode: SearchNode | null = null;
  let deepestNode: SearchNode = startNode;
  let expansions = 0;

  while (queue.length > 0 && expansions < 3000) {
    const curr = queue.shift()!;
    expansions++;

    if (curr.idx > deepestNode.idx) {
      deepestNode = curr;
    }

    if (curr.stack.length === 0) continue;
    const top = curr.stack[0];

    for (const t of machine.transitions) {
      if (t.from !== curr.state || t.pop !== top) continue;

      const isEps = t.input === 'λ' || t.input === 'ε' || t.input === '';
      let nextIdx = curr.idx;
      if (!isEps) {
        if (curr.idx >= input.length || input[curr.idx] !== t.input) continue;
        nextIdx = curr.idx + 1;
      }

      const nextStack = [...t.push, ...curr.stack.slice(1)];
      if (nextStack.length > 40) continue;

      const key = `${t.to}|${nextIdx}|${nextStack.join(',')}`;
      if (visited.has(key)) continue;
      visited.add(key);

      const child: SearchNode = {
        state: t.to,
        idx: nextIdx,
        stack: nextStack,
        parent: curr,
        rule: t,
        explanation: `Applied ${formatRule(t)} → stack is now [${nextStack.length ? nextStack.join(', ') : 'λ'}].`,
      };

      if (isAcceptingConfig(machine, child.state, child.idx, input.length, child.stack)) {
        acceptedNode = child;
        break;
      }

      queue.push(child);
    }

    if (acceptedNode) break;
  }

  const target = acceptedNode ?? deepestNode;
  const chain: SearchNode[] = [];
  let ptr: SearchNode | null = target;
  while (ptr) {
    chain.unshift(ptr);
    ptr = ptr.parent;
  }

  const steps: PdaStep[] = chain.map((n: SearchNode) => {
    const remainingInput = input.slice(n.idx);
    return {
      state: n.state,
      stack: n.stack,
      remainingInput,
      idString: makeIdString(n.state, remainingInput, n.stack),
      explanation: n.explanation,
      activeEdge: n.rule ? { from: n.rule.from, to: n.rule.to } : undefined,
    };
  });

  if (!acceptedNode && steps.length > 0) {
    const last = steps[steps.length - 1];
    steps[steps.length - 1] = {
      ...last,
      explanation: `${last.explanation} No accepting branch reached — halted/rejected.`,
    };
  }

  return {
    input,
    accepted: Boolean(acceptedNode),
    steps,
  };
}