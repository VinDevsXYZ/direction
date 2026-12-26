// The Pierline body. The glass, bones and nerves are path traced ahead of time; the page plays finished frames.
// The only live drawing is the pain pulse: one flat quad that reads "how far along the nerve" from a small texture.
export function mountBody(host, { base = './media/body/' } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = host.querySelector('.body0'), loader = host.querySelector('.loading');
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const api = { onFrame: null, anchors: {}, select, relieve, reset };
  let meta = null, area = null, relief = 0, tRel = 0, t0 = 0, frames = [], angle = 0, visible = false, raf = 0;

  // ---------- turntable ----------
  const cv = document.createElement('canvas'); cv.className = 'turn'; const cx = cv.getContext('2d'); let drawn = -1;
  const N = () => meta.turn.length;
  function drawTurn() {
    if (!frames.length) return; const n = N(), i = ((Math.round(angle) % n) + n) % n; if (i === drawn || !frames[i]) return; drawn = i;
    cx.globalCompositeOperation = 'copy'; cx.drawImage(frames[i], 0, 0, cv.width, cv.height); place();
  }
  // hotspots follow whichever picture is showing (contain-fit, centred)
  function place() {
    if (!meta) return; const W = host.clientWidth, H = host.clientHeight; const m = area ? meta.plate : meta.frame, s = area ? Math.max(W / m[0], H / m[1]) : Math.min(W / m[0], H / m[1]);
    const w = m[0] * s, h = m[1] * s, n = N(), src = area ? meta.plates[area] : meta.turn[((Math.round(angle) % n) + n) % n];
    for (const k in src) api.anchors[k] = { x: (W - w) / 2 + src[k][0] * w, y: (H - h) / 2 + src[k][1] * h, on: true };
    if (api.onFrame) api.onFrame();
  }
  function spin(to, ms, ease = t => 1 - Math.pow(1 - t, 3)) {
    const from = angle, s = performance.now(); cancelAnimationFrame(raf);
    const f = now => { const t = Math.min(1, (now - s) / ms); angle = from + (to - from) * ease(t); drawTurn(); if (t < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
  }
  let down = null;
  host.style.touchAction = 'pan-y';
  host.addEventListener('pointerdown', e => { if (area) reset(); down = { x: e.clientX, a: angle, v: 0, px: e.clientX }; host.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); });
  host.addEventListener('pointermove', e => { if (!down || !meta) return; down.v = e.clientX - down.px; down.px = e.clientX; angle = down.a + (e.clientX - down.x) * .085; drawTurn(); });
  const up = () => { if (!down) return; const v = down.v; down = null; if (meta && frames.length && Math.abs(v) > 2 && !reduce) spin(Math.round(angle + Math.max(-9, Math.min(9, v * .35))), 650); };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);

  // ---------- area plates and the pulse ----------
  const plate = document.createElement('div'); plate.className = 'plate'; const pimg = document.createElement('img'); pimg.alt = ''; plate.appendChild(pimg);
  const gc = document.createElement('canvas'); gc.className = 'pulse'; plate.appendChild(gc);
  const gl = reduce ? null : gc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  let U = null, tex = null, cached = {};
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 u; uniform sampler2D d; uniform float t,pain,reach,rel;
      void main(){ vec3 q=texture2D(d,vec2(u.x,1.-u.y)).rgb; float s=q.g*2.4, on=smoothstep(reach+.05,reach-.08,s)*pain;
        float wave=pow(.5+.5*sin(s*30.-t*mix(6.2,2.2,rel)),4.); float core=q.r*(.55+.85*wave), glow=q.b*(.42+.85*wave);
        vec3 hot=vec3(1.,.20,.10)*core*1.15+vec3(1.,.14,.06)*glow+vec3(1.,.72,.52)*core*wave*.6;
        vec3 cool=vec3(.22,.82,1.)*core*.75+vec3(.10,.55,.85)*glow*.6;
        vec3 c=mix(hot,cool,rel)*on; gl_FragColor=vec4(c,clamp(max(c.r,max(c.g,c.b)),0.,1.)*mix(.92,.55,rel)); }`));
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['t', 'pain', 'reach', 'rel'].map(n => [n, gl.getUniformLocation(p, n)])); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  }
  function upload(img) {
    tex = tex || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gc.width = img.naturalWidth; gc.height = img.naturalHeight; gl.viewport(0, 0, gc.width, gc.height);
  }
  let pr = 0, last = 0;
  function pulse(now) {
    pr = 0; if (!area || !visible || document.hidden) return; pr = requestAnimationFrame(pulse); if (now - last < 32) return; last = now;
    const t = (now - t0) / 1000; if (relief) relief = Math.min(1, .001 + (now - tRel) / 1600);
    gl.uniform1f(U.t, t); gl.uniform1f(U.pain, Math.min(1, t / .5)); gl.uniform1f(U.reach, Math.max(0, t - .25) * .75); gl.uniform1f(U.rel, relief); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (relief >= 1 && now - tRel > 9000) { cancelAnimationFrame(pr); pr = 0; }     // settled: stop drawing
  }
  const kick = () => { if (gl && area && !pr) pr = requestAnimationFrame(pulse); };
  function get(k) { return cached[k] = cached[k] || Promise.all([loadImg(base + 'p_' + k + '.webp'), gl ? loadImg(base + 'd_' + k + '.webp') : loadImg(base + 'r_' + k + '.webp')]); }
  let token = 0;
  async function select(k) {
    area = k; relief = 0; const me = ++token; host.classList.add('busy');
    let im; try { im = await get(k); } catch (e) { host.classList.remove('busy'); return; }
    if (me !== token) return; host.classList.remove('busy');
    pimg.src = im[0].src; if (gl) upload(im[1]); else { gc.style.backgroundImage = `url(${im[1].src})`; gc.className = 'pulse flat'; }
    t0 = performance.now(); host.classList.add('close'); host.classList.remove('calm'); place(); kick();
  }
  function relieve() { if (!area) return; relief = .001; tRel = performance.now(); host.classList.add('calm'); kick(); }
  function reset() { area = null; token++; host.classList.remove('close', 'calm', 'busy'); place(); }

  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(host);
  document.addEventListener('visibilitychange', kick); new ResizeObserver(place).observe(host);
  const step = p => { if (loader) loader.style.setProperty('--p', p); };
  api.ready = (async () => {
    meta = await fetch(base + 'body.json').then(r => r.json()); angle = meta.start; host.insertBefore(plate, loader); place();
    let done = 0; const n = N(); const out = new Array(n);
    // nearest frames first, six at a time, so a drag works long before everything is in
    const order = [...Array(n).keys()].map(i => ((meta.start + (i % 2 ? (i + 1) / 2 : -i / 2)) % n + n) % n);
    const work = async () => { while (order.length) { const i = order.shift(); try { const im = await loadImg(base + 't' + String(i).padStart(2, '0') + '.webp'); await (im.decode ? im.decode().catch(() => {}) : 0); out[i] = im; } catch (e) {} step(++done / n); } };
    await Promise.all([1, 2, 3, 4, 5, 6].map(work)); frames = out;
    cv.width = meta.frame[0]; cv.height = meta.frame[1]; still.after(cv); drawTurn(); still.style.visibility = 'hidden';
    if (loader) { loader.classList.add('off'); setTimeout(() => loader.remove(), 400); }
    host.classList.add('ready'); window.__scanReady = true;
    if (!area && !reduce) spin(angle + n, 2600, t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // one turn, then rest
    for (const k in meta.plates) get(k).catch(() => {});
  })().catch(() => { if (loader) loader.remove(); });
  api._ = { get angle() { return angle; }, set angle(a) { angle = a; drawTurn(); }, get frames() { return frames.length; } };
  window.__scan = api; return api;
}
