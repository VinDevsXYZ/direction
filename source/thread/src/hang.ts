// Every rule hangs from the law on a red thread. A thread can swing, snap, and be tied again.
export type Item = { key: string; whole: boolean; shown: boolean }
type Spark = { x: number; y: number; vx: number; vy: number; t: number; life: number }
const N = 16, H = 1 / 120
class Strand {
  x = new Float32Array(N); y = new Float32Array(N); px = new Float32Array(N); py = new Float32Array(N)
  top = 0; len = 100; now = 100; w = 150; h = 120; cut = -1; knot = -1; whole = true; shown = false; grow = 0; age = 0; a = 0; va = 0; tilt = 0; floor = false; el!: HTMLElement; pulse = 0
  constructor(public key: string, public i: number) { }
  lay(cx: number, cy: number, tx: number, ty: number) { for (let k = 0; k < N; k++) { const t = k / (N - 1); this.x[k] = this.px[k] = cx + (tx - cx) * t; this.y[k] = this.py[k] = cy + (ty - cy) * t } }
}
export class Hang {
  s = new Map<string, Strand>(); sparks: Spark[] = []; c: CanvasRenderingContext2D; W = 0; S = 0; R = 1; raf = 0; last = 0; acc = 0; t = 0; frames = 0; ceil = 62; mouse?: { x: number; y: number }; drag?: { s: Strand; dx: number; dy: number; x: number; y: number }; seed = 5; on = true; far = 0
  still = matchMedia('(prefers-reduced-motion: reduce)').matches
  constructor(public canvas: HTMLCanvasElement, public box: HTMLElement, public want: () => Item[]) {
    this.c = canvas.getContext('2d')!
    new ResizeObserver(() => { this.size(); this.wake() }).observe(box)
    new IntersectionObserver(e => { this.on = e[e.length - 1].isIntersecting; if (this.on) this.wake() }).observe(box)
    const at = (e: PointerEvent) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    box.addEventListener('pointermove', e => {
      const p = at(e), m = this.mouse; this.mouse = p
      if (this.drag) { this.far += Math.hypot(e.movementX, e.movementY); this.drag.x = p.x; this.drag.y = p.y; this.wake(); return }
      if (m && !this.still && e.pointerType === 'mouse') for (const s of this.s.values()) for (let k = 1; k < N - 1; k++) { const d = Math.hypot(s.x[k] - p.x, s.y[k] - p.y); if (d < 30) { const f = (1 - d / 30) * .2; s.px[k] -= Math.max(-8, Math.min(8, p.x - m.x)) * f } }
      this.wake()
    }, { passive: true })
    box.addEventListener('pointerdown', e => {
      this.far = 0
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tag]'), s = el && this.s.get(el.dataset.tag!); if (!s || !s.whole || this.still || e.pointerType !== 'mouse') return
      const p = at(e); this.drag = { s, dx: s.x[N - 1] - p.x, dy: s.y[N - 1] - p.y, ...p }; this.wake()
    })
    addEventListener('pointerup', () => { this.drag = undefined })
    this.size()
  }
  rnd() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647 }
  size() {
    const r = this.box.getBoundingClientRect(); this.W = r.width; this.S = r.height; this.R = Math.min(2, devicePixelRatio || 1)
    const w = Math.round(this.W * this.R), h = Math.round(this.S * this.R); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h }
    for (const s of this.s.values()) this.fit(s, true)
  }
  fit(s: Strand, move = false) {
    const n = this.want().length, pitch = this.W / n, was = s.top; s.top = pitch * (s.i + .5); s.w = s.el.offsetWidth; s.h = s.el.offsetHeight
    const room = this.S - this.ceil - 10, low = room - s.h - Math.max(46, room * .13)
    s.len = s.i % 2 ? low - [0, 0, 0, 12, 0, 4, 0, 16][s.i] : Math.max(34, Math.min(low - s.h * .82, 62)) + [0, 0, 16, 0, 2, 0, 20, 0][s.i]
    if (move && was) { const d = s.top - was; for (let k = 0; k < N; k++) { s.x[k] += d; s.px[k] += d } }
  }
  sync() {
    this.want().forEach((w, i) => {
      let s = this.s.get(w.key)
      if (!s) { s = new Strand(w.key, i); s.el = this.box.querySelector(`[data-tag="${w.key}"]`)!; this.s.set(w.key, s); this.fit(s); s.now = s.len; s.lay(s.top, this.ceil, s.top + (i % 2 ? 26 : -20), this.ceil + s.len) }
      if (s.el.offsetHeight !== s.h || s.el.offsetWidth !== s.w) this.fit(s)
      if (w.shown && !s.shown) { s.shown = true; s.grow = 0 }
      if (s.whole && !w.whole) this.snap(s); else if (!s.whole && w.whole) this.tie(s)
    })
  }
  snap(s: Strand) {
    s.whole = false; s.cut = s.i % 2 ? N - 6 : N - 7; s.knot = -1; s.age = 0; s.floor = false; s.tilt = (this.rnd() - .5) * .08 + (s.i % 2 ? .03 : -.03); s.va = (this.rnd() - .5) * 1.4
    const x = (s.x[s.cut] + s.x[s.cut + 1]) / 2, y = (s.y[s.cut] + s.y[s.cut + 1]) / 2
    if (!this.still) for (let k = 0; k < 34; k++) { const a = this.rnd() * 6.283, v = 20 + this.rnd() ** 2 * 260; this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, t: 0, life: .8 + this.rnd() * 1.6 }) }
    for (let k = 1; k <= s.cut; k++) s.py[k] += Math.exp(-(s.cut - k) / 3) * 7
    if (this.drag?.s === s) this.drag = undefined
  }
  tie(s: Strand) { s.whole = true; s.knot = s.cut; s.cut = -1; s.age = 0; s.grow = 0; s.floor = false; const tx = s.x[N - 1], ty = s.y[N - 1]; s.now = Math.max(20, Math.hypot(tx - s.top, ty - this.ceil)); s.lay(s.top, this.ceil, tx, ty) }
  step(s: Strand) {
    s.age += H; if (s.shown) s.grow = Math.min(1, s.grow + H / .8)
    const g = 1900 * H * H, L = N - 1
    if (s.whole && s.grow > .5) s.now += (s.len - s.now) * .035
    const rest = s.now / L
    for (let k = 1; k < N; k++) {
      if (!s.whole && s.floor && k === L) continue
      const loose = !s.whole && k > s.cut, d = k === L && s.whole ? .9955 : loose ? .996 : .985, vx = (s.x[k] - s.px[k]) * d, vy = (s.y[k] - s.py[k]) * d
      s.px[k] = s.x[k]; s.py[k] = s.y[k]; s.x[k] += vx; s.y[k] += vy + g
    }
    if (this.drag?.s === s) { let x = this.drag.x + this.drag.dx, y = this.drag.y + this.drag.dy; const d = Math.hypot(x - s.top, y - this.ceil) || 1; if (d > s.len) { x = s.top + (x - s.top) / d * s.len; y = this.ceil + (y - this.ceil) / d * s.len } y = Math.max(this.ceil + 12, y); s.x[L] += (x - s.x[L]) * .3; s.y[L] += (y - s.y[L]) * .3 }
    for (let q = 0; q < 26; q++) {
      s.x[0] = s.top; s.y[0] = this.ceil
      for (let k = 0; k < L; k++) {
        if (k === s.cut) continue
        const dx = s.x[k + 1] - s.x[k], dy = s.y[k + 1] - s.y[k], d = Math.hypot(dx, dy) || 1e-4, f = (d - rest) / d, heavy = k + 1 === L, a = k === 0 ? 0 : heavy ? .94 : .5, b = k === 0 ? 1 : heavy ? .06 : .5
        s.x[k] += dx * f * a; s.y[k] += dy * f * a; s.x[k + 1] -= dx * f * b; s.y[k + 1] -= dy * f * b
      }
    }
    const half = this.W / this.want().length / 2 - s.w / 2; s.x[L] = Math.max(s.top - half - 30, Math.min(s.top + half + 30, s.x[L]))
    if (s.whole) { const want = Math.atan2(s.x[L - 2] - s.x[L], s.y[L] - s.y[L - 2]) * .55; s.va += (want - s.a) * 90 * H; s.va *= .955 } else {
      const f = this.S - 16 - s.h; if (s.y[L] >= f) { const v = s.y[L] - s.py[L]; s.y[L] = f; if (v > 1.1) { s.py[L] = f + v * .3; s.va += (this.rnd() - .5) * 2.2} else { s.floor = true; s.py[L] = f; s.px[L] = s.x[L] } }
      s.x[L] += (s.top - s.x[L]) * .03; s.va += (s.tilt - s.a) * (s.floor ? 160 : 30) * H; s.va *= s.floor ? .9 : .985
    }
    s.a += s.va * H
  }
  wake() { if (!this.raf && this.on) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick) } }
  tick = (now: number) => {
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.acc += dt; this.t += dt; this.frames++
    this.sync(); let k = 0
    if (this.still) { for (const s of this.s.values()) { s.grow = s.shown ? 1 : 0; for (let i = 0; i < 700; i++) this.step(s) } this.acc = 0 }
    while (this.acc >= H && k++ < 7) { this.acc -= H; for (const s of this.s.values()) this.step(s); for (const p of this.sparks) { p.t += H; p.vy += 210 * H; p.vx *= .975; p.vy *= .985; p.x += p.vx * H; p.y += p.vy * H; if (p.y > this.S - 11) { p.y = this.S - 11; p.vy *= -.35 } } }
    if (k > 7) this.acc = 0
    this.sparks = this.sparks.filter(p => p.t < p.life); this.draw()
    for (const s of this.s.values()) { const L = N - 1, e = Math.max(0, (s.grow - .55) / .45); s.el.style.transform = `translate(${(s.x[L] - s.w / 2).toFixed(2)}px,${s.y[L].toFixed(2)}px) rotate(${s.a.toFixed(4)}rad)`; if (s.knot < 0 && s.whole) s.el.style.opacity = String(e); else s.el.style.opacity = '1' }
    this.raf = this.on && !this.still ? requestAnimationFrame(this.tick) : 0
  }
  path(s: Strand, a: number, b: number, ox = 0, oy = 0) { const c = this.c; c.beginPath(); c.moveTo(s.x[a] + ox, s.y[a] + oy); for (let i = a + 1; i < b; i++) c.quadraticCurveTo(s.x[i] + ox, s.y[i] + oy, (s.x[i] + s.x[i + 1]) / 2 + ox, (s.y[i] + s.y[i + 1]) / 2 + oy); c.lineTo(s.x[b] + ox, s.y[b] + oy) }
  yarn(s: Strand, a: number, b: number) {
    const c = this.c; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([])
    this.path(s, a, b, 5, 3); c.strokeStyle = 'rgba(24,24,27,.09)'; c.lineWidth = 5; c.stroke()
    this.path(s, a, b); c.strokeStyle = '#b3132b'; c.lineWidth = 3.8; c.stroke()
    c.lineCap = 'butt'; c.setLineDash([2.7, 3.5]); c.strokeStyle = '#ef4a5e'; c.lineWidth = 2; c.stroke()
    c.setLineDash([1.1, 5.1]); c.lineDashOffset = 1.7; c.strokeStyle = '#7c0a1c'; c.lineWidth = 3.8; c.stroke(); c.lineDashOffset = 0; c.setLineDash([])
  }
  fray(x: number, y: number, a: number, q: number) { const c = this.c; c.strokeStyle = '#c81d36'; c.lineWidth = 1.1; c.lineCap = 'round'; for (let k = -3; k <= 3; k++) { const l = 9 + (k * k * 5 + q * 3) % 6, m = a + k * .13, e = a + k * .3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(m) * l * .6, y + Math.sin(m) * l * .6, x + Math.cos(e) * l, y + Math.sin(e) * l); c.stroke() } }
  loop(x: number, y: number) { const c = this.c; c.setLineDash([]); for (const o of [-3.2, 1, 5]) { c.lineCap = 'round'; c.beginPath(); c.moveTo(x + o - 1.4, y - 5); c.quadraticCurveTo(x + o + 1.6, y, x + o - .4, y + 5.5); c.strokeStyle = '#8f0d20'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#d42840'; c.lineWidth = 2.4; c.stroke() } }
  draw() {
    const c = this.c, L = N - 1; c.setTransform(this.R, 0, 0, this.R, 0, 0); c.clearRect(0, 0, this.W, this.S)
    c.fillStyle = 'rgba(24,24,27,.07)'; c.fillRect(8, this.ceil + 5, this.W - 16, 4); c.fillStyle = '#18181b'; c.beginPath(); c.roundRect(0, this.ceil - 3, this.W, 6, 3); c.fill()
    for (const s of this.s.values()) {
      if (!s.shown || s.grow <= 0) continue
      if (s.whole) {
        const f = Math.max(1, Math.min(L, Math.round(Math.min(1, s.grow * 1.5) * L))); this.yarn(s, 0, f); this.loop(s.x[0], s.y[0])
        if (f === L) { c.fillStyle = '#fff'; c.strokeStyle = '#18181b'; c.lineWidth = 2; c.beginPath(); c.arc(s.x[L], s.y[L] - 1, 6, 0, 7); c.fill(); c.stroke(); this.path(s, L - 1, L); c.strokeStyle = '#b3132b'; c.lineWidth = 3.4; c.stroke() }
        if (s.knot >= 0) { const k = s.knot, a = Math.atan2(s.y[k + 1] - s.y[k], s.x[k + 1] - s.x[k]); c.save(); c.translate(s.x[k], s.y[k]); c.rotate(a); c.lineCap = 'round'; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(3 * m, 3 * m); c.quadraticCurveTo(5 * m, 11 * m, 12 * m, 11 * m); c.strokeStyle = '#b3132b'; c.lineWidth = 3; c.stroke() } c.fillStyle = '#b3132b'; c.beginPath(); c.ellipse(0, 0, 8.5, 6.4, .4, 0, 7); c.fill(); for (const o of [-3.4, 0, 3.4]) { c.beginPath(); c.moveTo(o - 1.6, -4.6); c.quadraticCurveTo(o + 2, 0, o, 4.6); c.strokeStyle = '#ef4a5e'; c.lineWidth = 1.7; c.stroke() } c.restore() }
      } else {
        this.yarn(s, 0, s.cut); this.loop(s.x[0], s.y[0]); this.yarn(s, s.cut + 1, L)
        this.fray(s.x[s.cut], s.y[s.cut], Math.atan2(s.y[s.cut] - s.y[s.cut - 1], s.x[s.cut] - s.x[s.cut - 1]), s.i); const k = s.cut + 1; this.fray(s.x[k], s.y[k], Math.atan2(s.y[k] - s.y[k + 1], s.x[k] - s.x[k + 1]), s.i + 2)
      }
    }
    c.lineCap = 'round'; for (const p of this.sparks) { const u = 1 - p.t / p.life, r = p.vx * .01 + p.t * 5; c.strokeStyle = `rgba(200,29,54,${Math.min(1, u * 1.6)})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p.x - Math.cos(r) * 4, p.y - Math.sin(r) * 4); c.quadraticCurveTo(p.x + Math.sin(r) * 3, p.y, p.x + Math.cos(r) * 4, p.y + Math.sin(r) * 4); c.stroke() }
  }
}
