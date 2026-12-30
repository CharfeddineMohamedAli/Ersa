/* ---- formula reader, no eval ---- */
/** Turns text such as "x^2 - 1" into a function. Other letters can stand for the numbers it takes. Throws if it can't be read. */
export function formula(s, letters = ['x']) {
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
  const F = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    sqrt: Math.sqrt,
    abs: Math.abs,
    exp: Math.exp,
    ln: Math.log,
    log: Math.log10,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    floor: Math.floor,
    round: Math.round,
    sign: Math.sign,
  };
  /* "xy" means x times y, unless it is the name of something */
  const single = [...letters, 'e'];
  const t = words.flatMap(w =>
    /^[a-z]{2,}$/.test(w) && !Object.hasOwn(F, w) && w !== 'pi' && [...w].every(c => single.includes(c)) ? [...w] : [w],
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
    while (i < t.length && !'+-)'.includes(t[i])) {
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
    if (letters.includes(k)) {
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
        while (i < t.length && !'+-*/)'.includes(t[i]) && !Object.hasOwn(F, t[i])) {
          const l = a,
            r = pow();
          a = x => l(x) * r(x);
        }
      }
      return power ? x => F[k](a(x)) ** power(x) : x => F[k](a(x));
    }
    if (k !== undefined && !isNaN(k)) return () => +k;
    throw 0;
  };
  const f = sum();
  if (i < t.length) throw 0;
  return (...numbers) => f(numbers);
}
