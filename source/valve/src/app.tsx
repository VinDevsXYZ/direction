import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Batch, Report, make_batch, judge, firing, open as open_valve, rng, N, DT, LIMIT, LIFE, TESTS, SPARK_END, time_of, real_failure } from './engine';
import { start, Scene, Pose, Eng, VX } from './gl';
import { story, ahead, nf, ms } from './story';

export type Step = 'ready' | 'fired' | 'slow' | 'inside' | 'ahead';
export const FIRST = 481, END = 14;
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

/** One engine, t thousandths of a second after the signal. */
function engine_at(o: number[], lit: number, t: number): Eng {
  const S = 44, open = o.map((x) => (x > SPARK_END + 4 ? 0 : smooth((t - x + 1.1) / 1.1)));
  const go = (outer: number, inner: number) => { const a = (t - o[outer]) * S, s = Math.max(o[inner], o[outer] + 51 / S), b = (t - s) * S; return [a, b, s + 36 / S]; };
  const L = go(0, 1), R = go(3, 2), fire = t >= lit ? Math.min(1, (t - lit) / 0.35) * (1 + 0.35 * Math.exp(-(t - lit) * 2.2)) : 0;
  const spark = t > 1 && t < Math.min(lit + 0.4, SPARK_END) ? (Math.sin(t * 15) > 0.1 ? 0.75 + 0.25 * Math.sin(t * 97) : 0) : 0;
  return { fire, puff: 0, open, fill: [L[0], L[1], R[0], R[1]], flow: [t > o[0] ? 1 : 0.08, t > Math.max(o[0], o[1]) ? 1 : 0.08, t > o[3] ? 1 : 0.08, t > Math.max(o[2], o[3]) ? 1 : 0.08], mist: [clamp((t - L[2]) / 1.6), clamp((t - R[2]) / 1.6)], spark, coil: clamp(t / 2) };
}

function Trace({ b, r, t }: { b: Batch; r: Report; t: number }) {
  const f = r.found[0], [w, box] = use_width(), H = 188, L = 8, B = 30, T = 30, X = (m: number) => L + ((w - L * 2) * m) / END, Y = (a: number) => H - B - (a / 1.25) * (H - B - T);
  const d = useMemo(() => { const q = rng(7), one = (hold: number) => { const z = new Float32Array(N); open_valve(hold, z); for (let i = 0; i < N; i++) z[i] += 0.012 * (q() - 0.5); return z; }; return b.valves[f.engine].map((v) => one(v.hold)); }, [b, f]);
  const path = (z: Float32Array) => { let s = ''; for (let i = 0; i * DT * 1000 < END; i += 2) s += (i ? 'L' : 'M') + X(i * DT * 1000).toFixed(1) + ' ' + Y(z[i]).toFixed(1); return s; };
  const at = f.opens, other = f.others, near = at - other < 1.6, dip = (m: number, z: Float32Array) => Y(z[Math.round(m / 1000 / DT)]);
  const good = f.valve === 0 ? 1 : 0;
  return <figure className="graph" ref={box}><svg width={w} height={H} role="img" aria-label={`Electric current in the coils. Valve ${f.valve + 1} dips at ${ms(at)} thousandths of a second, the others at ${ms(other)}.`}>
    <line x1={L} x2={w - L} y1={H - B} y2={H - B} className="axis" />
    {d.map((z, i) => i !== f.valve && <path key={i} d={path(z)} className="ln" />)}<path d={path(d[f.valve])} className="ln bad" />
    {!near && <><circle cx={X(other)} cy={dip(other, d[good])} r="5" className="dot" /><text x={X(other) + 24} y={dip(other, d[good]) + 30} textAnchor="end">Three open</text></>}
    <circle cx={X(at)} cy={dip(at, d[f.valve])} r="6" className="dot bad" /><text x={X(at) - (near ? 0 : 6)} y={dip(at, d[f.valve]) + (near ? 32 : 30)} textAnchor={near ? 'middle' : 'start'} className="bad">{near ? 'All four open' : `Valve ${f.valve + 1} opens`}</text>
    <line x1={X(t)} x2={X(t)} y1={T - 14} y2={H - B} className="now" /><text x={L} y={H - 8}>0</text><text x={w - L} y={H - 8} textAnchor="end">{END} thousandths of a second</text>
  </svg></figure>;
}

function Life({ b, r, k }: { b: Batch; r: Report; k: number }) {
  const f = r.found[0], [w, box] = use_width(), H = 218, L = 8, B = 32, T = 12, M = 14, X = (n: number) => L + ((w - L * 2) * n) / LIFE, Y = (m: number) => H - B - (Math.min(m, M) / M) * (H - B - T), s = story(b, r);
  const line = (hold: number, wear: number) => { let p = ''; for (let n = 0; n <= LIFE; n += 100) { const m = time_of(hold + wear * n); if (m > M) { p += `L${X(n)} ${Y(M)}`; break; } p += (n ? 'L' : 'M') + X(n).toFixed(1) + ' ' + Y(m).toFixed(1); } return p; };
  const v = b.valves[f.engine][f.valve], now = Math.min(time_of(v.hold + v.wear * k), M);
  return <figure className="graph" ref={box}><svg width={w} height={H} role="img" aria-label="How late each valve opens over 12,000 firings">
    {s.range && <rect x={X(s.range[0])} width={Math.max(3, X(s.range[1]) - X(s.range[0]))} y={T} height={H - B - T} className="band" />}
    <line x1={X(k)} x2={X(k)} y1={T} y2={H - B} className="now" /><line x1={L} x2={w - L} y1={H - B} y2={H - B} className="axis" /><line x1={L} x2={w - L} y1={Y(LIMIT)} y2={Y(LIMIT)} className="lim" /><text x={L} y={Y(LIMIT) - 9}>Too late to light</text>
    {b.valves.flatMap((e, i) => e.map((q, j) => (i === f.engine && j === f.valve ? null : <path key={i + '-' + j} d={line(q.hold, q.wear)} className="ln thin" />)))}
    <text x={L} y={Y(f.others) + 24}>The other 23 valves</text>
    <path d={line(v.hold, v.wear)} className="ln bad" /><circle cx={X(k)} cy={Y(now)} r="7" className="dot bad" />
    <text x={L} y={H - 9}>Firing 1</text><text x={w - L} y={H - 9} textAnchor="end">12,000</text>
  </svg></figure>;
}
function use_width() { const box = useRef<HTMLElement>(null), [w, set] = useState(360); useEffect(() => { const o = new ResizeObserver(([e]) => set(Math.max(240, Math.round(e.contentRect.width)))); o.observe(box.current!); return () => o.disconnect(); }, []); return [w, box] as const; }

export function App() {
  const [step, set_step] = useState<Step>('ready'), [seed, set_seed] = useState(FIRST), [data, set_data] = useState<{ b: Batch; r: Report } | null>(null), [load, set_load] = useState(0), [broken, set_broken] = useState(false), [guess, set_guess] = useState(-1);
  const [t, set_t] = useState(0), [play, set_play] = useState(false), [k, set_k] = useState(TESTS), [busy, set_busy] = useState(false), [touched, set_touched] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), G = useRef<Awaited<ReturnType<typeof start>> | null>(null);
  const live = useRef({ step, t, play, k, data, fire0: -1e9, moved: -1e9, yaw: 0, pitch: 0, yv: 0, pose: null as Pose | null, from: null as Pose | null, t0: 0, cut: 0, space: 0, clock: 0, slow: 0, last: 0, dirty: 3, drag: false, px: 0, py: 0, fires: [0, 0, 0, 0, 0, 0], puff: 0, gone: false });
  Object.assign(live.current, { step, play, k, data }); const S = data && story(data.b, data.r), f = S?.f;
  const poke = () => { live.current.dirty = 3; wake.current(); }, wake = useRef(() => {});

  useEffect(() => { set_data(null); const id = setTimeout(() => { const b = make_batch(seed, seed === FIRST ? 'slowing' : undefined); set_data({ b, r: judge(b.times) }); }, 30); return () => clearTimeout(id); }, [seed]);
  useEffect(() => { let off = false, raf = 0, run = false; const L = live.current, slowm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const goal = (): Pose => { const s = stage.current!.getBoundingClientRect(), p = panel.current!.getBoundingClientRect(), W = s.width, H = s.height, side = p.left - s.left > W * 0.35, fw = side ? p.left - s.left : W, fh = side ? H : p.top - s.top; const two = fw / fh < 1.05, sel = f_sel();
      const c = cols(two), pos = place(two)[sel]; let w0: number, h0: number, x = 0, z: number, yaw = 0, pitch = 0.03;
      if (L.step === 'inside') { w0 = 134; h0 = 236; x = pos[0]; z = pos[1] - 24; yaw = -0.3; pitch = 0.16; } else if (L.step === 'ahead') { w0 = 190; h0 = 300; x = pos[0]; z = pos[1] - 58; yaw = -0.42; pitch = 0.06; } else if (two) { w0 = c * 130 + 6; h0 = 640; z = -35; } else { w0 = 6 * 130 + 40; h0 = 350; z = -50; }
      const lab = L.step === 'inside' || L.step === 'ahead' ? 0 : row.current ? row.current.offsetHeight + 12 : 60, uh = fh - lab, h = Math.max((h0 * H) / uh, (w0 * H) / fw); return { x, z, yaw, pitch, h, w: 0, cx: fw / W - 1, cy: 1 - uh / H }; };
    const f_sel = () => (L.data?.r.found[0]?.engine ?? 0);
    const frame = (now: number) => { run = false; if (off) return; const g = G.current; if (!g) return; const dt = Math.min(50, now - L.last || 16) / 1000; L.last = now; let again = false;
      const s = stage.current!.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.75 : 2) * scale; if (g.size(Math.round(s.width * dpr), Math.round(s.height * dpr))) L.dirty = 2;
      const to = goal(); if (!L.pose) L.pose = { ...to }; const key = L.step === 'inside' ? 1 : L.step === 'ahead' ? 2 : 0; if (key !== mode) { mode = key; L.from = { ...L.pose }; L.t0 = now; L.yaw = L.pitch = L.yv = 0; }
      const u = L.from ? clamp((now - L.t0) / (slowm ? 1 : 1700)) : 1, q = ease(u); if (L.from) { for (const n of Object.keys(to) as (keyof Pose)[]) L.pose[n] = n === 'h' ? Math.exp(Math.log(L.from.h) * (1 - q) + Math.log(to.h) * q) : L.from[n] * (1 - q) + to[n] * q; if (u >= 1) L.from = null; again = true; } else Object.assign(L.pose, to);
      const deep = g.isDeep(), cut = key && deep ? 1 : 0, sp = key === 2 && deep ? 1 : 0; const st = slowm ? 1 : dt; L.cut = clamp(L.cut + (cut > L.cut ? st / 1.5 : -st / 0.7) * +(cut !== L.cut), 0, 1); if (Math.abs(L.cut - cut) > 1e-3) again = true; L.space = clamp(L.space + Math.sign(sp - L.space) * (st / 1.4)); if (Math.abs(sp - L.space) < st / 1.3) L.space = sp; else again = true;
      if (!L.drag && Math.abs(L.yv) > 0.002) { L.yaw += L.yv * dt; L.yv *= Math.exp(-dt * 4); again = true; } const lim = key ? 1.05 : 0.16; L.yaw = clamp(L.yaw, -lim - (key ? to.yaw : 0), lim - (key ? to.yaw : 0)); L.pitch = clamp(L.pitch, key ? -0.5 : -0.1, key ? 0.7 : 0.16);
      const D = L.data, tm = L.step === 'slow' || L.step === 'inside'; let eng: Eng[];
      if (tm && L.play) { L.t = Math.min(END, L.t + dt * (L.step === 'slow' ? 2 : 1.45)); if (L.t >= END) set_play(false); set_t(L.t); again = true; L.slow += dt * 1.0; } else if (tm && L.t > 2 && !slowm) L.slow += dt * 0.6;
      const real = (L as any).force ? 1 : (now - L.fire0) / 1000, on = L.step === 'fired' || L.step === 'ready' ? (real < 0 ? 0 : real < 1.7 ? Math.min(1, real / 0.05) : Math.max(0, 1 - (real - 1.7) / 0.18)) : 0; if (on > 0 || (real < 2 && real >= 0)) again = true;
      if (D) eng = D.b.valves.map((_, i) => { const x = firing(D.b, i, L.step === 'ahead' ? L.k : 0);
        if (tm) return engine_at(x.opens, x.lit, L.t);
        if (L.step === 'ahead' && i === f_sel()) { const hot = now - L.moved < 1500, ok = x.lit < Infinity, a = L.fires[i], goalf = hot && ok ? 1 : 0; L.fires[i] = a + (goalf - a) * Math.min(1, dt * (goalf > a ? 22 : 9)); L.puff += ((hot && !ok ? 1 : 0) - L.puff) * Math.min(1, dt * 5); if (hot || L.fires[i] > 0.01 || L.puff > 0.01) again = true; const e = engine_at(x.opens, x.lit, ok ? 14 : 11.8); e.fire = L.fires[i]; e.puff = L.puff; if (!hot) { e.flow = e.flow.map(() => 0.06); if (e.fire < 0.3) { e.open = [0, 0, 0, 0]; e.fill = [0, 0, 0, 0]; e.mist = [0, 0]; } } if (!ok) { const v = L.data!.r.found[0].valve; e.open[v] = 0; e.fill[v === 0 || v === 1 ? 1 : 3] = 0; if (v === 0) e.fill[0] = 0; if (v === 3) e.fill[2] = 0; e.mist[v < 2 ? 0 : 1] = 0; e.spark = 0; e.mist = e.mist.map((q) => q * L.puff) as [number, number]; } return e; }
        return { fire: on * (1 + 0.3 * Math.exp(-real * 9)), puff: 0, open: [0, 0, 0, 0], fill: [0, 0, 0, 0], flow: [0, 0, 0, 0], mist: [0, 0], spark: 0, coil: 0 }; }); else eng = Array.from({ length: 6 }, () => ({ fire: 0, puff: 0, open: [0, 0, 0, 0], fill: [0, 0, 0, 0], flow: [0, 0, 0, 0], mist: [0, 0], spark: 0, coil: 0 }));
      const burning = eng.some((e) => e.fire > 0.01); L.clock += dt * (tm ? 0.3 : 1); if (tm && (burning || L.t > 2) && !slowm) again = true;
      const two = is_two(to), sc: Scene = { pose: { ...L.pose, yaw: L.pose.yaw + L.yaw, pitch: L.pose.pitch + L.pitch }, eng, pos: place(two), rows: two ? 2 : 1, sel: f_sel(), cut: ease(L.cut), space: ease(L.space), clock: L.clock % 60, slow: L.slow, dim: 1 };
      if (again || L.dirty > 0) { g.draw(sc); if (L.dirty) L.dirty--; } if (row.current && !two && !key && !L.from) { const a = g.project(sc, -65 * 5, 0, 0)[0], b = g.project(sc, 65 * 5, 0, 0)[0], pw = ((b - a) * s.width) / 5; if (Math.abs(pw - pitch_px) > 0.5) { pitch_px = pw; row.current.style.setProperty('--pitch', pw.toFixed(1) + 'px'); } }
      // step down by itself on a slow computer
      if (again) { heat++; if (heat > 40) { slow_n += dt > 0.034 ? 1 : -0.5; slow_n = Math.max(0, slow_n); if (slow_n > 24 && scale > 0.55) { scale *= 0.8; slow_n = 0; heat = 0; } } }
      (window as any).__L = L; (window as any).__wake = wake.current; if ((again || L.dirty > 0) && !document.hidden) { run = true; raf = requestAnimationFrame(frame); } };
    let mode = 0, pitch_px = 0, scale = 1, heat = 0, slow_n = 0, cur_two = false; const is_two = (_: Pose) => cur_two, cols = (two: boolean) => { cur_two = two; return two ? 3 : 6; }, place = (two: boolean): [number, number][] => Array.from({ length: 6 }, (_, i) => (two ? [((i % 3) - 1) * 130, i < 3 ? 165 : -165] : [(i - 2.5) * 130, 0]));
    wake.current = () => { if (!run && !off) { run = true; L.last = 0; raf = requestAnimationFrame(frame); } };
    const ro = new ResizeObserver(() => { stage.current!.style.setProperty('--ph', panel.current!.offsetHeight + 'px'); L.dirty = 3; wake.current(); }); ro.observe(stage.current!); ro.observe(panel.current!); const vis = () => { L.dirty = 2; wake.current(); }; document.addEventListener('visibilitychange', vis);
    const go = (tries: number): void => { start(cv.current!, 'a/', (x) => !off && set_load((o) => Math.max(o, x))).then((g) => { if (off) return; G.current = g; (window as any).__ready = 1; L.dirty = 3; L.last = performance.now(); frame(performance.now()); set_load(1); cv.current!.classList.add('on'); g.more.then(() => { (window as any).__deep = 1; L.dirty = 2; wake.current(); }).catch((e) => console.error(e)); }).catch((e) => { console.error(e); if (tries) setTimeout(() => go(tries - 1), 900); else set_broken(true); }); }; go(2);
    cv.current!.addEventListener('webglcontextlost', () => { if (!sessionStorage.getItem('again')) { try { sessionStorage.setItem('again', '1'); } catch {} location.reload(); } });
    return () => { off = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', vis); }; }, []);
  useEffect(() => { poke(); }, [step, data, play, k]);
  useEffect(() => { panel.current!.scrollTop = 0; }, [step]);

  const fire = () => { live.current.fire0 = performance.now(); set_step('fired'); set_busy(true); setTimeout(() => set_busy(false), 1900); poke(); };
  const go_slow = () => { live.current.t = 0; set_t(0); set_play(true); set_step('slow'); };
  const go_in = () => { live.current.t = 0; set_t(0); set_step('inside'); setTimeout(() => set_play(true), 1500); };
  const go_ahead = () => { set_play(false); set_k(TESTS); set_step('ahead'); setTimeout(() => { live.current.moved = performance.now(); poke(); }, 1700); };
  const scrub = (x: number) => { set_play(false); live.current.t = x; set_t(x); poke(); };
  const move = (x: number) => { set_touched(true); set_k(x); live.current.moved = performance.now(); poke(); };
  const again = () => { set_step('ready'); set_guess(-1); set_touched(false); set_seed((s) => s + 1 + Math.floor(Math.random() * 1e6)); live.current.t = 0; };
  const drag = { onPointerDown: (e: React.PointerEvent) => { const L = live.current; L.drag = true; L.px = e.clientX; L.py = e.clientY; L.yv = 0; (e.target as Element).setPointerCapture(e.pointerId); }, onPointerMove: (e: React.PointerEvent) => { const L = live.current; if (!L.drag) return; const dx = e.clientX - L.px, dy = e.clientY - L.py; L.px = e.clientX; L.py = e.clientY; const s = L.step === 'inside' || L.step === 'ahead' ? 0.007 : 0.0012; L.yaw -= dx * s; L.pitch += dy * s * 0.7; L.yv = -dx * s * 26; poke(); }, onPointerUp: () => { live.current.drag = false; poke(); }, onPointerCancel: () => { live.current.drag = false; } };
  const lit_now = data && S ? S.lit.filter((x) => x <= t).length : 0, ended = t >= END - 0.01, wide = step === 'ready' || step === 'fired' || step === 'slow', ok = load >= 0.8 && !!data;
  const all = S ? Math.max(...S.lit) : 0;
  const head = step === 'ready' ? { title: 'Six rocket engines. One is hiding something.', body: 'Fire them and see if you can spot it.' } : step === 'fired' ? (busy ? { title: 'Firing.', body: 'Watch the flames.' } : { title: 'All six lit. All six passed the test.', body: guess >= 0 ? `Your guess is engine ${guess + 1}. Slow the start down to find out.` : 'Which one worries you? Pick one, or slow the start down.' })
    : !S ? { title: '', body: '' } : t >= all ? S.slow_end : lit_now ? { title: lit_now === 5 ? `Five have lit. Engine ${S.lit.findIndex((x) => x > t) + 1} hasn't.` : `${['', 'One has', 'Two have', 'Three have', 'Four have'][lit_now]} lit.`, body: 'Same signal, same moment, same gas.' } : { title: 'The signal goes out.', body: 'Each engine has four valves. All of them have to open before the gas can light.' };
  const A = data && f && step === 'ahead' ? ahead(data.b, data.r, k) : null;

  return <div className={'app ' + (wide ? 'wide' : 'deep') + ' s-' + step}>
    <header><h1>Which engine is lying?</h1><p>An idea for Dawn Aerospace by <a href="https://github.com/VinDevsXYZ">Ahmed Alshafee</a></p></header>
    <main ref={stage}>
      <picture><source media="(max-aspect-ratio:1/1)" srcSet="a/first_m.webp" /><img className="first" src="a/first.webp" alt="Six small rocket engines hanging in a row on a test rack" width="1440" height="844" /></picture><canvas ref={cv} {...drag} aria-label="Six rocket engines on a test rack. Drag to turn." />
      {wide && <div className="row" ref={row}>{Array.from({ length: 6 }, (_, i) => { const on = step === 'slow' && S && S.lit[i] <= t, bad = step === 'slow' && S && t >= all && S.seen && f!.engine === i; const text = step === 'ready' ? '' : step === 'fired' ? (busy ? 'Firing' : guess === i ? 'Your guess' : 'Passed') : on ? `Lit at ${ms(S!.lit[i])}` : 'Waiting';
        return <button key={i} className={'eng' + (on ? ' on' : '') + (bad ? ' bad' : '') + (guess === i && step === 'fired' ? ' pick' : '')} disabled={step !== 'fired' || busy} onClick={() => set_guess(guess === i ? -1 : i)}><b>Engine {i + 1}</b><span>{text}</span></button>; })}</div>}
      {step === 'inside' && <p className="hint">Drag to turn it</p>}
      <section className="panel" ref={panel} aria-live="polite">
        {wide && <><div className="say"><h2>{head.title}</h2><p>{head.body}</p>{step === 'slow' && guess >= 0 && t >= all && f && S!.seen && <p className="g">{guess === f.engine ? 'You guessed right.' : `You guessed engine ${guess + 1}.`}</p>}</div>
          {step === 'slow' && <div className="time"><button className="round" onClick={() => { if (ended) { live.current.t = 0; set_t(0); } set_play(!play || ended); }} aria-label={play ? 'Pause' : 'Play'}>{play ? <svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg> : <svg viewBox="0 0 24 24"><path d="M8 4.5v15l12-7.5z" /></svg>}</button><label><span><b>{t.toFixed(1)}</b> thousandths of a second</span><input type="range" min="0" max={END} step="0.05" value={t} onChange={(e) => scrub(+e.target.value)} style={{ '--p': t / END } as React.CSSProperties} /></label></div>}
          <div className="acts">{step === 'ready' && <button className="go" onClick={fire} disabled={!ok}>{ok ? 'Fire all six' : broken ? 'Your browser can\'t draw this' : 'Getting ready'}</button>}{step === 'fired' && <><button className="go" onClick={go_slow} disabled={busy}>Slow it down</button><button className="plain" onClick={fire} disabled={busy}>Fire again</button></>}{step === 'slow' && (f ? <button className="go" onClick={go_in}>{S!.slow_end.next}</button> : <button className="go" onClick={again} disabled={t < all}>Try six new engines</button>)}</div></>}
        {step === 'inside' && data && f && <><h2>{S!.inside.title}</h2><p>{S!.inside.body}</p>
          <ol className="valves">{data.b.valves[f.engine].map((v, i) => { const o = time_of(v.hold), on = t >= o; return <li key={i} className={(on ? 'on' : '') + (i === f.valve ? ' bad' : '')}><b>Valve {i + 1}</b><i><u style={{ width: `${(Math.min(t, o) / END) * 100}%` }} /></i><span>{on ? `Open at ${ms(o)}` : 'Shut'}</span></li>; })}</ol>
          <div className="time"><button className="round" onClick={() => { if (ended) { live.current.t = 0; set_t(0); } set_play(!play || ended); }} aria-label={play ? 'Pause' : 'Play'}>{play ? <svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg> : <svg viewBox="0 0 24 24"><path d="M8 4.5v15l12-7.5z" /></svg>}</button><label><span><b>{t.toFixed(1)}</b> thousandths of a second</span><input type="range" min="0" max={END} step="0.05" value={t} onChange={(e) => scrub(+e.target.value)} style={{ '--p': t / END } as React.CSSProperties} /></label></div>
          <p className="key"><i className="n" />Laughing gas<i className="c" />Propene fuel</p>
          <h3>How the page knows</h3><p>When a valve opens, the electric current in its coil dips for an instant. No extra sensor needed.</p><Trace b={data.b} r={data.r} t={t} />
          <div className="acts"><button className="go" onClick={go_ahead}>{S!.inside.next}</button><button className="plain" onClick={go_slow}>Back to all six</button></div></>}
        {step === 'ahead' && data && f && A && <><p className="big">Firing <b>{nf(k)}</b></p><input type="range" className="long" aria-label="Firing number" min={TESTS} max={LIFE} step="20" value={k} onChange={(e) => move(+e.target.value)} style={{ '--p': (k - TESTS) / (LIFE - TESTS) } as React.CSSProperties} />{!touched && <p className="drag">Drag to use the engine for years</p>}
          <h2 className={A.dead ? 'dead' : ''}>{A.title}</h2><p>{A.body}</p><Life b={data.b} r={data.r} k={k} />
          {S!.range ? <p>After 300 firings on the bench, the page expected it to fail between firing <b>{nf(S!.range[0])}</b> and <b>{nf(S!.range[1])}</b>. It fails at <b>{nf(real_failure(data.b)!)}</b>.</p> : <p>The page checked for this after 300 firings on the bench. It found the valve slow but steady, so it gave no failure date.</p>}
          <p className="verdict">{S!.verdict}</p><div className="acts"><button className="go" onClick={again}>Try six new engines</button><button className="plain" onClick={go_in}>Back inside</button></div><p className="small">The engine, the numbers and the wear are made up. Parts move further than in real life so you can see them.</p></>}
      </section>
      {load < 1 && !broken && <div className="bar"><i style={{ transform: `scaleX(${load})` }} /></div>}
    </main></div>;
}
