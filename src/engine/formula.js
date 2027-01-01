/* ---- formula reader, no eval ---- */
const reciprocal = f => x => 1 / f(x),
  ONE = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    sec: reciprocal(Math.cos),
    csc: reciprocal(Math.sin),
    cot: reciprocal(Math.tan),
    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    abs: Math.abs,
    exp: Math.exp,
    ln: Math.log,
    log: Math.log10,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    arcsin: Math.asin,
    arccos: Math.acos,
    arctan: Math.atan,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    sign: Math.sign,
  },
  /* these take more numbers, with commas between them */
  MORE = { min: Math.min, max: Math.max, mod: (a, b) => a - b * Math.floor(a / b) };
/** The names of all functions that a formula knows. */
export const FUNCTIONS = [...Object.keys(ONE), ...Object.keys(MORE)];

/** Splits "cos(t), max(t, 1)" at the commas that aren't inside brackets. */
export function parts(text) {
  const out = [''];
  let deep = 0;
  for (const c of text) {
    if (c === '(') deep++;
    if (c === ')') deep--;
    if (c === ',' && !deep) out.push('');
    else out[out.length - 1] += c;
  }
  return out;
}
/** What to say about a formula that can't be read: the name of the function that it doesn't know, if that is why. */
export const why = e =>
  e?.unknown ? ` There is no function called "${e.unknown}". You can make it: let ${e.unknown}(x) = x^2 + 1` : '';

/**
 * Makes a function out of "f(x) = x^2 + 1" for the formulas that come later. "own" holds them by name, and names and values
 * are the numbers that the script has given a name.
 */
export function ownFunction(name, inputs, text, own, names = [], values = []) {
  const f = formula(text, [...inputs, ...names], own),
    kept = [...values];
  own.set(name, { size: inputs.length, run: (...given) => f(...given, ...kept) });
}

/** Turns text such as "x^2 - 1" into a function. Other letters can stand for the numbers it takes. Throws if it can't be read. */
export function formula(s, letters = ['x'], own = new Map()) {
  const words =
    s
      .toLowerCase()
      .replace(/^\s*(?:[yz]|[a-z]\s*\([a-z\s,]*\))\s*=/, '')
      /* the way it looks on paper: x², 2 × 3, √x */
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + [...m].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''))
      .replace(/[×·]/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/√/g, 'sqrt ')
      .match(/\d+\.?\d*|\.\d+|[a-z]+|\S/g) || [];
  let i = 0;
  /* "xy" means x times y, unless it is the name of something */
  const single = [...letters, 'e'],
    F = ONE,
    several = k => own.get(k)?.run ?? (Object.hasOwn(MORE, k) ? MORE[k] : null);
  const t = words.flatMap(w =>
    /^[a-z]{2,}$/.test(w) && !Object.hasOwn(F, w) && !several(w) && w !== 'pi' && [...w].every(c => single.includes(c))
      ? [...w]
      : [w],
  );
  const sum = () => {
    let a = mul();
    while (t[i] === '+' || t[i] === '-') {
      const o = t[i++],
        l = a,
        r = mul();
      a = o === '+' ? x => l(x) + r(x) : x => l(x) - r(x);
    }
    return a;
  };
  const mul = () => {
    let a = neg();
    while (i < t.length && !'+-),'.includes(t[i])) {
      const o = t[i];
      if (o === '*' || o === '/') i++;
      const l = a,
        r = neg();
      a = o === '/' ? x => l(x) / r(x) : x => l(x) * r(x);
    }
    return a;
  };
  const neg = () => {
    if (t[i] === '-') {
      i++;
      const a = neg();
      return x => -a(x);
    }
    return pow();
  };
  const pow = () => {
    const a = atom();
    if (t[i] === '^') {
      i++;
      const b = neg();
      return x => Math.pow(a(x), b(x));
    }
    return a;
  };
  const atom = () => {
    const k = t[i++];
    if (k === '(') {
      const a = sum();
      if (t[i++] !== ')') throw 0;
      return a;
    }
    /* every step gets all the numbers, and a letter picks its own */
    if (letters.includes(k) && !(own.has(k) && t[i] === '(')) {
      const n = letters.indexOf(k);
      return x => x[n];
    }
    if (k === 'pi' || k === 'π') return () => Math.PI;
    if (k === 'e') return () => Math.E;
    if (k !== undefined && Object.hasOwn(F, k)) {
      /* sin(x), sin x, sin 2x and sin^2 x */
      let power = null;
      if (t[i] === '^') {
        i++;
        power = atom();
      }
      let a;
      if (t[i] === '(') a = atom();
      else {
        a = pow();
        while (i < t.length && !'+-*/),'.includes(t[i]) && !Object.hasOwn(F, t[i])) {
          const l = a,
            r = pow();
          a = x => l(x) * r(x);
        }
      }
      return power ? x => F[k](a(x)) ** power(x) : x => F[k](a(x));
    }
    if (k !== undefined && !isNaN(k)) return () => +k;
    if (several(k)) {
      const run = several(k),
        given = [];
      if (t[i++] !== '(') throw 0;
      do given.push(sum());
      while (t[i++] === ',');
      if (t[i - 1] !== ')' || given.length !== (own.get(k)?.size ?? (k === 'mod' ? 2 : Math.max(2, given.length)))) throw 0;
      return x => run(...given.map(f => f(x)));
    }
    throw /^[a-z]{2,}$/.test(k) || t[i] === '(' ? { unknown: k } : 0;
  };
  const f = sum();
  if (i < t.length) throw 0;
  return (...numbers) => f(numbers);
}
