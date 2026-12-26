// The Fernhollow room. Every view is path traced ahead of time, so the page only ever shows finished pictures:
// the first frame is plain HTML, the rest arrives behind it, and nothing runs between interactions.
export function mountRoom(host, { base = './media/cafe/', lazy = false } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = host.querySelector('.room');
  const loader = host.querySelector('.loading');
  const CAP = { nata: 24, croissant: 12, sourdough: 8 }, FIRST = { nata: 1, croissant: 25, sourdough: 37 };
  const left = { ...CAP };
  const views = {}; let focusId = null, meta = null, pouring = false;
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = src; });

  function layer(k, img) {
    const d = document.createElement('div'); d.className = 'view'; d.dataset.view = k;
    if (k === 'wide') { img.replaceWith(d); d.classList.add('on'); } else { img.alt = ''; host.insertBefore(d, loader); }
    d.appendChild(img);
    return d;
  }
  // stock: whatever has been taken is painted over with the same view rendered empty, cut along the item outlines
  async function prepare(k, img) {
    const v = views[k] = { el: layer(k, img), shown: '' }, m = meta[k];
    const [empty, own] = await Promise.all([loadImg(base + k + '_empty.webp'), loadImg(base + k + '_own.png')]);
    const w = own.naturalWidth, h = own.naturalHeight;
    const g = document.createElement('canvas'); g.width = w; g.height = h; const x = g.getContext('2d', { willReadFrequently: true }); x.drawImage(own, 0, 0);
    const px = x.getImageData(0, 0, w, h).data; v.own = new Uint8Array(w * h); v.item = new Uint8Array(w * h); for (let i = 0; i < v.own.length; i++) { v.own[i] = Math.round(px[i * 4] / 5); v.item[i] = Math.round(px[i * 4 + 1] / 5); }
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'stock';
    Object.assign(c.style, { left: m.box[0] * 100 + '%', top: m.box[1] * 100 + '%', width: m.box[2] * 100 + '%', height: m.box[3] * 100 + '%' });
    v.el.appendChild(c); Object.assign(v, { c, empty, w, h, ready: true }); paint(k);
  }
  function paint(k) {
    const v = views[k]; if (!v || !v.ready) return;
    const key = JSON.stringify(left); if (v.shown === key) return; v.shown = key;
    const gone = new Uint8Array(256);
    for (const p in CAP) for (let i = left[p]; i < CAP[p]; i++) gone[FIRST[p] + i] = 255;
    const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const x = v.c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, v.w, v.h);
    // three masks: the surface around what has gone (soft), what is still there (kept crisp), what has gone (crisp)
    const near = new ImageData(v.w, v.h), kept = new ImageData(v.w, v.h), out = new ImageData(v.w, v.h); let any = false;
    for (let i = 0, j = 3; i < v.own.length; i++, j += 4) { if (gone[v.own[i]]) { near.data[j] = 255; any = true; } const t = v.item[i]; if (t) (gone[t] ? out : kept).data[j] = 255; }
    if (!any) return;
    const m = v.m = v.m || cv(v.w, v.h), c = m.getContext('2d'), sw = Math.max(8, Math.round(v.w / 22)), sh = Math.max(6, Math.round(v.h / 22)), small = cv(sw, sh), s = small.getContext('2d');
    s.imageSmoothingQuality = x.imageSmoothingQuality = 'high';
    c.putImageData(near, 0, 0); s.drawImage(m, 0, 0, sw, sh); for (let i = 0; i < 3; i++) x.drawImage(small, 0, 0, v.w, v.h);
    c.putImageData(kept, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(m, 0, 0);
    c.putImageData(out, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(m, 0, 0);
    x.globalCompositeOperation = 'source-in'; x.drawImage(v.empty, 0, 0, v.w, v.h); x.globalCompositeOperation = 'source-over';
  }
  function show(k) { for (const n in views) views[n].el.classList.toggle('on', n === 'wide' || n === k); }

  // the pour is a film: poster first, video fetched once the room is up
  const film = document.createElement('div'); film.className = 'view'; film.dataset.view = 'flatwhite';
  let vid = null;
  async function prepareFilm() {
    const still = await loadImg(base + 'pour_still.webp'); still.alt = ''; film.appendChild(still); host.insertBefore(film, loader); views.flatwhite = { el: film };
    if (reduce) return;
    vid = document.createElement('video'); vid.muted = true; vid.playsInline = true; vid.preload = 'auto'; vid.disablePictureInPicture = true; vid.tabIndex = -1; vid.src = base + 'pour.mp4';
    vid.addEventListener('playing', () => { vid.style.opacity = 1; }); vid.addEventListener('ended', done); vid.addEventListener('error', () => { vid = null; });
    film.appendChild(vid);
  }
  let hold = 0;
  function done() { if (!pouring) return; pouring = false; api.onPour && api.onPour('ready'); clearTimeout(hold); hold = setTimeout(() => { if (vid) vid.style.opacity = 0; show(focusId || 'wide'); }, 3200); }

  const api = {
    onPour: null,
    set(k, n) { if (!(k in CAP)) return; left[k] = Math.max(0, Math.min(CAP[k], n)); paint('wide'); paint(k); },
    focus(id) { focusId = id; if (!pouring) show(id || 'wide'); },
    pour() {
      clearTimeout(hold); pouring = true; api.onPour && api.onPour('start'); show('flatwhite');
      if (!vid) { hold = setTimeout(done, 900); return; }
      vid.currentTime = 0; const p = vid.play(); if (p) p.catch(() => done());
    },
    // which display is under the pointer, in the wide view
    idAt(cx, cy) {
      if (focusId) return focusId; if (!meta) return null;
      const r = host.getBoundingClientRect(), W = meta.wide.w, H = meta.wide.h, s = Math.max(r.width / W, r.height / H);
      const fx = parseFloat(getComputedStyle(host).getPropertyValue('--fx')) || .5;
      const u = (cx - r.left - (r.width - W * s) * fx) / (W * s), v = (cy - r.top - (r.height - H * s) * .5) / (H * s);
      for (const k in meta.wide.hit) { const b = meta.wide.hit[k]; if (u > b[0] && u < b[2] && v > b[1] && v < b[3]) return k; }
      return null;
    },
    ready: null,
  };
  const step = (p, n) => { if (loader) loader.style.setProperty('--p', p); if (n && loader) loader.querySelector('span').textContent = n; };
  // the close-ups and the film: loaded straight away, or only if the live 3D room cannot run here
  let resting = null;
  const rest = api.rest = () => resting = resting || (async () => {
    let n = 0; await Promise.all([...Object.keys(CAP).map(async k => { await prepare(k, await loadImg(base + k + '.webp')); step(.4 + .12 * ++n); }), prepareFilm().catch(() => {})]);
    api.loaded(); if (focusId) show(focusId);
  })();
  api.progress = step;
  api.loaded = () => { step(1); if (loader) { loader.classList.add('off'); setTimeout(() => loader.remove(), 400); } };
  api.ready = (async () => {
    meta = await fetch(base + 'room.json').then(r => r.json()); step(.15);
    if (!wide.complete) await new Promise(ok => { wide.addEventListener('load', ok, { once: true }); wide.addEventListener('error', ok, { once: true }); });
    await prepare('wide', wide); step(lazy ? .1 : .4);
    if (lazy) { window.__roomReady = true; return; }
    await rest();
    window.__roomReady = true;
  })().catch(() => { if (loader) loader.remove(); });
  return api;
}
