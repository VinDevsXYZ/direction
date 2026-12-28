// Every rule hangs from the law on a red thread. A thread can swing, snap, and be tied again.
export type Item = { key: string; whole: boolean; shown: boolean }
type Spark = { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; vr: number; l: number; w: number; c1: number; c2: number; c3: number; e: number; f: number; sway: number; al: number; hue: string }
type Hair = { o: number; a: number; l: number; c: number; w: number; s: string }
const N = 16, H = 1 / 120
class Strand {
  x = new Float32Array(N); y = new Float32Array(N); px = new Float32Array(N); py = new Float32Array(N)
  top = 0; len = 100; now = 100; w = 150; h = 120; cut = -1; knot = -1; whole = true; shown = false; grow = 0; age = 0; a = 0; va = 0; tilt = 0; floor = false; el!: HTMLElement; ends: Hair[][] = [[], []]; q = 1
  constructor(public key: string, public i: number) { }
  lay(cx: number, cy: number, tx: number, ty: number) { for (let k = 0; k < N; k++) { const t = k / (N - 1); this.x[k] = this.px[k] = cx + (tx - cx) * t; this.y[k] = this.py[k] = cy + (ty - cy) * t } }
}
export class Hang {
  s = new Map<string, Strand>(); sparks: Spark[] = []; c: CanvasRenderingContext2D; W = 0; S = 0; R = 1; raf = 0; last = 0; acc = 0; t = 0; frames = 0; ceil = 62; mouse?: { x: number; y: number }; drag?: { s: Strand; dx: number; dy: number; x: number; y: number }; seed = 5; on = true; far = 0; tex!: HTMLCanvasElement; TW = 760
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
    s.ends = [this.comb(), this.comb()]; s.q = this.rnd() < .5 ? -1 : 1
    const r = () => this.rnd(), n = 7 + Math.floor(r() * 6)
    if (!this.still) for (let k = 0; k < n + 16; k++) { const dust = k >= n, a = r() * 6.283, v = 12 + r() ** 2 * (dust ? 120 : 90), sh = r(); this.sparks.push({ x: x + (r() - .5) * 7, y: y + (r() - .5) * 9, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26 * r(), t: 0, life: dust ? .5 + r() : 1.6 + r() * 2.2, r: r() * 6.283, vr: (r() - .5) * 5, l: dust ? .3 + r() * .5 : 1.8 + r() ** 2 * 5, w: dust ? .5 + r() * .7 : .4 + r() * .6, c1: (r() - .5) * 2.6, c2: (r() - .5) * 2.6, c3: (r() - .5) * 1.6, e: .3 + r() * .7, f: 1.5 + r() * 3, sway: dust ? 0 : r() * 7, al: .45 + r() * .5, hue: `${Math.round(135 + sh * 80)},${Math.round(14 + sh * 44)},${Math.round(30 + sh * 46)}` }) }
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
    if (!s.whole) for (let k = s.cut + 1; k < L; k++) { const d = (L - k) * 4.2, a = s.a + s.tilt * 5; s.x[k] += (s.x[L] + Math.sin(a) * d - s.x[k]) * .12; s.y[k] += (s.y[L] - Math.cos(a) * d - s.y[k]) * .12 }
  }
  wake() { if (!this.raf && this.on) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick) } }
  tick = (now: number) => {
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.acc += dt; this.t += dt; this.frames++
    this.sync(); let k = 0
    if (this.still) { for (const s of this.s.values()) { s.grow = s.shown ? 1 : 0; for (let i = 0; i < 700; i++) this.step(s) } this.acc = 0 }
    while (this.acc >= H && k++ < 7) { this.acc -= H; for (const s of this.s.values()) this.step(s); for (const p of this.sparks) { p.t += H; p.vy += 90 * H; p.vx *= .965; p.vy *= .972; p.x += p.vx * H; p.y += p.vy * H; if (p.y > this.S - 11) { p.y = this.S - 11; p.vy *= -.35 } } }
    if (k > 7) this.acc = 0
    this.sparks = this.sparks.filter(p => p.t < p.life); this.draw()
    for (const s of this.s.values()) { const L = N - 1, e = Math.max(0, (s.grow - .55) / .45); s.el.style.transform = `translate(${(s.x[L] - s.w / 2).toFixed(2)}px,${s.y[L].toFixed(2)}px) rotate(${s.a.toFixed(4)}rad)`; if (s.knot < 0 && s.whole) s.el.style.opacity = String(e); else s.el.style.opacity = '1' }
    this.raf = this.on && !this.still ? requestAnimationFrame(this.tick) : 0
  }
  // Rope is a picture of three twisted strands, laid along the path in short slices.
  paint() {
    const K = 3, W = this.TW, H2 = 16, t = document.createElement('canvas'); t.width = W * K; t.height = H2 * K; const c = t.getContext('2d')!; c.scale(K, K); const P = 14.5
    const grain = Array.from({ length: 64 }, () => this.rnd())
    for (let x = -4; x < W + 4; x += .3) {
      const ply = [0, 1, 2].map(k => { const an = (x / P + k / 3) * Math.PI * 2; return { k, y: Math.sin(an) * 1.75, z: Math.cos(an) } }).sort((p, q) => p.z - q.z)
      for (const p of ply) { if (p.z < -.75) continue
        const l = (p.z + 1) / 2, n = grain[Math.floor(Math.abs(x * 1.7 + p.k * 21)) % 64], sh = .3 + l * .62 + (n - .5) * .13; c.fillStyle = `rgb(${Math.round(70 + sh * 150)},${Math.round(4 + sh * sh * 44)},${Math.round(16 + sh * sh * 50)})`; c.beginPath(); c.ellipse(x, H2 / 2 + p.y, .5, 1.72, 0, 0, 7); c.fill()
        if (l > .86 && n > .35) { c.fillStyle = `rgba(255,150,155,${.1 + n * .2})`; c.fillRect(x, H2 / 2 + p.y - .9 + n * .5, .5, .55) } }
    }
    for (let i = 0; i < W * .55; i++) { const x = this.rnd() * W, u = this.rnd() < .5 ? -1 : 1, l = 1 + this.rnd() ** 2 * 3.6, d = (this.rnd() - .5) * 5; c.strokeStyle = `rgba(${170 + this.rnd() * 50},${24 + this.rnd() * 40},${44 + this.rnd() * 36},${.25 + this.rnd() * .45})`; c.lineWidth = .28 + this.rnd() * .25; c.beginPath(); c.moveTo(x, H2 / 2 + u * 2.6); c.quadraticCurveTo(x + d * .3, H2 / 2 + u * (2.6 + l), x + d, H2 / 2 + u * (2.6 + l * (.3 + this.rnd() * .7))); c.stroke() }
    this.tex = t
  }
  curve(s: Strand, a: number, b: number) { const o: number[] = []; for (let i = a; i < b; i++) { const p = Math.max(a, i - 1), n = i + 1, m = Math.min(b, i + 2); for (let q = 0; q < 2; q++) { const t = q / 2, f = (v: Float32Array) => .5 * (2 * v[i] + (v[n] - v[p]) * t + (2 * v[p] - 5 * v[i] + 4 * v[n] - v[m]) * t * t + (3 * v[i] - v[p] - 3 * v[n] + v[m]) * t * t * t); o.push(f(s.x), f(s.y)) } } o.push(s.x[b], s.y[b]); return o }
  rope(p: number[], from: number, w = 1, shade = true) {
    const c = this.c, K = 3
    if (shade) { c.beginPath(); c.moveTo(p[0] + 5, p[1] + 3); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] + 5, p[i + 1] + 3); c.strokeStyle = 'rgba(24,24,27,.075)'; c.lineWidth = 5; c.lineCap = 'butt'; c.lineJoin = 'round'; c.stroke() }
    let u = from
    for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], d = Math.hypot(dx, dy); if (d < .05) continue; const v = u % (this.TW - 60); c.save(); c.translate(p[i], p[i + 1]); c.rotate(Math.atan2(dy, dx)); const l = Math.min(d + .7, 58); c.drawImage(this.tex, v * K, 0, l * K, 16 * K, 0, -8 * w, l, 16 * w); c.restore(); u += d }
  }
  // Each broken end comes apart in its own way: three strands of different length, each with its own loose hairs.
  end(s: Strand, side: number, x: number, y: number, a: number) {
    const c = this.c, w = s.ends[side], shake = Math.exp(-s.age * 2.2) * Math.sin(s.age * 26) * .5; c.lineCap = 'round'
    for (const f of w) { const t = f.a * Math.min(1, .35 + s.age * 2.6) + shake * f.l * .02, ca = Math.cos(a), sa = Math.sin(a), at = (u: number, v: number) => [x + ca * u - sa * v, y + sa * u + ca * v]
      const p0 = at(-1.5, f.o), p1 = at(f.l * .45, f.o + t * f.l * .22), p2 = at(f.l * .8, f.o + t * f.l * .75 + f.c * f.l * .3), p3 = at(f.l * (1 - Math.abs(f.c) * .35), f.o + t * f.l + f.c * f.l * .75)
      c.beginPath(); c.moveTo(p0[0], p0[1]); c.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]); c.strokeStyle = f.s; c.lineWidth = f.w; c.stroke() }
  }
  comb(): Hair[] {
    const o: Hair[] = [], tone = (d: number, al: number) => { const q = .35 + d * .6; return `rgba(${Math.round(85 + q * 140)},${Math.round(8 + q * q * 48)},${Math.round(20 + q * q * 54)},${al})` }
    for (let k = 0; k < 3; k++) { const base = (k - 1) * 1.7, lean = (k - 1) * .3 + (this.rnd() - .5) * .75, len = 5 + this.rnd() * 9
      for (let i = 0; i < 5; i++) o.push({ o: base + (i - 2) * .42, a: lean + (this.rnd() - .5) * .16, l: len * (.75 + this.rnd() * .4), c: (this.rnd() - .5) * .3, w: 1.15 + this.rnd() * .5, s: tone(this.rnd(), 1) })
      const n = 4 + Math.floor(this.rnd() * 5); for (let i = 0; i < n; i++) o.push({ o: base + (this.rnd() - .5) * 2, a: lean + (this.rnd() - .5) * 1.1, l: len + 1 + this.rnd() ** 2 * 13, c: (this.rnd() - .5) * 1.5, w: .4 + this.rnd() * .45, s: tone(.3 + this.rnd() * .7, .55 + this.rnd() * .45) }) }
    return o
  }
  wrap(s: Strand) {
    const x = s.x[0], y = s.y[0]
    const c = this.c
    for (const [o, l] of [[-6.3, .7], [6.1, .4], [-.1, -.5]]) { c.strokeStyle = '#5a0716'; c.lineWidth = 6.8; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x + o - 1.1 + l, y - 5.4); c.lineTo(x + o + 1 - l, y + 5.6); c.stroke(); this.rope([x + o - 1.3 + l, y - 6.2, x + o - .4, y - 3, x + o + .5, y + 2, x + o + 1.2 - l, y + 6.4], 40 + s.i * 53 + o * 9, 1, false) }
    for (const u of [-6.4, 5.4]) { c.fillStyle = 'rgba(40,0,8,.28)'; c.beginPath(); c.roundRect(x - 9.5, y + u, 19, 1.3, .7); c.fill() }
  }
  draw() {
    const c = this.c, L = N - 1; if (!this.tex) this.paint(); c.setTransform(this.R, 0, 0, this.R, 0, 0); c.clearRect(0, 0, this.W, this.S)
    c.fillStyle = 'rgba(24,24,27,.07)'; c.fillRect(8, this.ceil + 5, this.W - 16, 4); c.fillStyle = '#18181b'; c.beginPath(); c.roundRect(0, this.ceil - 3, this.W, 6, 3); c.fill()
    for (const s of this.s.values()) {
      if (!s.shown || s.grow <= 0) continue
      const u = s.i * 71
      if (s.whole) {
        const f = Math.max(1, Math.min(L, Math.ceil(Math.min(1, s.grow * 1.5) * L)))
        if (f === L) { c.strokeStyle = '#18181b'; c.lineWidth = 2; c.beginPath(); c.arc(s.x[L], s.y[L] + .5, 6, 0, 7); c.stroke() }
        this.rope(this.curve(s, 0, f), u); this.wrap(s)
        if (s.knot >= 0) {
          const k = s.knot, x = s.x[k], y = s.y[k], a = Math.atan2(s.y[k + 1] - s.y[k], s.x[k + 1] - s.x[k]), ca = Math.cos(a), sa = Math.sin(a), q = s.q, at = (v: number[]) => { const o: number[] = []; for (let i = 0; i < v.length; i += 2) o.push(x + ca * v[i] - sa * v[i + 1] * q, y + sa * v[i] + ca * v[i + 1] * q); return o }
          const t1 = at([1, 2, 3, 7, 6, 11, 11, 13 + q]), t2 = at([-1, -2, -4, -6, -6, -11, -10, -14]); this.rope(t1, u + 300, .92, false); this.rope(t2, u + 350, .92, false)
          this.end(s, 0, t1[6], t1[7], Math.atan2(t1[7] - t1[5], t1[6] - t1[4])); this.end(s, 1, t2[6], t2[7], Math.atan2(t2[7] - t2[5], t2[6] - t2[4]))
          this.rope(at([-6, 1.5, -5.5, 4.5, -2, 6, 2.5, 5, 5.5, 2, 5, -2.5, 1.5, -5, -2.5, -5.5, -6, -3, -6, 1.5]), u + 120, .95, false); this.rope(at([-5, -3.5, -1.5, -1, 2, 1.5, 5, 4]), u + 210, 1.05, false)
        }
      } else {
        const k = s.cut, j = k + 1; this.end(s, 0, s.x[k], s.y[k], Math.atan2(s.y[k] - s.y[k - 1], s.x[k] - s.x[k - 1])); this.end(s, 1, s.x[j], s.y[j], Math.atan2(s.y[j] - s.y[j + 1], s.x[j] - s.x[j + 1]))
        this.rope(this.curve(s, 0, k), u); this.wrap(s); this.rope(this.curve(s, j, L), u + 130)
      }
    }
    c.lineCap = 'round'
    for (const p of this.sparks) { const v = Math.min(1, (1 - p.t / p.life) * 2.2) * p.al; c.save(); c.translate(p.x + Math.sin(p.t * p.f + p.r) * p.sway, p.y); c.rotate(p.r + p.t * p.vr); c.strokeStyle = `rgba(${p.hue},${v})`; c.lineWidth = p.w; c.beginPath(); c.moveTo(-p.l, 0); c.bezierCurveTo(-p.l * .4, p.c1 * p.l, p.l * .3, p.c2 * p.l, p.l * p.e, p.c3 * p.l); c.stroke(); c.restore() }
  }
}
