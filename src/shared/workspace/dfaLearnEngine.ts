export interface DfaMachineLike {
  id: string;
  name: string;
  states: string[];
  alphabet: string[];
  transitions: Record<string, Record<string, string>>;
  initial: string;
  accepting: string[];
}

export interface DfaEdgeInfo {
  from: string;
  to: string;
  label: string;
}

export interface DfaBuildStep {
  title: string;
  phase: 'crack' | 'transition' | 'accepting';
  activeState: string | null;
  activeSymbol: string | null;
  activeEdge: DfaEdgeInfo | null;
  visibleEdges: DfaEdgeInfo[];
  showAccepting: boolean;
  decisionSummary: string;
  why: string;
}

export interface DfaLearnPlan<T extends DfaMachineLike = DfaMachineLike> {
  question: string;
  recognized: boolean;
  note?: string;
  strategy: string;
  stateMeanings: Record<string, string>;
  machine: T;
  steps: DfaBuildStep[];
  acceptedSamples: string[];
  rejectedSamples: string[];
}

export const DFA_EXAMPLE_QUESTIONS = [
  'Strings over {a,b} ending with ab',
  'Strings over {0,1} containing 101',
  'Even number of a’s and odd number of b’s',
  'Binary strings divisible by 3',
  'Strings over {a,b} with no consecutive aa',
  'Strings over {a,b} starting and ending with same symbol',
];

const RANDOM_DFA_POOL = [
  () => {
    const pats = ['ab', 'ba', 'aba', 'aab', 'abb', '01', '10', '101', '011'];
    const p = pats[Math.floor(Math.random() * pats.length)];
    const alpha = /[01]/.test(p) ? '{0,1}' : '{a,b}';
    return `Strings over ${alpha} ending with ${p}`;
  },
  () => {
    const pats = ['ab', 'aba', '101', '010', 'baa', '110'];
    const p = pats[Math.floor(Math.random() * pats.length)];
    const alpha = /[01]/.test(p) ? '{0,1}' : '{a,b}';
    return `Strings over ${alpha} containing ${p}`;
  },
  () => {
    const pats = ['01', 'ab', '10', 'ba', 'aa', '11'];
    const p = pats[Math.floor(Math.random() * pats.length)];
    const alpha = /[01]/.test(p) ? '{0,1}' : '{a,b}';
    return `Strings over ${alpha} starting with ${p}`;
  },
  () => {
    const pats = ['aa', 'bb', '00', '11', 'ab', '101'];
    const p = pats[Math.floor(Math.random() * pats.length)];
    const alpha = /[01]/.test(p) ? '{0,1}' : '{a,b}';
    return `Strings over ${alpha} that do not contain ${p}`;
  },
  () => {
    const combos = [
      'Even number of a’s and odd number of b’s',
      'Odd number of a’s and odd number of b’s',
      'Even number of 0’s and even number of 1’s',
      'Odd number of 0’s and even number of 1’s',
    ];
    return combos[Math.floor(Math.random() * combos.length)];
  },
  () => {
    const ks = [2, 3, 4, 5];
    const k = ks[Math.floor(Math.random() * ks.length)];
    return `Binary strings divisible by ${k}`;
  },
  () => {
    const ks = [2, 3];
    const k = ks[Math.floor(Math.random() * ks.length)];
    const sym = Math.random() > 0.5 ? 'a' : '1';
    const alpha = sym === '1' ? '{0,1}' : '{a,b}';
    return `Strings over ${alpha} with at least ${k} ${sym}'s`;
  },
  () => {
    const opts = [
      'Strings over {a,b} starting and ending with same symbol',
      'Strings over {a,b} starting and ending with different symbols',
      'Strings over {a,b} where every a is followed by b',
      'Strings over {0,1} with length divisible by 3',
      'Strings over {a,b} with number of a’s divisible by 3',
    ];
    return opts[Math.floor(Math.random() * opts.length)];
  },
];

export function generateRandomDfaQuestion(current?: string): string {
  for (let i = 0; i < 8; i++) {
    const fn = RANDOM_DFA_POOL[Math.floor(Math.random() * RANDOM_DFA_POOL.length)];
    const q = fn();
    if (q !== current) return q;
  }
  return DFA_EXAMPLE_QUESTIONS[0];
}

/**
 * Adds 1–2 equivalent (and optionally 1 unreachable) states to a DFA
 * while preserving the exact language L(M), so students can practice
 * k-equivalence minimization on ANY user/random question.
 */
export function makeReducibleDfa<T extends DfaMachineLike>(base: T): T {
  const states = [...base.states];
  const transitions: Record<string, Record<string, string>> = {};
  for (const s of base.states) {
    transitions[s] = { ...base.transitions[s] };
  }
  const accepting = [...base.accepting];

  // Clone up to 2 existing states so k-equivalence has real merges to find
  const toClone = base.states.slice(0, Math.min(2, base.states.length));
  toClone.forEach((orig: string, idx: number) => {
    const clone = `${orig}_dup${idx + 1}`;
    if (states.includes(clone)) return;
    states.push(clone);
    transitions[clone] = { ...transitions[orig] };
    if (accepting.includes(orig)) accepting.push(clone);

    // Redirect one incoming edge to the clone so it is reachable
    const host = base.states[(idx + 1) % base.states.length];
    for (const sym of base.alphabet) {
      if (transitions[host][sym] === orig) {
        transitions[host][sym] = clone;
        break;
      }
    }
  });

  // Also ensure at least one reachable transition points to dup1 if none matched
  if (states.includes(`${toClone[0]}_dup1`)) {
    const dup = `${toClone[0]}_dup1`;
    const firstSym = base.alphabet[0];
    if (transitions[base.initial]?.[firstSym] === toClone[0]) {
      transitions[base.initial][firstSym] = dup;
    }
  }

  return {
    ...base,
    id: `${base.id}-reducible`,
    name: `${base.name} (Unminimized)`,
    states,
    transitions,
    accepting,
  } as T;
}

function sampleDfaStrings(machine: DfaMachineLike): { accepted: string[]; rejected: string[] } {
  const accepted: string[] = [];
  const rejected: string[] = [];
  const queue: string[] = [''];
  const visited = new Set<string>(['']);

  while (queue.length > 0 && (accepted.length < 5 || rejected.length < 5)) {
    const w = queue.shift()!;
    let state = machine.initial;
    for (const ch of w) {
      state = machine.transitions[state]?.[ch] ?? state;
    }
    const label = w === '' ? 'λ' : w;
    if (machine.accepting.includes(state)) {
      if (accepted.length < 5) accepted.push(label);
    } else if (rejected.length < 5) {
      rejected.push(label);
    }
    if (w.length < 5) {
      for (const sym of machine.alphabet) {
        const next = w + sym;
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
  }
  return { accepted, rejected };
}

function buildStepsFromSpec(
  machine: DfaMachineLike,
  stateMeanings: Record<string, string>,
  whyTable: Record<string, Record<string, string>>,
  finalReason: string,
): DfaBuildStep[] {
  const steps: DfaBuildStep[] = [];
  const visibleEdges: DfaEdgeInfo[] = [];

  const meaningLines = machine.states
    .map((s: string) => `${s}: ${stateMeanings[s] ?? s}`)
    .join(' | ');

  steps.push({
    title: 'Step 0: Crack the question & choose states',
    phase: 'crack',
    activeState: machine.initial,
    activeSymbol: null,
    activeEdge: null,
    visibleEdges: [],
    showAccepting: false,
    decisionSummary: `Plan ${machine.states.length} states starting at ${machine.initial}`,
    why: `Ask: "What minimum information must the DFA remember as it reads left-to-right?" States needed → ${meaningLines}`,
  });

  for (const from of machine.states) {
    for (const sym of machine.alphabet) {
      const to = machine.transitions[from][sym];
      const edge: DfaEdgeInfo = { from, to, label: sym };
      visibleEdges.push(edge);
      steps.push({
        title: `State ${from} on '${sym}' → ${to}`,
        phase: 'transition',
        activeState: from,
        activeSymbol: sym,
        activeEdge: edge,
        visibleEdges: [...visibleEdges],
        showAccepting: false,
        decisionSummary: `δ(${from}, ${sym}) = ${to}`,
        why: whyTable[from]?.[sym] ?? `From ${from}, reading '${sym}' moves to ${to}.`,
      });
    }
  }

  steps.push({
    title: `Final Step: Mark accepting state${machine.accepting.length > 1 ? 's' : ''} {${machine.accepting.join(', ')}}`,
    phase: 'accepting',
    activeState: machine.accepting[0] ?? null,
    activeSymbol: null,
    activeEdge: null,
    visibleEdges: [...visibleEdges],
    showAccepting: true,
    decisionSummary: `Accepting F = {${machine.accepting.join(', ')}}`,
    why: finalReason,
  });

  return steps;
}

function detectAlphabet(q: string, pat = ''): string[] {
  const combined = `${q} ${pat}`.toLowerCase();
  const hasDigits = /\b[01]+\b/.test(pat) || /0|1|binary|divisible by \d/.test(combined);
  if (hasDigits && !/\b[ab]+\b/.test(pat)) {
    return pat.includes('2') ? ['0', '1', '2'] : ['0', '1'];
  }
  const base = ['a', 'b'];
  if (pat.includes('c')) base.push('c');
  return base;
}

function extractPattern(q: string, regex: RegExp): string | null {
  const m = q.match(regex);
  if (!m) return null;
  const raw = m[1].replace(/['"`{}\s]/g, '');
  return raw.length > 0 && raw.length <= 6 ? raw : null;
}

function parseSmallNumber(text: string): number | null {
  if (/\b(1|one|single)\b/i.test(text)) return 1;
  if (/\b(2|two|even)\b/i.test(text)) return 2;
  if (/\b(3|three)\b/i.test(text)) return 3;
  if (/\b(4|four)\b/i.test(text)) return 4;
  if (/\b(5|five)\b/i.test(text)) return 5;
  const m = text.match(/(\d+)/);
  return m ? Math.min(5, Math.max(1, Number(m[1]))) : null;
}

function buildPatternDfa<T extends DfaMachineLike>(
  mode: 'ends' | 'contains' | 'not-contains' | 'starts',
  pat: string,
  alphabet: string[],
  template: T,
  question: string,
): DfaLearnPlan<T> {
  const states: string[] = [];
  const transitions: Record<string, Record<string, string>> = {};
  const stateMeanings: Record<string, string> = {};
  const whyTable: Record<string, Record<string, string>> = {};
  const m = pat.length;

  for (let i = 0; i <= m; i++) {
    const st = `q${i}`;
    states.push(st);
    transitions[st] = {};
    whyTable[st] = {};
    if (i === 0) stateMeanings[st] = 'Nothing matched yet (empty prefix)';
    else if (i < m) stateMeanings[st] = `Matched prefix "${pat.slice(0, i)}"`;
    else stateMeanings[st] = `Matched full pattern "${pat}"`;
  }

  if (mode === 'starts') {
    const hasMismatch = m > 0;
    const dead = 'qdead';
    if (hasMismatch) {
      states.push(dead);
      transitions[dead] = {};
      whyTable[dead] = {};
      stateMeanings[dead] = `Dead/trap state (failed to start with "${pat}")`;
    }

    for (let i = 0; i < m; i++) {
      const st = `q${i}`;
      for (const sym of alphabet) {
        if (sym === pat[i]) {
          const next = `q${i + 1}`;
          transitions[st][sym] = next;
          whyTable[st][sym] = `At ${st} (${stateMeanings[st]}), the next required character is '${pat[i]}'. Reading '${sym}' matches! Advance to ${next}.`;
        } else {
          transitions[st][sym] = dead;
          whyTable[st][sym] = `At ${st} (${stateMeanings[st]}), we needed '${pat[i]}' next, but got '${sym}'. The string can never start with "${pat}", so trap in ${dead}.`;
        }
      }
    }

    const qm = `q${m}`;
    for (const sym of alphabet) {
      transitions[qm][sym] = qm;
      whyTable[qm][sym] = `At ${qm}, the string already started with "${pat}". Future characters don't change the prefix, so stay in ${qm}.`;
      if (hasMismatch) {
        transitions[dead][sym] = dead;
        whyTable[dead][sym] = `In trap state ${dead}, the prefix already failed. No input can fix it, so loop in ${dead}.`;
      }
    }

    const machine = {
      ...template,
      id: `learn-starts-${pat}`,
      name: `Starts with ${pat}`,
      states,
      alphabet,
      transitions,
      initial: 'q0',
      accepting: [qm],
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question,
      recognized: true,
      strategy: `For "starts with ${pat}", check each character of "${pat}" in sequence. One mismatch goes permanently to a trap state; completing "${pat}" stays accepting forever.`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(machine, stateMeanings, whyTable, `${qm} is the only accepting state because it means the string began with "${pat}".`),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  for (let i = 0; i <= m; i++) {
    const st = `q${i}`;
    for (const sym of alphabet) {
      if (i === m && (mode === 'contains' || mode === 'not-contains')) {
        transitions[st][sym] = st;
        whyTable[st][sym] =
          mode === 'contains'
            ? `At ${st}, "${pat}" has already appeared as a substring. Any further '${sym}' keeps it accepted → loop at ${st}.`
            : `At ${st}, forbidden substring "${pat}" already occurred! This is a trap state, so any '${sym}' stays in ${st}.`;
        continue;
      }

      const candidate = pat.slice(0, i) + sym;
      let nextLen = 0;
      for (let k = Math.min(m, candidate.length); k >= 1; k--) {
        if (candidate.endsWith(pat.slice(0, k))) {
          nextLen = k;
          break;
        }
      }
      const nextSt = `q${nextLen}`;
      transitions[st][sym] = nextSt;

      if (nextLen === i + 1) {
        whyTable[st][sym] = `At ${st} (matched "${pat.slice(0, i) || 'λ'}"), reading '${sym}' extends our match to "${pat.slice(0, nextLen)}"${nextLen === m ? ` (complete "${pat}"!)` : ''}. Move to ${nextSt}.`;
      } else if (nextLen === 0) {
        whyTable[st][sym] = `At ${st} (matched "${pat.slice(0, i) || 'λ'}"), reading '${sym}' gives "${candidate}", which has no suffix matching any prefix of "${pat}". Reset to q0.`;
      } else {
        whyTable[st][sym] = `At ${st} (matched "${pat.slice(0, i)}"), reading '${sym}' gives "${candidate}". It breaks the full match, BUT its suffix "${pat.slice(0, nextLen)}" still matches the start of "${pat}"! Fall back to ${nextSt}.`;
      }
    }
  }

  const accepting =
    mode === 'not-contains' ? states.slice(0, m) : [`q${m}`];

  const finalReason =
    mode === 'ends'
      ? `Only q${m} is accepting because we want the CURRENT suffix to equal "${pat}" when the string ends.`
      : mode === 'contains'
        ? `Only q${m} is accepting because once "${pat}" appears anywhere, we latch onto q${m} forever.`
        : `All states BEFORE q${m} ({${accepting.join(', ')}}) are accepting! Only q${m} is non-accepting (trap) because reaching it means "${pat}" appeared.`;

  const strategy =
    mode === 'ends'
      ? `For "ends with ${pat}", each state qi tracks the longest suffix of the input read so far that matches a prefix of "${pat}".`
      : mode === 'contains'
        ? `For "contains ${pat}", match "${pat}" using prefix progress just like "ends with", except once you reach q${m}, stay there forever!`
        : `For "does not contain ${pat}", build the DFA for "contains ${pat}" and flip accepting states (complement): everything except q${m} accepts!`;

  const machine = {
    ...template,
    id: `learn-${mode}-${pat}`,
    name: question.slice(0, 40),
    states,
    alphabet,
    transitions,
    initial: 'q0',
    accepting,
  } as T;
  const samples = sampleDfaStrings(machine);
  return {
    question,
    recognized: true,
    strategy,
    stateMeanings,
    machine,
    steps: buildStepsFromSpec(machine, stateMeanings, whyTable, finalReason),
    acceptedSamples: samples.accepted,
    rejectedSamples: samples.rejected,
  };
}

export function parseDfaQuestion<T extends DfaMachineLike>(
  question: string,
  template: T,
): DfaLearnPlan<T> {
  const q = question.trim();
  const lower = q.toLowerCase();

  const parityA = lower.match(/(even|odd)\s+(?:number of\s+)?['"]?([a0])['"]?s?/);
  const parityB = lower.match(/(even|odd)\s+(?:number of\s+)?['"]?([b1])['"]?s?/);
  if (parityA && parityB) {
    const sA = parityA[2];
    const sB = parityB[2];
    const wantA = parityA[1] === 'even' ? 'E' : 'O';
    const wantB = parityB[1] === 'even' ? 'E' : 'O';
    const alphabet = [sA, sB];
    const states = ['qEE', 'qOE', 'qEO', 'qOO'];
    const stateMeanings: Record<string, string> = {
      qEE: `Even ${sA}'s, Even ${sB}'s`,
      qOE: `Odd ${sA}'s, Even ${sB}'s`,
      qEO: `Even ${sA}'s, Odd ${sB}'s`,
      qOO: `Odd ${sA}'s, Odd ${sB}'s`,
    };
    const transitions: Record<string, Record<string, string>> = {};
    const whyTable: Record<string, Record<string, string>> = {};

    for (const st of states) {
      const aP = st[1];
      const bP = st[2];
      const nextA = `q${aP === 'E' ? 'O' : 'E'}${bP}`;
      const nextB = `q${aP}${bP === 'E' ? 'O' : 'E'}`;
      transitions[st] = { [sA]: nextA, [sB]: nextB };
      whyTable[st] = {
        [sA]: `At ${st} (${stateMeanings[st]}), reading '${sA}' flips ${sA}'s parity (${aP === 'E' ? 'Even→Odd' : 'Odd→Even'}) while ${sB}'s parity stays the same → ${nextA}.`,
        [sB]: `At ${st} (${stateMeanings[st]}), reading '${sB}' flips ${sB}'s parity (${bP === 'E' ? 'Even→Odd' : 'Odd→Even'}) while ${sA}'s parity stays the same → ${nextB}.`,
      };
    }

    const target = `q${wantA}${wantB}`;
    const machine = {
      ...template,
      id: `learn-parity-${sA}${sB}`,
      name: `${parityA[1]} ${sA}, ${parityB[1]} ${sB}`,
      states,
      alphabet,
      transitions,
      initial: 'qEE',
      accepting: [target],
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question: q,
      recognized: true,
      strategy: `Track two independent parities simultaneously: 2 choices for ${sA} (Even/Odd) × 2 choices for ${sB} (Even/Odd) = 4 states.`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(
        machine,
        stateMeanings,
        whyTable,
        `${target} represents ${stateMeanings[target]}, which matches the condition!`,
      ),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  if (/start.*end.*(same|equal)|same.*start.*end/.test(lower)) {
    const alphabet = detectAlphabet(lower);
    const [s0, s1] = alphabet;
    const states = ['q0', 'qA_same', 'qA_diff', 'qB_same', 'qB_diff'];
    const stateMeanings: Record<string, string> = {
      q0: 'Empty string (no first symbol yet)',
      qA_same: `Started with '${s0}', currently ends with '${s0}'`,
      qA_diff: `Started with '${s0}', currently ends with '${s1}'`,
      qB_same: `Started with '${s1}', currently ends with '${s1}'`,
      qB_diff: `Started with '${s1}', currently ends with '${s0}'`,
    };
    const transitions: Record<string, Record<string, string>> = {
      q0: { [s0]: 'qA_same', [s1]: 'qB_same' },
      qA_same: { [s0]: 'qA_same', [s1]: 'qA_diff' },
      qA_diff: { [s0]: 'qA_same', [s1]: 'qA_diff' },
      qB_same: { [s0]: 'qB_diff', [s1]: 'qB_same' },
      qB_diff: { [s0]: 'qB_diff', [s1]: 'qB_same' },
    };
    const whyTable: Record<string, Record<string, string>> = {
      q0: {
        [s0]: `First char is '${s0}'. A 1-char string "${s0}" starts AND ends with '${s0}', so move to qA_same.`,
        [s1]: `First char is '${s1}'. A 1-char string "${s1}" starts AND ends with '${s1}', so move to qB_same.`,
      },
      qA_same: {
        [s0]: `First char was '${s0}' and last char is now '${s0}' again → stay in qA_same.`,
        [s1]: `First char was '${s0}', but now it ends with '${s1}' → move to qA_diff.`,
      },
      qA_diff: {
        [s0]: `First char was '${s0}', and reading '${s0}' makes it end with '${s0}' again → go to qA_same.`,
        [s1]: `First char was '${s0}', and reading '${s1}' keeps the last char as '${s1}' → stay in qA_diff.`,
      },
      qB_same: {
        [s0]: `First char was '${s1}', now reading '${s0}' makes it end with '${s0}' → move to qB_diff.`,
        [s1]: `First char was '${s1}', and reading '${s1}' keeps it ending with '${s1}' → stay in qB_same.`,
      },
      qB_diff: {
        [s0]: `First char was '${s1}', and reading '${s0}' keeps it ending with '${s0}' → stay in qB_diff.`,
        [s1]: `First char was '${s1}', and reading '${s1}' makes it end with '${s1}' again → go to qB_same.`,
      },
    };
    const machine = {
      ...template,
      id: 'learn-start-end-same',
      name: 'Starts & ends same',
      states,
      alphabet,
      transitions,
      initial: 'q0',
      accepting: ['qA_same', 'qB_same'],
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question: q,
      recognized: true,
      strategy: `Remember two things: (1) what the FIRST symbol was ('${s0}' or '${s1}'), and (2) what the MOST RECENT symbol is.`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(
        machine,
        stateMeanings,
        whyTable,
        'Accept at qA_same and qB_same because in both states the first and last symbols match!',
      ),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  if (/start.*end.*different|different.*start.*end/.test(lower)) {
    const alphabet = detectAlphabet(lower);
    const [s0, s1] = alphabet;
    const states = ['q0', 'qA_same', 'qA_diff', 'qB_same', 'qB_diff'];
    const stateMeanings: Record<string, string> = {
      q0: 'Empty string',
      qA_same: `Started '${s0}', ends '${s0}'`,
      qA_diff: `Started '${s0}', ends '${s1}'`,
      qB_same: `Started '${s1}', ends '${s1}'`,
      qB_diff: `Started '${s1}', ends '${s0}'`,
    };
    const transitions: Record<string, Record<string, string>> = {
      q0: { [s0]: 'qA_same', [s1]: 'qB_same' },
      qA_same: { [s0]: 'qA_same', [s1]: 'qA_diff' },
      qA_diff: { [s0]: 'qA_same', [s1]: 'qA_diff' },
      qB_same: { [s0]: 'qB_diff', [s1]: 'qB_same' },
      qB_diff: { [s0]: 'qB_diff', [s1]: 'qB_same' },
    };
    const whyTable: Record<string, Record<string, string>> = {
      q0: { [s0]: `First char '${s0}' → qA_same.`, [s1]: `First char '${s1}' → qB_same.` },
      qA_same: { [s0]: `Still ends in '${s0}' → qA_same.`, [s1]: `Now ends in '${s1}' (different!) → qA_diff.` },
      qA_diff: { [s0]: `Now ends in '${s0}' (same!) → qA_same.`, [s1]: `Still ends in '${s1}' → qA_diff.` },
      qB_same: { [s0]: `Now ends in '${s0}' (different!) → qB_diff.`, [s1]: `Still ends in '${s1}' → qB_same.` },
      qB_diff: { [s0]: `Still ends in '${s0}' → qB_diff.`, [s1]: `Now ends in '${s1}' (same!) → qB_same.` },
    };
    const machine = {
      ...template,
      id: 'learn-start-end-diff',
      name: 'Starts & ends different',
      states,
      alphabet,
      transitions,
      initial: 'q0',
      accepting: ['qA_diff', 'qB_diff'],
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question: q,
      recognized: true,
      strategy: `Remember the first symbol and track the last symbol; accept only when they differ!`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(machine, stateMeanings, whyTable, 'Accept at qA_diff and qB_diff where first ≠ last.'),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  const followedMatch = lower.match(/every\s+['"]?([ab01])['"]?\s+(?:is\s+)?(?:immediately\s+)?followed\s+by\s+['"]?([ab01])['"]?/);
  if (followedMatch && followedMatch[1] !== followedMatch[2]) {
    const x = followedMatch[1];
    const y = followedMatch[2];
    const alphabet = [x, y].sort();
    const states = ['q0', 'q1', 'qdead'];
    const stateMeanings: Record<string, string> = {
      q0: `Safe (not waiting for '${y}')`,
      q1: `Just saw '${x}' — MUST see '${y}' next!`,
      qdead: `Trap (an '${x}' was not followed by '${y}')`,
    };
    const transitions: Record<string, Record<string, string>> = {
      q0: { [x]: 'q1', [y]: 'q0' },
      q1: { [x]: 'qdead', [y]: 'q0' },
      qdead: { [x]: 'qdead', [y]: 'qdead' },
    };
    const whyTable: Record<string, Record<string, string>> = {
      q0: {
        [x]: `Saw '${x}'! Now we have an obligation to see '${y}' immediately next → move to q1.`,
        [y]: `Saw '${y}' while safe. No pending '${x}' to satisfy → stay in q0.`,
      },
      q1: {
        [x]: `We needed '${y}' right after the previous '${x}', but got another '${x}'! Rule broken → trap in qdead.`,
        [y]: `Reading '${y}' satisfies the pending '${x}'! Obligation cleared → return to q0.`,
      },
      qdead: {
        [x]: `Already broken; trap stays in qdead.`,
        [y]: `Already broken; trap stays in qdead.`,
      },
    };
    const machine = {
      ...template,
      id: `learn-followed-${x}-${y}`,
      name: `Every ${x} followed by ${y}`,
      states,
      alphabet,
      transitions,
      initial: 'q0',
      accepting: ['q0'],
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question: q,
      recognized: true,
      strategy: `Create a "pending obligation" state q1 after reading '${x}'. Only '${y}' clears it back to q0; anything else (or ending in q1) fails!`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(machine, stateMeanings, whyTable, `Only q0 is accepting because q1 means an unfulfilled trailing '${x}'.`),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  const binDivMatch = lower.match(/binary.*?(?:divisible by|multiple of)\s+(\d+)/);
  if (binDivMatch) {
    const k = Math.min(6, Math.max(2, Number(binDivMatch[1])));
    const alphabet = ['0', '1'];
    const states = Array.from({ length: k }, (_, i) => `q${i}`);
    const transitions: Record<string, Record<string, string>> = {};
    const stateMeanings: Record<string, string> = {};
    const whyTable: Record<string, Record<string, string>> = {};

    for (let r = 0; r < k; r++) {
      const st = `q${r}`;
      stateMeanings[st] = `Current binary value mod ${k} = ${r}`;
      const r0 = (2 * r) % k;
      const r1 = (2 * r + 1) % k;
      transitions[st] = { '0': `q${r0}`, '1': `q${r1}` };
      whyTable[st] = {
        '0': `Appending '0' shifts left (×2): new remainder = (2 × ${r} + 0) mod ${k} = ${r0} → go to q${r0}.`,
        '1': `Appending '1' shifts left and adds 1: new remainder = (2 × ${r} + 1) mod ${k} = ${r1} → go to q${r1}.`,
      };
    }

    const machine = {
      ...template,
      id: `learn-bin-div-${k}`,
      name: `Binary mod ${k} == 0`,
      states,
      alphabet,
      transitions,
      initial: 'q0',
      accepting: ['q0'],
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question: q,
      recognized: true,
      strategy: `Let state qr represent remainder r when divided by ${k}. Reading bit b updates value V to 2V + b, so new state is (2r + b) mod ${k}!`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(machine, stateMeanings, whyTable, `q0 represents remainder 0, meaning divisible by ${k}.`),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  const noConsec = lower.match(/no\s+(?:two\s+)?consecutive\s+['"]?([ab01])['"]?(?:s|'s)?/);
  if (noConsec) {
    const ch = noConsec[1];
    const pat = ch + ch;
    return buildPatternDfa('not-contains', pat, detectAlphabet(lower, pat), template, q);
  }

  const notCont = extractPattern(lower, /(?:do(?:es)?\s+not\s+contain|not\s+contain(?:ing)?|without|avoid(?:ing)?)\s+['"`]?([ab01]+)['"`]?/);
  if (notCont) {
    return buildPatternDfa('not-contains', notCont, detectAlphabet(lower, notCont), template, q);
  }

  const endsPat = extractPattern(lower, /(?:end(?:s|ing)?\s+(?:with|in))\s+['"`]?([ab01]+)['"`]?/);
  if (endsPat) {
    return buildPatternDfa('ends', endsPat, detectAlphabet(lower, endsPat), template, q);
  }

  const startsPat = extractPattern(lower, /(?:start(?:s|ing)?\s+(?:with|in)|begin(?:s|ning)?\s+with)\s+['"`]?([ab01]+)['"`]?/);
  if (startsPat) {
    return buildPatternDfa('starts', startsPat, detectAlphabet(lower, startsPat), template, q);
  }

  const contPat = extractPattern(lower, /(?:contain(?:s|ing)?|substring|with\s+substring)\s+['"`]?([ab01]+)['"`]?/);
  if (contPat) {
    return buildPatternDfa('contains', contPat, detectAlphabet(lower, contPat), template, q);
  }

  if (/length/.test(lower)) {
    const k = /odd/.test(lower) ? 2 : /even/.test(lower) ? 2 : (parseSmallNumber(lower) ?? 2);
    const target = /odd/.test(lower) ? 1 : 0;
    const alphabet = detectAlphabet(lower);
    const states = Array.from({ length: k }, (_, i) => `q${i}`);
    const transitions: Record<string, Record<string, string>> = {};
    const stateMeanings: Record<string, string> = {};
    const whyTable: Record<string, Record<string, string>> = {};
    for (let i = 0; i < k; i++) {
      const st = `q${i}`;
      const next = `q${(i + 1) % k}`;
      stateMeanings[st] = `Length mod ${k} = ${i}`;
      transitions[st] = {};
      whyTable[st] = {};
      for (const sym of alphabet) {
        transitions[st][sym] = next;
        whyTable[st][sym] = `Any symbol increases length by 1: (${i} + 1) mod ${k} = ${(i + 1) % k} → move to ${next}.`;
      }
    }
    const machine = {
      ...template,
      id: `learn-len-mod-${k}`,
      name: `Length mod ${k} == ${target}`,
      states,
      alphabet,
      transitions,
      initial: 'q0',
      accepting: [`q${target}`],
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question: q,
      recognized: true,
      strategy: `Since only length matters, every symbol advances the counter by 1 modulo ${k}.`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(machine, stateMeanings, whyTable, `q${target} corresponds to length ≡ ${target} (mod ${k}).`),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  const countBound = lower.match(/(at\s+least|at\s+most|exactly)\s+(\d+|one|two|three)\s+['"]?([ab01])['"]?/);
  if (countBound) {
    const kind = countBound[1].replace(/\s+/g, ' ');
    const k = parseSmallNumber(countBound[2]) ?? 2;
    const sym = countBound[3];
    const alphabet = sym === '0' || sym === '1' ? ['0', '1'] : ['a', 'b'];
    const other = alphabet.find((c: string) => c !== sym)!;
    const hasDead = kind !== 'at least';
    const states = Array.from({ length: k + 1 }, (_, i) => `q${i}`);
    if (hasDead) states.push('qdead');

    const transitions: Record<string, Record<string, string>> = {};
    const stateMeanings: Record<string, string> = {};
    const whyTable: Record<string, Record<string, string>> = {};

    for (let i = 0; i <= k; i++) {
      const st = `q${i}`;
      stateMeanings[st] = i === k && kind === 'at least' ? `${k} or more '${sym}'s seen` : `Exactly ${i} '${sym}'s seen`;
      transitions[st] = {};
      whyTable[st] = {};
      if (i < k) {
        transitions[st][sym] = `q${i + 1}`;
        whyTable[st][sym] = `Count of '${sym}' rises from ${i} to ${i + 1} → move to q${i + 1}.`;
      } else if (kind === 'at least') {
        transitions[st][sym] = st;
        whyTable[st][sym] = `Already saw at least ${k} '${sym}'s! Extra '${sym}'s keep it valid → stay in ${st}.`;
      } else {
        transitions[st][sym] = 'qdead';
        whyTable[st][sym] = `Already had ${k} '${sym}'s; seeing another '${sym}' exceeds ${k} → trap in qdead.`;
      }
      transitions[st][other] = st;
      whyTable[st][other] = `Reading '${other}' does not change the count of '${sym}' → stay in ${st}.`;
    }
    if (hasDead) {
      stateMeanings.qdead = `More than ${k} '${sym}'s (trap)`;
      transitions.qdead = { [sym]: 'qdead', [other]: 'qdead' };
      whyTable.qdead = {
        [sym]: `Already exceeded ${k} '${sym}'s → stay in qdead.`,
        [other]: `Already exceeded ${k} '${sym}'s → stay in qdead.`,
      };
    }

    const accepting =
      kind === 'at least'
        ? [`q${k}`]
        : kind === 'exactly'
          ? [`q${k}`]
          : Array.from({ length: k + 1 }, (_, i) => `q${i}`);

    const machine = {
      ...template,
      id: `learn-count-${kind}-${k}-${sym}`,
      name: `${kind} ${k} ${sym}'s`,
      states,
      alphabet,
      transitions,
      initial: 'q0',
      accepting,
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question: q,
      recognized: true,
      strategy: `Count occurrences of '${sym}' up to ${k}. Ignore '${other}' (self-loops).`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(machine, stateMeanings, whyTable, `Accepting states {${accepting.join(', ')}} satisfy "${kind} ${k} ${sym}'s".`),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  const singleMod = lower.match(/(even|odd|divisible by \d+|mod \d+).*?['"]?([ab01])['"]?/);
  if (singleMod) {
    const sym = singleMod[2];
    const alphabet = sym === '0' || sym === '1' ? ['0', '1'] : ['a', 'b'];
    const other = alphabet.find((c: string) => c !== sym)!;
    const k = /odd|even/.test(singleMod[1]) ? 2 : (parseSmallNumber(singleMod[1]) ?? 3);
    const target = /odd/.test(singleMod[1]) ? 1 : 0;
    const states = Array.from({ length: k }, (_, i) => `q${i}`);
    const transitions: Record<string, Record<string, string>> = {};
    const stateMeanings: Record<string, string> = {};
    const whyTable: Record<string, Record<string, string>> = {};
    for (let i = 0; i < k; i++) {
      const st = `q${i}`;
      const next = `q${(i + 1) % k}`;
      stateMeanings[st] = `Count of '${sym}' mod ${k} = ${i}`;
      transitions[st] = { [sym]: next, [other]: st };
      whyTable[st] = {
        [sym]: `Reading '${sym}' increases count from ${i} to ${(i + 1) % k} (mod ${k}) → move to ${next}.`,
        [other]: `Reading '${other}' does not affect the count of '${sym}' → loop at ${st}.`,
      };
    }
    const machine = {
      ...template,
      id: `learn-single-mod-${k}-${sym}`,
      name: `Count(${sym}) mod ${k} == ${target}`,
      states,
      alphabet,
      transitions,
      initial: 'q0',
      accepting: [`q${target}`],
    } as T;
    const samples = sampleDfaStrings(machine);
    return {
      question: q,
      recognized: true,
      strategy: `Only count '${sym}' modulo ${k}. Every '${other}' stays in the current state.`,
      stateMeanings,
      machine,
      steps: buildStepsFromSpec(machine, stateMeanings, whyTable, `q${target} represents count(${sym}) ≡ ${target} (mod ${k}).`),
      acceptedSamples: samples.accepted,
      rejectedSamples: samples.rejected,
    };
  }

  const fallback = buildPatternDfa('ends', 'ab', ['a', 'b'], template, q);
  return {
    ...fallback,
    recognized: false,
    note: 'Could not recognize that exact phrasing automatically — showing "ends with ab" as a guide. Try: "ends with 01", "contains aba", "even a and odd b", "binary divisible by 3", "at least 2 a\'s", "no consecutive aa", or "starts and ends with same symbol".',
  };
}