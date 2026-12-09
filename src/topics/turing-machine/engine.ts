

export interface TmTransition {
  state: string;
  read: string;
  nextState: string;
  write: string;
  move: 'L' | 'R';
}

export interface TmMachine {
  id: string;
  name: string;
  note?: string;
  states: string[];
  inputAlphabet: string[];
  tapeAlphabet: string[];
  initial: string;
  blank: string;
  accepting: string[];
  transitions: TmTransition[];
}

export interface TmStep {
  stepNumber: number;
  state: string;
  tape: string[];
  head: number;
  idString: string;
  ruleApplied: string | null;
  activeEdge: { from: string; to: string } | null;
  explanation: string;
}

export interface TmRunResult {
  input: string;
  status: 'accepted' | 'rejected' | 'step-limit';
  steps: TmStep[];
}

export const TM_PRESETS: { machine: TmMachine; sample: string }[] = [
  {
    sample: 'aabb',
    machine: {
      id: 'anbn',
      name: 'aⁿbⁿ (n ≥ 1)',
      states: ['q0', 'q1', 'q2', 'q3', 'qf'],
      inputAlphabet: ['a', 'b'],
      tapeAlphabet: ['a', 'b', 'X', 'Y', 'B'],
      initial: 'q0',
      blank: 'B',
      accepting: ['qf'],
      transitions: [
        { state: 'q0', read: 'a', nextState: 'q1', write: 'X', move: 'R' },
        { state: 'q0', read: 'Y', nextState: 'q3', write: 'Y', move: 'R' },
        { state: 'q1', read: 'a', nextState: 'q1', write: 'a', move: 'R' },
        { state: 'q1', read: 'Y', nextState: 'q1', write: 'Y', move: 'R' },
        { state: 'q1', read: 'b', nextState: 'q2', write: 'Y', move: 'L' },
        { state: 'q2', read: 'a', nextState: 'q2', write: 'a', move: 'L' },
        { state: 'q2', read: 'Y', nextState: 'q2', write: 'Y', move: 'L' },
        { state: 'q2', read: 'X', nextState: 'q0', write: 'X', move: 'R' },
        { state: 'q3', read: 'Y', nextState: 'q3', write: 'Y', move: 'R' },
        { state: 'q3', read: 'B', nextState: 'qf', write: 'B', move: 'R' },
      ],
    },
  },
  {
    sample: 'bbgg',
    machine: {
      id: 'bngn',
      name: 'bⁿgⁿ (n ≥ 1, from Endsem notes)',
      states: ['q0', 'q1', 'q2', 'q3', 'qf'],
      inputAlphabet: ['b', 'g'],
      tapeAlphabet: ['b', 'g', 'X', 'Y', 'B'],
      initial: 'q0',
      blank: 'B',
      accepting: ['qf'],
      transitions: [
        { state: 'q0', read: 'b', nextState: 'q1', write: 'X', move: 'R' },
        { state: 'q0', read: 'Y', nextState: 'q3', write: 'Y', move: 'R' },
        { state: 'q1', read: 'b', nextState: 'q1', write: 'b', move: 'R' },
        { state: 'q1', read: 'Y', nextState: 'q1', write: 'Y', move: 'R' },
        { state: 'q1', read: 'g', nextState: 'q2', write: 'Y', move: 'L' },
        { state: 'q2', read: 'b', nextState: 'q2', write: 'b', move: 'L' },
        { state: 'q2', read: 'Y', nextState: 'q2', write: 'Y', move: 'L' },
        { state: 'q2', read: 'X', nextState: 'q0', write: 'X', move: 'R' },
        { state: 'q3', read: 'Y', nextState: 'q3', write: 'Y', move: 'R' },
        { state: 'q3', read: 'B', nextState: 'qf', write: 'B', move: 'R' },
      ],
    },
  },
  {
    sample: 'aabbcc',
    machine: {
      id: 'anbncn',
      name: 'aⁿbⁿcⁿ (n ≥ 1)',
      states: ['q0', 'q1', 'q2', 'q3', 'q4', 'qf'],
      inputAlphabet: ['a', 'b', 'c'],
      tapeAlphabet: ['a', 'b', 'c', 'X', 'Y', 'Z', 'B'],
      initial: 'q0',
      blank: 'B',
      accepting: ['qf'],
      transitions: [
        { state: 'q0', read: 'a', nextState: 'q1', write: 'X', move: 'R' },
        { state: 'q0', read: 'Y', nextState: 'q4', write: 'Y', move: 'R' },
        { state: 'q1', read: 'a', nextState: 'q1', write: 'a', move: 'R' },
        { state: 'q1', read: 'Y', nextState: 'q1', write: 'Y', move: 'R' },
        { state: 'q1', read: 'b', nextState: 'q2', write: 'Y', move: 'R' },
        { state: 'q2', read: 'b', nextState: 'q2', write: 'b', move: 'R' },
        { state: 'q2', read: 'Z', nextState: 'q2', write: 'Z', move: 'R' },
        { state: 'q2', read: 'c', nextState: 'q3', write: 'Z', move: 'L' },
        { state: 'q3', read: 'a', nextState: 'q3', write: 'a', move: 'L' },
        { state: 'q3', read: 'b', nextState: 'q3', write: 'b', move: 'L' },
        { state: 'q3', read: 'Y', nextState: 'q3', write: 'Y', move: 'L' },
        { state: 'q3', read: 'Z', nextState: 'q3', write: 'Z', move: 'L' },
        { state: 'q3', read: 'X', nextState: 'q0', write: 'X', move: 'R' },
        { state: 'q4', read: 'Y', nextState: 'q4', write: 'Y', move: 'R' },
        { state: 'q4', read: 'Z', nextState: 'q4', write: 'Z', move: 'R' },
        { state: 'q4', read: 'B', nextState: 'qf', write: 'B', move: 'R' },
      ],
    },
  },
  {
    sample: 'abcab',
    machine: {
      id: 'wcw',
      name: 'wcw (w ∈ {a, b}*)',
      states: ['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'qf'],
      inputAlphabet: ['a', 'b', 'c'],
      tapeAlphabet: ['a', 'b', 'c', 'X', 'Y', 'B'],
      initial: 'q0',
      blank: 'B',
      accepting: ['qf'],
      transitions: [
        { state: 'q0', read: 'a', nextState: 'q1', write: 'X', move: 'R' },
        { state: 'q0', read: 'b', nextState: 'q2', write: 'X', move: 'R' },
        { state: 'q0', read: 'c', nextState: 'q5', write: 'c', move: 'R' },
        { state: 'q1', read: 'a', nextState: 'q1', write: 'a', move: 'R' },
        { state: 'q1', read: 'b', nextState: 'q1', write: 'b', move: 'R' },
        { state: 'q1', read: 'c', nextState: 'q3', write: 'c', move: 'R' },
        { state: 'q2', read: 'a', nextState: 'q2', write: 'a', move: 'R' },
        { state: 'q2', read: 'b', nextState: 'q2', write: 'b', move: 'R' },
        { state: 'q2', read: 'c', nextState: 'q4', write: 'c', move: 'R' },
        { state: 'q3', read: 'Y', nextState: 'q3', write: 'Y', move: 'R' },
        { state: 'q3', read: 'a', nextState: 'q6', write: 'Y', move: 'L' },
        { state: 'q4', read: 'Y', nextState: 'q4', write: 'Y', move: 'R' },
        { state: 'q4', read: 'b', nextState: 'q6', write: 'Y', move: 'L' },
        { state: 'q6', read: 'a', nextState: 'q6', write: 'a', move: 'L' },
        { state: 'q6', read: 'b', nextState: 'q6', write: 'b', move: 'L' },
        { state: 'q6', read: 'c', nextState: 'q6', write: 'c', move: 'L' },
        { state: 'q6', read: 'Y', nextState: 'q6', write: 'Y', move: 'L' },
        { state: 'q6', read: 'X', nextState: 'q0', write: 'X', move: 'R' },
        { state: 'q5', read: 'Y', nextState: 'q5', write: 'Y', move: 'R' },
        { state: 'q5', read: 'B', nextState: 'qf', write: 'B', move: 'R' },
      ],
    },
  },
  {
    sample: 'a',
    machine: {
      id: 'loop-demo',
      name: 'Infinite loop demo (REL vs REC)',
      note: 'Accepts λ immediately, but loops forever on "a" until the step cap triggers.',
      states: ['q0', 'q1', 'qf'],
      inputAlphabet: ['a'],
      tapeAlphabet: ['a', 'B'],
      initial: 'q0',
      blank: 'B',
      accepting: ['qf'],
      transitions: [
        { state: 'q0', read: 'a', nextState: 'q0', write: 'a', move: 'R' },
        { state: 'q0', read: 'B', nextState: 'q1', write: 'B', move: 'L' },
        { state: 'q1', read: 'a', nextState: 'q0', write: 'a', move: 'R' },
        { state: 'q1', read: 'B', nextState: 'qf', write: 'B', move: 'R' },
      ],
    },
  },
];

function buildId(tape: string[], head: number, state: string, blank: string): string {
  let first = tape.findIndex((c) => c !== blank);
  let last = -1;
  for (let i = tape.length - 1; i >= 0; i--) {
    if (tape[i] !== blank) {
      last = i;
      break;
    }
  }
  const start = first === -1 ? head : Math.min(first, head);
  const end = last === -1 ? head : Math.max(last, head);
  const left = tape.slice(start, head).join('');
  const right = tape.slice(head, end + 1).join('');
  return `${left ? `${left} ` : ''}${state} ${right}`;
}

export function formatTmRule(t: TmTransition): string {
  return `δ(${t.state}, ${t.read}) = (${t.nextState}, ${t.write}, ${t.move})`;
}

export function runTm(machine: TmMachine, rawInput: string, maxSteps = 200): TmRunResult {
  const input = rawInput.trim().replace(/[λε]/g, '');
  const tape = input.length > 0 ? input.split('') : [machine.blank];
  let head = 0;
  let state = machine.initial;

  const steps: TmStep[] = [
    {
      stepNumber: 0,
      state,
      tape: [...tape],
      head,
      idString: buildId(tape, head, state, machine.blank),
      ruleApplied: null,
      activeEdge: null,
      explanation: `Initial configuration at state ${state}, head on cell 0 ("${tape[head]}").`,
    },
  ];

  for (let step = 1; step <= maxSteps; step++) {
    if (machine.accepting.includes(state)) {
      return { input, status: 'accepted', steps };
    }

    const read = tape[head] ?? machine.blank;
    const rule = machine.transitions.find((t) => t.state === state && t.read === read);
    if (!rule) {
      return { input, status: 'rejected', steps };
    }

    const prevState = state;
    tape[head] = rule.write;
    if (rule.move === 'R') {
      head++;
      if (head >= tape.length) tape.push(machine.blank);
    } else {
      if (head === 0) {
        tape.unshift(machine.blank);
      } else {
        head--;
      }
    }
    state = rule.nextState;

    steps.push({
      stepNumber: step,
      state,
      tape: [...tape],
      head,
      idString: buildId(tape, head, state, machine.blank),
      ruleApplied: formatTmRule(rule),
      activeEdge: { from: prevState, to: state },
      explanation: `Applied ${formatTmRule(rule)}.`,
    });

    if (machine.accepting.includes(state)) {
      return { input, status: 'accepted', steps };
    }
  }

  return { input, status: 'step-limit', steps };
}