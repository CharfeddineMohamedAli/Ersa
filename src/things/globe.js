/* The Earth with its real countries, seen from any side. */
import { COUNTRIES } from '../data/countries.js';
import { blend, lerp, near, within } from '../engine/tools.js';
import { unnamed } from './reading.js';

const RAD = Math.PI / 180,
  /* other names for the same countries */
  ALSO = {
    usa: 'United States',
    us: 'United States',
    america: 'United States',
    'united states of america': 'United States',
    uk: 'United Kingdom',
    britain: 'United Kingdom',
    'great britain': 'United Kingdom',
    'democratic republic of the congo': 'DR Congo',
    'republic of the congo': 'Congo',
    "côte d'ivoire": 'Ivory Coast',
    'czech republic': 'Czechia',
    uae: 'United Arab Emirates',
    swaziland: 'Eswatini',
    burma: 'Myanmar',
    'timor-leste': 'East Timor',
    macedonia: 'North Macedonia',
    bosnia: 'Bosnia and Herzegovina',
    türkiye: 'Turkey',
    holland: 'Netherlands',
  };
const byName = new Map(COUNTRIES.map(q => [q[0].toLowerCase(), q]));
for (const [word, name] of Object.entries(ALSO))
  if (byName.has(name.toLowerCase())) byName.set(word, byName.get(name.toLowerCase()));

/** Finds a country by its name, or says which one was probably meant. */
export function country(text) {
  const key = text.trim().toLowerCase().replace(/^the /, ''),
    found = byName.get(key);
  if (!found) throw new Error(`There is no country called "${text}" on the globe.${near(key, byName.keys())}`);
  return { name: found[0], lon: found[1], lat: found[2] };
}
export const isCountry = text => byName.has(text.trim().toLowerCase());

/* An outline is a list of steps in tenths of a degree, right and up. Every number is written with 5 bits in each letter,
   the lowest first, and a letter with 32 added says that more follow. The last bit of a number is its sign. */
function decode(text) {
  const out = [];
  let x = 0,
    y = 0,
    i = 0;
  const next = () => {
    let v = 0,
      shift = 0,
      c;
    do {
      c = text.charCodeAt(i++);
      c = (c === 33 ? 92 : c === 35 ? 96 : c) - 59;
      v |= (c & 31) << shift;
      shift += 5;
    } while (c & 32);
    return v & 1 ? -(v + 1) / 2 : v / 2;
  };
  while (i < text.length) out.push([(x += next()) / 10, (y += next()) / 10]);
  return out;
}
const unit = (lon, lat) => [
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
];
/* only worked out when there is a globe to draw */
let shapes = null;
const world = () =>
  (shapes ??= COUNTRIES.map(([name, lon, lat, outlines]) => ({
    name,
    at: unit(lon, lat),
    lon,
    lat,
    rings: outlines.split(' ').map(text => {
      const points = decode(text),
        out = [];
      points.forEach(([x, y], k) => {
        const [fx, fy] = points[k ? k - 1 : points.length - 1],
          steps = k ? Math.max(1, Math.ceil(Math.max(Math.abs(x - fx), Math.abs(y - fy)) / 3)) : 1,
          /* where a country is cut at the edge of the map there is no border */
          seam = (Math.abs(x) > 179.8 && Math.abs(fx) > 179.8) || (y < -89.8 && fy < -89.8) || !k;
        for (let i = 1; i <= steps; i++) out.push([...unit(lerp(fx, x, i / steps), lerp(fy, y, i / steps)), seam]);
      });
      return out;
    }),
  })));

function pen({ g, fitText, stage }) {
  /* turned: how far around it is turned, lean: how far north we look from, both in radians */
  return (o, { from: a, p, part, al }) => {
    const { b } = o;
    g.translate(o.x, o.y);
    const r = (o.w / 2) * lerp(0.8, 1, part),
      [cy, sy] = [Math.cos(o.yaw), Math.sin(o.yaw)],
      [ct, st] = [Math.cos(o.tilt), Math.sin(o.tilt)],
      see = ([x, y, z]) => {
        const X = x * cy - z * sy,
          Z = x * sy + z * cy;
        return [X, y * ct - Z * st, y * st + Z * ct];
      },
      dark = stage.skin.hides !== 'white',
      sea = dark ? ['#2f6fb5', '#123a6e'] : ['#a9d3ee', '#6fb0da'],
      land = dark ? '#6aa77a' : '#9cc48f',
      edge = dark ? '#1d4a3c' : '#ffffff';
    g.save();
    g.globalAlpha = al * within(part * 2);
    const water = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    water.addColorStop(0, sea[0]);
    water.addColorStop(1, sea[1]);
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fillStyle = water;
    g.fill();
    g.globalAlpha = al * within(part * 2 - 0.6);
    g.lineJoin = 'round';
    const line = Math.max(0.8, r * 0.004);
    for (const { name, rings } of world()) {
      const [from, to] = [a.lit?.[name], b.lit?.[name]],
        lit = from || to;
      g.fillStyle = lit ? blend(from ?? land, to ?? land, p) : land;
      g.strokeStyle = edge;
      g.lineWidth = line;
      for (const ring of rings) {
        const seen = ring.map(see);
        if (seen.every(q => q[2] <= 0)) continue;
        g.beginPath();
        let last = null;
        for (const [x, y, z] of [...seen, seen[0]]) {
          if (z > 0) {
            g.lineTo(x * r, -y * r);
            last = null;
            continue;
          }
          /* behind the horizon it follows the edge of the globe */
          const now = Math.atan2(-y, x);
          if (last !== null) {
            let step = now - last;
            if (step > Math.PI) step -= 2 * Math.PI;
            if (step < -Math.PI) step += 2 * Math.PI;
            const n = Math.ceil(Math.abs(step) / 0.08);
            for (let i = 1; i < n; i++) g.lineTo(Math.cos(last + (step * i) / n) * r, Math.sin(last + (step * i) / n) * r);
          }
          g.lineTo(Math.cos(now) * r, Math.sin(now) * r);
          last = now;
        }
        g.fill();
        g.beginPath();
        seen.forEach(([x, y, z], k) => {
          const old = seen[k ? k - 1 : seen.length - 1];
          if (z <= 0 || old[2] <= 0 || ring[k][3]) return;
          g.moveTo(old[0] * r, -old[1] * r);
          g.lineTo(x * r, -y * r);
        });
        g.stroke();
      }
    }
    /* light from the top left, and darker toward the edge */
    g.globalAlpha = al * part;
    const shade = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.2, -r * 0.1, -r * 0.12, r * 1.15);
    shade.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    shade.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    shade.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fillStyle = shade;
    g.fill();
    g.strokeStyle = sea[0];
    g.lineWidth = Math.max(1.5, r * 0.012);
    g.stroke();
    /* the names of the countries that have a color */
    const names = [...new Set([a, b].flatMap(q => Object.keys(q.lit ?? {}).filter(w => !q.silent?.[w])))],
      done = [];
    for (const name of names) {
      const q = world().find(w => w.name === name),
        [x, y, z] = see(q.at),
        told = q => (q.lit?.[name] && !q.silent?.[name] ? 1 : 0),
        k = lerp(told(a), told(b), p) * within((z - 0.12) / 0.2) * within((r - 60) / 40),
        size = Math.max(22, r * 0.13);
      /* next to a neighbor that has a name too, it goes to its own side */
      const close = done.find(w => Math.abs(w.lon - q.lon) < 20 && Math.abs(w.lat - q.lat) < 18),
        side = close ? (q.lon < close.lon ? -1 : 1) : 0;
      done.push(q);
      if (k <= 0) continue;
      const long = name.length * size * 0.3,
        [px, py] = [x * r, -y * r],
        [lx, ly] = [px + side * (r * 0.3 + long), py - (side ? r * 0.02 : r * 0.24)];
      g.globalAlpha = al * k;
      g.strokeStyle = '#ffffff';
      g.lineWidth = Math.max(2, r * 0.01);
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(side ? lx - side * (long + size * 0.25) : lx, side ? ly : ly + size * 0.62);
      g.stroke();
      g.beginPath();
      g.arc(px, py, Math.max(3.5, r * 0.02), 0, 7);
      g.fillStyle = '#ffffff';
      g.fill();
      g.shadowColor = 'rgba(0, 0, 0, 0.9)';
      g.shadowBlur = size * 0.4;
      fitText(name, lx, ly, size, r * 1.6);
      fitText(name, lx, ly, size, r * 1.6);
      g.shadowBlur = 0;
    }
    g.restore();
  };
}

export const globe = {
  glow: false,
  spins: -1,
  /* "turn g to South Africa" works without quotes */
  loose: true,
  size: () => [460, 460],
  /* it starts with Africa and Europe in front */
  make: o => void Object.assign(o, { yaw: 0.25, tilt: 0.35 }),
  word: unnamed,
  turn(o, w, row) {
    if (!w?.q) row.die(`Say which country to turn to, like: turn ${o.id} to "Brazil"`);
    const { lon, lat } = country(w.q),
      to = lon * RAD;
    /* the short way around */
    o.yaw = to + Math.round((o.yaw - to) / (2 * Math.PI)) * 2 * Math.PI;
    o.tilt = lat * RAD;
    row.dur = 1.8;
    return true;
  },
  tint(o, part, color, row) {
    const { name } = country(part);
    o.lit = { ...o.lit, [name]: color };
    o.silent = { ...o.silent, [name]: !!(row.unnamed || o.unnamed) };
    return true;
  },
  pen,
};
