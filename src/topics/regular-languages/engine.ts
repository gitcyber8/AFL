export interface GrammarRule {
  lhs: string;
  rhs: string[]; // tokens; empty array represents λ
}

export type GrammarKind = 'RLG' | 'LLG' | 'LG' | 'CFG' | 'Empty';

export interface GrammarAnalysis {
  valid: boolean;
  error?: string;
  startSymbol: string;
  variables: string[];
  terminals: string[];
  rules: GrammarRule[];
  kind: GrammarKind;
  ruleNotes: { text: string; kind: string }[];
}

export interface RgPreset {
  id: string;
  name: string;
  text: string;
  sample: string;
}

export const RG_PRESETS: RgPreset[] = [
  {
    id: 'starts-a',
    name: 'Strings starting with a (RLG)',
    text: 'S -> aA\nA -> aA | bA | λ',
    sample: 'abba',
  },
  {
    id: 'even-both',
    name: 'na(w) and nb(w) both even (RLG)',
    text: 'S -> aA | bB | λ\nA -> aS | bC\nB -> bS | aC\nC -> aB | bA',
    sample: 'aabb',
  },
  {
    id: 'llg-ends-ab',
    name: 'Strings ending with ab (LLG)',
    text: 'S -> Ab\nA -> Ba\nB -> Ba | Bb | λ',
    sample: 'aaab',
  },
  {
    id: 'linear-pal',
    name: 'Linear grammar (not RLG or LLG)',
    text: 'S -> aSa | bSb | λ',
    sample: 'abba',
  },
];

export function tokenizeRhs(raw: string): string[] {
  const s = raw.trim().replace(/ε/g, 'λ');
  if (s === '' || s === 'λ') return [];
  const tokens: string[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === 'λ') {
      i++;
      continue;
    }
    if (/[A-Z]/.test(ch)) {
      let name = ch;
      while (i + 1 < s.length && /[0-9]/.test(s[i + 1])) {
        i++;
        name += s[i];
      }
      tokens.push(name);
      i++;
    } else {
      tokens.push(ch);
      i++;
    }
  }
  return tokens;
}

export const isVariable = (tok: string) => /^[A-Z][0-9]*$/.test(tok);

export function analyzeGrammar(rawText: string): GrammarAnalysis {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      valid: false,
      error: 'Enter at least one production (e.g. S -> aS | λ).',
      startSymbol: 'S',
      variables: [],
      terminals: [],
      rules: [],
      kind: 'Empty',
      ruleNotes: [],
    };
  }

  const rules: GrammarRule[] = [];
  const varSet = new Set<string>();
  const termSet = new Set<string>();

  for (const line of lines) {
    const normalized = line.replace(/→/g, '->');
    const idx = normalized.indexOf('->');
    if (idx === -1) {
      return {
        valid: false,
        error: `Line "${line}" is missing "->".`,
        startSymbol: 'S',
        variables: [],
        terminals: [],
        rules: [],
        kind: 'Empty',
        ruleNotes: [],
      };
    }
    const lhs = normalized.slice(0, idx).trim();
    if (!isVariable(lhs)) {
      return {
        valid: false,
        error: `Left-hand side "${lhs}" must be a single variable (e.g. S, A, V1).`,
        startSymbol: 'S',
        variables: [],
        terminals: [],
        rules: [],
        kind: 'Empty',
        ruleNotes: [],
      };
    }
    varSet.add(lhs);
    const rhsList = normalized.slice(idx + 2).split('|');
    for (const part of rhsList) {
      const tokens = tokenizeRhs(part);
      for (const tok of tokens) {
        if (isVariable(tok)) varSet.add(tok);
        else termSet.add(tok);
      }
      rules.push({ lhs, rhs: tokens });
    }
  }

  let allRlg = true;
  let allLlg = true;
  let allLinear = true;

  const ruleNotes = rules.map((r) => {
    const varIndices = r.rhs.map((t, i) => (isVariable(t) ? i : -1)).filter((i) => i >= 0);
    const rhsStr = r.rhs.length === 0 ? 'λ' : r.rhs.join('');
    if (varIndices.length === 0) {
      return { text: `${r.lhs} → ${rhsStr}`, kind: 'Terminal-only (valid in RLG, LLG, LG)' };
    }
    if (varIndices.length > 1) {
      allRlg = false;
      allLlg = false;
      allLinear = false;
      return { text: `${r.lhs} → ${rhsStr}`, kind: 'Non-linear (> 1 variable on RHS)' };
    }
    const pos = varIndices[0];
    if (pos === r.rhs.length - 1) {
      allLlg = false;
      return { text: `${r.lhs} → ${rhsStr}`, kind: 'Right-linear (variable at right end)' };
    }
    if (pos === 0) {
      allRlg = false;
      return { text: `${r.lhs} → ${rhsStr}`, kind: 'Left-linear (variable at left end)' };
    }
    allRlg = false;
    allLlg = false;
    return { text: `${r.lhs} → ${rhsStr}`, kind: 'Linear (variable in middle)' };
  });

  const kind: GrammarKind = allRlg ? 'RLG' : allLlg ? 'LLG' : allLinear ? 'LG' : 'CFG';

  return {
    valid: true,
    startSymbol: rules[0].lhs,
    variables: Array.from(varSet),
    terminals: Array.from(termSet).sort(),
    rules,
    kind,
    ruleNotes,
  };
}

export interface ConvertedAutomaton {
  states: string[];
  initial: string;
  accepting: string[];
  transitions: { from: string; symbol: string; to: string }[];
  convertedGrammar: string[];
  conversionKind: string;
  conversionNotes: string[];
}

function buildNfaFromRlg(rules: GrammarRule[], start: string, variables: string[]) {
  const finalState = 'F';
  const states = [...variables, finalState];
  const transitions: { from: string; symbol: string; to: string }[] = [];
  let auxCounter = 0;

  for (const r of rules) {
    const last = r.rhs[r.rhs.length - 1];
    const hasVar = last !== undefined && isVariable(last);
    const terms = hasVar ? r.rhs.slice(0, -1) : r.rhs;
    const target = hasVar ? last : finalState;

    if (terms.length === 0) {
      transitions.push({ from: r.lhs, symbol: 'λ', to: target });
    } else if (terms.length === 1) {
      transitions.push({ from: r.lhs, symbol: terms[0], to: target });
    } else {
      let prev = r.lhs;
      for (let i = 0; i < terms.length - 1; i++) {
        const mid = `M${++auxCounter}`;
        states.push(mid);
        transitions.push({ from: prev, symbol: terms[i], to: mid });
        prev = mid;
      }
      transitions.push({ from: prev, symbol: terms[terms.length - 1], to: target });
    }
  }

  return { states, initial: start, accepting: [finalState], transitions };
}

function reverseNfa(nfa: {
  states: string[];
  initial: string;
  accepting: string[];
  transitions: { from: string; symbol: string; to: string }[];
}) {
  const reversedTransitions = nfa.transitions.map((t) => ({
    from: t.to,
    symbol: t.symbol,
    to: t.from,
  }));
  // In buildNfaFromRlg there is exactly 1 accepting state
  return {
    states: [...nfa.states],
    initial: nfa.accepting[0],
    accepting: [nfa.initial],
    transitions: reversedTransitions,
  };
}

function nfaToRlg(nfa: {
  states: string[];
  initial: string;
  accepting: string[];
  transitions: { from: string; symbol: string; to: string }[];
}): string[] {
  const byState = new Map<string, string[]>();
  for (const s of nfa.states) byState.set(s, []);
  for (const t of nfa.transitions) {
    const rhs = t.symbol === 'λ' ? t.to : `${t.symbol}${t.to}`;
    byState.get(t.from)?.push(rhs);
  }
  for (const f of nfa.accepting) {
    byState.get(f)?.push('λ');
  }
  const ordered = [nfa.initial, ...nfa.states.filter((s) => s !== nfa.initial)];
  return ordered
    .filter((s) => (byState.get(s)?.length ?? 0) > 0)
    .map((s) => `${s} → ${Array.from(new Set(byState.get(s)!)).join(' | ')}`);
}

export function convertRegularGrammar(analysis: GrammarAnalysis): ConvertedAutomaton | null {
  if (!analysis.valid) return null;
  if (analysis.kind === 'RLG') {
    const fa = buildNfaFromRlg(analysis.rules, analysis.startSymbol, analysis.variables);
    const revFa = reverseNfa(fa);
    const rlgRev = nfaToRlg(revFa);
    // Reverse RHS of each production in rlgRev to obtain LLG for L
    const llg = rlgRev.map((line) => {
      const [lhs, rhsAll] = line.split('→').map((x) => x.trim());
      const parts = rhsAll.split('|').map((p) => {
        const toks = tokenizeRhs(p);
        return toks.length === 0 ? 'λ' : [...toks].reverse().join('');
      });
      return `${lhs} → ${parts.join(' | ')}`;
    });

    return {
      ...fa,
      convertedGrammar: llg,
      conversionKind: 'RLG → FA → Reversed FA → LLG',
      conversionNotes: [
        '1. Built FA M from your RLG (final state F).',
        '2. Reversed M to get Mᴿ (initial state F, final state ' + analysis.startSymbol + ').',
        '3. Read off the RLG for Mᴿ and reversed each right-hand side to obtain an equivalent LLG.',
      ],
    };
  }

  if (analysis.kind === 'LLG') {
    // Reverse RHS of LLG -> RLG for L^R -> FA -> Reverse FA -> RLG for L
    const revRules: GrammarRule[] = analysis.rules.map((r) => ({
      lhs: r.lhs,
      rhs: [...r.rhs].reverse(),
    }));
    const faRev = buildNfaFromRlg(revRules, analysis.startSymbol, analysis.variables);
    const fa = reverseNfa(faRev);
    const rlg = nfaToRlg(fa);
    return {
      ...fa,
      convertedGrammar: rlg,
      conversionKind: 'LLG → Reversed RLG → FA → RLG',
      conversionNotes: [
        '1. Reversed each LLG production to get an RLG for Lᴿ.',
        '2. Built FA for Lᴿ and reversed its arrows and initial/final states to get FA for L.',
        '3. Read off the equivalent RLG directly from the FA for L.',
      ],
    };
  }

  return null;
}

export function testNfaAcceptance(
  nfa: {
    initial: string;
    accepting: string[];
    transitions: { from: string; symbol: string; to: string }[];
  },
  rawInput: string,
): boolean {
  const input = rawInput.trim().replace(/[λε]/g, '');
  const closure = (states: Iterable<string>) => {
    const vis = new Set(states);
    const stack = Array.from(vis);
    while (stack.length > 0) {
      const q = stack.pop()!;
      for (const t of nfa.transitions) {
        if (t.from === q && t.symbol === 'λ' && !vis.has(t.to)) {
          vis.add(t.to);
          stack.push(t.to);
        }
      }
    }
    return vis;
  };

  let cur = closure([nfa.initial]);
  for (const ch of input) {
    const next = new Set<string>();
    for (const q of cur) {
      for (const t of nfa.transitions) {
        if (t.from === q && t.symbol === ch) next.add(t.to);
      }
    }
    cur = closure(next);
  }
  return Array.from(cur).some((s) => nfa.accepting.includes(s));
}