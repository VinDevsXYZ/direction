// Twelve cartons, four shops, one week. Everything is worked out fruit by fruit.
export const CRATES = 12, FRUIT = 18, WEEK = 7;
export type Shop = { name: string; when: string; days: number };
export const SHOPS: Shop[] = [{ name: 'Utrecht', when: 'Arrives today', days: 0.25 }, { name: 'Hamburg', when: 'Arrives tomorrow', days: 1 }, { name: 'Copenhagen', when: 'Arrives Wednesday', days: 2 }, { name: 'Stockholm', when: 'Arrives Thursday', days: 3 }];
export const ROAD = 0.7, GOOD = 1.3, SALES = 14, BIN = 0.45; // ripening speed in a cold truck, days a ripe fruit stays good, fruit a shop sells a day, days before staff clear a bad one
export type Crate = { age: number; need: number[]; scan: number };   // days since picking, warm days each fruit still needs, what the scanner says (average)
export type Fruit = { sold: number; gone: number };                  // day it was bought, day it went bad. Infinity if never
export const rng = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export function morning(seed: number): Crate[] {
  const r = rng(seed), order = Array.from({ length: CRATES }, (_, i) => i); for (let i = CRATES - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order.map((k) => { // ripeness depends on the orchard and the trip far more than on the picking date
    const mean = 0.25 + (k * 4) / (CRATES - 1) + 0.12 * gauss(r), age = Math.max(4, Math.min(12, Math.round(9 - mean * 0.55 + 1.9 * gauss(r)))), need = Array.from({ length: FRUIT }, () => mean + 0.38 * Math.max(-2, Math.min(2, gauss(r))));
    return { age, need, scan: Math.max(0, need.reduce((a, b) => a + b, 0) / FRUIT + 0.15 * gauss(r)) }; });
}
/** How ripe a fruit is on day t, in warm days past ready. Below 0 it is still hard. */
export const ripe = (need: number, travel: number, t: number) => (t <= travel ? t * ROAD : travel * ROAD + (t - travel)) - need;

/** One shop's week with three cartons. Shoppers take ripe fruit, staff throw away what went bad. */
export function shop_week(cartons: number[][], travel: number): { fruit: Fruit[][]; sold: number; binned: number; bare: number; hard: number } {
  const all = cartons.flatMap((c, i) => c.map((need, j) => ({ need, i, j, ready: travel + need - travel * ROAD, bad: 0 }))), fruit = cartons.map((c) => c.map(() => ({ sold: Infinity, gone: Infinity })));
  for (const f of all) f.bad = f.ready + GOOD; all.sort((a, b) => a.ready - b.ready);
  let sold = 0, bare = 0, binned = 0; const step = 1 / SALES, left = new Set(all.keys());
  for (let t = travel + step / 2; t <= WEEK; t += step) { let k = -1; for (const i of left) { const f = all[i]; if (f.bad <= t) { left.delete(i); fruit[f.i][f.j].gone = Math.max(travel, f.bad); binned++; continue; } if (f.ready <= t) { k = i; break; } break; }
    if (k >= 0) { fruit[all[k].i][all[k].j].sold = t; left.delete(k); sold++; } else if (left.size) bare += step; }
  for (const i of left) if (all[i].bad <= WEEK) { fruit[all[i].i][all[i].j].gone = Math.max(travel, all[i].bad); binned++; left.delete(i); }
  return { fruit, sold, binned, bare, hard: left.size };
}
/** plan[c] is the shop carton c goes to. */
export type Plan = number[];
export type Week = { plan: Plan; fruit: Fruit[][]; binned: number; sold: number; bare: number; hard: number };
export function run(crates: Crate[], plan: Plan): Week {
  const fruit: Fruit[][] = []; let binned = 0, sold = 0, bare = 0, hard = 0;
  SHOPS.forEach((s, k) => { const ids = plan.map((p, c) => (p === k ? c : -1)).filter((c) => c >= 0), w = shop_week(ids.map((c) => crates[c].need), s.days); ids.forEach((c, i) => (fruit[c] = w.fruit[i])); binned += w.binned; sold += w.sold; bare += w.bare; hard += w.hard; });
  return { plan, fruit, binned, sold, bare, hard };
}
/** What people do with only a date: the oldest cartons go to the nearest shop. */
export const by_age = (c: Crate[]): Plan => { const o = c.map((_, i) => i).sort((a, b) => c[b].age - c[a].age || a - b), p: Plan = []; o.forEach((i, k) => (p[i] = Math.floor(k / 3))); return p; };
/** Every possible way to share the cartons out (369,600 of them), scored on the scans alone. */
export function by_scan(c: Crate[]): Plan {
  const bell = [-0.55, -0.35, -0.22, -0.12, -0.04, 0.04, 0.12, 0.22, 0.35, 0.55], guess = c.map((x) => Array.from({ length: FRUIT }, (_, i) => x.scan + bell[Math.floor((i * bell.length) / FRUIT)] * 1.0)), sets: { m: number; c: number[] }[] = [];
  for (let a = 0; a < CRATES; a++) for (let b = a + 1; b < CRATES; b++) for (let d = b + 1; d < CRATES; d++) { const ids = [a, b, d]; sets.push({ m: (1 << a) | (1 << b) | (1 << d), c: SHOPS.map((s) => { const w = shop_week(ids.map((i) => guess[i]), s.days); return w.binned + 1.5 * w.bare + 0.6 * w.hard; }) }); }
  let best = new Map<number, [number, number[]]>([[0, [0, []]]]);
  for (let k = 0; k < SHOPS.length; k++) { const next = new Map<number, [number, number[]]>(); for (const [m, [v, path]] of best) for (const s of sets) if (!(m & s.m)) { const q = v + s.c[k], o = next.get(m | s.m); if (!o || q < o[0]) next.set(m | s.m, [q, [...path, s.m]]); } best = next; }
  const p: Plan = []; best.get((1 << CRATES) - 1)![1].forEach((m, k) => { for (let i = 0; i < CRATES; i++) if (m & (1 << i)) p[i] = k; }); return p;
}
/** 0 hard and green, 1 turning, 2 ready, 3 gone. For drawing only. */
export const look = (g: number) => (g < -1.1 ? 0.3 * Math.max(0, (g + 4.6) / 3.5) : g < 0 ? 0.3 + (1.7 * (g + 1.1)) / 1.1 : g < GOOD ? 2 + (0.22 * g) / GOOD : Math.min(3, 2.22 + (g - GOOD) * 2.6)); // the skin says little until the last day
