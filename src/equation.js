/* Sets equations. Every piece is a box with a width, a height above the line, a depth below it, and a way to draw it.
   Two ways of writing are understood: a plain one, "frac(a, b)", and LaTeX, "\frac{a}{b}". */

const GREEK = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'φ',
  varphi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Xi: 'Ξ',
  Pi: 'Π',
  Sigma: 'Σ',
  Phi: 'Φ',
  Psi: 'Ψ',
  Omega: 'Ω',
};
/* the plain way knows fewer names, so that ordinary words stay words */
const PLAIN = {
  pi: 'π',
  theta: 'θ',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  Delta: 'Δ',
  lambda: 'λ',
  mu: 'μ',
  sigma: 'σ',
  omega: 'ω',
  phi: 'φ',
  rho: 'ρ',
  sum: 'Σ',
  infinity: '∞',
};
const UPRIGHT = ['sin', 'cos', 'tan', 'log', 'ln', 'or', 'and', 'if', 'lim', 'max', 'min'];
const NAMES = [
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'sinh',
  'cosh',
  'tanh',
  'arcsin',
  'arccos',
  'arctan',
  'log',
  'ln',
  'exp',
  'det',
  'dim',
  'ker',
  'gcd',
  'deg',
  'arg',
];
const LIMITS = { lim: 'lim', max: 'max', min: 'min', sup: 'sup', inf: 'inf', sum: '∑', prod: '∏', bigcup: '⋃', bigcap: '⋂' };
const INTEGRALS = { int: '∫', iint: '∬', iiint: '∭', oint: '∮' };
const JOINS = {
  cdot: '·',
  times: '×',
  div: '÷',
  pm: '±',
  mp: '∓',
  leq: '≤',
  le: '≤',
  geq: '≥',
  ge: '≥',
  neq: '≠',
  ne: '≠',
  approx: '≈',
  equiv: '≡',
  sim: '∼',
  propto: '∝',
  to: '→',
  rightarrow: '→',
  leftarrow: '←',
  Rightarrow: '⇒',
  implies: '⇒',
  Leftrightarrow: '⇔',
  iff: '⇔',
  mapsto: '↦',
  in: '∈',
  notin: '∉',
  subset: '⊂',
  subseteq: '⊆',
  cup: '∪',
  cap: '∩',
  circ: '∘',
  oplus: '⊕',
  otimes: '⊗',
  wedge: '∧',
  vee: '∨',
  perp: '⊥',
  parallel: '∥',
  ll: '≪',
  gg: '≫',
};
const SIGNS = {
  infty: '∞',
  partial: '∂',
  nabla: '∇',
  forall: '∀',
  exists: '∃',
  emptyset: '∅',
  hbar: 'ℏ',
  ell: 'ℓ',
  ldots: '…',
  dots: '…',
  cdots: '⋯',
  vdots: '⋮',
  ddots: '⋱',
  degree: '°',
  prime: '′',
  angle: '∠',
  triangle: '△',
  langle: '⟨',
  rangle: '⟩',
  '%': '%',
  $: '$',
  '#': '#',
  '&': '&',
  _: '_',
  '{': '{',
  '}': '}',
  '|': '‖',
};
const SPACES = { ',': 0.17, ':': 0.22, ';': 0.28, ' ': 0.25, '!': -0.1, quad: 1, qquad: 2 };
const SETS = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', P: 'ℙ', E: '𝔼' };
const ACCENTS = { vec: 1, hat: 1, bar: 1, overline: 1, dot: 1, ddot: 1, tilde: 1, underline: 1 };
const FONT = '"STIX Two Text", "Times New Roman", Georgia, "Liberation Serif", serif';
const oops = message => {
  throw new Error(message);
};

/** Makes the typesetter for one canvas context. */
export function typesetter(g) {
  /* boxes draw through this, so that the same boxes can be drawn or taken apart */
  const canvasPen = {
    glyph(text, x, y, size, look) {
      g.font = `${look}${size}px ${FONT}`;
      g.fillText(text, x, y);
    },
    line(width, points) {
      g.lineWidth = width;
      g.beginPath();
      points.forEach((q, k) => (k ? g.lineTo(...q) : g.moveTo(...q)));
      g.stroke();
    },
  };
  let pen = canvasPen;

  function box(src, size) {
    src = src.replace(/->/g, '→');
    const latex = /[\\{]/.test(src);
    const upright = !latex && src.includes('→'); // chemistry
    let i = 0;

    /* ---- the pieces ---- */
    const glyph = (t, s, italic, pad = 0, bold = false) => {
      const look = `${italic && !upright ? 'italic ' : ''}${bold ? '700 ' : ''}`;
      g.font = `${look}${s}px ${FONT}`;
      return { w: g.measureText(t).width + pad * 2, up: s * 0.72, dn: s * 0.22, d: (x, y) => pen.glyph(t, x + pad, y, s, look) };
    };
    const gap = w => ({ w, up: 0, dn: 0, d() {} });
    const row = a => ({
      w: a.reduce((q, b) => q + b.w, 0),
      up: Math.max(0, ...a.map(b => b.up)),
      dn: Math.max(0, ...a.map(b => b.dn)),
      d: (x, y) => a.forEach(b => (b.d(x, y), (x += b.w))),
    });
    const line = (s, ...p) => pen.line(Math.max(2, s * 0.055), p);
    const bow = (s, a, c, b) =>
      line(
        s,
        ...Array.from({ length: 13 }, (_, k) =>
          [0, 1].map(j => (1 - k / 12) ** 2 * a[j] + 2 * (1 - k / 12) * (k / 12) * c[j] + (k / 12) ** 2 * b[j]),
        ),
      );
    const frac = (a, b, s) => {
      const w = Math.max(a.w, b.w) + s * 0.3,
        m = s * 0.27,
        k = s * 0.16;
      return {
        w: w + s * 0.16,
        up: m + k + a.dn + a.up,
        dn: b.up + b.dn + k - m,
        d: (x, y) => {
          x += s * 0.08;
          line(s, [x, y - m], [x + w, y - m]);
          a.d(x + (w - a.w) / 2, y - m - k - a.dn);
          b.d(x + (w - b.w) / 2, y - m + k + b.up);
        },
      };
    };
    const root = (a, s, degree) => {
      const lead = degree ? Math.max(0, degree.w - s * 0.25) : 0;
      return {
        w: a.w + s * 0.72 + lead,
        up: a.up + s * 0.2,
        dn: a.dn,
        d: (x, y) => {
          x += lead;
          const t = y - a.up - s * 0.13;
          line(
            s,
            [x + s * 0.05, y - s * 0.25],
            [x + s * 0.18, y - s * 0.32],
            [x + s * 0.34, y + a.dn],
            [x + s * 0.55, t],
            [x + a.w + s * 0.66, t],
          );
          a.d(x + s * 0.6, y);
          degree?.d(x + s * 0.25 - degree.w, y - s * 0.45);
        },
      };
    };
    /* brackets of any height; "." stands for no bracket */
    const fence = (a, s, left, right) => {
      const flat = a.up < s * 1.05 && a.dn < s * 0.5 && !'{}|‖'.includes(left + right);
      if (flat) return row([left === '.' ? gap(0) : glyph(left, s), a, right === '.' ? gap(0) : glyph(right, s)]);
      const top = a.up + s * 0.06,
        low = a.dn + s * 0.06,
        side = s * 0.3;
      const draw = (kind, x, y, k) => {
        const [t, b, m] = [y - top, y + low, y + (low - top) / 2],
          out = x - k * s * 0.08,
          inn = x + k * s * 0.1;
        if ('()'.includes(kind)) bow(s, [inn, t], [x - k * s * 0.18, m], [inn, b]);
        else if ('[]'.includes(kind)) line(s, [inn, t], [out, t], [out, b], [inn, b]);
        else if ('⟨⟩'.includes(kind)) line(s, [inn, t], [out, m], [inn, b]);
        else if (kind === '|') line(s, [x, t], [x, b]);
        else if (kind === '‖') (line(s, [x - s * 0.05, t], [x - s * 0.05, b]), line(s, [x + s * 0.05, t], [x + s * 0.05, b]));
        else if ('{}'.includes(kind)) {
          (bow(s, [inn, t], [x, t], [x, t + s * 0.16]),
            line(s, [x, t + s * 0.16], [x, m - s * 0.12]),
            bow(s, [x, m - s * 0.12], [x, m], [out - k * s * 0.04, m]));
          (bow(s, [out - k * s * 0.04, m], [x, m], [x, m + s * 0.12]),
            line(s, [x, m + s * 0.12], [x, b - s * 0.16]),
            bow(s, [x, b - s * 0.16], [x, b], [inn, b]));
        }
      };
      const lw = left === '.' ? 0 : side,
        rw = right === '.' ? 0 : side;
      return {
        w: a.w + lw + rw,
        up: top,
        dn: low,
        d: (x, y) => (lw && draw(left, x + s * 0.14, y, 1), a.d(x + lw, y), rw && draw(right, x + lw + a.w + s * 0.16, y, -1)),
      };
    };
    const scripts = (last, hi, lo, s) => {
      const rise = Math.max(s * 0.38, last.up - s * 0.34),
        drop = Math.max(s * 0.2, last.dn);
      return {
        w: last.w + Math.max(hi?.w ?? 0, lo?.w ?? 0) + s * 0.05,
        up: Math.max(last.up, hi ? rise + hi.up : 0),
        dn: Math.max(last.dn, lo ? drop + lo.dn : 0),
        d: (x, y) => (last.d(x, y), hi?.d(x + last.w + s * 0.04, y - rise), lo?.d(x + last.w, y + drop)),
      };
    };
    const stacked = (last, hi, lo, s) => {
      const w = Math.max(last.w, hi?.w ?? 0, lo?.w ?? 0),
        k = s * 0.1;
      return {
        w: w + s * 0.16,
        up: last.up + (hi ? k + hi.up + hi.dn : 0),
        dn: last.dn + (lo ? k + lo.up + lo.dn : 0),
        d: (x, y) => {
          x += s * 0.08;
          last.d(x + (w - last.w) / 2, y);
          hi?.d(x + (w - hi.w) / 2, y - last.up - k - hi.dn);
          lo?.d(x + (w - lo.w) / 2, y + last.dn + k + lo.up);
        },
      };
    };
    const grid = (rows, s, align = 'center') => {
      const columns = Math.max(...rows.map(r => r.length)),
        space = s * 0.6,
        lead = s * 0.28;
      const wide = Array.from({ length: columns }, (_, c) => Math.max(...rows.map(r => r[c]?.w ?? 0)));
      const high = rows.map(r => [Math.max(s * 0.7, ...r.map(b => b.up)), Math.max(s * 0.2, ...r.map(b => b.dn))]);
      const total = high.reduce((q, [u, d]) => q + u + d, 0) + lead * (rows.length - 1),
        up = total / 2 + s * 0.25;
      return {
        w: wide.reduce((q, w) => q + w, 0) + space * (columns - 1),
        up,
        dn: total - up,
        d: (x, y) => {
          let top = y - up;
          rows.forEach((r, j) => {
            let at = x;
            r.forEach(
              (b, c) => (b.d(at + (align === 'left' ? 0 : (wide[c] - b.w) / 2), top + high[j][0]), (at += wide[c] + space)),
            );
            top += high[j][0] + high[j][1] + lead;
          });
        },
      };
    };
    const accent = (kind, a, s) => ({
      w: a.w,
      up: a.up + (kind === 'underline' ? 0 : s * 0.24),
      dn: a.dn + (kind === 'underline' ? s * 0.12 : 0),
      d: (x, y) => {
        a.d(x, y);
        const t = y - Math.min(a.up, s * 0.72 + Math.max(0, a.up - s * 0.72)) - s * 0.08,
          m = x + a.w / 2 + s * 0.03,
          h = s * 0.13;
        if (kind === 'vec')
          (line(s, [x, t], [x + a.w, t]), line(s, [x + a.w - h, t - h * 0.7], [x + a.w, t], [x + a.w - h, t + h * 0.7]));
        else if (kind === 'hat') line(s, [m - h, t + h * 0.4], [m, t - h * 0.6], [m + h, t + h * 0.4]);
        else if (kind === 'tilde')
          (bow(s, [m - h * 1.2, t + h * 0.3], [m - h * 0.5, t - h], [m, t]),
            bow(s, [m, t], [m + h * 0.5, t + h], [m + h * 1.2, t - h * 0.3]));
        else if (kind === 'underline') line(s, [x, y + a.dn + s * 0.06], [x + a.w, y + a.dn + s * 0.06]);
        else if (kind === 'dot') pen.glyph('.', m - s * 0.12, t + s * 0.05, s, '');
        else if (kind === 'ddot') pen.glyph('..', m - s * 0.24, t + s * 0.05, s, '');
        else line(s, [x + s * 0.03, t], [x + a.w, t]);
      },
    });
    const sign = (c, s, start) => glyph({ '-': '−', '*': '×' }[c] || c, s, false, start && c !== '=' ? s * 0.02 : s * 0.2);
    const isSign = c => '+-−*×·÷=<>≈≤≥≠±→'.includes(c);
    const skip = () => {
      while (src[i] === ' ' || src[i] === '~') i++;
    };

    /* ---- the plain way ---- */
    const need = c => {
      skip();
      if (src[i] !== c) oops(`The equation is missing "${c}".`);
      i++;
    };
    const small = s => {
      skip();
      if (src[i] === '(') {
        i++;
        const a = plain(s, ')');
        need(')');
        return a;
      }
      const m = src.slice(i).match(/^-?(\d+(\.\d+)?|[A-Za-z]+)/);
      if (m) {
        const w = PLAIN[m[0]] ? m[0] : /[A-Za-z]/.test(m[0]) ? m[0].match(/^-?[A-Za-z]/)[0] : m[0];
        i += w.length;
        return glyph((PLAIN[w] || w).replace('-', '−'), s, /[A-Za-z]/.test(w));
      }
      if (i >= src.length) oops('The equation ends too early.');
      return glyph(src[i++], s);
    };
    function plain(s, stop) {
      const out = [];
      let start = true;
      while (i < src.length && !stop.includes(src[i])) {
        const c = src[i];
        if (c === ' ') {
          i++;
          continue;
        }
        if (c === ')') oops('The equation has an extra ")".');
        if (c === '^' || c === '_') {
          const last = out.pop() || glyph('', s);
          let hi, lo;
          while (src[i] === '^' || src[i] === '_') src[i++] === '^' ? (hi = small(s * 0.64)) : (lo = small(s * 0.64));
          out.push(scripts(last, hi, lo, s));
          start = false;
        } else if (c === '(') {
          i++;
          const a = plain(s, ')');
          need(')');
          out.push(fence(a, s, '(', ')'));
          start = false;
        } else if (/[A-Za-z]/.test(c)) {
          const w = src.slice(i).match(/^[A-Za-z]+/)[0];
          i += w.length;
          const call = src[i] === '(';
          if (w === 'frac' && call) {
            i++;
            const a = plain(s * 0.9, ',');
            need(',');
            const b = plain(s * 0.9, ')');
            need(')');
            out.push(frac(a, b, s));
          } else if (w === 'sqrt' && call) {
            i++;
            const a = plain(s, ')');
            need(')');
            out.push(root(a, s));
          } else if (PLAIN[w]) out.push(glyph(PLAIN[w], s));
          else if (UPRIGHT.includes(w)) out.push(glyph(w, s, false, ['or', 'and', 'if'].includes(w) ? s * 0.28 : s * 0.08));
          else if (w.length > 3) out.push(glyph(w, s, false, s * 0.1));
          else for (const q of w) out.push(glyph(q, s, true));
          start = false;
        } else if (/[\d.]/.test(c)) {
          const n = src.slice(i).match(/^[\d.]+/)[0];
          i += n.length;
          out.push(glyph(n, s));
          start = false;
        } else if (isSign(c)) {
          i++;
          out.push(sign(c, s, start));
          start = true;
        } else {
          i++;
          out.push(glyph(c, s, false, c === ',' ? s * 0.06 : 0));
          start = c === ',' || c === '/';
        }
      }
      if (!out.length) oops('Part of the equation is empty.');
      return row(out);
    }

    /* ---- LaTeX ---- */
    const command = () => src.slice(i).match(/^\\([A-Za-z]+|.)/)?.[1];
    const group = s => {
      skip();
      if (src[i] === '{') {
        i++;
        const a = tex(s, () => src[i] === '}');
        if (src[i] !== '}') oops('The equation is missing "}".');
        i++;
        return a;
      }
      if (i >= src.length) oops('The equation ends too early.');
      return atom(s).b;
    };
    const words = () => {
      skip();
      const m = src.slice(i).match(/^\{([^{}]*)\}/);
      if (!m) oops('Write words in an equation like: \\text{if}');
      i += m[0].length;
      return m[1];
    };
    const bracket = () => {
      skip();
      const c = command();
      if (src[i] === '\\') {
        i += c.length + 1;
        return (
          { '{': '{', '}': '}', langle: '⟨', rangle: '⟩', '|': '‖', lvert: '|', rvert: '|', vert: '|' }[c] ??
          oops(`The bracket "\\${c}" isn't known.`)
        );
      }
      return '()[]|.'.includes(src[i]) ? src[i++] : oops('\\left and \\right need a bracket after them.');
    };
    function matrix(s) {
      const kind = words(),
        ends = { matrix: '..', pmatrix: '()', bmatrix: '[]', Bmatrix: '{}', vmatrix: '||', cases: '{.', aligned: '..' }[kind];
      if (!ends) oops(`\\begin{${kind}} isn't known. Use matrix, pmatrix, bmatrix, vmatrix, cases or aligned.`);
      const rows = [[]],
        inner = kind === 'cases' || kind === 'aligned' ? s : s * 0.9;
      const over = () => src[i] === '&' || ['\\', 'end'].includes(command());
      for (;;) {
        skip();
        rows.at(-1).push(over() || i >= src.length ? gap(0) : tex(inner, over));
        if (src[i] === '&') i++;
        else if (command() === '\\') {
          i += 2;
          skip();
          if (command() === 'end') continue;
          rows.push([]);
        } else break;
      }
      if (command() !== 'end') oops(`The equation is missing \\end{${kind}}.`);
      i += 4;
      if (words() !== kind) oops(`\\begin{${kind}} and its \\end don't match.`);
      return fence(grid(rows, s, kind === 'cases' || kind === 'aligned' ? 'left' : 'center'), s, ends[0], ends[1]);
    }
    /* one thing, and how it joins its neighbors */
    function atom(s, start = true) {
      const c = src[i];
      if (c === '{') return { b: group(s) };
      if (c !== '\\') {
        if (c === '}') oops('The equation has an extra "}".');
        if (/\d/.test(c)) {
          const n = src.slice(i).match(/^\d+(\.\d+)?/)[0];
          i += n.length;
          return { b: glyph(n, s) };
        }
        i++;
        if (isSign(c)) return { b: sign(c, s, start), join: true };
        return {
          b: glyph(c === "'" ? '′' : c, s, /[A-Za-z]/.test(c), c === ',' ? s * 0.08 : 0),
          join: c === ',' || c === '(' || c === '[' || c === '|',
        };
      }
      const name = command();
      if (!name) oops('The equation ends with "\\".');
      i += name.length + 1;
      if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
        const k = name === 'tfrac' ? 0.65 : 0.9,
          a = group(s * k);
        return { b: frac(a, group(s * k), s) };
      }
      if (name === 'binom') {
        const a = group(s * 0.8);
        return { b: fence(grid([[a], [group(s * 0.8)]], s * 0.8), s, '(', ')') };
      }
      if (name === 'sqrt') {
        skip();
        let degree;
        if (src[i] === '[') {
          i++;
          degree = tex(s * 0.5, () => src[i] === ']');
          i++;
        }
        return { b: root(group(s), s, degree) };
      }
      if (['text', 'mathrm', 'operatorname', 'textbf', 'mathbf', 'boldsymbol'].includes(name))
        return { b: glyph(words(), s, false, 0, /b/.test(name) && name !== 'mathrm') };
      if (name === 'mathbb') {
        const w = words();
        return { b: glyph(SETS[w] ?? w, s) };
      }
      if (name === 'left') {
        const l = bracket(),
          a = tex(s, () => command() === 'right');
        if (command() !== 'right') oops('\\left needs a \\right.');
        i += 6;
        return { b: fence(a, s, l, bracket()) };
      }
      if (name === 'begin') return { b: matrix(s) };
      if (Object.hasOwn(ACCENTS, name)) return { b: accent(name, group(s), s) };
      if (Object.hasOwn(LIMITS, name)) {
        const big = LIMITS[name].length === 1,
          b = glyph(LIMITS[name], big ? s * 1.45 : s, false, big ? 0 : s * 0.06);
        /* large signs sit around the middle of the line */
        return { b: big ? { ...b, up: s * 0.95, dn: s * 0.45, d: (x, y) => b.d(x, y + s * 0.2) } : b, limits: true };
      }
      if (Object.hasOwn(INTEGRALS, name)) {
        const b = glyph(INTEGRALS[name], s * 1.6, false, s * 0.04);
        return { b: { ...b, up: s * 1.1, dn: s * 0.5, d: (x, y) => b.d(x, y + s * 0.25) } };
      }
      if (Object.hasOwn(GREEK, name)) return { b: glyph(GREEK[name], s, /^[a-z]/.test(name)) };
      if (NAMES.includes(name)) return { b: glyph(name, s, false, s * 0.08) };
      if (Object.hasOwn(JOINS, name))
        return { b: glyph(JOINS[name], s, false, start && 'pm mp'.includes(name) ? s * 0.02 : s * 0.2), join: true };
      if (Object.hasOwn(SIGNS, name)) return { b: glyph(SIGNS[name], s) };
      if (Object.hasOwn(SPACES, name)) return { b: gap(SPACES[name] * s) };
      if (name === 'displaystyle' || name === 'limits') return { b: gap(0) };
      return oops(`"\\${name}" isn't a LaTeX command this tool knows.`);
    }
    function tex(s, stop) {
      const out = [];
      let start = true;
      for (skip(); i < src.length && !stop(); skip()) {
        let { b, join, limits } = '^_'.includes(src[i]) ? { b: glyph('', s) } : atom(s, start);
        let hi, lo;
        for (skip(); src[i] === '^' || src[i] === '_' || src[i] === "'"; skip()) {
          const k = src[i++];
          if (k === '^') hi = group(s * 0.64);
          else if (k === '_') lo = group(s * 0.64);
          else hi = row([...(hi ? [hi] : []), glyph('′', s * 0.8)]);
        }
        if (hi || lo) b = (limits ? stacked : scripts)(b, hi, lo, s);
        out.push(b);
        start = !!join;
      }
      if (!out.length) oops('Part of the equation is empty.');
      return row(out);
    }

    if (!latex) return plain(size, '');
    const all = tex(size, () => false);
    return all;
  }

  /* taking an equation apart measures every piece, so the last few are kept */
  const kept = new Map();
  function pieces(src, size) {
    const key = `${size}|${src}`;
    if (!kept.has(key)) {
      if (kept.size > 60) kept.clear();
      const e = box(src, size),
        glyphs = [],
        lines = [];
      pen = {
        glyph: (text, x, y, size, look) => glyphs.push({ text, x, y, size, look }),
        line: (width, points) => lines.push({ width, points }),
      };
      try {
        e.d(-e.w / 2, (e.up - e.dn) / 2);
      } finally {
        pen = canvasPen;
      }
      kept.set(key, { glyphs, lines });
    }
    return kept.get(key);
  }
  /* pairs up the pieces two equations share: first in reading order, then any that are left */
  function pairs(a, b) {
    const n = a.length,
      m = b.length,
      best = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        best[i][j] = a[i].text === b[j].text ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    const to = new Map(),
      used = new Set();
    for (let i = 0, j = 0; i < n && j < m;) {
      if (a[i].text === b[j].text) (to.set(i, j), used.add(j), i++, j++);
      else best[i + 1][j] >= best[i][j + 1] ? i++ : j++;
    }
    a.forEach((q, i) => {
      if (to.has(i)) return;
      const j = b.findIndex((r, j) => !used.has(j) && r.text === q.text);
      if (j >= 0) (to.set(i, j), used.add(j));
    });
    return { to, used };
  }

  /* colors the pieces that spell out a part, wherever that part appears */
  function tinted(src, size, tints) {
    const { glyphs } = pieces(src, size),
      colors = glyphs.map(() => null);
    for (const { part, color } of tints ?? []) {
      const want = pieces(part, size).glyphs.map(q => q.text);
      for (let i = 0; want.length && i + want.length <= glyphs.length; i++)
        if (want.every((t, k) => glyphs[i + k].text === t)) want.forEach((_, k) => (colors[i + k] = color));
    }
    return colors;
  }

  /* the box around the nth place where a part appears, from the middle of the equation */
  function spot(src, size, part, nth = 1) {
    const { glyphs, lines } = pieces(src, size),
      want = part && pieces(part, size).glyphs.map(q => q.text);
    let first = -1;
    if (want)
      for (let i = 0; want.length && i + want.length <= glyphs.length && first < 0; i++)
        if (want.every((t, k) => glyphs[i + k].text === t) && --nth === 0) first = i;
    if (want && first < 0) return null;
    const mine = (want ? glyphs.slice(first, first + want.length) : glyphs).filter(q => q.text.trim());
    if (!mine.length) return null;
    const boxes = mine.map(q => {
      g.font = `${q.look}${q.size}px ${FONT}`;
      return [
        q.x,
        q.y - q.size * 0.74,
        q.x + g.measureText(q.text).width,
        q.y + q.size * (/[gjpqy()[\]{}|,∫]/.test(q.text) ? 0.22 : 0.04),
      ];
    });
    const out = [Math.min, Math.min, Math.max, Math.max].map((f, k) => f(...boxes.map(q => q[k])));
    /* roots and fraction bars that lie over the part count too */
    for (const { points } of lines) {
      const [x0, x1] = [Math.min, Math.max].map(f => f(...points.map(q => q[0]))),
        [y0, y1] = [Math.min, Math.max].map(f => f(...points.map(q => q[1])));
      if (x0 >= out[0] - size * 0.75 && x1 <= out[2] + size * 0.2 && y1 >= out[1] - size * 0.3 && y0 <= out[3]) {
        out[0] = Math.min(out[0], x0);
        out[1] = Math.min(out[1], y0);
        out[2] = Math.max(out[2], x1);
      }
    }
    return out;
  }

  return {
    spot,
    /** Whether a part appears in an equation. */
    has: (src, part) => tinted(src, 80, [{ part, color: 'x' }]).includes('x'),
    /** Measures an equation, and draws it with d(x, y) from its left end on the line. */
    equation: box,
    /** Draws the way from one equation to another, centered on 0, 0. Shared pieces travel; the others fade. */
    morph(from, fromSize, to, toSize, p, alpha, { tints = [], base, blend } = {}) {
      const a = pieces(from, fromSize),
        b = pieces(to, toSize),
        mix = (x, y) => x + (y - x) * p,
        { to: match, used } = pairs(a.glyphs, b.glyphs);
      const out = alpha * Math.max(0, 1 - p * 2.2),
        inn = alpha * Math.max(0, p * 2.2 - 1.2);
      const colors = [tinted(from, fromSize, tints[0]), tinted(to, toSize, tints[1])];
      const put = (q, k, color) => {
        if (k <= 0) return;
        g.globalAlpha = k;
        if (base) g.fillStyle = color ?? base;
        canvasPen.glyph(q.text, q.x, q.y, q.size, q.look);
      };
      a.glyphs.forEach((q, i) => {
        const r = b.glyphs[match.get(i)];
        if (!r) return put(q, out, colors[0][i]);
        const [one, two] = [colors[0][i], colors[1][match.get(i)]];
        put(
          { ...q, x: mix(q.x, r.x), y: mix(q.y, r.y), size: mix(q.size, r.size), look: p < 0.5 ? q.look : r.look },
          alpha,
          one || two ? blend(one ?? base, two ?? base, p) : null,
        );
      });
      b.glyphs.forEach((q, j) => used.has(j) || put(q, inn, colors[1][j]));
      if (base) g.fillStyle = base;
      const same = a.lines.length === b.lines.length && a.lines.every((q, i) => q.points.length === b.lines[i].points.length);
      const stroke = (q, k) => k > 0 && ((g.globalAlpha = k), canvasPen.line(q.width, q.points));
      if (same)
        a.lines.forEach((q, i) =>
          stroke({ width: q.width, points: q.points.map((v, k) => [0, 1].map(c => mix(v[c], b.lines[i].points[k][c]))) }, alpha),
        );
      else (a.lines.forEach(q => stroke(q, out)), b.lines.forEach(q => stroke(q, inn)));
    },
  };
}
