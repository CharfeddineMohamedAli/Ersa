/* Molecules: how the common ones are built, taking them apart, and where every atom goes in a reaction. */
import { lerp, near, within } from '../engine/tools.js';

/* symbol: [color, radius in bond lengths] */
const ELEMENTS = {
  H: ['#f4f6fb', 0.29],
  C: ['#565d70', 0.4],
  N: ['#3f6df0', 0.39],
  O: ['#e8413c', 0.38],
  F: ['#8fdc5a', 0.36],
  Cl: ['#37b34a', 0.44],
  Br: ['#a5482f', 0.46],
  I: ['#7d3fa8', 0.5],
  S: ['#f0c22e', 0.44],
  P: ['#f08a24', 0.44],
  Na: ['#9a63e8', 0.48],
  K: ['#7b4fd0', 0.52],
  Li: ['#c07af0', 0.44],
  Mg: ['#3a9c5f', 0.47],
  Ca: ['#58b97c', 0.5],
  Fe: ['#d0703c', 0.47],
  Cu: ['#c8783c', 0.47],
  Zn: ['#8088b8', 0.47],
  Ag: ['#aab2c4', 0.48],
  Au: ['#e8b923', 0.48],
  Al: ['#a8a4b4', 0.47],
  Si: ['#c8a070', 0.45],
  He: ['#a8eaf0', 0.33],
  Ne: ['#8cd0f0', 0.38],
  Ar: ['#70b8e0', 0.42],
};

/* The first atom, then every other one as: the atom it is bonded to, its symbol, the direction in degrees (0 is right, 90 is
   down) and the bond: - single, = double, # triple, or ~ for ions, which only sit next to each other.
   "ring" closes a circle. The drawings are flat models, so the angles are not exact. */
const BUILT = {
  H2: 'H; 0 H 0 -',
  O2: 'O; 0 O 0 =',
  N2: 'N; 0 N 0 #',
  F2: 'F; 0 F 0 -',
  Cl2: 'Cl; 0 Cl 0 -',
  Br2: 'Br; 0 Br 0 -',
  I2: 'I; 0 I 0 -',
  HF: 'F; 0 H 180 -',
  HCl: 'Cl; 0 H 180 -',
  HBr: 'Br; 0 H 180 -',
  CO: 'C; 0 O 0 #',
  NO: 'N; 0 O 0 =',
  H2O: 'O; 0 H 38 -; 0 H 142 -',
  H2S: 'S; 0 H 44 -; 0 H 136 -',
  CO2: 'C; 0 O 0 =; 0 O 180 =',
  SO2: 'S; 0 O 30 =; 0 O 150 =',
  SO3: 'S; 0 O 270 =; 0 O 30 =; 0 O 150 =',
  NO2: 'N; 0 O 23 =; 0 O 157 -',
  O3: 'O; 0 O 32 =; 0 O 148 -',
  NH3: 'N; 0 H 20 -; 0 H 90 -; 0 H 160 -',
  CH4: 'C; 0 H 0 -; 0 H 90 -; 0 H 180 -; 0 H 270 -',
  H2O2: 'O; 0 O 0 -; 0 H 245 -; 1 H 65 -',
  HCN: 'C; 0 N 0 #; 0 H 180 -',
  C2H2: 'C; 0 C 0 #; 0 H 180 -; 1 H 0 -',
  C2H4: 'C; 0 C 0 =; 0 H 120 -; 0 H 240 -; 1 H 60 -; 1 H 300 -',
  C2H6: 'C; 0 C 0 -; 0 H 90 -; 0 H 180 -; 0 H 270 -; 1 H 0 -; 1 H 90 -; 1 H 270 -',
  C3H8: 'C; 0 C 0 -; 1 C 0 -; 0 H 90 -; 0 H 180 -; 0 H 270 -; 1 H 90 -; 1 H 270 -; 2 H 0 -; 2 H 90 -; 2 H 270 -',
  C4H10:
    'C; 0 C 0 -; 1 C 0 -; 2 C 0 -; 0 H 90 -; 0 H 180 -; 0 H 270 -; 1 H 90 -; 1 H 270 -; 2 H 90 -; 2 H 270 -; 3 H 0 -; 3 H 90 -; 3 H 270 -',
  CH2O: 'C; 0 O 270 =; 0 H 30 -; 0 H 150 -',
  CH3OH: 'C; 0 O 0 -; 0 H 90 -; 0 H 180 -; 0 H 270 -; 1 H 60 -',
  C2H5OH: 'C; 0 C 0 -; 1 O 0 -; 0 H 90 -; 0 H 180 -; 0 H 270 -; 1 H 90 -; 1 H 270 -; 2 H 60 -',
  CH3COOH: 'C; 0 C 0 -; 1 O 300 =; 1 O 60 -; 0 H 90 -; 0 H 180 -; 0 H 270 -; 3 H 0 -',
  H2CO3: 'C; 0 O 270 =; 0 O 30 -; 0 O 150 -; 2 H 90 -; 3 H 90 -',
  H2SO4: 'S; 0 O 270 =; 0 O 90 =; 0 O 0 -; 0 O 180 -; 3 H 60 -; 4 H 240 -',
  HNO3: 'N; 0 O 270 =; 0 O 30 -; 0 O 150 -; 3 H 90 -',
  NaCl: 'Na; 0 Cl 0 ~',
  KCl: 'K; 0 Cl 0 ~',
  NaF: 'Na; 0 F 0 ~',
  LiF: 'Li; 0 F 0 ~',
  MgO: 'Mg; 0 O 0 ~',
  CaO: 'Ca; 0 O 0 ~',
  NaOH: 'Na; 0 O 0 ~; 1 H 40 -',
  C6H6: 'ring C C C C C C ===; 0 H; 1 H; 2 H; 3 H; 4 H; 5 H',
  C6H12O6:
    'ring O C C C C C; 1 O -30; 1 H 30; 2 O 30; 2 H -30; 3 O 30; 3 H -30; 4 O -30; 4 H 30; 5 C 30; 5 H -30; 6 H 0; 8 H 0; 10 H 0; 12 H 0; 14 H 80; 14 H -80; 14 O 0; 22 H 0',
};
/* other ways to write them */
const ALSO = {
  CH4O: 'CH3OH',
  C2H6O: 'C2H5OH',
  CH3CH2OH: 'C2H5OH',
  C2H4O2: 'CH3COOH',
  HCHO: 'CH2O',
  water: 'H2O',
  hydrogen: 'H2',
  oxygen: 'O2',
  nitrogen: 'N2',
  chlorine: 'Cl2',
  ozone: 'O3',
  ammonia: 'NH3',
  methane: 'CH4',
  ethane: 'C2H6',
  ethene: 'C2H4',
  ethyne: 'C2H2',
  propane: 'C3H8',
  butane: 'C4H10',
  benzene: 'C6H6',
  methanol: 'CH3OH',
  ethanol: 'C2H5OH',
  alcohol: 'C2H5OH',
  vinegar: 'CH3COOH',
  'acetic acid': 'CH3COOH',
  glucose: 'C6H12O6',
  sugar: 'C6H12O6',
  salt: 'NaCl',
  'carbon dioxide': 'CO2',
  'carbon monoxide': 'CO',
  'sulfur dioxide': 'SO2',
  'hydrogen peroxide': 'H2O2',
  'hydrochloric acid': 'HCl',
  'sulfuric acid': 'H2SO4',
  'nitric acid': 'HNO3',
  'carbonic acid': 'H2CO3',
};
export const MOLECULES = Object.keys(BUILT);
export const MOLECULE_NAMES = Object.keys(ALSO).filter(k => /^[a-z ]+$/.test(k));

const at = (from, degrees, far) => {
  const t = (degrees * Math.PI) / 180;
  return [from[0] + far * Math.cos(t), from[1] + far * Math.sin(t)];
};
const reach = (a, b, bond) => (bond === '~' ? (ELEMENTS[a][1] + ELEMENTS[b][1]) * 0.98 : a === 'H' || b === 'H' ? 0.84 : 1.08);

/** One molecule: { atoms: [{ el, x, y }], bonds: [[i, j, kind]] }, around its own middle. */
export function build(formula) {
  if (Object.hasOwn(ELEMENTS, formula)) return { atoms: [{ el: formula, x: 0, y: 0 }], bonds: [] };
  const [first, ...rest] = BUILT[formula].split('; '),
    atoms = [],
    bonds = [];
  if (first.startsWith('ring')) {
    const words = first.split(' ').slice(1),
      doubles = words.at(-1)[0] === '=' ? words.pop().length : 0;
    words.forEach((el, i) => {
      const [x, y] = at([0, 0], i * 60 - 30, 1.08);
      atoms.push({ el, x, y, out: i * 60 - 30 });
      bonds.push([i, (i + 1) % 6, i % 2 === 0 && i / 2 < doubles ? '=' : '-']);
    });
  } else atoms.push({ el: first, x: 0, y: 0, out: 0 });
  for (const part of rest) {
    const [from, el, turn = '0', bond = '-'] = part.split(' '),
      a = atoms[from],
      /* on a ring, directions are counted from straight outward */
      out = (first.startsWith('ring') ? a.out : 0) + +turn,
      [x, y] = at([a.x, a.y], out, reach(a.el, el, bond));
    bonds.push([+from, atoms.length, bond]);
    atoms.push({ el, x, y, out });
  }
  const mid = k => (Math.min(...atoms.map(q => q[k])) + Math.max(...atoms.map(q => q[k]))) / 2,
    [mx, my] = [mid('x'), mid('y')];
  return { atoms: atoms.map(({ el, x, y }) => ({ el, x: x - mx, y: y - my })), bonds };
}

const nameOf = text => {
  const plain = text
    .trim()
    .replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c))
    .replace(/[_{}\s]+(?=\d)|[{}]/g, '');
  const known = [...Object.keys(ELEMENTS), ...MOLECULES],
    small = plain.toLowerCase();
  if (known.includes(plain)) return plain;
  if (Object.hasOwn(ALSO, plain)) return ALSO[plain];
  if (Object.hasOwn(ALSO, small)) return ALSO[small];
  /* "h2o" is fine when only one thing can be meant */
  const same = MOLECULES.filter(k => k.toLowerCase() === small);
  if (same.length === 1) return same[0];
  const hint = near(plain, [...MOLECULES, ...MOLECULE_NAMES]);
  throw new Error(`Ersa doesn't know how "${text.trim()}" is built.${hint || ` It knows ${MOLECULES.slice(0, 40).join(', ')}.`}`);
};

/** Whether something is a formula or a name that Ersa knows, and, with a second one, whether both are the same. */
export const isFormula = (text, other) => {
  try {
    return other === undefined ? !!nameOf(text) : nameOf(text) === nameOf(other);
  } catch {
    return false;
  }
};

/* how much farther apart the atoms are when molecules are taken apart. A crowd has less room for it */
const apartOf = atoms => (atoms.length > 20 ? 1.25 : 1.62);

/** "2H2 + O2" as one picture. "wide" says how much wider than high it may be. */
export function mixture(text, wide = 1.9) {
  if (!text.trim()) throw new Error('A molecule needs a formula in quotes, like: molecule w "H2O"');
  const list = text.split('+').flatMap(term => {
    const [, count, formula] = /^\s*(\d*)\s*(.*?)\s*$/s.exec(term);
    if (!formula) throw new Error('Write a reaction side like: 2H2 + O2');
    if (+count > 12) throw new Error('Use at most 12 of each molecule.');
    const name = nameOf(formula);
    return Array.from({ length: +count || 1 }, () => ({ name, ...build(name) }));
  });
  if (list.reduce((n, m) => n + m.atoms.length, 0) > 72) throw new Error('Use at most 72 atoms at once.');
  const room = 0.62,
    sizes = list.map(m => {
      const far = k => Math.max(...m.atoms.map(q => Math.abs(q[k]) + ELEMENTS[q.el][1]));
      return [far('x') * 2, far('y') * 2];
    });
  /* the number of rows that fits the screen best */
  let best = null;
  for (let rows = 1; rows <= list.length; rows++) {
    const per = Math.ceil(list.length / rows),
      lines = Array.from({ length: Math.ceil(list.length / per) }, (_, r) => list.map((_, i) => i).slice(r * per, (r + 1) * per)),
      w = Math.max(...lines.map(l => l.reduce((n, i) => n + sizes[i][0] + room, -room))),
      tall = lines.map(l => Math.max(...l.map(i => sizes[i][1]))),
      h = tall.reduce((n, t) => n + t + room, -room),
      need = Math.max(w / wide, h);
    if (!best || need < best.need - 1e-9) best = { need, lines, tall, w, h };
  }
  const atoms = [],
    bonds = [];
  let y = -best.h / 2;
  best.lines.forEach((l, r) => {
    let x = -l.reduce((n, i) => n + sizes[i][0] + room, -room) / 2;
    for (const i of l) {
      const start = atoms.length;
      for (const q of list[i].atoms) atoms.push({ el: q.el, x: x + sizes[i][0] / 2 + q.x, y: y + best.tall[r] / 2 + q.y });
      for (const [a, b, kind] of list[i].bonds) bonds.push([a + start, b + start, kind]);
      x += sizes[i][0] + room;
    }
    y += best.tall[r] + room;
  });
  const far = apartOf(atoms),
    one = Math.max(...atoms.map(q => ELEMENTS[q.el][1])),
    full = k => Math.max(...atoms.map(q => Math.abs(q[k]))) * far * 2 + one * 2;
  return { formula: list.map(m => m.name).join(' + '), atoms, bonds, w: full('x'), h: full('y') };
}

/** Small molecules are drawn large, and many of them together smaller. */
const sizeOf = ({ w, h }) => {
  const unit = Math.min(165, 1150 / w, 560 / h);
  return [w * unit, h * unit];
};

const count = mix => {
  const n = {};
  for (const { el } of mix.atoms) n[el] = (n[el] ?? 0) + 1;
  return n;
};
/** The new side of a reaction, with its atoms in the order of the old ones. Atoms can't appear or vanish. */
export function react(from, to) {
  const [A, B] = [count(from), count(to)];
  for (const el of new Set([...Object.keys(A), ...Object.keys(B)]))
    if ((A[el] ?? 0) !== (B[el] ?? 0))
      throw new Error(
        `Atoms can't appear or vanish: there ${A[el] === 1 ? 'is' : 'are'} ${A[el] ?? 0} ${el} before and ${B[el] ?? 0} ${el} after. Change the numbers in front, like: 2H2 + O2`,
      );
  /* every atom goes to the nearest free place of its kind */
  const pairs = from.atoms
      .flatMap((a, i) => to.atoms.map((b, j) => (a.el === b.el ? [Math.hypot(a.x - b.x, a.y - b.y), i, j] : null)))
      .filter(Boolean)
      .sort((p, q) => p[0] - q[0]),
    place = new Map(),
    used = new Set();
  for (const [, i, j] of pairs)
    if (!place.has(i) && !used.has(j)) {
      place.set(i, j);
      used.add(j);
    }
  const back = new Map([...place].map(([i, j]) => [j, i]));
  return {
    ...to,
    atoms: from.atoms.map((_, i) => to.atoms[place.get(i)]),
    bonds: to.bonds.map(([a, b, kind]) => [back.get(a), back.get(b), kind]),
  };
}

/** Draws a mixture on its way from a to b. The middle of the picture is at 0 0. */
function pen({ g, fitText, stage }) {
  const smooth = p => p * p * (3 - 2 * p);
  return (o, { from: a, p, part, al, col }) => {
    const { b } = o,
      painted = b.painted ? col : null,
      [A, B] = [a.mix, b.mix],
      u = [a.w / A.w, b.w / B.w],
      grow = o.w / (lerp(a.w, b.w, p) || 1),
      changes = A !== B || a.apart !== b.apart,
      /* first the bonds break, then the atoms travel, then the new bonds form */
      go = changes ? smooth(within((p - 0.12) / 0.76)) : 1,
      spread = q => (q.apart ? apartOf(q.mix.atoms) : 1),
      n = B.atoms.length,
      spots = B.atoms.map((to, i) => {
        const from = A.atoms[i] ?? to,
          late = within(part * (1 + 0.6) - (n > 1 ? (i / (n - 1)) * 0.6 : 0));
        return {
          el: to.el,
          x: lerp(from.x * u[0] * spread(a), to.x * u[1] * spread(b), go) * grow,
          y: lerp(from.y * u[0] * spread(a), to.y * u[1] * spread(b), go) * grow,
          r: ELEMENTS[to.el][1] * lerp(u[0], u[1], go) * grow * late,
          late,
        };
      }),
      unit = lerp(u[0], u[1], go) * grow;
    const key = ([i, j, kind]) => `${Math.min(i, j)} ${Math.max(i, j)} ${kind}`,
      [had, has] = [a.apart ? [] : A.bonds, b.apart ? [] : B.bonds],
      keep = new Set(has.map(key)),
      old = new Set(had.map(key));
    const stick = ([i, j, kind], k) => {
      if (kind === '~' || k <= 0) return;
      const [s, t] = [spots[i], spots[j]],
        far = Math.hypot(t.x - s.x, t.y - s.y) || 1,
        [nx, ny] = [-(t.y - s.y) / far, (t.x - s.x) / far],
        lines = { '-': [0], '=': [-0.1, 0.1], '#': [-0.17, 0, 0.17] }[kind];
      g.globalAlpha = al * k * Math.min(s.late, t.late);
      g.strokeStyle = stage.skin.soft;
      g.lineWidth = unit * (kind === '-' ? 0.13 : 0.085);
      for (const d of lines) {
        g.beginPath();
        g.moveTo(s.x + nx * d * unit, s.y + ny * d * unit);
        g.lineTo(t.x + nx * d * unit, t.y + ny * d * unit);
        g.stroke();
      }
    };
    g.translate(o.x, o.y);
    g.save();
    g.lineCap = 'butt';
    for (const q of had) if (!keep.has(key(q))) stick(q, 1 - within(p / 0.3));
    for (const q of has) stick(q, old.has(key(q)) ? 1 : within((p - 0.7) / 0.3));
    g.globalAlpha = al;
    for (const { el, x, y, r } of spots) {
      if (r <= 0) continue;
      const color = painted ?? ELEMENTS[el][0],
        light = g.createRadialGradient(x - r * 0.5, y - r * 0.55, r * 0.05, x, y, r);
      light.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
      light.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
      light.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = color;
      g.fill();
      g.fillStyle = light;
      g.fill();
      g.lineWidth = Math.max(1.5, r * 0.06);
      g.strokeStyle = stage.skin.soft;
      g.stroke();
      if (r > 9) {
        g.fillStyle = ['H', 'F', 'S', 'Au', 'He', 'Ne', 'Ar', 'Ag', 'Al', 'Si'].includes(el) && !painted ? '#1a1f2e' : '#ffffff';
        fitText(el, x, y + r * 0.04, r * (el.length > 1 ? 0.95 : 1.15), r * 1.7);
      }
    }
    g.restore();
  };
}

/* the atoms spread out over a wide picture, or over a tall one */
function setMolecule(stage, o, text) {
  o.mix = mixture(text, stage.W / (stage.F.floor - stage.F.top));
  o.formula = o.mix.formula;
  o.apart = false;
}

export const molecule = {
  glow: false,
  fits: true,
  /* "turn m into 2H2O" works without quotes */
  loose: true,
  size: o => sizeOf(o.mix),
  make(o, row) {
    const w = row.T[row.i++];
    if (!w?.q) row.die('A molecule needs a formula in quotes, like: molecule w "H2O"');
    setMolecule(row.stage, o, w.q);
  },
  turn(o, w, row) {
    if (w?.q === undefined) return false;
    const from = o.mix;
    setMolecule(row.stage, o, w.q);
    o.mix = react(from, o.mix);
    row.resize(o);
    row.dur = 3.2;
    row.hold = 0.6;
    return true;
  },
  pen,
};
