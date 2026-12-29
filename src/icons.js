/* Built-in icons, drawn for this project on a 100 by 100 grid.
   "area" paths are outlined and lightly filled. "line" paths are only outlined. */

const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const at = (x, y, r, degrees) => {
  const a = (degrees * Math.PI) / 180;
  return `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`;
};
const around = (count, draw) => Array.from({ length: count }, (_, i) => draw((i * 360) / count - 90, i)).join('');
const orbit = degrees =>
  `M${at(50, 50, 42, degrees)}A42 15 ${degrees} 1 0 ${at(50, 50, 42, degrees + 180)}A42 15 ${degrees} 1 0 ${at(50, 50, 42, degrees)}Z`;

export const ICONS = {
  atom: { area: [ring(50, 50, 7)], line: [orbit(0), orbit(60), orbit(120)] },
  battery: { area: ['M8 30H82V70H8Z'], line: ['M82 42H92V58H82', 'M22 42V58', 'M38 42V58', 'M54 42V58'] },
  book: { area: ['M50 26C40 16 24 14 10 16V78C24 76 40 78 50 88C60 78 76 76 90 78V16C76 14 60 16 50 26Z'], line: ['M50 26V88'] },
  bulb: { area: ['M36 68C36 58 24 54 24 36A26 26 0 0 1 76 36C76 54 64 58 64 68Z'], line: ['M38 79H62', 'M43 90H57'] },
  car: {
    area: ['M8 66V50L22 46L32 28H66L78 46L92 52V66Z', ring(28, 68, 10), ring(72, 68, 10)],
    line: ['M22 46H78', 'M50 28V46'],
  },
  check: { area: [], line: ['M14 54L40 80L88 24'] },
  clock: { area: [ring(50, 50, 40)], line: ['M50 24V50L67 60'] },
  cloud: { area: ['M28 74a18 18 0 0 1-2-36a24 24 0 0 1 46-6a21 21 0 0 1 2 42Z'], line: [] },
  computer: { area: ['M12 16H88V68H12Z'], line: ['M50 68V86', 'M32 86H68'] },
  cross: { area: [], line: ['M20 20L80 80', 'M80 20L20 80'] },
  drop: { area: ['M50 8C66 32 78 46 78 62A28 28 0 0 1 22 62C22 46 34 32 50 8Z'], line: ['M36 64A14 14 0 0 0 48 77'] },
  eye: { area: ['M6 50C24 20 76 20 94 50C76 80 24 80 6 50Z', ring(50, 50, 14)], line: [] },
  fire: { area: ['M52 6C56 26 80 36 78 64A28 28 0 0 1 22 64C22 50 32 44 34 30C42 36 44 42 44 48C52 38 54 22 52 6Z'], line: [] },
  flask: { area: ['M42 10V38L16 82A6 6 0 0 0 22 90H78A6 6 0 0 0 84 82L58 38V10Z'], line: ['M36 10H64', 'M29 62H71'] },
  flower: {
    area: [
      around(6, a => {
        const [x, y] = at(50, 34, 17, a).split(' ').map(Number);
        return ring(x, y, 9);
      }),
      ring(50, 34, 8),
    ],
    line: ['M50 62V94', 'M50 84C60 84 67 77 69 68'],
  },
  gear: {
    area: [
      `M${around(8, a => `${at(50, 50, 42, a - 9)}L${at(50, 50, 42, a + 9)}L${at(50, 50, 31, a + 14)}L${at(50, 50, 31, a + 31)}L`).slice(0, -1)}Z`,
    ],
    line: [ring(50, 50, 13)],
  },
  globe: { area: [ring(50, 50, 40)], line: ['M10 50H90', 'M50 10C26 34 26 66 50 90', 'M50 10C74 34 74 66 50 90'] },
  heart: { area: ['M50 86C10 58 8 36 18 24C30 10 46 16 50 32C54 16 70 10 82 24C92 36 90 58 50 86Z'], line: [] },
  house: { area: ['M22 42V88H78V42L50 16Z'], line: ['M10 53L50 16L90 53', 'M42 88V62H58V88'] },
  key: { area: [ring(28, 50, 18)], line: ['M46 50H92', 'M76 50V66', 'M90 50V63'] },
  leaf: { area: ['M20 80C6 40 40 10 88 12C90 60 60 94 20 80Z'], line: ['M10 92L62 38'] },
  lightning: { area: ['M58 6L22 56H46L40 94L78 40H54Z'], line: [] },
  lock: { area: ['M20 44H80V90H20Z'], line: ['M32 44V30A18 18 0 0 1 68 30V44', 'M50 60V74'] },
  magnet: { area: ['M18 14H38V50A12 12 0 0 0 62 50V14H82V50A32 32 0 0 1 18 50Z'], line: ['M18 30H38', 'M62 30H82'] },
  mail: { area: ['M10 22H90V78H10Z'], line: ['M10 24L50 56L90 24'] },
  moon: { area: ['M62 12A40 40 0 1 0 88 62A32 32 0 0 1 62 12Z'], line: [] },
  person: { area: [ring(50, 25, 16), 'M18 90C18 62 34 50 50 50C66 50 82 62 82 90Z'], line: [] },
  phone: { area: ['M34 8H66A8 8 0 0 1 74 16V84A8 8 0 0 1 66 92H34A8 8 0 0 1 26 84V16A8 8 0 0 1 34 8Z'], line: ['M44 80H56'] },
  question: { area: [], line: ['M32 34A18 18 0 1 1 57 50C51 54 50 59 50 66', ring(50, 85, 2)] },
  rain: {
    area: ['M28 58a16 16 0 0 1-2-32a22 22 0 0 1 43-5a19 19 0 0 1 3 37Z'],
    line: ['M32 70L27 86', 'M52 70L47 86', 'M72 70L67 86'],
  },
  rocket: {
    area: ['M50 6C66 20 70 40 66 66H34C30 40 34 20 50 6Z', 'M34 48L18 68V80L35 70', 'M66 48L82 68V80L65 70'],
    line: [ring(50, 36, 8), 'M42 76L50 94L58 76'],
  },
  star: { area: [`M${around(5, a => `${at(50, 54, 46, a)}L${at(50, 54, 19, a + 36)}L`).slice(0, -1)}Z`], line: [] },
  sun: {
    area: [ring(50, 50, 20)],
    line: Array.from({ length: 8 }, (_, i) => `M${at(50, 50, 31, i * 45)}L${at(50, 50, 43, i * 45)}`),
  },
  tree: { area: ['M50 6L76 42H64L86 74H14L36 42H24Z', 'M43 74H57V94H43Z'], line: [] },
};

/* the color an icon gets when the script doesn't name one; the rest take the next color in turn */
export const ICON_COLORS = {
  sun: 'yellow',
  star: 'yellow',
  lightning: 'yellow',
  bulb: 'yellow',
  moon: 'yellow',
  key: 'yellow',
  fire: 'orange',
  heart: 'red',
  magnet: 'red',
  cross: 'red',
  leaf: 'green',
  tree: 'green',
  check: 'green',
  battery: 'green',
  drop: 'blue',
  rain: 'blue',
  globe: 'blue',
  cloud: 'white',
  flower: 'pink',
};
