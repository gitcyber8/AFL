export type RegexAst =
  | { type: 'empty-set' }
  | { type: 'lambda' }
  | { type: 'symbol'; value: string }
  | { type: 'union'; left: RegexAst; right: RegexAst }
  | { type: 'concat'; left: RegexAst; right: RegexAst }
  | { type: 'star'; inner: RegexAst };

export interface NfaTransition {
  from: string;
  symbol: string; // 'λ' or terminal
  to: string;
}

export interface CompiledNfa {
  states: string[];
  alphabet: string[];
  initial: string;
  accepting: string[];
  transitions: NfaTransition[];
}

export interface RegexPreset {
  id: string;
  label: string;
  expr: string;
  sample: string;
}

export const REGEX_PRESETS: RegexPreset[] = [
  { id: 'ends-a', label: 'Ends with a', expr: '(a+b)*a', sample: 'abba' },
  { id: 'endsem-1', label: 'Endsem: aa*(ab+a)*', expr: 'aa*(ab+a)*', sample: 'aabaa' },
  { id: 'endsem-2', label: 'Endsem: (aab*ab)*', expr: '(aab*ab)*', sample: 'aabbbab' },
  { id: 'len-ge-2', label: '|w| ≥ 2 over {a,b}', expr: '(a+b)(a+b)(a+b)*', sample: 'aba' },
  { id: 'third-a', label: '3rd symbol from left is a', expr: '(a+b)(a+b)a(a+b)*', sample: 'bbaab' },
  { id: 'contains-010', label: 'Contains 010', expr: '(0+1)*010(0+1)*', sample: '10100' },
];

export function parseRegex(raw: string): { ok: true; ast: RegexAst; normalized: string } | { ok: false; error: string } {
  const cleaned = raw.replace(/\s+/g, '').replace(/ε/g, 'λ').replace(/∅/g, 'φ');
  if (!cleaned) return { ok: false, error: 'Enter a regular expression (use λ for empty string, φ for empty language).' };

  let pos = 0;

  const peek = () => cleaned[pos];
  const consume = () => cleaned[pos++];

  function parseUnion(): RegexAst {
    let left = parseConcat();
    while (peek() === '+') {
      consume();
      const right = parseConcat();
      left = { type: 'union', left, right };
    }
    return left;
  }

  function startsAtom(ch: string | undefined): boolean {
    return ch !== undefined && ch !== ')' && ch !== '+' && ch !== '*' && ch !== '·' && ch !== '.';
  }

  function parseConcat(): RegexAst {
    let left = parseStar();
    while (pos < cleaned.length) {
      if (peek() === '·' || peek() === '.') {
        consume();
        const right = parseStar();
        left = { type: 'concat', left, right };
      } else if (startsAtom(peek())) {
        const right = parseStar();
        left = { type: 'concat', left, right };
      } else {
        break;
      }
    }
    return left;
  }

  function parseStar(): RegexAst {
    let node = parseAtom();
    while (peek() === '*') {
      consume();
      node = { type: 'star', inner: node };
    }
    return node;
  }

  function parseAtom(): RegexAst {
    const ch = peek();
    if (ch === undefined) throw new Error('Unexpected end of regular expression.');
    if (ch === '(') {
      consume();
      const inner = parseUnion();
      if (peek() !== ')') throw new Error('Missing closing parenthesis ")".');
      consume();
      return inner;
    }
    if (ch === '+' || ch === '*' || ch === ')' || ch === '·' || ch === '.') {
      throw new Error(`Unexpected operator "${ch}" at position ${pos + 1}.`);
    }
    consume();
    if (ch === 'λ') return { type: 'lambda' };
    if (ch === 'φ') return { type: 'empty-set' };
    return { type: 'symbol', value: ch };
  }

  try {
    const ast = parseUnion();
    if (pos < cleaned.length) {
      return { ok: false, error: `Unexpected character "${cleaned[pos]}" at position ${pos + 1}.` };
    }
    return { ok: true, ast, normalized: cleaned };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid regular expression.' };
  }
}

export function compileRegexToNfa(ast: RegexAst): CompiledNfa {
  let idCounter = 0;
  const fresh = () => `q${idCounter++}`;
  const transitions: NfaTransition[] = [];
  const alphaSet = new Set<string>();

  function build(node: RegexAst): { start: string; end: string } {
    switch (node.type) {
      case 'empty-set': {
        const start = fresh();
        const end = fresh();
        return { start, end };
      }
      case 'lambda': {
        const start = fresh();
        const end = fresh();
        transitions.push({ from: start, symbol: 'λ', to: end });
        return { start, end };
      }
      case 'symbol': {
        alphaSet.add(node.value);
        const start = fresh();
        const end = fresh();
        transitions.push({ from: start, symbol: node.value, to: end });
        return { start, end };
      }
      case 'union': {
        const start = fresh();
        const end = fresh();
        const l = build(node.left);
        const r = build(node.right);
        transitions.push({ from: start, symbol: 'λ', to: l.start });
        transitions.push({ from: start, symbol: 'λ', to: r.start });
        transitions.push({ from: l.end, symbol: 'λ', to: end });
        transitions.push({ from: r.end, symbol: 'λ', to: end });
        return { start, end };
      }
      case 'concat': {
        const l = build(node.left);
        const r = build(node.right);
        transitions.push({ from: l.end, symbol: 'λ', to: r.start });
        return { start: l.start, end: r.end };
      }
      case 'star': {
        const start = fresh();
        const end = fresh();
        const inner = build(node.inner);
        transitions.push({ from: start, symbol: 'λ', to: inner.start });
        transitions.push({ from: start, symbol: 'λ', to: end });
        transitions.push({ from: inner.end, symbol: 'λ', to: inner.start });
        transitions.push({ from: inner.end, symbol: 'λ', to: end });
        return { start, end };
      }
    }
  }

  const { start, end } = build(ast);
  const states = Array.from({ length: idCounter }, (_, i) => `q${i}`);
  return {
    states,
    alphabet: Array.from(alphaSet).sort(),
    initial: start,
    accepting: [end],
    transitions,
  };
}

function lambdaClosure(nfa: CompiledNfa, initialSet: Iterable<string>): string[] {
  const visited = new Set<string>(initialSet);
  const stack = Array.from(visited);
  while (stack.length > 0) {
    const s = stack.pop()!;
    for (const t of nfa.transitions) {
      if (t.from === s && t.symbol === 'λ' && !visited.has(t.to)) {
        visited.add(t.to);
        stack.push(t.to);
      }
    }
  }
  return Array.from(visited).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}

export interface RegexTraceStep {
  index: number;
  symbol: string | null;
  activeStates: string[];
  activeEdges: { from: string; to: string; symbol: string }[];
  explanation: string;
}

export function traceNfa(nfa: CompiledNfa, rawInput: string): { input: string; accepted: boolean; steps: RegexTraceStep[] } {
  const cleaned = rawInput.trim().replace(/[λε]/g, '');
  const initClosure = lambdaClosure(nfa, [nfa.initial]);
  const steps: RegexTraceStep[] = [
    {
      index: 0,
      symbol: null,
      activeStates: initClosure,
      activeEdges: [],
      explanation: `Initial λ-closure from ${nfa.initial}: {${initClosure.join(', ')}}.`,
    },
  ];

  let current = initClosure;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const direct = new Set<string>();
    const usedEdges: { from: string; to: string; symbol: string }[] = [];
    for (const s of current) {
      for (const t of nfa.transitions) {
        if (t.from === s && t.symbol === ch) {
          direct.add(t.to);
          usedEdges.push(t);
        }
      }
    }
    const next = lambdaClosure(nfa, direct);
    steps.push({
      index: i + 1,
      symbol: ch,
      activeStates: next,
      activeEdges: usedEdges,
      explanation:
        next.length > 0
          ? `Read "${ch}": move and take λ-closure → {${next.join(', ')}}.`
          : `Read "${ch}": no valid transition (active set is empty φ).`,
    });
    current = next;
  }

  const accepted = current.some((s) => nfa.accepting.includes(s));
  return { input: cleaned, accepted, steps };
}

export function sampleLanguage(nfa: CompiledNfa, maxLen = 4): { accepted: string[]; rejected: string[] } {
  const alpha = nfa.alphabet.length > 0 ? nfa.alphabet : ['a', 'b'];
  const accepted: string[] = [];
  const rejected: string[] = [];
  const queue = [''];

  while (queue.length > 0 && accepted.length + rejected.length < 30) {
    const w = queue.shift()!;
    const res = traceNfa(nfa, w);
    if (res.accepted) {
      if (accepted.length < 10) accepted.push(w === '' ? 'λ' : w);
    } else if (rejected.length < 10) {
      rejected.push(w === '' ? 'λ' : w);
    }
    if (w.length < maxLen) {
      for (const ch of alpha) queue.push(w + ch);
    }
  }
  return { accepted, rejected };
}