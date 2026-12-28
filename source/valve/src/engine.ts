// The maths behind the page. One valve is a coil, a plunger and a spring. Friction makes it open late.
// Everything the page says about an engine is worked out from the current in its coils, never from the hidden answer.
export type Rng = () => number;
export const rng = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r: Rng) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export const V = 28, R = 24, L0 = 0.06, A = 20, MASS = 0.011, SPRING = 1500, TRAVEL = 0.0004; // volts, ohms, henry, henry per metre, kg, N/m, m
export const DT = 0.00004, N = 400;            // 25,000 readings a second for 16 ms
export const LIMIT = 10;                        // ms. The spark stops at 12 and the gas needs 2 to get there.
export const SPARK_END = 12, GAS = 2;
export const TESTS = 300, LIFE = 12000, ENGINES = 6, VALVES = 4;
const NOISE = 0.006, TURN = 0.12;               // amps of noise on the sensor, and how sharp a dip has to be

// the coil pulls harder as the plunger gets closer, which is why a real valve snaps open
const GRIP = 2.5, pull = (x: number) => A * (1 + (GRIP * x) / TRAVEL), coil = (x: number) => L0 + A * (x + (GRIP * x * x) / (2 * TRAVEL));

/** Follow one opening. `hold` is the force in newtons that keeps the valve shut. */
export function open(hold: number, trace?: Float32Array): number {
  let i = 0, x = 0, v = 0, t_open = Infinity;
  const S = 4, h = DT / S;
  for (let n = 0; n < N; n++) {
    if (trace) trace[n] = i; else if (t_open < Infinity) break;
    for (let s = 0; s < S; s++) {
      if (x < TRAVEL) {
        const f = 0.5 * pull(x) * i * i - hold - SPRING * x;
        if (f > 0 || v > 0) { v += (f / MASS) * h; if (v < 0) v = 0; const x0 = x; x += v * h; if (x >= TRAVEL) { t_open = (n * DT + (s + (TRAVEL - x0) / (x - x0)) * h) * 1000; x = TRAVEL; v = 0; } }
      }
      i += ((V - R * i - (x < TRAVEL ? pull(x) * i * v : 0)) / coil(x)) * h;
    }
  }
  return t_open;
}

// hold force to opening time and back, from a table made once
const T_HOLD: number[] = [], T_OPEN: number[] = [];
for (let f = 2; f < 14; f += 0.02) { const t = open(f); if (!isFinite(t)) break; T_HOLD.push(f); T_OPEN.push(t); }
const look = (xs: number[], ys: number[], x: number) => { let a = 0, b = xs.length - 1; if (x <= xs[0]) return ys[0]; if (x >= xs[b]) return ys[b]; while (b - a > 1) { const m = (a + b) >> 1; if (xs[m] <= x) a = m; else b = m; } return ys[a] + ((ys[b] - ys[a]) * (x - xs[a])) / (xs[b] - xs[a]); };
export const time_of = (hold: number) => (hold >= T_HOLD[T_HOLD.length - 1] ? Infinity : look(T_HOLD, T_OPEN, hold));
export const hold_of = (ms: number) => look(T_OPEN, T_HOLD, ms);
export const HOLD_LIMIT = hold_of(LIMIT);

/** Read the opening time out of a noisy current trace: the sharp dip when the plunger stops. */
export function read(trace: ArrayLike<number>): number {
  const n = trace.length, w = 4;
  const s = new Float64Array(n + 1); let best = -1, at = -1;
  for (let i = 0; i < n; i++) s[i + 1] = s[i] + trace[i];
  // where the line turns upward most sharply
  for (let i = 2 * w; i < n - 2 * w; i++) { const k = (s[i + 2 * w] - 2 * s[i + w] + s[i]) - (s[i] - 2 * s[i - w] + s[i - 2 * w]); if (k > best) { best = k; at = i; } }
  if (best < TURN) return Infinity;
  // two straight lines, one each side, meet at the corner
  const J = 5, fit = (a: number, b: number) => { let sx = 0, sy = 0, sxx = 0, sxy = 0, m = 0; for (let i = a; i < b; i++) { sx += i; sy += trace[i]; sxx += i * i; sxy += i * trace[i]; m++; } const k = (m * sxy - sx * sy) / (m * sxx - sx * sx), c = (sy - k * sx) / m; let e = 0; for (let i = a; i < b; i++) e += (trace[i] - c - k * i) ** 2; return { k, c, e }; };
  let be = Infinity, x = at; const lo = Math.max(0, at - J - 3), hi = Math.min(n, at + J + 5);
  for (let j = at - 3; j <= at + 4; j++) { const p = fit(lo, j), q = fit(j, hi), e = p.e + q.e; if (e < be) { be = e; const m = (p.c - q.c) / (q.k - p.k); x = m > j - 2 && m < j + 1 ? m : j - 0.5; } }
  return x * DT * 1000;
}

export type Kind = 'slowing' | 'late' | 'hidden' | 'none';
export type Valve = { hold: number; wear: number };   // newtons at firing 1, newtons more per firing
export type Batch = { seed: number; kind: Kind; bad: [number, number] | null; valves: Valve[][]; times: Float32Array[][] };

export function make_batch(seed: number, want?: Kind): Batch {
  const r = rng(seed), p = r(), kind: Kind = want ?? (p < 0.4 ? 'slowing' : p < 0.6 ? 'late' : p < 0.85 ? 'hidden' : 'none');
  const valves: Valve[][] = [];
  for (let e = 0; e < ENGINES; e++) { valves.push([]); for (let v = 0; v < VALVES; v++) valves[e].push({ hold: 4.4 + 0.12 * Math.max(-2, Math.min(2, gauss(r))), wear: 0.00002 * r() }); }
  let bad: Batch['bad'] = null;
  if (kind !== 'none') {
    bad = [Math.floor(r() * ENGINES), Math.floor(r() * VALVES)];
    const b = valves[bad[0]][bad[1]], room = HOLD_LIMIT;
    if (kind === 'slowing') { b.hold = 8.6 + 1.2 * r(); b.wear = (room - b.hold) / (3500 + 6500 * r()); }
    if (kind === 'late') { b.hold = 7.4 + 1.4 * r(); }
    if (kind === 'hidden') { b.wear = (room - b.hold) / (3000 + 6000 * r()); }
  }
  // the bench: every engine fires 300 times, and each opening is read back from its own noisy current
  const buf = new Float32Array(N), hiss = new Float32Array(1 << 15); for (let n = 0; n < hiss.length; n++) hiss[n] = NOISE * gauss(r);
  const times: Float32Array[][] = [];
  for (let e = 0; e < ENGINES; e++) { times.push([]); for (let v = 0; v < VALVES; v++) { const o = new Float32Array(TESTS), q = valves[e][v]; for (let k = 0; k < TESTS; k++) { open(q.hold + q.wear * k + 0.04 * gauss(r), buf); const z = Math.floor(r() * (hiss.length - N)); for (let n = 0; n < N; n++) buf[n] += hiss[z + n]; o[k] = read(buf); } times[e].push(o); } }
  return { seed, kind, bad, valves, times };
}

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
export type Finding = { engine: number; valve: number; opens: number; others: number; late: boolean; slowing: boolean; fails: number | null; soon: number | null; far: number | null; per_1000: number };
export type Report = { passed: boolean[]; found: Finding[]; typical: number };

/** The check. It looks at the 7,200 readings and nothing else. */
export function judge(times: ArrayLike<number>[][]): Report {
  const mid = times.map((e) => e.map((v) => median(Array.from(v)))), all = mid.flat(), typical = median(all);
  const spread = Math.max(0.06, 1.4826 * median(all.map((x) => Math.abs(x - typical))));
  const passed = times.map((e) => e.every((v) => { for (let k = 0; k < v.length; k++) if (!(v[k] <= LIMIT)) return false; return true; }));
  const found: Finding[] = [];
  times.forEach((e, ei) => e.forEach((v, vi) => {
    const h = Array.from(v, (t) => hold_of(Math.min(t, LIMIT + 3))), n = h.length;
    let sx = 0, sy = 0, sxx = 0, sxy = 0; h.forEach((y, k) => { sx += k; sy += y; sxx += k * k; sxy += k * y; });
    const d = n * sxx - sx * sx, slope = (n * sxy - sx * sy) / d, base = (sy - slope * sx) / n; let e2 = 0; h.forEach((y, k) => { e2 += (y - base - slope * k) ** 2; });
    const se = Math.sqrt(e2 / (n - 2) / (d / n)), slowing = slope > 5 * se && slope > 0.0002, late = mid[ei][vi] - typical > 6 * spread;
    if (!slowing && !late) return;
    const at = (s: number) => (s > 0 ? (HOLD_LIMIT - base) / s : Infinity), f = at(slope);
    found.push({ engine: ei, valve: vi, opens: mid[ei][vi], others: median(all.filter((_, i) => i !== ei * VALVES + vi)), late, slowing, per_1000: time_of(base + slope * 1000) - time_of(base), fails: slowing ? f : null, soon: slowing ? at(slope + 2 * se) : null, far: slowing ? at(slope - 2 * se) : null });
  }));
  return { passed, found, typical };
}

/** What really happens at a given firing. Used to draw the engine, never to judge it. */
export const firing = (b: Batch, e: number, k: number) => {
  const opens = b.valves[e].map((v) => time_of(v.hold + v.wear * k)), last = Math.max(...opens), lit = last <= LIMIT ? last + GAS : Infinity;
  return { opens, lit };
};
export const real_failure = (b: Batch): number | null => { if (!b.bad) return null; const v = b.valves[b.bad[0]][b.bad[1]]; if (v.wear < 0.0001) return null; return (HOLD_LIMIT - v.hold) / v.wear; };
