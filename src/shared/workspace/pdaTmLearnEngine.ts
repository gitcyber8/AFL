export interface GraphEdgeInfo {
  from: string;
  to: string;
  label: string;
}

/* =========================== PDA LEARN ENGINE =========================== */

export interface PdaTransitionLike {
  from: string;
  to: string;
  input: string;
  pop: string;
  push: string[];
}

export interface PdaMachineLike {
  id: string;
  name: string;
  states: string[];
  inputAlphabet: string[];
  initial: string;
  accepting: string[];
  acceptanceMode: string;
  note?: string;
  transitions: PdaTransitionLike[];
}

export interface PdaBuildStep {
  title: string;
  phase: 'crack' | 'transition' | 'accepting';
  activeState: string | null;
  activeEdge: GraphEdgeInfo | null;
  visibleEdges: GraphEdgeInfo[];
  showAccepting: boolean;
  ruleSummary: string;
  stackPreview: string;
  stackVisual: string[];
  why: string;
}

export interface PdaLearnPlan<T extends PdaMachineLike = PdaMachineLike> {
  question: string;
  recognized: boolean;
  note?: string;
  strategy: string;
  stateMeanings: Record<string, string>;
  machine: T;
  sampleInput: string;
  acceptedSamples: string[];
  rejectedSamples: string[];
  steps: PdaBuildStep[];
}

export const PDA_EXAMPLE_QUESTIONS = [
  'L = { a^n b^n | n ≥ 1 }',
  'L = { a^n b^(2n) | n ≥ 1 }',
  'L = { w c w^R | w ∈ {a,b}* }',
  'L = { w w^R | w ∈ {a,b}* } (even palindrome)',
  'Equal number of a’s and b’s in any order',
  'Balanced parentheses ()',
];

const RANDOM_PDA_POOL = [
  'L = { a^n b^n | n ≥ 1 }',
  'L = { a^n b^n | n ≥ 0 }',
  'L = { 0^n 1^n | n ≥ 1 }',
  'L = { a^n b^(2n) | n ≥ 1 }',
  'L = { a^(2n) b^n | n ≥ 1 }',
  'L = { w c w^R | w ∈ {a,b}* }',
  'L = { w w^R | w ∈ {a,b}* } (even palindrome)',
  'Palindrome over {a,b} (even & odd)',
  'Equal number of a’s and b’s in any order',
  'Balanced parentheses ()',
  'L = { a^n b^m c^m | n, m ≥ 1 }',
  'L = { a^n b^n c^m | n, m ≥ 1 }',
  'L = { a^n b^m | n > m ≥ 1 }',
  'L = { a^n b^m | 1 ≤ n < m }',
];

export function generateRandomPdaQuestion(current?: string): string {
  const pool = RANDOM_PDA_POOL.filter((q: string) => q !== current);
  return pool[Math.floor(Math.random() * pool.length)] ?? RANDOM_PDA_POOL[0];
}

function detectPdaConventions(template: PdaMachineLike) {
  let eps = 'λ';
  let z0 = 'Z0';
  let pushBottomFirst = false;

  for (const t of template.transitions) {
    if (t.input === '' || t.input === 'λ' || t.input === 'ε') eps = t.input;
    if (t.pop.startsWith('Z') || t.pop === '$') z0 = t.pop;
    if (t.push.length >= 2 && t.push.includes(t.pop)) {
      if (t.push[0] === t.pop && t.push[t.push.length - 1] !== t.pop) pushBottomFirst = true;
    }
  }
  return { eps, z0, pushBottomFirst };
}

function makePdaMachine<T extends PdaMachineLike>(
  template: T,
  id: string,
  name: string,
  states: string[],
  inputAlphabet: string[],
  initial: string,
  accepting: string[],
  rawTransitions: PdaTransitionLike[],
  note?: string,
): T {
  const { eps, z0, pushBottomFirst } = detectPdaConventions(template);
  const mapSym = (s: string) => (s === 'Z0' ? z0 : s);

  const transitions: PdaTransitionLike[] = rawTransitions.map((t: PdaTransitionLike) => {
    const mappedPush = t.push.map(mapSym);
    return {
      from: t.from,
      to: t.to,
      input: t.input === 'λ' ? eps : t.input,
      pop: mapSym(t.pop),
      push: pushBottomFirst ? [...mappedPush].reverse() : mappedPush,
    };
  });

  const stackSyms = new Set<string>([z0]);
  for (const t of transitions) {
    stackSyms.add(t.pop);
    for (const s of t.push) stackSyms.add(s);
  }

  return {
    ...template,
    id,
    name,
    states,
    inputAlphabet,
    initial,
    accepting,
    acceptanceMode: 'final-z0',
    note,
    transitions,
    ...('stackAlphabet' in template ? { stackAlphabet: Array.from(stackSyms) } : {}),
    ...('initialStack' in template ? { initialStack: z0 } : {}),
  } as T;
}

interface AnnotatedPdaRule {
  t: PdaTransitionLike;
  stackPreview: string;
  stackVisual: string[];
  why: string;
}

function buildPdaSteps(
  machine: PdaMachineLike,
  stateMeanings: Record<string, string>,
  annotated: AnnotatedPdaRule[],
  finalWhy: string,
): PdaBuildStep[] {
  const steps: PdaBuildStep[] = [];
  const visibleEdges: GraphEdgeInfo[] = [];

  steps.push({
    title: 'Step 0: Design stack & phases',
    phase: 'crack',
    activeState: machine.initial,
    activeEdge: null,
    visibleEdges: [],
    showAccepting: false,
    ruleSummary: `States: ${machine.states.join(', ')}`,
    stackPreview: 'Stack starts with [Z0]',
    stackVisual: ['Z0'],
    why: Object.entries(stateMeanings).map(([s, m]: [string, string]) => `${s} (${m})`).join(' → '),
  });

  for (const item of annotated) {
    const { t, stackPreview, stackVisual, why } = item;
    const pushStr = t.push.length ? t.push.join('') : 'λ';
    const edge: GraphEdgeInfo = { from: t.from, to: t.to, label: `${t.input},${t.pop}/${pushStr}` };
    visibleEdges.push(edge);
    steps.push({
      title: `From ${t.from} on (${t.input}, ${t.pop}) → ${t.to}`,
      phase: 'transition',
      activeState: t.from,
      activeEdge: edge,
      visibleEdges: [...visibleEdges],
      showAccepting: false,
      ruleSummary: `δ(${t.from}, ${t.input}, ${t.pop}) = (${t.to}, ${pushStr})`,
      stackPreview,
      stackVisual,
      why,
    });
  }

  steps.push({
    title: `Final Step: Accept at {${machine.accepting.join(', ')}} with Z0`,
    phase: 'accepting',
    activeState: machine.accepting[0] ?? null,
    activeEdge: null,
    visibleEdges: [...visibleEdges],
    showAccepting: true,
    ruleSummary: `Accepting: ${machine.accepting.join(', ')} (with stack = Z0)`,
    stackPreview: 'Stack back to [Z0] at end of input',
    stackVisual: ['Z0'],
    why: finalWhy,
  });

  return steps;
}

export function parsePdaQuestion<T extends PdaMachineLike>(
  question: string,
  template: T,
): PdaLearnPlan<T> {
  const q = question.trim();
  const lower = q.toLowerCase();
  const use01 = /0\^|0\s*and\s*1|0,1/.test(lower);
  const A = use01 ? '0' : 'a';
  const B = use01 ? '1' : 'b';

  if (/b\^\(?2n\)?|1\^\(?2n\)?/.test(lower)) {
    const stateMeanings = { q0: `Push TWO '${A}'s per '${A}'`, q1: `Pop ONE '${A}' per '${B}'`, qf: 'Accept at Z0' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q0', input: A, pop: 'Z0', push: [A, A, 'Z0'] }, stackPreview: `Push ${A}${A} on Z0`, stackVisual: [A, A, 'Z0'], why: `Each '${A}' matches TWO '${B}'s later, so push TWO '${A}'s.` },
      { t: { from: 'q0', to: 'q0', input: A, pop: A, push: [A, A, A] }, stackPreview: `Net +2 '${A}'s`, stackVisual: [A, A, A, A, 'Z0'], why: `Keep top '${A}' and push two more.` },
      { t: { from: 'q0', to: 'q1', input: B, pop: A, push: [] }, stackPreview: `Pop 1 '${A}'`, stackVisual: [A, A, A, 'Z0'], why: `On first '${B}', pop '${A}' and switch to q1.` },
      { t: { from: 'q1', to: 'q1', input: B, pop: A, push: [] }, stackPreview: `Pop 1 '${A}' per '${B}'`, stackVisual: [A, 'Z0'], why: `2n '${B}'s clear all 2n pushed '${A}'s.` },
      { t: { from: 'q1', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: `Keep [Z0]`, stackVisual: ['Z0'], why: `Input ended & Z0 exposed → Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-anb2n', `${A}^n ${B}^(2n)`, ['q0', 'q1', 'qf'], [A, B], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `Multiply on push: push TWO '${A}'s for every '${A}' read, then pop ONE '${A}' for every '${B}'.`,
      stateMeanings, machine, sampleInput: `${A}${B}${B}`,
      acceptedSamples: [`${A}${B}${B}`, `${A}${A}${B}${B}${B}${B}`], rejectedSamples: [`${A}${B}`, `${A}${A}${B}${B}`],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `qf accepts when 2n '${B}'s popped all 2n '${A}'s.`),
    };
  }

  if (/a\^\(?2n\)?|0\^\(?2n\)?/.test(lower)) {
    const stateMeanings = { q0: `Even '${A}'s`, q1: `Odd '${A}' (wait)`, q2: `Pop 1 '${A}' per '${B}'`, qf: 'Accept' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q1', input: A, pop: 'Z0', push: ['Z0'] }, stackPreview: `No push yet`, stackVisual: ['Z0'], why: `1st '${A}' of pair → wait in q1.` },
      { t: { from: 'q1', to: 'q0', input: A, pop: 'Z0', push: [A, 'Z0'] }, stackPreview: `Push 1 '${A}'`, stackVisual: [A, 'Z0'], why: `2nd '${A}' completes pair → push 1 '${A}' and return to q0.` },
      { t: { from: 'q0', to: 'q1', input: A, pop: A, push: [A] }, stackPreview: `No push yet`, stackVisual: [A, 'Z0'], why: `Odd '${A}' → move to q1.` },
      { t: { from: 'q1', to: 'q0', input: A, pop: A, push: [A, A] }, stackPreview: `Push 1 '${A}'`, stackVisual: [A, A, 'Z0'], why: `Pair complete → push 1 '${A}'.` },
      { t: { from: 'q0', to: 'q2', input: B, pop: A, push: [] }, stackPreview: `Pop 1 '${A}'`, stackVisual: [A, 'Z0'], why: `Only allow '${B}' from q0 (even '${A}'s!).` },
      { t: { from: 'q2', to: 'q2', input: B, pop: A, push: [] }, stackPreview: `Pop 1 '${A}'`, stackVisual: ['Z0'], why: `Pop one '${A}' per '${B}'.` },
      { t: { from: 'q2', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: `Keep [Z0]`, stackVisual: ['Z0'], why: `All pairs matched → Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-a2nbn', `${A}^(2n) ${B}^n`, ['q0', 'q1', 'q2', 'qf'], [A, B], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `Count '${A}'s in pairs (q0 ↔ q1), pushing 1 '${A}' per 2 '${A}'s; allow '${B}' only from q0.`,
      stateMeanings, machine, sampleInput: `${A}${A}${B}`,
      acceptedSamples: [`${A}${A}${B}`, `${A}${A}${A}${A}${B}${B}`], rejectedSamples: [`${A}${B}`, `${A}${A}${A}${B}`],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `qf accepts at Z0.`),
    };
  }

  if (/wcw|w\s*c\s*w/.test(lower)) {
    const stateMeanings = { q0: 'Push w before c', q1: 'Pop & match w^R after c', qf: 'Accept' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q0', input: 'a', pop: 'Z0', push: ['a', 'Z0'] }, stackPreview: 'Push a on Z0', stackVisual: ['a', 'Z0'], why: `Push 'a' before c.` },
      { t: { from: 'q0', to: 'q0', input: 'b', pop: 'Z0', push: ['b', 'Z0'] }, stackPreview: 'Push b on Z0', stackVisual: ['b', 'Z0'], why: `Push 'b' before c.` },
      { t: { from: 'q0', to: 'q0', input: 'a', pop: 'a', push: ['a', 'a'] }, stackPreview: 'Push a', stackVisual: ['a', 'a', 'Z0'], why: `Push 'a' onto stack.` },
      { t: { from: 'q0', to: 'q0', input: 'a', pop: 'b', push: ['a', 'b'] }, stackPreview: 'Push a', stackVisual: ['a', 'b', 'Z0'], why: `Push 'a' above 'b'.` },
      { t: { from: 'q0', to: 'q0', input: 'b', pop: 'a', push: ['b', 'a'] }, stackPreview: 'Push b', stackVisual: ['b', 'a', 'Z0'], why: `Push 'b' above 'a'.` },
      { t: { from: 'q0', to: 'q0', input: 'b', pop: 'b', push: ['b', 'b'] }, stackPreview: 'Push b', stackVisual: ['b', 'b', 'Z0'], why: `Push 'b' onto stack.` },
      { t: { from: 'q0', to: 'q1', input: 'c', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Center c', stackVisual: ['Z0'], why: `Switch to q1 on center 'c'.` },
      { t: { from: 'q0', to: 'q1', input: 'c', pop: 'a', push: ['a'] }, stackPreview: 'Center c', stackVisual: ['a', 'b', 'Z0'], why: `Switch to q1 keeping top 'a'.` },
      { t: { from: 'q0', to: 'q1', input: 'c', pop: 'b', push: ['b'] }, stackPreview: 'Center c', stackVisual: ['b', 'a', 'Z0'], why: `Switch to q1 keeping top 'b'.` },
      { t: { from: 'q1', to: 'q1', input: 'a', pop: 'a', push: [] }, stackPreview: 'Pop a', stackVisual: ['b', 'Z0'], why: `Match 'a' against LIFO top.` },
      { t: { from: 'q1', to: 'q1', input: 'b', pop: 'b', push: [] }, stackPreview: 'Pop b', stackVisual: ['Z0'], why: `Match 'b' against LIFO top.` },
      { t: { from: 'q1', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Back to Z0', stackVisual: ['Z0'], why: `All matched → Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-wcwr', 'w c w^R', ['q0', 'q1', 'qf'], ['a', 'b', 'c'], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `LIFO naturally reverses w! Push before 'c', switch state on 'c', pop after 'c'.`,
      stateMeanings, machine, sampleInput: 'abcba',
      acceptedSamples: ['c', 'aca', 'abcba'], rejectedSamples: ['abca', 'abba'],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `qf confirms w^R matched w.`),
    };
  }

  if (/ww\^?r|palindrome/.test(lower)) {
    const isEvenOnly = /ww\^?r|even/.test(lower) && !/odd/.test(lower);
    const stateMeanings = { q0: 'Push 1st half', q1: 'Guess middle & pop reverse', qf: 'Accept' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q0', input: A, pop: 'Z0', push: [A, 'Z0'] }, stackPreview: `Push ${A}`, stackVisual: [A, 'Z0'], why: `Push '${A}'.` },
      { t: { from: 'q0', to: 'q0', input: B, pop: 'Z0', push: [B, 'Z0'] }, stackPreview: `Push ${B}`, stackVisual: [B, 'Z0'], why: `Push '${B}'.` },
      { t: { from: 'q0', to: 'q0', input: A, pop: A, push: [A, A] }, stackPreview: `Push ${A}`, stackVisual: [A, A, 'Z0'], why: `Push '${A}'.` },
      { t: { from: 'q0', to: 'q0', input: A, pop: B, push: [A, B] }, stackPreview: `Push ${A}`, stackVisual: [A, B, 'Z0'], why: `Push '${A}'.` },
      { t: { from: 'q0', to: 'q0', input: B, pop: A, push: [B, A] }, stackPreview: `Push ${B}`, stackVisual: [B, A, 'Z0'], why: `Push '${B}'.` },
      { t: { from: 'q0', to: 'q0', input: B, pop: B, push: [B, B] }, stackPreview: `Push ${B}`, stackVisual: [B, B, 'Z0'], why: `Push '${B}'.` },
      { t: { from: 'q0', to: 'q1', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'λ-jump', stackVisual: ['Z0'], why: `Non-deterministic midpoint guess (even).` },
      { t: { from: 'q0', to: 'q1', input: 'λ', pop: A, push: [A] }, stackPreview: 'λ-jump', stackVisual: [A, 'Z0'], why: `Guess midpoint keeping '${A}'.` },
      { t: { from: 'q0', to: 'q1', input: 'λ', pop: B, push: [B] }, stackPreview: 'λ-jump', stackVisual: [B, 'Z0'], why: `Guess midpoint keeping '${B}'.` },
      ...(!isEvenOnly ? [
        { t: { from: 'q0', to: 'q1', input: A, pop: 'Z0', push: ['Z0'] }, stackPreview: `Skip odd '${A}'`, stackVisual: ['Z0'], why: `Skip single middle '${A}'.` },
        { t: { from: 'q0', to: 'q1', input: B, pop: 'Z0', push: ['Z0'] }, stackPreview: `Skip odd '${B}'`, stackVisual: ['Z0'], why: `Skip single middle '${B}'.` },
        { t: { from: 'q0', to: 'q1', input: A, pop: A, push: [A] }, stackPreview: `Skip odd '${A}'`, stackVisual: [A, 'Z0'], why: `Skip middle '${A}'.` },
        { t: { from: 'q0', to: 'q1', input: A, pop: B, push: [B] }, stackPreview: `Skip odd '${A}'`, stackVisual: [B, 'Z0'], why: `Skip middle '${A}'.` },
        { t: { from: 'q0', to: 'q1', input: B, pop: A, push: [A] }, stackPreview: `Skip odd '${B}'`, stackVisual: [A, 'Z0'], why: `Skip middle '${B}'.` },
        { t: { from: 'q0', to: 'q1', input: B, pop: B, push: [B] }, stackPreview: `Skip odd '${B}'`, stackVisual: [B, 'Z0'], why: `Skip middle '${B}'.` },
      ] : []),
      { t: { from: 'q1', to: 'q1', input: A, pop: A, push: [] }, stackPreview: `Pop ${A}`, stackVisual: ['Z0'], why: `Match '${A}'.` },
      { t: { from: 'q1', to: 'q1', input: B, pop: B, push: [] }, stackPreview: `Pop ${B}`, stackVisual: ['Z0'], why: `Match '${B}'.` },
      { t: { from: 'q1', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Back to Z0', stackVisual: ['Z0'], why: `Accept!` },
    ];
    const machine = makePdaMachine(template, isEvenOnly ? 'learn-pda-wwr' : 'learn-pda-pal', isEvenOnly ? 'w w^R' : 'Palindrome', ['q0', 'q1', 'qf'], [A, B], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: isEvenOnly ? `NPDA guesses midpoint via λ-move q0 → q1.` : `NPDA guesses even midpoint (λ) or skips odd middle symbol.`,
      stateMeanings, machine, sampleInput: isEvenOnly ? `${A}${B}${B}${A}` : `${A}${B}${A}`,
      acceptedSamples: isEvenOnly ? ['λ', `${A}${A}`, `${A}${B}${B}${A}`] : ['λ', A, `${A}${B}${A}`, `${A}${B}${B}${A}`],
      rejectedSamples: [`${A}${B}`, `${A}${A}${B}`],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `Any matching midpoint branch accepts at qf.`),
    };
  }

  if (/equal|n_a\s*=\s*n_b|same number/.test(lower)) {
    const stateMeanings = { q0: `Store surplus (${A} or ${B})`, qf: 'Balanced (Z0)' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q0', input: A, pop: 'Z0', push: [A, 'Z0'] }, stackPreview: `+1 ${A}`, stackVisual: [A, 'Z0'], why: `${A} in lead → push.` },
      { t: { from: 'q0', to: 'q0', input: A, pop: A, push: [A, A] }, stackPreview: `+1 ${A}`, stackVisual: [A, A, 'Z0'], why: `Push ${A}.` },
      { t: { from: 'q0', to: 'q0', input: A, pop: B, push: [] }, stackPreview: `Cancel ${B}`, stackVisual: ['Z0'], why: `${A} cancels surplus ${B}.` },
      { t: { from: 'q0', to: 'q0', input: B, pop: 'Z0', push: [B, 'Z0'] }, stackPreview: `+1 ${B}`, stackVisual: [B, 'Z0'], why: `${B} in lead → push.` },
      { t: { from: 'q0', to: 'q0', input: B, pop: B, push: [B, B] }, stackPreview: `+1 ${B}`, stackVisual: [B, B, 'Z0'], why: `Push ${B}.` },
      { t: { from: 'q0', to: 'q0', input: B, pop: A, push: [] }, stackPreview: `Cancel ${A}`, stackVisual: ['Z0'], why: `${B} cancels surplus ${A}.` },
      { t: { from: 'q0', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Balanced [Z0]', stackVisual: ['Z0'], why: `Zero surplus → Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-equal-ab', `Equal ${A} & ${B}`, ['q0', 'qf'], [A, B], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `Store unmatched surplus on stack: push same symbol, POP opposite symbol.`,
      stateMeanings, machine, sampleInput: `${A}${B}${B}${A}`,
      acceptedSamples: ['λ', `${A}${B}`, `${B}${A}`, `${A}${B}${B}${A}`], rejectedSamples: [A, B, `${A}${A}${B}`],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `Returning to Z0 means #${A} = #${B}.`),
    };
  }

  if (/parenthes|bracket|\(\)/.test(lower)) {
    const stateMeanings = { q0: "Push '(', pop on ')'", qf: 'All closed' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q0', input: '(', pop: 'Z0', push: ['(', 'Z0'] }, stackPreview: 'Push (', stackVisual: ['(', 'Z0'], why: `Open '(' → push.` },
      { t: { from: 'q0', to: 'q0', input: '(', pop: '(', push: ['(', '('] }, stackPreview: 'Push (', stackVisual: ['(', '(', 'Z0'], why: `Nested '(' → push.` },
      { t: { from: 'q0', to: 'q0', input: ')', pop: '(', push: [] }, stackPreview: 'Pop (', stackVisual: ['(', 'Z0'], why: `Close ')' matches '('; no rule on Z0 rejects ')('!` },
      { t: { from: 'q0', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Back to Z0', stackVisual: ['Z0'], why: `All closed → Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-parens', 'Balanced ()', ['q0', 'qf'], ['(', ')'], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `Push '(' and pop on ')'; forbid ')' when stack top is Z0.`,
      stateMeanings, machine, sampleInput: '(())()',
      acceptedSamples: ['λ', '()', '(())', '()()'], rejectedSamples: ['(', ')', ')(', '(()'],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `qf accepts when stack = Z0.`),
    };
  }

  if (/b\^m\s*c\^m|a\^n\s*b\^m\s*c\^m/.test(lower)) {
    const stateMeanings = { q0: '1+ a', q1: "Skip a's", q2: 'Push b', q3: 'Pop on c', qf: 'Accept' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q1', input: 'a', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Skip a', stackVisual: ['Z0'], why: `Read ≥1 a.` },
      { t: { from: 'q1', to: 'q1', input: 'a', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Skip a', stackVisual: ['Z0'], why: `Skip extra a's.` },
      { t: { from: 'q1', to: 'q2', input: 'b', pop: 'Z0', push: ['b', 'Z0'] }, stackPreview: 'Push b', stackVisual: ['b', 'Z0'], why: `Push first b.` },
      { t: { from: 'q2', to: 'q2', input: 'b', pop: 'b', push: ['b', 'b'] }, stackPreview: 'Push b', stackVisual: ['b', 'b', 'Z0'], why: `Push every b.` },
      { t: { from: 'q2', to: 'q3', input: 'c', pop: 'b', push: [] }, stackPreview: 'Pop b', stackVisual: ['b', 'Z0'], why: `First c pops b and enters q3.` },
      { t: { from: 'q3', to: 'q3', input: 'c', pop: 'b', push: [] }, stackPreview: 'Pop b', stackVisual: ['Z0'], why: `Each c pops one b.` },
      { t: { from: 'q3', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Back to Z0', stackVisual: ['Z0'], why: `#b = #c → Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-anbmcm', 'a^n b^m c^m', ['q0', 'q1', 'q2', 'q3', 'qf'], ['a', 'b', 'c'], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `Ignore independent 'a's, then push 'b's and pop on 'c's.`,
      stateMeanings, machine, sampleInput: 'abbc',
      acceptedSamples: ['abc', 'aabbc', 'abbc'], rejectedSamples: ['bc', 'abcc', 'aabbcc'],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `qf confirms count(b) == count(c).`),
    };
  }

  if (/a\^n\s*b\^n\s*c\^m/.test(lower)) {
    const stateMeanings = { q0: 'Push a', q1: 'Pop a per b', q2: 'Read ≥1 c', qf: 'Accept' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q0', input: 'a', pop: 'Z0', push: ['a', 'Z0'] }, stackPreview: 'Push a', stackVisual: ['a', 'Z0'], why: `Push first a.` },
      { t: { from: 'q0', to: 'q0', input: 'a', pop: 'a', push: ['a', 'a'] }, stackPreview: 'Push a', stackVisual: ['a', 'a', 'Z0'], why: `Push more a.` },
      { t: { from: 'q0', to: 'q1', input: 'b', pop: 'a', push: [] }, stackPreview: 'Pop a', stackVisual: ['a', 'Z0'], why: `First b switches to q1.` },
      { t: { from: 'q1', to: 'q1', input: 'b', pop: 'a', push: [] }, stackPreview: 'Pop a', stackVisual: ['Z0'], why: `Pop a per b.` },
      { t: { from: 'q1', to: 'q2', input: 'c', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Verify Z0 & c', stackVisual: ['Z0'], why: `Only enter q2 once Z0 returns (#a = #b).` },
      { t: { from: 'q2', to: 'q2', input: 'c', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Skip c', stackVisual: ['Z0'], why: `Consume extra c's.` },
      { t: { from: 'q2', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Keep Z0', stackVisual: ['Z0'], why: `Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-anbncm', 'a^n b^n c^m', ['q0', 'q1', 'q2', 'qf'], ['a', 'b', 'c'], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `Match a with b first; require Z0 before reading c's.`,
      stateMeanings, machine, sampleInput: 'aabbc',
      acceptedSamples: ['abc', 'aabbcc', 'aabbc'], rejectedSamples: ['ab', 'aabcc', 'abbc'],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `qf confirms #a = #b and ≥1 c.`),
    };
  }

  if (/n\s*>\s*m|more\s+a.*than\s+b/.test(lower)) {
    const stateMeanings = { q0: `Push ${A}`, q1: `Pop ${A} per ${B}`, q2: `Drain ≥1 leftover ${A}`, qf: 'Accept (n > m)' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q0', input: A, pop: 'Z0', push: [A, 'Z0'] }, stackPreview: `Push ${A}`, stackVisual: [A, 'Z0'], why: `Push ${A}.` },
      { t: { from: 'q0', to: 'q0', input: A, pop: A, push: [A, A] }, stackPreview: `Push ${A}`, stackVisual: [A, A, 'Z0'], why: `Push ${A}.` },
      { t: { from: 'q0', to: 'q1', input: B, pop: A, push: [] }, stackPreview: `Pop ${A}`, stackVisual: [A, 'Z0'], why: `Cancel ${A} on ${B}.` },
      { t: { from: 'q1', to: 'q1', input: B, pop: A, push: [] }, stackPreview: `Pop ${A}`, stackVisual: [A, 'Z0'], why: `Cancel ${A} on ${B}.` },
      { t: { from: 'q0', to: 'q2', input: 'λ', pop: A, push: [] }, stackPreview: `Leftover ${A}`, stackVisual: ['Z0'], why: `m=0 with ≥1 ${A} left.` },
      { t: { from: 'q1', to: 'q2', input: 'λ', pop: A, push: [] }, stackPreview: `Confirm ≥1 ${A} left`, stackVisual: ['Z0'], why: `Only reach q2 if ≥1 ${A} remains!` },
      { t: { from: 'q2', to: 'q2', input: 'λ', pop: A, push: [] }, stackPreview: `Drain ${A}`, stackVisual: ['Z0'], why: `Drain to Z0.` },
      { t: { from: 'q2', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Z0', stackVisual: ['Z0'], why: `Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-ngtm', `${A}^n ${B}^m (n > m)`, ['q0', 'q1', 'q2', 'qf'], [A, B], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `Require at least one uncancelled '${A}' via λ → q2, then drain to Z0.`,
      stateMeanings, machine, sampleInput: `${A}${A}${B}`,
      acceptedSamples: [A, `${A}${A}${B}`], rejectedSamples: ['λ', `${A}${B}`, `${A}${B}${B}`],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `qf confirms n > m.`),
    };
  }

  if (/n\s*<\s*m|m\s*<\s*n|less\s+a|more\s+b/.test(lower)) {
    const stateMeanings = { q0: `Push ${A}`, q1: `Pop ${A}`, q2: `Extra ${B} after Z0`, qf: 'Accept' };
    const annotated: AnnotatedPdaRule[] = [
      { t: { from: 'q0', to: 'q0', input: A, pop: 'Z0', push: [A, 'Z0'] }, stackPreview: `Push ${A}`, stackVisual: [A, 'Z0'], why: `Push ${A}.` },
      { t: { from: 'q0', to: 'q0', input: A, pop: A, push: [A, A] }, stackPreview: `Push ${A}`, stackVisual: [A, A, 'Z0'], why: `Push ${A}.` },
      { t: { from: 'q0', to: 'q1', input: B, pop: A, push: [] }, stackPreview: `Pop ${A}`, stackVisual: [A, 'Z0'], why: `Cancel ${A}.` },
      { t: { from: 'q1', to: 'q1', input: B, pop: A, push: [] }, stackPreview: `Pop ${A}`, stackVisual: ['Z0'], why: `Cancel ${A}.` },
      { t: { from: 'q0', to: 'q2', input: B, pop: 'Z0', push: ['Z0'] }, stackPreview: `Extra ${B}`, stackVisual: ['Z0'], why: `0 ${A}'s and ≥1 ${B} → q2.` },
      { t: { from: 'q1', to: 'q2', input: B, pop: 'Z0', push: ['Z0'] }, stackPreview: `Extra ${B}`, stackVisual: ['Z0'], why: `Extra ${B} after Z0 → q2.` },
      { t: { from: 'q2', to: 'q2', input: B, pop: 'Z0', push: ['Z0'] }, stackPreview: `More ${B}`, stackVisual: ['Z0'], why: `Consume extra ${B}'s.` },
      { t: { from: 'q2', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Z0', stackVisual: ['Z0'], why: `Accept!` },
    ];
    const machine = makePdaMachine(template, 'learn-pda-nltm', `${A}^n ${B}^m (n < m)`, ['q0', 'q1', 'q2', 'qf'], [A, B], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
    return {
      question: q, recognized: true,
      strategy: `After Z0 is exposed, require ≥1 extra '${B}' to reach q2.`,
      stateMeanings, machine, sampleInput: `${A}${B}${B}`,
      acceptedSamples: [B, `${A}${B}${B}`], rejectedSamples: ['λ', `${A}${B}`, `${A}${A}${B}`],
      steps: buildPdaSteps(machine, stateMeanings, annotated, `qf confirms fewer ${A}'s than ${B}'s.`),
    };
  }

  const allowZero = /n\s*[≥>=]+\s*0|0\s*or\s*more/.test(lower);
  const recognized = /a\^n\s*b\^n|0\^n\s*1\^n/.test(lower);
  const notCflWarning = /a\^n\s*b\^n\s*c\^n|0\^n\s*1\^n\s*2\^n/.test(lower);
  const stateMeanings = { q0: `Push '${A}'s`, q1: `Pop '${A}' per '${B}'`, qf: 'Accept at Z0' };
  const annotated: AnnotatedPdaRule[] = [
    { t: { from: 'q0', to: 'q0', input: A, pop: 'Z0', push: [A, 'Z0'] }, stackPreview: `Push ${A} on Z0`, stackVisual: [A, 'Z0'], why: `First '${A}' pushes onto Z0.` },
    { t: { from: 'q0', to: 'q0', input: A, pop: A, push: [A, A] }, stackPreview: `Push ${A}`, stackVisual: [A, A, 'Z0'], why: `Each '${A}' pushes onto stack.` },
    { t: { from: 'q0', to: 'q1', input: B, pop: A, push: [] }, stackPreview: `Pop ${A}`, stackVisual: [A, 'Z0'], why: `First '${B}' pops '${A}' and switches to q1.` },
    { t: { from: 'q1', to: 'q1', input: B, pop: A, push: [] }, stackPreview: `Pop ${A}`, stackVisual: ['Z0'], why: `Each '${B}' pops one '${A}'.` },
    ...(allowZero ? [{ t: { from: 'q0', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'n=0 [Z0]', stackVisual: ['Z0'], why: `n ≥ 0 allows empty string.` }] : []),
    { t: { from: 'q1', to: 'qf', input: 'λ', pop: 'Z0', push: ['Z0'] }, stackPreview: 'Back to Z0', stackVisual: ['Z0'], why: `Input ended with stack = Z0 → Accept!` },
  ];
  const machine = makePdaMachine(template, 'learn-pda-anbn', `${A}^n ${B}^n`, ['q0', 'q1', 'qf'], [A, B], 'q0', ['qf'], annotated.map((x: AnnotatedPdaRule) => x.t));
  return {
    question: q, recognized,
    note: notCflWarning ? '{a^n b^n c^n} is NOT a CFL (use Turing Machine for it!). Showing {a^n b^n} below.' : recognized ? undefined : 'Showing "a^n b^n" as guide.',
    strategy: `Push '${A}'s in q0, switch to q1 on '${B}' and pop one '${A}' per '${B}', accept at Z0.`,
    stateMeanings, machine, sampleInput: `${A}${A}${B}${B}`,
    acceptedSamples: allowZero ? ['λ', `${A}${B}`, `${A}${A}${B}${B}`] : [`${A}${B}`, `${A}${A}${B}${B}`],
    rejectedSamples: ['λ', A, B, `${A}${A}${B}`],
    steps: buildPdaSteps(machine, stateMeanings, annotated, `qf accepts at Z0.`),
  };
}

/* ==================== TM LEARN ENGINE (MATCHES PDF FORMAT) ==================== */

export interface TmTransitionLike {
  state: string;
  read: string;
  write: string;
  move: string;
  nextState: string;
}

export interface TmMachineLike {
  id: string;
  name: string;
  states: string[];
  inputAlphabet: string[];
  initial: string;
  blank: string;
  accepting: string[];
  note?: string;
  transitions: TmTransitionLike[];
}

export interface TmBuildStep {
  title: string;
  stepTag: string;
  phase: 'crack' | 'transition' | 'accepting';
  activeState: string | null;
  activeEdge: GraphEdgeInfo | null;
  visibleEdges: GraphEdgeInfo[];
  showAccepting: boolean;
  ruleSummary: string;
  tapeAction: string;
  beforeTape: string[];
  beforeHead: number;
  beforeState: string;
  afterTape: string[];
  afterHead: number;
  afterState: string;
  why: string;
}

export interface TmLearnPlan<T extends TmMachineLike = TmMachineLike> {
  question: string;
  recognized: boolean;
  note?: string;
  strategy: string;
  stateMeanings: Record<string, string>;
  machine: T;
  sampleInput: string;
  acceptedSamples: string[];
  rejectedSamples: string[];
  steps: TmBuildStep[];
}

export const TM_EXAMPLE_QUESTIONS = [
  'L = { a^n b^n | n ≥ 1 } (PDF Ex-1)',
  'L = { a^n b^n c^m | n, m ≥ 0 } (PDF Ex-2)',
  'L = { a^n b^n c^n | n ≥ 1 } (PDF Ex-3)',
  'L = { w w^R | w ∈ {a,b}* } (PDF Ex-4)',
  'L = { w c w | w ∈ {a,b}* } (PDF Ex-5)',
  'Palindrome over {a,b} (Practice Q2)',
];

const RANDOM_TM_POOL = [
  'L = { a^n b^n | n ≥ 1 } (PDF Ex-1)',
  'L = { a^n b^n c^m | n, m ≥ 0 } (PDF Ex-2)',
  'L = { a^n b^n c^n | n ≥ 1 } (PDF Ex-3)',
  'L = { w w^R | w ∈ {a,b}* } (PDF Ex-4)',
  'L = { w w^R | w ∈ {0,1}* } (Practice Q1)',
  'L = { w c w | w ∈ {a,b}* } (PDF Ex-5)',
  'Palindrome over {a,b} (Practice Q2)',
  'L = { a^n b^n c c | n ≥ 1 } (Practice Q3)',
  'L = { a^m b^n | m < n } (Practice Q4)',
  'L = { a^n b a^n | n ≥ 1 } (Practice Q5)',
  'Binary increment (w + 1)',
  "2's complement of binary string",
];

export function generateRandomTmQuestion(current?: string): string {
  const pool = RANDOM_TM_POOL.filter((q: string) => q !== current);
  return pool[Math.floor(Math.random() * pool.length)] ?? RANDOM_TM_POOL[0];
}

function makeTmMachine<T extends TmMachineLike>(
  template: T,
  id: string,
  name: string,
  states: string[],
  inputAlphabet: string[],
  initial: string,
  accepting: string[],
  transitions: TmTransitionLike[],
  note?: string,
): T {
  const blank = template.blank;
  const gamma = new Set<string>([...inputAlphabet, blank]);
  for (const t of transitions) {
    gamma.add(t.read);
    gamma.add(t.write);
  }
  return {
    ...template,
    id,
    name,
    states,
    inputAlphabet,
    initial,
    blank,
    accepting,
    note,
    transitions,
    ...('tapeAlphabet' in template ? { tapeAlphabet: Array.from(gamma) } : {}),
  } as T;
}

interface RuleMeta {
  tag: string;
  why: string;
}

function ruleKey(t: TmTransitionLike): string {
  return `${t.state}|${t.read}`;
}

/**
 * Simulates the TM on a concrete sample string (like Time 1 -> Time 2 in the PDF)
 * and grows the transition diagram step-by-step as each rule is encountered!
 */
function buildPdfTraceSteps(
  machine: TmMachineLike,
  sampleInput: string,
  stateMeanings: Record<string, string>,
  ruleDocs: Record<string, RuleMeta>,
  finalWhy: string,
): TmBuildStep[] {
  const B = machine.blank;
  const clean = sampleInput === 'λ' ? '' : sampleInput;
  const tape = [B, ...(clean ? clean.split('') : [B]), B];
  let head = 1;
  let state = machine.initial;

  const steps: TmBuildStep[] = [];
  const visibleEdges: GraphEdgeInfo[] = [];
  const discoveredKeys = new Set<string>();

  steps.push({
    title: `Approach: Plan tape markers & states (Input: "${sampleInput || 'λ'}")`,
    stepTag: 'Approach',
    phase: 'crack',
    activeState: machine.initial,
    activeEdge: null,
    visibleEdges: [],
    showAccepting: false,
    ruleSummary: `7-tuple M = ({${machine.states.join(',')}}, {${machine.inputAlphabet.join(',')}}, Γ, δ, ${machine.initial}, ${B}, {${machine.accepting.join(',')}})`,
    tapeAction: `R/W Header starts at leftmost input cell in ${machine.initial}`,
    beforeTape: [...tape],
    beforeHead: head,
    beforeState: state,
    afterTape: [...tape],
    afterHead: head,
    afterState: state,
    why: Object.entries(stateMeanings).map(([s, m]: [string, string]) => `${s}: ${m}`).join(' | '),
  });

  for (let time = 1; time <= 36; time++) {
    if (machine.accepting.includes(state)) break;
    const readSym = tape[head] ?? B;
    const rule = machine.transitions.find(
      (t: TmTransitionLike) => t.state === state && t.read === readSym,
    );
    if (!rule) break;

    const beforeTape = [...tape];
    const beforeHead = head;
    const beforeState = state;

    tape[head] = rule.write;
    if (rule.move === 'R') {
      head++;
      if (head >= tape.length) tape.push(B);
    } else if (rule.move === 'L') {
      head--;
      if (head < 0) {
        tape.unshift(B);
        head = 0;
      }
    }
    state = rule.nextState;

    const edge: GraphEdgeInfo = {
      from: rule.state,
      to: rule.nextState,
      label: `${rule.read}, ${rule.write}, ${rule.move}`,
    };
    const key = ruleKey(rule);
    const isNew = !discoveredKeys.has(key);
    if (isNew) {
      discoveredKeys.add(key);
      visibleEdges.push(edge);
    }

    const doc = ruleDocs[key];
    const tag = doc?.tag ?? (isNew ? `Rule` : `Repeat`);
    const isFinalHit = machine.accepting.includes(state);

    steps.push({
      title: `Time ${time} → ${time + 1} (${isNew ? `Discover ${tag}` : `Repeat ${tag}`}): δ(${rule.state}, ${rule.read}) = (${rule.nextState}, ${rule.write}, ${rule.move})`,
      stepTag: isFinalHit ? 'FINAL ANSWER' : isNew ? tag : `Repeated ${tag}`,
      phase: isFinalHit ? 'accepting' : 'transition',
      activeState: beforeState,
      activeEdge: edge,
      visibleEdges: [...visibleEdges],
      showAccepting: isFinalHit,
      ruleSummary: `${rule.state} --(${edge.label})→ ${rule.nextState}`,
      tapeAction: `Read '${rule.read}', write '${rule.write}', move ${rule.move === 'R' ? 'Right →' : '← Left'}`,
      beforeTape,
      beforeHead,
      beforeState,
      afterTape: [...tape],
      afterHead: head,
      afterState: state,
      why: doc?.why ?? `Replace '${rule.read}' with '${rule.write}' and move ${rule.move} to ${rule.nextState}.`,
    });
  }

  // Ensure any unvisited edge-case transitions (e.g. n=0 shortcuts) appear on the final diagram
  for (const t of machine.transitions) {
    const key = ruleKey(t);
    if (!discoveredKeys.has(key)) {
      discoveredKeys.add(key);
      visibleEdges.push({ from: t.state, to: t.nextState, label: `${t.read}, ${t.write}, ${t.move}` });
    }
  }

  const last = steps[steps.length - 1];
  steps.push({
    title: `FINAL ANSWER: Halts in final state {${machine.accepting.join(', ')}} (no outgoing transitions)`,
    stepTag: 'FINAL ANSWER',
    phase: 'accepting',
    activeState: machine.accepting[0] ?? null,
    activeEdge: null,
    visibleEdges: [...visibleEdges],
    showAccepting: true,
    ruleSummary: `Complete TM (${visibleEdges.length} transitions) — Accepted "${sampleInput || 'λ'}"!`,
    tapeAction: `Halted in accepting state ${machine.accepting.join(', ')}`,
    beforeTape: last.afterTape,
    beforeHead: last.afterHead,
    beforeState: last.afterState,
    afterTape: last.afterTape,
    afterHead: last.afterHead,
    afterState: last.afterState,
    why: finalWhy,
  });

  return steps;
}

export function parseTmQuestion<T extends TmMachineLike>(
  question: string,
  template: T,
): TmLearnPlan<T> {
  const q = question.trim();
  const lower = q.toLowerCase();
  const B = template.blank;

  // PDF Ex-2: a^n b^n c^m : n, m >= 0
  if (/a\^n\s*b\^n\s*c\^m|n,\s*m\s*[≥>=]+\s*0/.test(lower)) {
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: 'a', write: 'X', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'a', write: 'a', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'Y', write: 'Y', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'b', write: 'Y', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'a', write: 'a', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'Y', write: 'Y', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
      { state: 'q0', read: 'Y', write: 'Y', move: 'R', nextState: 'q3' },
      { state: 'q3', read: 'Y', write: 'Y', move: 'R', nextState: 'q3' },
      { state: 'q3', read: 'c', write: 'c', move: 'R', nextState: 'q4' },
      { state: 'q4', read: 'c', write: 'c', move: 'R', nextState: 'q4' },
      { state: 'q4', read: B, write: B, move: 'R', nextState: 'q5' },
      { state: 'q3', read: B, write: B, move: 'R', nextState: 'q5' },
      { state: 'q0', read: 'c', write: 'c', move: 'R', nextState: 'q4' },
      { state: 'q0', read: B, write: B, move: 'R', nextState: 'q5' },
    ];
    const docs: Record<string, RuleMeta> = {
      'q0|a': { tag: 'Step-1', why: `Whenever (a) comes, replace (a) as (X) and move right.` },
      'q1|a': { tag: 'Step-2', why: `Leave any (a's) as (a) and move right looking for (b).` },
      'q1|Y': { tag: 'Modified Step-2', why: `Leave already-matched (Y's) as (Y) and move right.` },
      'q1|b': { tag: 'Step-3', why: `Whenever (b) comes, replace (b) as (Y) and move left.` },
      'q2|a': { tag: 'Step-4', why: `Rewind left over (a's) toward (X).` },
      'q2|Y': { tag: 'Modified Step-4', why: `Rewind left over (Y's) toward (X).` },
      'q2|X': { tag: 'Step-5', why: `Hit replaced (X) → leave (X) and move right to start next pass in q0.` },
      'q0|Y': { tag: 'Step-6', why: `All (a's) replaced with (X) and now seeing (Y) → move right to q3.` },
      'q3|Y': { tag: 'Step-7', why: `Skip remaining (Y's) moving right.` },
      'q3|c': { tag: 'Step-8', why: `After all (b's) are (Y), leave (c) as (c) and move right to q4.` },
      'q4|c': { tag: 'Step-9', why: `Skip any number of (c's) moving right.` },
      [`q4|${B}`]: { tag: 'Step-10', why: `Blank (${B}) reached → move right to final state q5!` },
    };
    const stateMeanings = {
      q0: 'Mark next a→X (or Y→q3, c→q4 if n=0, B→q5 if n=m=0)',
      q1: 'Scan right over a,Y to match b→Y',
      q2: 'Rewind left over a,Y back to X',
      q3: 'Skip remaining Ys (B→q5 if m=0)',
      q4: 'Skip all trailing c’s',
      q5: 'Final accepting state',
    };
    const machine = makeTmMachine(template, 'learn-tm-anbncm', 'a^n b^n c^m (PDF Ex-2)', ['q0', 'q1', 'q2', 'q3', 'q4', 'q5'], ['a', 'b', 'c'], 'q0', ['q5'], transitions);
    return {
      question: q, recognized: true,
      strategy: `Compare 'a' and 'b' one-by-one (X & Y), then scan right over independent 'c's. Extra shortcuts handle n=0 and m=0!`,
      stateMeanings, machine, sampleInput: 'aabbcc',
      acceptedSamples: ['λ', 'cc', 'ab', 'aabbcc'], rejectedSamples: ['aab', 'abb', 'abcab'],
      steps: buildPdfTraceSteps(machine, 'aabbc', stateMeanings, docs, `Matches PDF page 50 (including n=0, m=0, and n,m=0 shortcuts!).`),
    };
  }

  // PDF Ex-4 & Practice Q1: w w^R over {a,b} or {0,1}
  if (/ww\^?r/.test(lower)) {
    const use01 = /0|1/.test(lower);
    const A = use01 ? '0' : 'a';
    const C = use01 ? '1' : 'b';
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: A, write: 'X', move: 'R', nextState: 'q1' },
      { state: 'q1', read: A, write: A, move: 'R', nextState: 'q1' },
      { state: 'q1', read: C, write: C, move: 'R', nextState: 'q1' },
      { state: 'q1', read: B, write: B, move: 'L', nextState: 'q2' },
      { state: 'q1', read: 'X', write: 'X', move: 'L', nextState: 'q2' },
      { state: 'q1', read: 'Y', write: 'Y', move: 'L', nextState: 'q2' },
      { state: 'q2', read: A, write: 'X', move: 'L', nextState: 'q3' },
      { state: 'q3', read: A, write: A, move: 'L', nextState: 'q3' },
      { state: 'q3', read: C, write: C, move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
      { state: 'q0', read: C, write: 'Y', move: 'R', nextState: 'q4' },
      { state: 'q4', read: A, write: A, move: 'R', nextState: 'q4' },
      { state: 'q4', read: C, write: C, move: 'R', nextState: 'q4' },
      { state: 'q4', read: B, write: B, move: 'L', nextState: 'q5' },
      { state: 'q4', read: 'X', write: 'X', move: 'L', nextState: 'q5' },
      { state: 'q4', read: 'Y', write: 'Y', move: 'L', nextState: 'q5' },
      { state: 'q5', read: C, write: 'Y', move: 'L', nextState: 'q6' },
      { state: 'q6', read: A, write: A, move: 'L', nextState: 'q6' },
      { state: 'q6', read: C, write: C, move: 'L', nextState: 'q6' },
      { state: 'q6', read: 'Y', write: 'Y', move: 'R', nextState: 'q0' },
      { state: 'q0', read: 'X', write: 'X', move: 'R', nextState: 'q7' },
      { state: 'q0', read: 'Y', write: 'Y', move: 'R', nextState: 'q7' },
      { state: 'q7', read: 'X', write: 'X', move: 'R', nextState: 'q7' },
      { state: 'q7', read: 'Y', write: 'Y', move: 'R', nextState: 'q7' },
      { state: 'q7', read: B, write: B, move: 'R', nextState: 'q8' },
      { state: 'q0', read: B, write: B, move: 'R', nextState: 'q8' },
    ];
    const docs: Record<string, RuleMeta> = {
      [`q0|${A}`]: { tag: 'Step-1', why: `Leftmost '${A}' → replace with X and scan to right end in q1.` },
      [`q1|${A}`]: { tag: 'Step-2', why: `Leave inner '${A}'s and move right.` },
      [`q1|${C}`]: { tag: 'Step-2', why: `Leave inner '${C}'s and move right.` },
      [`q1|${B}`]: { tag: 'Step-3', why: `Hit right blank (${B}) → step left into q2 to check rightmost symbol.` },
      'q1|X': { tag: 'Modified Step-3', why: `Hit right marker (X) → step left to next unmatched rightmost char!` },
      'q1|Y': { tag: 'Modified Step-3', why: `Hit right marker (Y) → step left to next unmatched rightmost char!` },
      [`q2|${A}`]: { tag: 'Step-4', why: `Rightmost char is '${A}' (matches!) → mark X and move left to q3.` },
      [`q3|${A}`]: { tag: 'Step-5', why: `Rewind left over inner '${A}'s.` },
      [`q3|${C}`]: { tag: 'Step-5', why: `Rewind left over inner '${C}'s.` },
      'q3|X': { tag: 'Step-6', why: `Hit left X → step right to q0 for next pair!` },
      [`q0|${C}`]: { tag: 'Step-7', why: `Leftmost '${C}' → replace with Y and scan to right end in q4.` },
      [`q4|${A}`]: { tag: 'Step-8', why: `Leave inner '${A}'s and move right.` },
      [`q4|${C}`]: { tag: 'Step-8', why: `Leave inner '${C}'s and move right.` },
      [`q4|${B}`]: { tag: 'Step-9', why: `Hit blank (${B}) → step left into q5.` },
      'q4|X': { tag: 'Modified Step-9', why: `Hit right marker X → step left into q5.` },
      'q4|Y': { tag: 'Modified Step-9', why: `Hit right marker Y → step left into q5.` },
      [`q5|${C}`]: { tag: 'Step-10', why: `Rightmost char is '${C}' (matches!) → mark Y and move left to q6.` },
      [`q6|${A}`]: { tag: 'Step-11', why: `Rewind left over inner '${A}'s.` },
      [`q6|${C}`]: { tag: 'Step-11', why: `Rewind left over inner '${C}'s.` },
      'q6|Y': { tag: 'Step-12', why: `Hit left Y → step right to q0!` },
      'q0|X': { tag: 'Step-13', why: `All symbols matched (X on pointer) → move to q7 to scan end.` },
      'q0|Y': { tag: 'Step-13', why: `All symbols matched (Y on pointer) → move to q7 to scan end.` },
      'q7|X': { tag: 'Step-14', why: `Skip remaining X's.` },
      'q7|Y': { tag: 'Step-14', why: `Skip remaining Y's.` },
      [`q7|${B}`]: { tag: 'Step-15', why: `Blank reached → accept at q8!` },
    };
    const stateMeanings = {
      q0: `Compare 1st left & right (${A}→X, ${C}→Y, B→q8)`,
      q1: `Scan right for '${A}' match`, q2: `Verify right='${A}'→X`, q3: 'Rewind to X',
      q4: `Scan right for '${C}' match`, q5: `Verify right='${C}'→Y`, q6: 'Rewind to Y',
      q7: 'Skip X,Y to blank', q8: 'Final accepting state',
    };
    const machine = makeTmMachine(template, 'learn-tm-wwr', `w w^R {${A},${C}} (PDF Ex-4)`, ['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8'], [A, C], 'q0', ['q8'], transitions);
    return {
      question: q, recognized: true,
      strategy: `Compare 1st symbol from left with 1st from right (mark '${A}'→X, '${C}'→Y), then 2nd from left & right, etc. (PDF pages 57–67)!`,
      stateMeanings, machine, sampleInput: `${A}${C}${C}${A}`,
      acceptedSamples: ['λ', `${A}${A}`, `${A}${C}${C}${A}`], rejectedSamples: [A, `${A}${C}`, `${A}${C}${A}`],
      steps: buildPdfTraceSteps(machine, `${A}${C}${C}${A}`, stateMeanings, docs, `Matches PDF page 67 (including w=λ → q8!).`),
    };
  }

  // PDF Ex-5: w c w : w in {a,b}*
  if (/wcw|w\s*c\s*w/.test(lower)) {
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: 'a', write: 'X', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'a', write: 'a', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'b', write: 'b', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'c', write: 'c', move: 'R', nextState: 'q2' },
      { state: 'q2', read: 'X', write: 'X', move: 'R', nextState: 'q2' },
      { state: 'q2', read: 'Y', write: 'Y', move: 'R', nextState: 'q2' },
      { state: 'q2', read: 'a', write: 'X', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'X', write: 'X', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'Y', write: 'Y', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'c', write: 'c', move: 'L', nextState: 'q4' },
      { state: 'q4', read: 'a', write: 'a', move: 'L', nextState: 'q4' },
      { state: 'q4', read: 'b', write: 'b', move: 'L', nextState: 'q4' },
      { state: 'q4', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
      { state: 'q0', read: 'b', write: 'Y', move: 'R', nextState: 'q5' },
      { state: 'q5', read: 'a', write: 'a', move: 'R', nextState: 'q5' },
      { state: 'q5', read: 'b', write: 'b', move: 'R', nextState: 'q5' },
      { state: 'q5', read: 'c', write: 'c', move: 'R', nextState: 'q6' },
      { state: 'q6', read: 'X', write: 'X', move: 'R', nextState: 'q6' },
      { state: 'q6', read: 'Y', write: 'Y', move: 'R', nextState: 'q6' },
      { state: 'q6', read: 'b', write: 'Y', move: 'L', nextState: 'q7' },
      { state: 'q7', read: 'X', write: 'X', move: 'L', nextState: 'q7' },
      { state: 'q7', read: 'Y', write: 'Y', move: 'L', nextState: 'q7' },
      { state: 'q7', read: 'c', write: 'c', move: 'L', nextState: 'q8' },
      { state: 'q8', read: 'a', write: 'a', move: 'L', nextState: 'q8' },
      { state: 'q8', read: 'b', write: 'b', move: 'L', nextState: 'q8' },
      { state: 'q8', read: 'Y', write: 'Y', move: 'R', nextState: 'q0' },
      { state: 'q0', read: 'c', write: 'c', move: 'R', nextState: 'q9' },
      { state: 'q9', read: 'X', write: 'X', move: 'R', nextState: 'q9' },
      { state: 'q9', read: 'Y', write: 'Y', move: 'R', nextState: 'q9' },
      { state: 'q9', read: B, write: B, move: 'R', nextState: 'q10' },
    ];
    const docs: Record<string, RuleMeta> = {
      'q0|a': { tag: 'Step-1', why: `1st symbol left of 'c' is (a) → mark X and scan to 'c' in q1.` },
      'q1|a': { tag: 'Step-2', why: `Skip remaining a's before 'c'.` },
      'q1|b': { tag: 'Step-2', why: `Skip remaining b's before 'c'.` },
      'q1|c': { tag: 'Step-3', why: `Cross 'c' into q2 to match first unmarked symbol after 'c'.` },
      'q2|X': { tag: 'Modified Step-4', why: `Skip already-matched X's after 'c'.` },
      'q2|Y': { tag: 'Modified Step-4', why: `Skip already-matched Y's after 'c'.` },
      'q2|a': { tag: 'Step-4', why: `Found matching (a) after 'c' → mark X and rewind left to q3!` },
      'q3|X': { tag: 'Modified Step-5', why: `Rewind over X's back toward 'c'.` },
      'q3|Y': { tag: 'Modified Step-5', why: `Rewind over Y's back toward 'c'.` },
      'q3|c': { tag: 'Step-5', why: `Cross 'c' moving left into q4.` },
      'q4|a': { tag: 'Step-6', why: `Rewind over a's before 'c'.` },
      'q4|b': { tag: 'Step-6', why: `Rewind over b's before 'c'.` },
      'q4|X': { tag: 'Step-7', why: `Hit X → step right to q0 for next character!` },
      'q0|b': { tag: 'Step-9', why: `1st symbol is (b) → mark Y and scan to 'c' in q5.` },
      'q5|a': { tag: 'Step-10', why: `Skip a's before 'c'.` },
      'q5|b': { tag: 'Step-10', why: `Skip b's before 'c'.` },
      'q5|c': { tag: 'Step-10b', why: `Cross 'c' into q6.` },
      'q6|X': { tag: 'Step-11', why: `Skip already-matched X's after 'c'.` },
      'q6|Y': { tag: 'Modified Step-11', why: `Skip already-matched Y's after 'c'.` },
      'q6|b': { tag: 'Step-12', why: `Found matching (b) after 'c' → mark Y and rewind left to q7!` },
      'q7|X': { tag: 'Step-13', why: `Rewind over X's toward 'c'.` },
      'q7|Y': { tag: 'Modified Step-13', why: `Rewind over Y's toward 'c'.` },
      'q7|c': { tag: 'Step-14', why: `Cross 'c' moving left into q8.` },
      'q8|a': { tag: 'Step-15', why: `Rewind over a's before 'c'.` },
      'q8|b': { tag: 'Step-15', why: `Rewind over b's before 'c'.` },
      'q8|Y': { tag: 'Step-16', why: `Hit Y → step right to q0!` },
      'q0|c': { tag: 'Step-17', why: `Left half all matched! Cross 'c' to q9 to verify no unmarked symbol remains.` },
      'q9|X': { tag: 'Step-18', why: `Skip X's after 'c'.` },
      'q9|Y': { tag: 'Step-18', why: `Skip Y's after 'c'.` },
      [`q9|${B}`]: { tag: 'Step-19', why: `Blank reached cleanly → Accept in q10!` },
    };
    const stateMeanings = {
      q0: 'Mark 1st unmatched char before c (a→X, b→Y, c→q9)',
      q1: 'Carry a across c', q2: 'Match a→X after c', q3: 'Rewind to c', q4: 'Rewind to X',
      q5: 'Carry b across c', q6: 'Match b→Y after c', q7: 'Rewind to c', q8: 'Rewind to Y',
      q9: 'Verify only X,Y after c', q10: 'Final accepting state',
    };
    const machine = makeTmMachine(template, 'learn-tm-wcw', 'w c w (PDF Ex-5)', ['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'], ['a', 'b', 'c'], 'q0', ['q10'], transitions);
    return {
      question: q, recognized: true,
      strategy: `Compare 1st symbol from left with 1st symbol after 'c' (marking a→X, b→Y), then 2nd left with 2nd after 'c', etc. (PDF pages 68–81)!`,
      stateMeanings, machine, sampleInput: 'abcab',
      acceptedSamples: ['c', 'aca', 'abcab'], rejectedSamples: ['abcba', 'abca', 'ab'],
      steps: buildPdfTraceSteps(machine, 'abcab', stateMeanings, docs, `Matches PDF page 81!`),
    };
  }

  // Practice Q2: General Palindrome {a,b}* (even & odd)
  if (/palindrome|w\s*=\s*w\^r/.test(lower)) {
    const use01 = /0|1/.test(lower);
    const A = use01 ? '0' : 'a';
    const C = use01 ? '1' : 'b';
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: A, write: B, move: 'R', nextState: 'q1' },
      { state: 'q0', read: C, write: B, move: 'R', nextState: 'q2' },
      { state: 'q0', read: B, write: B, move: 'R', nextState: 'qf' },
      { state: 'q1', read: A, write: A, move: 'R', nextState: 'q1' },
      { state: 'q1', read: C, write: C, move: 'R', nextState: 'q1' },
      { state: 'q1', read: B, write: B, move: 'L', nextState: 'q3' },
      { state: 'q3', read: A, write: B, move: 'L', nextState: 'q5' },
      { state: 'q3', read: B, write: B, move: 'R', nextState: 'qf' },
      { state: 'q2', read: A, write: A, move: 'R', nextState: 'q2' },
      { state: 'q2', read: C, write: C, move: 'R', nextState: 'q2' },
      { state: 'q2', read: B, write: B, move: 'L', nextState: 'q4' },
      { state: 'q4', read: C, write: B, move: 'L', nextState: 'q5' },
      { state: 'q4', read: B, write: B, move: 'R', nextState: 'qf' },
      { state: 'q5', read: A, write: A, move: 'L', nextState: 'q5' },
      { state: 'q5', read: C, write: C, move: 'L', nextState: 'q5' },
      { state: 'q5', read: B, write: B, move: 'R', nextState: 'q0' },
    ];
    const docs: Record<string, RuleMeta> = {
      [`q0|${A}`]: { tag: 'Step-1', why: `Erase leftmost '${A}' to ${B} and remember it in q1.` },
      [`q0|${C}`]: { tag: 'Step-2', why: `Erase leftmost '${C}' to ${B} and remember it in q2.` },
      [`q0|${B}`]: { tag: 'Step-7', why: `All symbols matched (or empty string) → Accept at qf!` },
      [`q1|${B}`]: { tag: 'Step-3', why: `Reached right blank → step left to check rightmost is '${A}'.` },
      [`q3|${A}`]: { tag: 'Step-4', why: `Rightmost is '${A}' (match!) → erase to ${B} and rewind in q5.` },
      [`q3|${B}`]: { tag: 'Odd Center', why: `Single middle '${A}' in odd-length palindrome → Accept!` },
      [`q5|${B}`]: { tag: 'Step-6', why: `Hit left blank → step right to q0 for next outer pair!` },
    };
    const stateMeanings = { q0: 'Peel left char', q1: `Seek right '${A}'`, q2: `Seek right '${C}'`, q3: `Match '${A}'`, q4: `Match '${C}'`, q5: 'Rewind left', qf: 'Accept' };
    const machine = makeTmMachine(template, 'learn-tm-pal', `Palindrome {${A},${C}} (Practice Q2)`, ['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'qf'], [A, C], 'q0', ['qf'], transitions);
    return {
      question: q, recognized: true,
      strategy: `Peel leftmost symbol (erase to ${B}), scan to right end to erase matching symbol, repeat! Accepts BOTH even & odd palindromes.`,
      stateMeanings, machine, sampleInput: `${A}${C}${A}`,
      acceptedSamples: ['λ', A, `${A}${C}${A}`, `${A}${C}${C}${A}`], rejectedSamples: [`${A}${C}`, `${A}${C}${A}${C}`],
      steps: buildPdfTraceSteps(machine, `${A}${C}${A}`, stateMeanings, docs, `qf accepts both even and odd palindromes!`),
    };
  }

  // Practice Q3: a^n b^n cc (or c) : n >= 1
  if (/a\^n\s*b\^n\s*c\s*c/.test(lower)) {
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: 'a', write: 'X', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'a', write: 'a', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'Y', write: 'Y', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'b', write: 'Y', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'a', write: 'a', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'Y', write: 'Y', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
      { state: 'q0', read: 'Y', write: 'Y', move: 'R', nextState: 'q3' },
      { state: 'q3', read: 'Y', write: 'Y', move: 'R', nextState: 'q3' },
      { state: 'q3', read: 'c', write: 'c', move: 'R', nextState: 'q4' },
      { state: 'q4', read: 'c', write: 'c', move: 'R', nextState: 'q5' },
      { state: 'q5', read: B, write: B, move: 'R', nextState: 'q6' },
    ];
    const stateMeanings = { q0: 'a→X (or Y→q3)', q1: 'Find b→Y', q2: 'Rewind to X', q3: 'Skip Y, expect 1st c', q4: 'Expect 2nd c', q5: 'Expect blank', q6: 'Accept' };
    const machine = makeTmMachine(template, 'learn-tm-anbncc', 'a^n b^n cc (Practice Q3)', ['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6'], ['a', 'b', 'c'], 'q0', ['q6'], transitions);
    return {
      question: q, recognized: true,
      strategy: `First match a^n b^n using X & Y just like Ex-1, then verify EXACTLY two c's ('cc') before blank!`,
      stateMeanings, machine, sampleInput: 'aabbcc',
      acceptedSamples: ['abcc', 'aabbcc'], rejectedSamples: ['ab', 'abc', 'aabbc', 'aabbccc'],
      steps: buildPdfTraceSteps(machine, 'aabbcc', stateMeanings, {}, `q6 accepts only when #a=#b≥1 followed by exactly "cc".`),
    };
  }

  // Practice Q4: a^m b^n | m < n
  if (/m\s*<\s*n|n\s*<\s*m|a\^m\s*b\^n/.test(lower)) {
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: 'a', write: 'X', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'a', write: 'a', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'Y', write: 'Y', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'b', write: 'Y', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'a', write: 'a', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'Y', write: 'Y', move: 'L', nextState: 'q2' },
      { state: 'q2', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
      { state: 'q0', read: 'Y', write: 'Y', move: 'R', nextState: 'q3' },
      { state: 'q0', read: 'b', write: 'b', move: 'R', nextState: 'q4' },
      { state: 'q3', read: 'Y', write: 'Y', move: 'R', nextState: 'q3' },
      { state: 'q3', read: 'b', write: 'b', move: 'R', nextState: 'q4' },
      { state: 'q4', read: 'b', write: 'b', move: 'R', nextState: 'q4' },
      { state: 'q4', read: B, write: B, move: 'R', nextState: 'q5' },
    ];
    const stateMeanings = { q0: 'a→X (or Y→q3, b→q4 if m=0)', q1: 'Find b→Y', q2: 'Rewind to X', q3: 'Skip Y, MUST see ≥1 b!', q4: 'Skip extra b’s', q5: 'Accept (m < n)' };
    const machine = makeTmMachine(template, 'learn-tm-mltn', 'a^m b^n (m < n) (Practice Q4)', ['q0', 'q1', 'q2', 'q3', 'q4', 'q5'], ['a', 'b'], 'q0', ['q5'], transitions);
    return {
      question: q, recognized: true,
      strategy: `Match each 'a' with 'b'. Once all 'a's are X, q3 MUST find at least one unmarked 'b' to reach q4 → proves m < n!`,
      stateMeanings, machine, sampleInput: 'aabbb',
      acceptedSamples: ['b', 'abb', 'aabbb'], rejectedSamples: ['λ', 'a', 'ab', 'aab'],
      steps: buildPdfTraceSteps(machine, 'abbb', stateMeanings, {}, `q5 is reachable only if strictly more b's than a's exist.`),
    };
  }

  // Practice Q5: a^n b a^n | n >= 1
  if (/a\^n\s*b\s*a\^n/.test(lower)) {
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: 'a', write: 'X', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'a', write: 'a', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'b', write: 'b', move: 'R', nextState: 'q2' },
      { state: 'q2', read: 'X', write: 'X', move: 'R', nextState: 'q2' },
      { state: 'q2', read: 'a', write: 'X', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'X', write: 'X', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'b', write: 'b', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'a', write: 'a', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
      // Wait: in q3, X appears on BOTH sides of b! So split rewind into q3 (right of b) and q4 (left of b):
    ];
    // Clean split rewind so q3 skips right-side X's, crosses b -> q4, then q4 hits left X -> q0!
    const cleanTrans: TmTransitionLike[] = [
      { state: 'q0', read: 'a', write: 'X', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'a', write: 'a', move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'b', write: 'b', move: 'R', nextState: 'q2' },
      { state: 'q2', read: 'X', write: 'X', move: 'R', nextState: 'q2' },
      { state: 'q2', read: 'a', write: 'X', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'X', write: 'X', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'b', write: 'b', move: 'L', nextState: 'q4' },
      { state: 'q4', read: 'a', write: 'a', move: 'L', nextState: 'q4' },
      { state: 'q4', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
      { state: 'q0', read: 'b', write: 'b', move: 'R', nextState: 'q5' },
      { state: 'q5', read: 'X', write: 'X', move: 'R', nextState: 'q5' },
      { state: 'q5', read: B, write: B, move: 'R', nextState: 'q6' },
    ];
    void transitions;
    const stateMeanings = { q0: 'Left a→X (or b→q5)', q1: 'Scan to b', q2: 'Right of b: a→X', q3: 'Rewind to b', q4: 'Rewind to left X', q5: 'Skip right X’s', q6: 'Accept' };
    const machine = makeTmMachine(template, 'learn-tm-anban', 'a^n b a^n (Practice Q5)', ['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6'], ['a', 'b'], 'q0', ['q6'], cleanTrans);
    return {
      question: q, recognized: true,
      strategy: `Cross off one 'a' left of 'b' (X), cross 'b', skip right-side X's to mark one 'a' (X), rewind across 'b' to left X, repeat!`,
      stateMeanings, machine, sampleInput: 'aabaa',
      acceptedSamples: ['aba', 'aabaa', 'aaabaaa'], rejectedSamples: ['b', 'ab', 'aaba'],
      steps: buildPdfTraceSteps(machine, 'aabaa', stateMeanings, {}, `q6 accepts when equal a's appear on both sides of b.`),
    };
  }

  // Binary increment (w + 1)
  if (/increment|\+\s*1|add\s*1/.test(lower)) {
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: '0', write: '0', move: 'R', nextState: 'q0' },
      { state: 'q0', read: '1', write: '1', move: 'R', nextState: 'q0' },
      { state: 'q0', read: B, write: B, move: 'L', nextState: 'q1' },
      { state: 'q1', read: '1', write: '0', move: 'L', nextState: 'q1' },
      { state: 'q1', read: '0', write: '1', move: 'R', nextState: 'qf' },
      { state: 'q1', read: B, write: '1', move: 'R', nextState: 'qf' },
    ];
    const stateMeanings = { q0: 'Scan right to LSB', q1: 'Add 1 moving left (carry)', qf: 'Done' };
    const machine = makeTmMachine(template, 'learn-tm-inc', 'Binary Increment (w + 1)', ['q0', 'q1', 'qf'], ['0', '1'], 'q0', ['qf'], transitions);
    return {
      question: q, recognized: true,
      strategy: `Walk right to blank, then walk left flipping 1→0 while carry=1 until a 0 (or blank) becomes 1!`,
      stateMeanings, machine, sampleInput: '1011',
      acceptedSamples: ['101', '1011'], rejectedSamples: [],
      steps: buildPdfTraceSteps(machine, '1011', stateMeanings, {}, `qf halts with w + 1 written on tape.`),
    };
  }

  // 2's complement
  if (/2'?s\s*complement|twos\s*complement/.test(lower)) {
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: '0', write: '0', move: 'R', nextState: 'q0' },
      { state: 'q0', read: '1', write: '1', move: 'R', nextState: 'q0' },
      { state: 'q0', read: B, write: B, move: 'L', nextState: 'q1' },
      { state: 'q1', read: '0', write: '0', move: 'L', nextState: 'q1' },
      { state: 'q1', read: '1', write: '1', move: 'L', nextState: 'q2' },
      { state: 'q1', read: B, write: B, move: 'R', nextState: 'qf' },
      { state: 'q2', read: '0', write: '1', move: 'L', nextState: 'q2' },
      { state: 'q2', read: '1', write: '0', move: 'L', nextState: 'q2' },
      { state: 'q2', read: B, write: B, move: 'R', nextState: 'qf' },
    ];
    const stateMeanings = { q0: 'Scan right to LSB', q1: 'Copy 0s until 1st 1', q2: 'Flip all remaining bits', qf: 'Done' };
    const machine = makeTmMachine(template, 'learn-tm-2comp', "2's Complement", ['q0', 'q1', 'q2', 'qf'], ['0', '1'], 'q0', ['qf'], transitions);
    return {
      question: q, recognized: true,
      strategy: `Scan right-to-left: copy all trailing 0s and the FIRST 1 unchanged, then flip every bit to its left!`,
      stateMeanings, machine, sampleInput: '10100',
      acceptedSamples: ['10100', '0110'], rejectedSamples: [],
      steps: buildPdfTraceSteps(machine, '10100', stateMeanings, {}, `qf halts with 2's complement on tape.`),
    };
  }

  // PDF Ex-3: a^n b^n c^n : n >= 1
  if (/a\^n\s*b\^n\s*c\^n|0\^n\s*1\^n\s*2\^n|ex-?3/.test(lower)) {
    const use012 = /0\^n\s*1\^n\s*2\^n/.test(lower);
    const A = use012 ? '0' : 'a';
    const C = use012 ? '1' : 'b';
    const D = use012 ? '2' : 'c';
    const transitions: TmTransitionLike[] = [
      { state: 'q0', read: A, write: 'X', move: 'R', nextState: 'q1' },
      { state: 'q1', read: A, write: A, move: 'R', nextState: 'q1' },
      { state: 'q1', read: 'Y', write: 'Y', move: 'R', nextState: 'q1' },
      { state: 'q1', read: C, write: 'Y', move: 'R', nextState: 'q2' },
      { state: 'q2', read: C, write: C, move: 'R', nextState: 'q2' },
      { state: 'q2', read: 'Z', write: 'Z', move: 'R', nextState: 'q2' },
      { state: 'q2', read: D, write: 'Z', move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'Z', write: 'Z', move: 'L', nextState: 'q3' },
      { state: 'q3', read: C, write: C, move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'Y', write: 'Y', move: 'L', nextState: 'q3' },
      { state: 'q3', read: A, write: A, move: 'L', nextState: 'q3' },
      { state: 'q3', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
      { state: 'q0', read: 'Y', write: 'Y', move: 'R', nextState: 'q4' },
      { state: 'q4', read: 'Y', write: 'Y', move: 'R', nextState: 'q4' },
      { state: 'q4', read: 'Z', write: 'Z', move: 'R', nextState: 'q4' },
      { state: 'q4', read: B, write: B, move: 'R', nextState: 'q5' },
    ];
    const docs: Record<string, RuleMeta> = {
      [`q0|${A}`]: { tag: 'Step-1', why: `Whenever (${A}) comes, replace (${A}) as (X) and move right.` },
      [`q1|${A}`]: { tag: 'Step-2', why: `Skip any (${A}'s) moving right.` },
      'q1|Y': { tag: 'Modified Step-2', why: `Skip already-matched (Y's) moving right.` },
      [`q1|${C}`]: { tag: 'Step-3', why: `Whenever (${C}) comes, replace (${C}) as (Y) and move right.` },
      [`q2|${C}`]: { tag: 'Step-4', why: `Skip any (${C}'s) moving right.` },
      'q2|Z': { tag: 'Modified Step-4', why: `Skip already-matched (Z's) moving right.` },
      [`q2|${D}`]: { tag: 'Step-5', why: `Whenever (${D}) comes, replace (${D}) as (Z) and move LEFT!` },
      'q3|Z': { tag: 'Modified Step-6', why: `Rewind left over (Z's).` },
      [`q3|${C}`]: { tag: 'Step-6', why: `Rewind left over (${C}'s).` },
      'q3|Y': { tag: 'Step-6', why: `Rewind left over (Y's).` },
      [`q3|${A}`]: { tag: 'Step-6', why: `Rewind left over (${A}'s).` },
      'q3|X': { tag: 'Step-7', why: `Hit replaced (X) → move right to q0 for next triple!` },
      'q0|Y': { tag: 'Step-8', why: `All (${A}'s) done! Leave (Y) and move right to q4.` },
      'q4|Y': { tag: 'Step-9', why: `Skip all (Y's).` },
      'q4|Z': { tag: 'Step-9', why: `Skip all (Z's).` },
      [`q4|${B}`]: { tag: 'Step-10', why: `Blank (${B}) reached → move right to final state q5!` },
    };
    const stateMeanings = { q0: `${A}→X (or Y→q4)`, q1: `Find ${C}→Y`, q2: `Find ${D}→Z`, q3: 'Rewind to X', q4: 'Verify only Y,Z remain', q5: 'Final accepting state' };
    const machine = makeTmMachine(template, 'learn-tm-anbncn', `${A}^n ${C}^n ${D}^n (PDF Ex-3)`, ['q0', 'q1', 'q2', 'q3', 'q4', 'q5'], [A, C, D], 'q0', ['q5'], transitions);
    return {
      question: q, recognized: true,
      strategy: `One-by-one comparison of '${A}', '${C}', and '${D}': replace ${A}→X, ${C}→Y, ${D}→Z, rewind to X, repeat (PDF pages 51–56)!`,
      stateMeanings, machine, sampleInput: `${A}${A}${C}${C}${D}${D}`,
      acceptedSamples: [`${A}${C}${D}`, `${A}${A}${C}${C}${D}${D}`], rejectedSamples: ['λ', `${A}${C}`, `${A}${A}${C}${D}${D}`],
      steps: buildPdfTraceSteps(machine, `${A}${A}${C}${C}${D}${D}`, stateMeanings, docs, `Matches PDF page 56!`),
    };
  }

  // Default / PDF Ex-1: a^n b^n : n >= 1 (matches PDF pages 12-38 & 42-43)
  const use01 = /0\^n\s*1\^n/.test(lower);
  const A = use01 ? '0' : 'a';
  const C = use01 ? '1' : 'b';
  const recognized = /a\^n\s*b\^n|0\^n\s*1\^n|ex-?1/.test(lower);
  const transitions: TmTransitionLike[] = [
    { state: 'q0', read: A, write: 'X', move: 'R', nextState: 'q1' },
    { state: 'q1', read: A, write: A, move: 'R', nextState: 'q1' },
    { state: 'q1', read: 'Y', write: 'Y', move: 'R', nextState: 'q1' },
    { state: 'q1', read: C, write: 'Y', move: 'L', nextState: 'q2' },
    { state: 'q2', read: A, write: A, move: 'L', nextState: 'q2' },
    { state: 'q2', read: 'Y', write: 'Y', move: 'L', nextState: 'q2' },
    { state: 'q2', read: 'X', write: 'X', move: 'R', nextState: 'q0' },
    { state: 'q0', read: 'Y', write: 'Y', move: 'R', nextState: 'q3' },
    { state: 'q3', read: 'Y', write: 'Y', move: 'R', nextState: 'q3' },
    { state: 'q3', read: B, write: B, move: 'R', nextState: 'q4' },
  ];
  const docs: Record<string, RuleMeta> = {
    [`q0|${A}`]: { tag: 'Step-1', why: `Whenever (${A}) comes, replace (${A}) as (X) and move right.` },
    [`q1|${A}`]: { tag: 'Step-2', why: `In a way, if any (${A}'s) come, leave (${A}) as (${A}) and move right.` },
    'q1|Y': { tag: 'Modified Step-2', why: `If any (Y's) come on the way, leave (Y) as (Y) and move right.` },
    [`q1|${C}`]: { tag: 'Step-3', why: `Whenever (${C}) comes, replace (${C}) as (Y) and move LEFT.` },
    [`q2|${A}`]: { tag: 'Step-4', why: `In a way, if any (${A}'s) come, leave (${A}) as (${A}) and move left.` },
    'q2|Y': { tag: 'Modified Step-4', why: `If any (Y's) come on the way, leave (Y) as (Y) and move left.` },
    'q2|X': { tag: 'Step-5', why: `Whenever replaced (X) comes, leave (X) as (X) and move right to q0.` },
    'q0|Y': { tag: 'Step-6', why: `After all (${A}'s) are over, seeing (Y) immediately → leave (Y) and move right to q3.` },
    'q3|Y': { tag: 'Step-7', why: `In a way, if any (Y's) come, leave (Y) as (Y) and move right.` },
    [`q3|${B}`]: { tag: 'Step-8', why: `Finally, if blank (${B}) comes, leave (${B}) as (${B}), move right and go to final state q4!` },
  };
  const stateMeanings = { q0: `${A}→X (or Y→q3 when done)`, q1: `Skip ${A},Y to find ${C}→Y`, q2: `Rewind ${A},Y back to X`, q3: 'Verify only Ys remain', q4: 'Final accepting state' };
  const machine = makeTmMachine(template, 'learn-tm-anbn', `${A}^n ${C}^n (PDF Ex-1)`, ['q0', 'q1', 'q2', 'q3', 'q4'], [A, C], 'q0', ['q4'], transitions);
  return {
    question: q, recognized,
    note: recognized ? undefined : 'Showing PDF Example-1 (a^n b^n) as a guide. Try any PDF question: "a^n b^n c^m", "a^n b^n c^n", "w w^R", "w c w", "palindrome", "a^n b^n cc", "a^m b^n | m < n", or "a^n b a^n".',
    strategy: `One-by-one comparison of '${A}' and '${C}' (instead of stack push/pop): replace '${A}'→X, scan right to '${C}'→Y, rewind to X, repeat (PDF pages 12–38)!`,
    stateMeanings, machine, sampleInput: `${A}${A}${C}${C}`,
    acceptedSamples: [`${A}${C}`, `${A}${A}${C}${C}`, `${A}${A}${A}${C}${C}${C}`],
    rejectedSamples: ['λ', `${A}${A}${C}`, `${A}${C}${C}`, `${C}${A}`],
    steps: buildPdfTraceSteps(machine, `${A}${A}${C}${C}`, stateMeanings, docs, `Matches PDF page 38 & page 43!`),
  };
}