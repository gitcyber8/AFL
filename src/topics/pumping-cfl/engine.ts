export interface PumpingLanguage {
  id: string;
  name: string;
  membership: (w: string) => boolean;
  suggestValidW: (p: number) => string;
  suggestWeakW: (p: number) => string;
}

export const PUMPING_LANGUAGES: PumpingLanguage[] = [
  {
    id: 'anbncn',
    name: 'aⁿbⁿcⁿ (n ≥ 1)',
    membership: (w) => {
      const m = w.match(/^(a+)(b+)(c+)$/);
      return Boolean(m && m[1].length === m[2].length && m[2].length === m[3].length);
    },
    suggestValidW: (p) => 'a'.repeat(p) + 'b'.repeat(p) + 'c'.repeat(p),
    suggestWeakW: (p) => {
      const n = Math.max(1, Math.ceil(p / 3));
      return 'a'.repeat(n) + 'b'.repeat(n) + 'c'.repeat(n);
    },
  },
  {
    id: 'ww',
    name: 'ww (w ∈ {a, b}*)',
    membership: (w) => {
      if (w.length % 2 !== 0 || !/^[ab]*$/.test(w)) return false;
      const half = w.length / 2;
      return w.slice(0, half) === w.slice(half);
    },
    suggestValidW: (p) => `${'a'.repeat(p)}${'b'.repeat(p)}${'a'.repeat(p)}${'b'.repeat(p)}`,
    suggestWeakW: (p) => 'a'.repeat(p * 2),
  },
  {
    id: 'square',
    name: 'aⁿ where n is a perfect square',
    membership: (w) => {
      if (!/^a+$/.test(w)) return false;
      const r = Math.round(Math.sqrt(w.length));
      return r * r === w.length;
    },
    suggestValidW: (p) => 'a'.repeat(p * p),
    suggestWeakW: (p) => 'a'.repeat(p),
  },
  {
    id: 'ambncmdn',
    name: 'aᵐbⁿcᵐdⁿ (m, n ≥ 1)',
    membership: (w) => {
      const m = w.match(/^(a+)(b+)(c+)(d+)$/);
      return Boolean(m && m[1].length === m[3].length && m[2].length === m[4].length);
    },
    suggestValidW: (p) => 'a'.repeat(p) + 'b'.repeat(p) + 'c'.repeat(p) + 'd'.repeat(p),
    suggestWeakW: (p) => 'a'.repeat(p) + 'b' + 'c'.repeat(p) + 'd',
  },
];

export interface CflDecomposition {
  u: string;
  v: string;
  x: string;
  y: string;
  z: string;
  pumped: string;
  stillInL: boolean;
  /** Some exponent i ∈ {0, 2} that breaks this decomposition, or null if none in {0,2}. */
  breakingI: number | null;
}

export function analyzeCflPumping(
  lang: PumpingLanguage,
  p: number,
  rawW: string,
  chosenI: number,
): {
  validW: boolean;
  reason?: string;
  decompositions: CflDecomposition[];
  allBrokenByChosenI: boolean;
  allBrokenBySomeI: boolean;
} {
  const w = rawW.trim();
  if (!lang.membership(w)) {
    return {
      validW: false,
      reason: `Chosen string "${w || 'λ'}" is not in ${lang.name}. You must start with w ∈ L.`,
      decompositions: [],
      allBrokenByChosenI: false,
      allBrokenBySomeI: false,
    };
  }
  if (w.length < p) {
    return {
      validW: false,
      reason: `|w| = ${w.length} < p = ${p}. The pumping lemma requires |w| ≥ p.`,
      decompositions: [],
      allBrokenByChosenI: false,
      allBrokenBySomeI: false,
    };
  }

  const decompositions: CflDecomposition[] = [];
  const n = w.length;

  // Enumerate uvxyz where |vxy| <= p and |vy| >= 1 (capped reasonably for UI)
  for (let start = 0; start < n; start++) {
    for (let vxyLen = 1; vxyLen <= Math.min(p, n - start); vxyLen++) {
      for (let vLen = 0; vLen <= vxyLen; vLen++) {
        for (let yLen = 0; vLen + yLen <= vxyLen; yLen++) {
          if (vLen + yLen < 1) continue;
          const xLen = vxyLen - vLen - yLen;
          const u = w.slice(0, start);
          const v = w.slice(start, start + vLen);
          const x = w.slice(start + vLen, start + vLen + xLen);
          const y = w.slice(start + vLen + xLen, start + vxyLen);
          const z = w.slice(start + vxyLen);

          const pump = (i: number) => `${u}${v.repeat(i)}${x}${y.repeat(i)}${z}`;
          const pumped = pump(chosenI);
          const stillInL = lang.membership(pumped);

          let breakingI: number | null = null;
          for (const testI of [0, 2, 3]) {
            if (!lang.membership(pump(testI))) {
              breakingI = testI;
              break;
            }
          }

          decompositions.push({ u, v, x, y, z, pumped, stillInL, breakingI });
        }
      }
    }
  }

  const allBrokenByChosenI = decompositions.length > 0 && decompositions.every((d) => !d.stillInL);
  const allBrokenBySomeI = decompositions.length > 0 && decompositions.every((d) => d.breakingI !== null);

  return { validW: true, decompositions, allBrokenByChosenI, allBrokenBySomeI };
}