import {
  generateRandomDfaQuestion,
  parseDfaQuestion,
  type DfaMachineLike,
} from './dfaLearnEngine';

export interface LearnGraphNode {
  id: string;
  label: string;
  initial?: boolean;
  accepting?: boolean;
  active?: boolean;
}

export interface LearnGraphEdge {
  from: string;
  to: string;
  label: string;
  active?: boolean;
}

export type ClosureOpLike = 'union' | 'intersection' | 'difference' | 'complement' | 'reversal';
export type CflOpLike = 'union' | 'concat' | 'star' | 'reversal';

/* =========================== REGEX LEARN ENGINE =========================== */

export interface RegexBuildStep {
  title: string;
  formulaSoFar: string;
  why: string;
  nodes: LearnGraphNode[];
  edges: LearnGraphEdge[];
}

export interface RegexLearnPlan {
  question: string;
  strategy: string;
  finalExpr: string;
  sampleInput: string;
  acceptedSamples: string[];
  rejectedSamples: string[];
  steps: RegexBuildStep[];
}

export const REGEX_EXAMPLE_QUESTIONS = [
  'Strings over {a,b} ending with ab',
  'Strings over {0,1} containing 101',
  'Strings over {a,b} starting with a and ending with b',
  'Even number of a’s over {a,b}',
  'At least two 1’s over {0,1}',
  'Strings over {0,1} with no consecutive 00',
];

export function generateRandomRegexQuestion(current?: string): string {
  const pool = [
    ...REGEX_EXAMPLE_QUESTIONS,
    'Strings over {a,b} starting with ab',
    'Strings over {a,b} ending with baa',
    'Strings over {0,1} starting and ending with 1',
    'Strings of even length over {a,b}',
    'Odd number of 1’s over {0,1}',
  ].filter((q: string) => q !== current);
  return pool[Math.floor(Math.random() * pool.length)] ?? REGEX_EXAMPLE_QUESTIONS[0];
}

export function parseRegexQuestion(question: string): RegexLearnPlan {
  const q = question.trim();
  const lower = q.toLowerCase();

  // 1. No consecutive 00 / aa / 11 / bb
  const noConsec = lower.match(/no\s+(?:two\s+)?consecutive\s+['"]?([ab01])['"]?/);
  if (noConsec) {
    const x = noConsec[1];
    const y = x === '0' ? '1' : x === '1' ? '0' : x === 'a' ? 'b' : 'a';
    const expr = `(${y}+${x}${y})*(λ+${x})`;
    return {
      question: q,
      strategy: `Every '${x}' must be immediately protected by '${y}' (i.e. ${x}${y}), except at the very end where one trailing '${x}' is allowed: (${y} + ${x}${y})*(λ + ${x}).`,
      finalExpr: expr,
      sampleInput: `${y}${x}${y}${x}`,
      acceptedSamples: ['λ', x, y, `${x}${y}${x}`],
      rejectedSamples: [`${x}${x}`, `${y}${x}${x}`],
      steps: [
        {
          title: `Step 1: Free '${y}'s and safe '${x}${y}' pairs`,
          formulaSoFar: `(${y}+${x}${y})*`,
          why: `At q0, '${y}' can repeat anytime, and '${x}' is allowed if followed immediately by '${y}' (returning safely to q0).`,
          nodes: [
            { id: 'q0', label: 'q0', initial: true, accepting: true, active: true },
            { id: 'q1', label: 'q1' },
          ],
          edges: [
            { from: 'q0', to: 'q0', label: y, active: true },
            { from: 'q0', to: 'q1', label: x, active: true },
            { from: 'q1', to: 'q0', label: y, active: true },
          ],
        },
        {
          title: `Step 2: Allow one optional trailing '${x}'`,
          formulaSoFar: expr,
          why: `A string like "${x}" or "${y}${x}" ends with a single '${x}' and has no "${x}${x}". Making q1 accepting adds (λ + ${x}) at the end!`,
          nodes: [
            { id: 'q0', label: 'q0', initial: true, accepting: true },
            { id: 'q1', label: 'q1', accepting: true, active: true },
          ],
          edges: [
            { from: 'q0', to: 'q0', label: y },
            { from: 'q0', to: 'q1', label: x },
            { from: 'q1', to: 'q0', label: y },
          ],
        },
      ],
    };
  }

  // 2. Odd / Even count of symbol
  const parity = lower.match(/(even|odd)\s+(?:number of\s+)?['"]?([ab01])['"]?/);
  if (parity) {
    const isOdd = parity[1] === 'odd';
    const x = parity[2];
    const y = x === '0' ? '1' : x === '1' ? '0' : x === 'a' ? 'b' : 'a';
    const expr = isOdd ? `${y}*${x}(${y}+${x}${y}*${x})*` : `(${y}+${x}${y}*${x})*`;
    return {
      question: q,
      strategy: isOdd
        ? `Take one mandatory '${x}' (${y}*${x}) to become odd, then repeat even pairs (${y} + ${x}${y}*${x})*!`
        : `Zero '${x}'s is ${y}*, and each pair of '${x}'s wraps any '${y}'s: (${y} + ${x}${y}*${x})*.`,
      finalExpr: expr,
      sampleInput: isOdd ? `${y}${x}${y}` : `${y}${x}${y}${x}`,
      acceptedSamples: isOdd ? [x, `${y}${x}`, `${x}${x}${x}`] : ['λ', y, `${x}${x}`, `${x}${y}${x}`],
      rejectedSamples: isOdd ? ['λ', `${x}${x}`] : [x, `${x}${x}${x}`],
      steps: [
        {
          title: `Step 1: Zero '${x}'s (${y}*)`,
          formulaSoFar: `${y}*`,
          why: `At q0 (count of '${x}' is even), reading '${y}' loops at q0.`,
          nodes: [{ id: 'q0', label: 'q0', initial: true, accepting: !isOdd, active: true }],
          edges: [{ from: 'q0', to: 'q0', label: y, active: true }],
        },
        {
          title: `Step 2: Move to odd state q1 on '${x}'`,
          formulaSoFar: isOdd ? `${y}*${x}${y}*` : `${x}${y}*${x}`,
          why: `Reading '${x}' flips count to odd (q1), where '${y}' loops harmlessly; another '${x}' flips back to q0!`,
          nodes: [
            { id: 'q0', label: 'q0', initial: true, accepting: !isOdd },
            { id: 'q1', label: 'q1', accepting: isOdd, active: true },
          ],
          edges: [
            { from: 'q0', to: 'q0', label: y },
            { from: 'q0', to: 'q1', label: x, active: true },
            { from: 'q1', to: 'q1', label: y, active: true },
            { from: 'q1', to: 'q0', label: x, active: true },
          ],
        },
        {
          title: 'Step 3: Combine into final Regex',
          formulaSoFar: expr,
          why: isOdd
            ? `First ${y}*${x} reaches q1 (accepting), and (${y}+${x}${y}*${x})* loops back to q1!`
            : `Repeating (${y}+${x}${y}*${x})* keeps '${x}' count even forever!`,
          nodes: [
            { id: 'q0', label: 'q0', initial: true, accepting: !isOdd },
            { id: 'q1', label: 'q1', accepting: isOdd, active: true },
          ],
          edges: [
            { from: 'q0', to: 'q0', label: y },
            { from: 'q0', to: 'q1', label: x },
            { from: 'q1', to: 'q1', label: y },
            { from: 'q1', to: 'q0', label: x },
          ],
        },
      ],
    };
  }

  // 3. Even length
  if (/even\s+length/.test(lower)) {
    return {
      question: q,
      strategy: 'Every 2 characters is (a+b)(a+b). Repeat that pair zero or more times!',
      finalExpr: '((a+b)(a+b))*',
      sampleInput: 'abba',
      acceptedSamples: ['λ', 'aa', 'ab', 'abba'],
      rejectedSamples: ['a', 'b', 'aba'],
      steps: [
        {
          title: 'Step 1: One character (a+b)',
          formulaSoFar: '(a+b)',
          why: 'Union (a+b) matches any single symbol of length 1.',
          nodes: [
            { id: 'q0', label: 'q0', initial: true, active: true },
            { id: 'q1', label: 'q1' },
          ],
          edges: [{ from: 'q0', to: 'q1', label: 'a,b', active: true }],
        },
        {
          title: 'Step 2: Pair two characters',
          formulaSoFar: '(a+b)(a+b)',
          why: 'Concatenating two copies returns from q1 back to q0 (even length).',
          nodes: [
            { id: 'q0', label: 'q0', initial: true, accepting: true },
            { id: 'q1', label: 'q1', active: true },
          ],
          edges: [
            { from: 'q0', to: 'q1', label: 'a,b' },
            { from: 'q1', to: 'q0', label: 'a,b', active: true },
          ],
        },
        {
          title: 'Step 3: Kleene star for 0, 2, 4, ...',
          formulaSoFar: '((a+b)(a+b))*',
          why: 'Kleene star repeats blocks of 2, generating all even-length strings including λ.',
          nodes: [
            { id: 'q0', label: 'q0', initial: true, accepting: true, active: true },
            { id: 'q1', label: 'q1' },
          ],
          edges: [
            { from: 'q0', to: 'q1', label: 'a,b' },
            { from: 'q1', to: 'q0', label: 'a,b' },
          ],
        },
      ],
    };
  }

  // 4. At least two 1s
  if (/at\s+least\s+(two|2)\s+1/.test(lower)) {
    return {
      question: q,
      strategy: 'Place two mandatory 1’s and wrap them with 0* before/between and (0+1)* after!',
      finalExpr: '0*10*1(0+1)*',
      sampleInput: '01011',
      acceptedSamples: ['11', '011', '01011'],
      rejectedSamples: ['λ', '0', '1', '010'],
      steps: [
        {
          title: 'Step 1: Leading 0* before first 1',
          formulaSoFar: '0*1',
          why: 'Any number of 0’s can precede the first 1.',
          nodes: [
            { id: 'q0', label: 'q0', initial: true, active: true },
            { id: 'q1', label: 'q1' },
          ],
          edges: [
            { from: 'q0', to: 'q0', label: '0', active: true },
            { from: 'q0', to: 'q1', label: '1', active: true },
          ],
        },
        {
          title: 'Step 2: 0* between 1st and 2nd 1',
          formulaSoFar: '0*10*1',
          why: 'Between the first and second 1, only 0* can appear.',
          nodes: [
            { id: 'q0', label: 'q0', initial: true },
            { id: 'q1', label: 'q1', active: true },
            { id: 'q2', label: 'q2', accepting: true },
          ],
          edges: [
            { from: 'q0', to: 'q0', label: '0' },
            { from: 'q0', to: 'q1', label: '1' },
            { from: 'q1', to: 'q1', label: '0', active: true },
            { from: 'q1', to: 'q2', label: '1', active: true },
          ],
        },
        {
          title: 'Step 3: Anything after the 2nd 1',
          formulaSoFar: '0*10*1(0+1)*',
          why: 'Once two 1’s have occurred, (0+1)* allows any suffix!',
          nodes: [
            { id: 'q0', label: 'q0', initial: true },
            { id: 'q1', label: 'q1' },
            { id: 'q2', label: 'q2', accepting: true, active: true },
          ],
          edges: [
            { from: 'q0', to: 'q0', label: '0' },
            { from: 'q0', to: 'q1', label: '1' },
            { from: 'q1', to: 'q1', label: '0' },
            { from: 'q1', to: 'q2', label: '1' },
            { from: 'q2', to: 'q2', label: '0,1', active: true },
          ],
        },
      ],
    };
  }

  // 5. Starts and ends with
  if (/starting.*ending|starts.*ends/.test(lower)) {
    const is01 = /0|1/.test(lower);
    const s = is01 ? '1' : 'a';
    const e = /same|and 1/.test(lower) ? s : is01 ? '0' : 'b';
    const alpha = is01 ? '(0+1)*' : '(a+b)*';
    const expr = s === e ? `${s}${alpha}${e}+${s}` : `${s}${alpha}${e}`;
    return {
      question: q,
      strategy: `Pin the first character (${s}), allow anything in the middle ${alpha}, and pin the last character (${e})!`,
      finalExpr: expr,
      sampleInput: `${s}${e}`,
      acceptedSamples: s === e ? [s, `${s}${s}`, `${s}${is01 ? '0' : 'b'}${s}`] : [`${s}${e}`, `${s}${s}${e}`],
      rejectedSamples: [e === s ? (is01 ? '0' : 'b') : `${e}${s}`],
      steps: [
        {
          title: `Step 1: Force start with '${s}'`,
          formulaSoFar: s,
          why: `First symbol MUST be '${s}'.`,
          nodes: [
            { id: 'q0', label: 'q0', initial: true, active: true },
            { id: 'q1', label: 'q1' },
          ],
          edges: [{ from: 'q0', to: 'q1', label: s, active: true }],
        },
        {
          title: `Step 2: Middle ${alpha}`,
          formulaSoFar: `${s}${alpha}`,
          why: 'Looping at q1 allows any middle string.',
          nodes: [
            { id: 'q0', label: 'q0', initial: true },
            { id: 'q1', label: 'q1', active: true },
          ],
          edges: [
            { from: 'q0', to: 'q1', label: s },
            { from: 'q1', to: 'q1', label: is01 ? '0,1' : 'a,b', active: true },
          ],
        },
        {
          title: `Step 3: Force ending '${e}'`,
          formulaSoFar: expr,
          why: `Final transition on '${e}' reaches accepting state q2.`,
          nodes: [
            { id: 'q0', label: 'q0', initial: true },
            { id: 'q1', label: 'q1' },
            { id: 'q2', label: 'q2', accepting: true, active: true },
          ],
          edges: [
            { from: 'q0', to: 'q1', label: s },
            { from: 'q1', to: 'q1', label: is01 ? '0,1' : 'a,b' },
            { from: 'q1', to: 'q2', label: e, active: true },
          ],
        },
      ],
    };
  }

  // 6. Starts / Contains / Ends with pattern
  const starts = lower.match(/start(?:s|ing)?\s+(?:with|in)\s+['"]?([ab01]+)['"]?/);
  const cont = lower.match(/contain(?:s|ing)?\s+['"]?([ab01]+)['"]?/);
  const ends = lower.match(/end(?:s|ing)?\s+(?:with|in)\s+['"]?([ab01]+)['"]?/);
  const pat = starts?.[1] ?? cont?.[1] ?? ends?.[1] ?? 'ab';
  const mode: 'starts' | 'contains' | 'ends' = starts ? 'starts' : cont ? 'contains' : 'ends';
  const is01 = /[01]/.test(pat);
  const star = is01 ? '(0+1)*' : '(a+b)*';
  const finalExpr =
    mode === 'starts' ? `${pat}${star}` : mode === 'contains' ? `${star}${pat}${star}` : `${star}${pat}`;

  const steps: RegexBuildStep[] = [];
  const nodes: LearnGraphNode[] = [{ id: 'q0', label: 'q0', initial: true }];
  const edges: LearnGraphEdge[] = [];

  if (mode !== 'starts') {
    edges.push({ from: 'q0', to: 'q0', label: is01 ? '0,1' : 'a,b' });
    steps.push({
      title: `Step 1: Any prefix → ${star}`,
      formulaSoFar: star,
      why: `Before "${pat}" appears, any sequence over the alphabet is allowed.`,
      nodes: [{ id: 'q0', label: 'q0', initial: true, active: true }],
      edges: edges.map((e: LearnGraphEdge) => ({ ...e, active: true })),
    });
  } else {
    steps.push({
      title: `Step 1: Start from q0 (must match "${pat}" first)`,
      formulaSoFar: '',
      why: `For "starts with ${pat}", NO prefix loop is allowed before "${pat}"!`,
      nodes: [{ id: 'q0', label: 'q0', initial: true, active: true }],
      edges: [],
    });
  }

  for (let i = 0; i < pat.length; i++) {
    const prev = `q${i}`;
    const next = `q${i + 1}`;
    nodes.push({ id: next, label: next, accepting: i === pat.length - 1, active: true });
    edges.push({ from: prev, to: next, label: pat[i], active: true });
    const prefixExpr = mode === 'starts' ? pat.slice(0, i + 1) : `${star}${pat.slice(0, i + 1)}`;
    steps.push({
      title: `Step ${steps.length + 1}: Match '${pat[i]}' (${pat.slice(0, i + 1)})`,
      formulaSoFar: prefixExpr,
      why: `Concatenate '${pat[i]}' from ${prev} → ${next} to advance along "${pat}".`,
      nodes: nodes.map((n: LearnGraphNode, idx: number) => ({ ...n, active: idx === nodes.length - 1 })),
      edges: edges.map((e: LearnGraphEdge, idx: number) => ({ ...e, active: idx === edges.length - 1 })),
    });
  }

  if (mode === 'contains' || mode === 'starts') {
    const qLast = `q${pat.length}`;
    edges.push({ from: qLast, to: qLast, label: is01 ? '0,1' : 'a,b', active: true });
    steps.push({
      title: `Step ${steps.length + 1}: Allow any suffix → ${star}`,
      formulaSoFar: finalExpr,
      why: `Once "${pat}" is matched, append ${star} so any suffix is accepted!`,
      nodes: nodes.map((n: LearnGraphNode) => ({ ...n, active: n.id === qLast })),
      edges: edges.map((e: LearnGraphEdge, idx: number) => ({ ...e, active: idx === edges.length - 1 })),
    });
  }

  const other = is01 ? '0' : 'a';
  return {
    question: q,
    strategy:
      mode === 'starts'
        ? `For "starts with ${pat}", pin "${pat}" right at the start and append ${star} after it!`
        : mode === 'contains'
          ? `For "contains ${pat}", wrap "${pat}" with ${star} on BOTH sides!`
          : `For "ends with ${pat}", put ${star} in front so anything can precede "${pat}"!`,
    finalExpr,
    sampleInput: mode === 'starts' ? `${pat}${other}` : mode === 'contains' ? `${other}${pat}${other}` : `${other}${pat}`,
    acceptedSamples: mode === 'starts' ? [pat, `${pat}${other}`] : [pat, `${other}${pat}`],
    rejectedSamples: ['λ', is01 ? '10' : 'ba'],
    steps,
  };
}

/* =========================== REGULAR GRAMMAR LEARN =========================== */

export interface RgBuildStep {
  title: string;
  grammarLines: string[];
  nodes: LearnGraphNode[];
  edges: LearnGraphEdge[];
  why: string;
}

export interface RgLearnPlan {
  question: string;
  strategy: string;
  grammarText: string;
  sampleInput: string;
  steps: RgBuildStep[];
}

export const RG_EXAMPLE_QUESTIONS = [
  'RLG for strings over {a,b} ending with ab',
  'RLG for even number of a’s over {a,b}',
  'RLG for strings starting with a and ending with b',
  'LLG for strings over {a,b} ending with ab',
];

export function generateRandomRgQuestion(current?: string): string {
  const pool = [
    ...RG_EXAMPLE_QUESTIONS,
    'RLG for strings over {0,1} ending with 01',
    'RLG for strings containing aba',
  ].filter((x: string) => x !== current);
  return pool[Math.floor(Math.random() * pool.length)] ?? RG_EXAMPLE_QUESTIONS[0];
}

export function parseRgQuestion(question: string): RgLearnPlan {
  const q = question.trim();
  const lower = q.toLowerCase();

  // LLG ending with ab
  if (/llg|left[-\s]*linear/.test(lower)) {
    const lines = ['S -> Ab', 'A -> Ba', 'B -> Ba | Bb | λ'];
    return {
      question: q,
      strategy: 'In Left-Linear Grammar (LLG: A -> Bw), variables sit on the LEFT! Work RIGHT-TO-LEFT from the ending "ab": S forces final b, A forces a before it, and B generates any prefix.',
      grammarText: lines.join('\n'),
      sampleInput: 'babab',
      steps: [
        {
          title: 'Step 1: Force the last symbol (S -> Ab)',
          grammarLines: ['S -> Ab'],
          nodes: [
            { id: 'B', label: 'B', initial: true },
            { id: 'A', label: 'A' },
            { id: 'S', label: 'S', accepting: true, active: true },
          ],
          edges: [{ from: 'A', to: 'S', label: 'b', active: true }],
          why: 'LLG grows leftward! Start at the right end by requiring the last letter to be b.',
        },
        {
          title: 'Step 2: Force the letter before b (A -> Ba)',
          grammarLines: ['S -> Ab', 'A -> Ba'],
          nodes: [
            { id: 'B', label: 'B', initial: true },
            { id: 'A', label: 'A', active: true },
            { id: 'S', label: 'S', accepting: true },
          ],
          edges: [
            { from: 'B', to: 'A', label: 'a', active: true },
            { from: 'A', to: 'S', label: 'b' },
          ],
          why: 'Before b we must have a, preceded by arbitrary prefix B.',
        },
        {
          title: 'Step 3: Generate any prefix at B (B -> Ba | Bb | λ)',
          grammarLines: lines,
          nodes: [
            { id: 'B', label: 'B', initial: true, active: true },
            { id: 'A', label: 'A' },
            { id: 'S', label: 'S', accepting: true },
          ],
          edges: [
            { from: 'B', to: 'B', label: 'a,b', active: true },
            { from: 'B', to: 'A', label: 'a' },
            { from: 'A', to: 'S', label: 'b' },
          ],
          why: 'B loops on a and b leftward and ends with B -> λ.',
        },
      ],
    };
  }

  if (/even.*a/.test(lower)) {
    const lines = ['S -> bS | aA | λ', 'A -> bA | aS'];
    return {
      question: q,
      strategy: 'Each variable = a DFA state! S = even a’s (final, so S -> λ), A = odd a’s.',
      grammarText: lines.join('\n'),
      sampleInput: 'abba',
      steps: [
        {
          title: 'Step 0: Map states to variables',
          grammarLines: ['Variables: S (even a’s, accepting), A (odd a’s)'],
          nodes: [
            { id: 'S', label: 'S', initial: true, accepting: true, active: true },
            { id: 'A', label: 'A' },
          ],
          edges: [],
          why: 'In an RLG, every transition δ(X, t) = Y becomes X -> tY, and accepting states get -> λ.',
        },
        {
          title: 'Step 1: Rules from S (even a’s)',
          grammarLines: ['S -> bS | aA | λ'],
          nodes: [
            { id: 'S', label: 'S', initial: true, accepting: true, active: true },
            { id: 'A', label: 'A' },
          ],
          edges: [
            { from: 'S', to: 'S', label: 'b', active: true },
            { from: 'S', to: 'A', label: 'a', active: true },
          ],
          why: "From S: 'b' keeps a's even (bS), 'a' makes them odd (aA), and S can terminate (λ).",
        },
        {
          title: 'Step 2: Rules from A (odd a’s)',
          grammarLines: lines,
          nodes: [
            { id: 'S', label: 'S', initial: true, accepting: true },
            { id: 'A', label: 'A', active: true },
          ],
          edges: [
            { from: 'S', to: 'S', label: 'b' },
            { from: 'S', to: 'A', label: 'a' },
            { from: 'A', to: 'A', label: 'b', active: true },
            { from: 'A', to: 'S', label: 'a', active: true },
          ],
          why: "From A: 'b' stays odd (bA), while another 'a' returns to S (aS). Never allow A -> λ!",
        },
      ],
    };
  }

  if (/starting.*a.*ending.*b/.test(lower)) {
    const lines = ['S -> aA', 'A -> aA | bA | b'];
    return {
      question: q,
      strategy: 'S forces the first character a and moves to A; A generates anything and terminates with b.',
      grammarText: lines.join('\n'),
      sampleInput: 'aab',
      steps: [
        {
          title: 'Step 1: Force starting symbol a',
          grammarLines: ['S -> aA'],
          nodes: [
            { id: 'S', label: 'S', initial: true, active: true },
            { id: 'A', label: 'A' },
          ],
          edges: [{ from: 'S', to: 'A', label: 'a', active: true }],
          why: 'S has only S -> aA so every string begins with a.',
        },
        {
          title: 'Step 2: Loop & terminate at b',
          grammarLines: lines,
          nodes: [
            { id: 'S', label: 'S', initial: true },
            { id: 'A', label: 'A', active: true },
            { id: 'F', label: 'F', accepting: true },
          ],
          edges: [
            { from: 'S', to: 'A', label: 'a' },
            { from: 'A', to: 'A', label: 'a,b', active: true },
            { from: 'A', to: 'F', label: 'b', active: true },
          ],
          why: 'A -> aA | bA generates any middle part, and A -> b finishes with b!',
        },
      ],
    };
  }

  if (/contain(?:s|ing)?\s+aba/.test(lower)) {
    const lines = ['S -> aS | bS | aA', 'A -> bB', 'B -> aC', 'C -> aC | bC | λ'];
    return {
      question: q,
      strategy: 'S loops any prefix, branches via aA -> bB -> aC to force "aba", and C loops any suffix and terminates (λ)!',
      grammarText: lines.join('\n'),
      sampleInput: 'baba',
      steps: [
        {
          title: 'Step 1: Prefix loop at S & start "aba"',
          grammarLines: ['S -> aS | bS | aA'],
          nodes: [
            { id: 'S', label: 'S', initial: true, active: true },
            { id: 'A', label: 'A' },
          ],
          edges: [
            { from: 'S', to: 'S', label: 'a,b', active: true },
            { from: 'S', to: 'A', label: 'a', active: true },
          ],
          why: 'S generates any prefix, then guesses when "aba" begins.',
        },
        {
          title: 'Step 2: Complete "ba" through A and B',
          grammarLines: ['S -> aS | bS | aA', 'A -> bB', 'B -> aC'],
          nodes: [
            { id: 'S', label: 'S', initial: true },
            { id: 'A', label: 'A', active: true },
            { id: 'B', label: 'B', active: true },
            { id: 'C', label: 'C', accepting: true },
          ],
          edges: [
            { from: 'S', to: 'S', label: 'a,b' },
            { from: 'S', to: 'A', label: 'a' },
            { from: 'A', to: 'B', label: 'b', active: true },
            { from: 'B', to: 'C', label: 'a', active: true },
          ],
          why: 'A forces b and B forces a, reaching accepting variable C.',
        },
        {
          title: 'Step 3: Suffix loop at C',
          grammarLines: lines,
          nodes: [
            { id: 'S', label: 'S', initial: true },
            { id: 'A', label: 'A' },
            { id: 'B', label: 'B' },
            { id: 'C', label: 'C', accepting: true, active: true },
          ],
          edges: [
            { from: 'S', to: 'S', label: 'a,b' },
            { from: 'S', to: 'A', label: 'a' },
            { from: 'A', to: 'B', label: 'b' },
            { from: 'B', to: 'C', label: 'a' },
            { from: 'C', to: 'C', label: 'a,b', active: true },
          ],
          why: 'C generates any remaining suffix and terminates with C -> λ.',
        },
      ],
    };
  }

  const is01 = /01/.test(lower);
  const x = is01 ? '0' : 'a';
  const y = is01 ? '1' : 'b';
  const lines = [`S -> ${x}S | ${y}S | ${x}A`, `A -> ${y}`];
  return {
    question: q,
    strategy: `In an RLG, S loops with ${x}S | ${y}S for any prefix, branches to ${x}A to begin "${x}${y}", and A finishes with ${y}!`,
    grammarText: lines.join('\n'),
    sampleInput: `${x}${y}${x}${y}`,
    steps: [
      {
        title: 'Step 0: Identify start & suffix variables',
        grammarLines: [`S = prefix before "${x}${y}"`, `A = saw "${x}", need "${y}" to finish`],
        nodes: [
          { id: 'S', label: 'S', initial: true, active: true },
          { id: 'A', label: 'A' },
          { id: 'F', label: 'F', accepting: true },
        ],
        edges: [],
        why: 'Grammars can guess when the suffix begins! S keeps looping until it enters A.',
      },
      {
        title: 'Step 1: Build S productions',
        grammarLines: [`S -> ${x}S | ${y}S | ${x}A`],
        nodes: [
          { id: 'S', label: 'S', initial: true, active: true },
          { id: 'A', label: 'A' },
          { id: 'F', label: 'F', accepting: true },
        ],
        edges: [
          { from: 'S', to: 'S', label: `${x},${y}`, active: true },
          { from: 'S', to: 'A', label: x, active: true },
        ],
        why: `${x}S | ${y}S generates arbitrary prefix; ${x}A begins the ending "${x}${y}".`,
      },
      {
        title: 'Step 2: Finish with A',
        grammarLines: lines,
        nodes: [
          { id: 'S', label: 'S', initial: true },
          { id: 'A', label: 'A', active: true },
          { id: 'F', label: 'F', accepting: true },
        ],
        edges: [
          { from: 'S', to: 'S', label: `${x},${y}` },
          { from: 'S', to: 'A', label: x },
          { from: 'A', to: 'F', label: y, active: true },
        ],
        why: `A -> ${y} terminates the string cleanly right after '${y}'!`,
      },
    ],
  };
}

/* =========================== CLOSURE REGULAR LEARN =========================== */

export interface ClosureRegStep {
  title: string;
  nodes: LearnGraphNode[];
  edges: LearnGraphEdge[];
  why: string;
}

export const CLOSURE_REG_EXAMPLES = [
  'Intersection of ends with a and even number of b’s',
  'Union of starts with a and ends with b',
  'Complement of strings containing 101',
  'Reversal of strings ending with ab',
];

export function generateRandomClosureRegQuestion(current?: string): string {
  const q1 = generateRandomDfaQuestion();
  const q2 = generateRandomDfaQuestion(q1);
  const ops = ['Intersection', 'Union', 'Difference'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const candidate =
    Math.random() < 0.35
      ? `Complement of ${q1}`
      : Math.random() < 0.2
        ? `Reversal of ${q1}`
        : `${op} of (${q1}) and (${q2})`;
  return candidate !== current ? candidate : CLOSURE_REG_EXAMPLES[0];
}

export function buildClosureFromQuestion(
  question: string,
  template: DfaMachineLike,
): { op: ClosureOpLike; m1: DfaMachineLike; m2: DfaMachineLike } {
  const lower = question.toLowerCase();
  const op: ClosureOpLike = /complement/.test(lower)
    ? 'complement'
    : /revers/.test(lower)
      ? 'reversal'
      : /union/.test(lower)
        ? 'union'
        : /diff|minus|-/.test(lower)
          ? 'difference'
          : 'intersection';

  const parts = question.split(/\s+and\s+/i);
  const p1 = parts[0].replace(/^(intersection|union|difference|complement|reversal)\s+of\s+/i, '').replace(/[()]/g, '').trim();
  const p2 = parts[1]?.replace(/[()]/g, '').trim() ?? 'even number of b’s';

  const m1 = parseDfaQuestion(p1 || 'ends with a', template).machine;
  const m2 = parseDfaQuestion(p2, template).machine;
  return { op, m1, m2 };
}

export function buildClosureRegularLearnPlan(
  m1: DfaMachineLike,
  m2: DfaMachineLike,
  op: ClosureOpLike,
): { strategy: string; steps: ClosureRegStep[] } {
  if (op === 'complement') {
    const flipped = m1.states.filter((s: string) => !m1.accepting.includes(s));
    const allEdges: LearnGraphEdge[] = m1.states.flatMap((from: string) =>
      m1.alphabet.map((sym: string) => ({ from, to: m1.transitions[from][sym], label: sym })),
    );
    return {
      strategy: `Complement keeps transitions identical and flips accepting states: F̂ = Q − F₁ = {${flipped.join(', ')}}.`,
      steps: [
        {
          title: 'Step 1: Keep complete DFA transitions identical',
          nodes: m1.states.map((s: string) => ({
            id: s,
            label: s,
            initial: s === m1.initial,
            accepting: m1.accepting.includes(s),
          })),
          edges: allEdges,
          why: `Start with complete DFA (${m1.name}).`,
        },
        {
          title: 'Step 2: Flip accepting ↔ non-accepting states',
          nodes: m1.states.map((s: string) => ({
            id: s,
            label: s,
            initial: s === m1.initial,
            accepting: flipped.includes(s),
            active: flipped.includes(s),
          })),
          edges: allEdges,
          why: `{${m1.accepting.join(', ')}} become non-accepting; {${flipped.join(', ')}} become accepting!`,
        },
      ],
    };
  }

  if (op === 'reversal') {
    const origEdges: LearnGraphEdge[] = m1.states.flatMap((from: string) =>
      m1.alphabet.map((sym: string) => ({ from, to: m1.transitions[from][sym], label: sym })),
    );
    const revEdges: LearnGraphEdge[] = [];
    const steps: ClosureRegStep[] = [
      {
        title: 'Step 0: Original DFA M₁',
        nodes: m1.states.map((s: string) => ({
          id: s,
          label: s,
          initial: s === m1.initial,
          accepting: m1.accepting.includes(s),
        })),
        edges: origEdges,
        why: 'To reverse L(M₁), swap initial ↔ final states and flip every arrow!',
      },
    ];
    for (const e of origEdges) {
      const flipped = { from: e.to, to: e.from, label: e.label };
      revEdges.push(flipped);
      steps.push({
        title: `Flip (${e.from} --${e.label}--> ${e.to}) to (${e.to} --${e.label}--> ${e.from})`,
        nodes: m1.states.map((s: string) => ({
          id: s,
          label: s,
          initial: m1.accepting.includes(s),
          accepting: s === m1.initial,
          active: s === flipped.from,
        })),
        edges: revEdges.map((re: LearnGraphEdge, idx: number) => ({ ...re, active: idx === revEdges.length - 1 })),
        why: `Reading '${e.label}' backwards travels from ${e.to} back to ${e.from}.`,
      });
    }
    return {
      strategy: 'Reversal flips every arrow u→v into v→u and swaps initial & final states.',
      steps,
    };
  }

  // Align alphabets if custom questions differed
  const alpha = m1.alphabet.filter((sym: string) => m2.alphabet.includes(sym));
  const useAlpha = alpha.length > 0 ? alpha : m1.alphabet;

  const pairId = (a: string, b: string) => `(${a},${b})`;
  const startPair: [string, string] = [m1.initial, m2.initial];
  const visited = new Set<string>([pairId(...startPair)]);
  const queue: [string, string][] = [startPair];
  const pairs: [string, string][] = [startPair];
  const builtEdges: LearnGraphEdge[] = [];

  const isAcc = (a: string, b: string) => {
    const in1 = m1.accepting.includes(a);
    const in2 = m2.accepting.includes(b);
    if (op === 'union') return in1 || in2;
    if (op === 'intersection') return in1 && in2;
    return in1 && !in2;
  };

  const steps: ClosureRegStep[] = [
    {
      title: `Step 0: Start at product pair ${pairId(...startPair)}`,
      nodes: [{ id: pairId(...startPair), label: pairId(...startPair), initial: true, active: true }],
      edges: [],
      why: `Simulate M₁ and M₂ in parallel! Start at (initial₁, initial₂) = ${pairId(...startPair)}.`,
    },
  ];

  const transitionLog: { from: [string, string]; sym: string; to: [string, string] }[] = [];
  while (queue.length > 0 && pairs.length < 12) {
    const [q, r] = queue.shift()!;
    for (const sym of useAlpha) {
      const nq = m1.transitions[q]?.[sym] ?? q;
      const nr = m2.transitions[r]?.[sym] ?? r;
      const id = pairId(nq, nr);
      transitionLog.push({ from: [q, r], sym, to: [nq, nr] });
      if (!visited.has(id)) {
        visited.add(id);
        pairs.push([nq, nr]);
        queue.push([nq, nr]);
      }
    }
  }

  const seenNodes = new Set<string>([pairId(...startPair)]);
  for (const tr of transitionLog) {
    const fId = pairId(...tr.from);
    const tId = pairId(...tr.to);
    seenNodes.add(tId);
    builtEdges.push({ from: fId, to: tId, label: tr.sym });
    steps.push({
      title: `From ${fId} on '${tr.sym}' → ${tId}`,
      nodes: Array.from(seenNodes).map((id: string) => ({
        id,
        label: id,
        initial: id === pairId(...startPair),
        active: id === fId,
      })),
      edges: builtEdges.map((e: LearnGraphEdge, idx: number) => ({ ...e, active: idx === builtEdges.length - 1 })),
      why: `δ₁(${tr.from[0]}, ${tr.sym}) = ${tr.to[0]} and δ₂(${tr.from[1]}, ${tr.sym}) = ${tr.to[1]} → move to ${tId}.`,
    });
  }

  steps.push({
    title: 'Final Step: Mark accepting pairs',
    nodes: Array.from(seenNodes).map((id: string) => {
      const [a, b] = id.slice(1, -1).split(',');
      const acc = isAcc(a, b);
      return { id, label: id, initial: id === pairId(...startPair), accepting: acc, active: acc };
    }),
    edges: builtEdges,
    why:
      op === 'union'
        ? 'Union (L₁ ∪ L₂): accept (q, r) if q ∈ F₁ OR r ∈ F₂.'
        : op === 'intersection'
          ? 'Intersection (L₁ ∩ L₂): accept (q, r) only if BOTH q ∈ F₁ AND r ∈ F₂.'
          : 'Difference (L₁ − L₂): accept (q, r) if q ∈ F₁ AND r ∉ F₂.',
  });

  return {
    strategy: 'Product Construction tracks pairs (q, r). Only the final-state rule changes between Union, Intersection, and Difference!',
    steps,
  };
}

/* =========================== CLOSURE CFL LEARN =========================== */

export interface CflClosureLearnPlan {
  question: string;
  strategy: string;
  op: CflOpLike;
  g1: string;
  g2: string;
  steps: { title: string; lines: string[]; why: string }[];
}

export const CFL_CLOSURE_EXAMPLES = [
  'Union of L1 = {a^n b^n} and L2 = {w w^R}',
  'Concatenation of L1 = {a^n b^n} and L2 = {c^m}',
  'Kleene Star of L1 = {a^n b^n}',
  'Reversal of L1 = {a^n b^n}',
  'Prove CFLs are NOT closed under intersection',
];

export function generateRandomCflClosureQuestion(current?: string): string {
  const pool = CFL_CLOSURE_EXAMPLES.filter((q: string) => q !== current);
  return pool[Math.floor(Math.random() * pool.length)] ?? CFL_CLOSURE_EXAMPLES[0];
}

export function parseCflClosureQuestion(question: string): CflClosureLearnPlan {
  const q = question.trim();
  const lower = q.toLowerCase();
  const g1 = 'S -> aSb | λ';
  const g2 = 'S -> aSa | bSb | λ';

  if (/intersection|not\s+closed/.test(lower)) {
    return {
      question: q,
      op: 'union',
      g1,
      g2,
      strategy: 'To prove non-closure under intersection, pick two CFLs whose intersection is {a^n b^n c^n}!',
      steps: [
        { title: 'Step 1: Construct CFL L₁ = {aⁿbⁿcᵐ}', lines: ['S1 -> AB', 'A -> aAb | λ', 'B -> cB | λ'], why: 'L₁ matches a with b, leaving c independent. Context-free!' },
        { title: 'Step 2: Construct CFL L₂ = {aⁿbᵐcᵐ}', lines: ['S2 -> CD', 'C -> aC | λ', 'D -> bDc | λ'], why: 'L₂ leaves a independent and matches b with c. Context-free!' },
        { title: 'Step 3: Intersect L₁ ∩ L₂', lines: ['L₁ ∩ L₂ = { aⁿ bⁿ cⁿ | n ≥ 0 }'], why: 'Satisfying both forces #a = #b = #c, which fails the CFL Pumping Lemma → NOT closed!' },
      ],
    };
  }
  if (/concat/.test(lower)) {
    return {
      question: q,
      op: 'concat',
      g1,
      g2: 'S -> cS | λ',
      strategy: 'Rename variables to avoid collisions, then add S -> S1 S2!',
      steps: [
        { title: 'Step 1: Make variables disjoint', lines: ['G1: S1 -> a S1 b | λ', 'G2: S2 -> c S2 | λ'], why: 'Disjoint non-terminals prevent unintended mixing.' },
        { title: 'Step 2: Add S -> S1 S2', lines: ['S -> S1 S2', 'S1 -> a S1 b | λ', 'S2 -> c S2 | λ'], why: 'S1 derives u ∈ L1 followed by S2 deriving v ∈ L2.' },
      ],
    };
  }
  if (/star|kleene/.test(lower)) {
    return {
      question: q,
      op: 'star',
      g1,
      g2,
      strategy: 'Add a recursive start rule S -> S1 S | λ!',
      steps: [
        { title: 'Step 1: Rename start to S1', lines: ['S1 -> a S1 b | λ'], why: 'Keep G1 intact under S1.' },
        { title: 'Step 2: Add S -> S1 S | λ', lines: ['S -> S1 S | λ', 'S1 -> a S1 b | λ'], why: 'S -> λ gives 0 copies; S -> S1 S repeats L1 any number of times.' },
      ],
    };
  }
  if (/revers/.test(lower)) {
    return {
      question: q,
      op: 'reversal',
      g1,
      g2,
      strategy: 'Reverse the right-hand side of EVERY production!',
      steps: [
        { title: 'Step 1: Original grammar G1', lines: ['S -> aSb | λ'], why: 'Generates a^n b^n.' },
        { title: 'Step 2: Reverse every RHS', lines: ['S -> bSa | λ'], why: 'Reversing every RHS flips every derivation tree, producing b^n a^n = (a^n b^n)^R!' },
      ],
    };
  }
  return {
    question: q,
    op: 'union',
    g1,
    g2,
    strategy: 'Rename variables so G1 and G2 are disjoint, then add S -> S1 | S2!',
    steps: [
      { title: 'Step 1: Rename start symbols', lines: ['G1: S1 -> a S1 b | λ', 'G2: S2 -> a S2 a | b S2 b | λ'], why: 'Disjoint variables keep both grammars separate.' },
      { title: 'Step 2: Add union rule S -> S1 | S2', lines: ['S -> S1 | S2', 'S1 -> a S1 b | λ', 'S2 -> a S2 a | b S2 b | λ'], why: 'First derivation step picks either L1 (via S1) or L2 (via S2).' },
    ],
  };
}

/* =========================== CNF / GNF TIPS & RANDOM =========================== */

export const CNF_RANDOM_CFGS = [
  'S -> aSb | ab | λ',
  'S -> ASA | aB\nA -> B | S\nB -> b | λ',
  'S -> AB | a\nA -> aA | λ\nB -> bB | b',
  'S -> aSa | bSb | a | b | λ',
];

export const GNF_RANDOM_CFGS = [
  'S -> AB\nA -> BS | b\nB -> SA | a',
  'S -> AA | a\nA -> SS | b',
  'S -> aSb | ab',
  'S -> XA | BB\nB -> b | SB\nX -> b\nA -> a',
];

export function cnfExamTip(title: string): string {
  const t = title.toLowerCase();
  if (/start|s0/.test(t)) return 'Why? If S appears on any RHS and λ ∈ L(G), add new start S0 -> S so S never re-introduces λ accidentally.';
  if (/null|λ|epsilon/.test(t)) return 'Why? Eliminate λ-rules FIRST! Whenever a nullable variable A is dropped from a RHS, add both versions (with and without A).';
  if (/unit/.test(t)) return 'Why? Eliminate unit rules (A -> B) AFTER λ-rules, because dropping λ-rules can create brand-new unit rules!';
  if (/term/.test(t)) return 'Why? Terminals cannot sit next to variables (like aB). Wrap each terminal in a helper variable Ta -> a.';
  if (/bin|length|split/.test(t)) return 'Why? Break any RHS of length ≥ 3 (like ABC) into binary pairs (A X1, X1 -> BC) until every rule is A -> BC or A -> a!';
  return 'Follow the strict CNF pipeline: New Start → Remove λ → Remove Unit → Isolate Terminals → Binarize.';
}

export function gnfExamTip(title: string): string {
  const t = title.toLowerCase();
  if (/cnf|clean|unit|null/.test(t)) return 'Why? GNF expects a clean grammar with no λ-rules or unit-rules first.';
  if (/order|rename|a1|substitut/.test(t)) return 'Why? Order variables A1 < A2 < ... < An. Whenever Ai -> Aj α has i > j, substitute Aj so every rule moves strictly UPWARD (i < j)!';
  if (/left/.test(t)) return 'Why? Direct left recursion A -> Aα | β breaks upward ordering; eliminate it using helper Z (A -> β | βZ, Z -> α | αZ).';
  if (/back/.test(t)) return 'Why? Now An already starts with terminals! Back-substitute An into An-1, then An-1 into An-2, until every rule starts with a terminal aα!';
  return 'GNF requires every rule to start with a single terminal followed by zero or more variables: A -> a V*.';
}

/* =========================== PUMPING LEMMA LEARN =========================== */

export interface PumpingLearnPlan {
  question: string;
  langIdHint: string;
  strategy: string;
  steps: { title: string; math: string; why: string }[];
}

export const PUMPING_EXAMPLE_QUESTIONS = [
  'Prove L = { a^n b^n c^n | n ≥ 1 } is not CFL',
  'Prove L = { w w | w ∈ {a,b}* } is not CFL',
  'Prove L = { a^(n^2) | n ≥ 1 } is not CFL',
  'Prove L = { a^i b^j c^k | i < j < k } is not CFL',
];

export function generateRandomPumpingQuestion(current?: string): string {
  const pool = [
    ...PUMPING_EXAMPLE_QUESTIONS,
    'Prove L = { a^n b^(2n) c^n | n ≥ 1 } is not CFL',
  ].filter((q: string) => q !== current);
  return pool[Math.floor(Math.random() * pool.length)] ?? PUMPING_EXAMPLE_QUESTIONS[0];
}

export function parsePumpingQuestion(question: string): PumpingLearnPlan {
  const q = question.trim();
  const lower = q.toLowerCase();

  if (/ww|w\s*w/.test(lower)) {
    return {
      question: q,
      langIdHint: 'ww',
      strategy: 'Pick w = a^p b^p a^p b^p! Having 4 blocks of length p forces any window vxy (|vxy| ≤ p) to span at most 2 adjacent blocks!',
      steps: [
        { title: 'Step 1: Adversary picks p', math: 'Assume L is CFL with pumping length p.', why: 'Standard proof by contradiction.' },
        { title: 'Step 2: Choose strategic w ∈ L', math: 'w = a^p b^p a^p b^p  (|w| = 4p ≥ p)', why: '4 blocks of p makes every split case airtight!' },
        { title: 'Step 3: Check ALL splits w = uvxyz', math: 'vxy lies in (1st half) OR (middle b^p a^p) OR (2nd half).', why: 'Pumping i=2 breaks symmetry in half-cases; pumping i=0 deletes middle b/a breaking equality between halves!' },
        { title: 'Step 4: Conclusion', math: 'Every split fails for i=0 or i=2 → Contradiction!', why: 'Therefore L = {ww} is NOT context-free.' },
      ],
    };
  }

  if (/n\^2|square/.test(lower)) {
    return {
      question: q,
      langIdHint: 'an2',
      strategy: 'Pick w = a^(p²)! Since 1 ≤ |vy| ≤ p, pumping i=2 lands strictly between p² and (p+1)²!',
      steps: [
        { title: 'Step 1: Assume CFL with length p', math: 'Suppose L = { a^(n²) } is CFL with pumping length p.', why: 'Proof by contradiction.' },
        { title: 'Step 2: Choose w = a^(p²)', math: 'w = a^(p²), |w| = p² ≥ p.', why: 'Gap to the next square (p+1)² is 2p+1, which is larger than p!' },
        { title: 'Step 3: Pump with i = 2', math: 'p² < |uv²xy²z| = p² + |vy| ≤ p² + p < (p+1)²', why: 'The pumped length is strictly between two consecutive squares, so it CANNOT be a square!' },
        { title: 'Step 4: Conclusion', math: 'uv²xy²z ∉ L → Contradiction!', why: 'L = {a^(n²)} is NOT context-free.' },
      ],
    };
  }

  if (/i\s*<\s*j\s*<\s*k/.test(lower)) {
    return {
      question: q,
      langIdHint: 'anbncn',
      strategy: 'Pick w = a^p b^(p+1) c^(p+2)! Pump UP (i=2) when vxy has no c, or pump DOWN (i=0) when vxy has no a!',
      steps: [
        { title: 'Step 1: Adversary picks p', math: 'Assume L = { a^i b^j c^k | i < j < k } is CFL with pumping length p.', why: 'Proof by contradiction.' },
        { title: 'Step 2: Choose w = a^p b^(p+1) c^(p+2)', math: 'w = a^p b^(p+1) c^(p+2) ∈ L (|w| = 3p + 3 ≥ p).', why: 'All counts differ by exactly 1, so pumping any block by ≥ 1 immediately collides two counts!' },
        { title: 'Step 3: Exhaust ALL splits (|vxy| ≤ p)', math: 'Case 1: vxy has no c → pump i=2 (a or b catches up to next!). Case 2: vxy has no a → pump i=0 (b or c shrinks!).', why: 'Because |vxy| ≤ p, vxy cannot touch both a and c across p+1 b’s!' },
        { title: 'Step 4: Conclusion', math: 'Contradiction in every case!', why: 'Hence { a^i b^j c^k | i < j < k } is NOT a CFL.' },
      ],
    };
  }

  return {
    question: q,
    langIdHint: 'anbncn',
    strategy: 'Choose w = a^p b^p c^p! Because |vxy| ≤ p, the window vxy CANNOT reach both a’s and c’s across p b’s!',
    steps: [
      { title: 'Step 1: Adversary chooses p', math: 'Assume L = { aⁿbⁿcⁿ } is CFL with pumping length p.', why: 'Start contradiction proof.' },
      { title: 'Step 2: YOU choose w strategically', math: 'w = a^p b^p c^p  (|w| = 3p ≥ p)', why: 'Putting p b’s between a and c ensures vxy cannot contain both a and c!' },
      { title: 'Step 3: Exhaust ALL splits (|vxy| ≤ p)', math: 'Either vxy has no c’s OR vxy has no a’s.', why: 'Pumping i = 2 increases at most 2 of {a, b, c} while leaving the 3rd unchanged → #a = #b = #c breaks in EVERY case!' },
      { title: 'Step 4: Conclusion', math: 'uv²xy²z ∉ L for EVERY valid split → Contradiction!', why: 'Hence {aⁿbⁿcⁿ} is NOT a CFL.' },
    ],
  };
}