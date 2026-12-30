import { start, week, X, DOOR, GROUND } from './scene.js';
import * as E from './engine.js';
import { pic } from './pics.js';

const $ = s => document.querySelector(s), el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, sheet = $('#sheet'), body = document.body, n = x => Math.round(x).toLocaleString('en');
const ARROW = '<svg width="8" height="12" viewBox="0 0 8 12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1.5 1.5L6 6l-4.5 4.5"/></svg>';
{ const q = pic('one', 134, 84); $('#one').append(q); }
const HI_ = () => innerWidth < 761 ? .8 : .87;
const LOW = () => innerWidth < 761 ? .36 : .405;
let scene = null; try { scene = start($('#c'), calm); } catch (e) { console.warn(e); }
const S = scene || { look() {}, at: () => [-999, 0], crowd: [], walkers: [] };
if (scene) $('#c').style.background = '#042a78'; else body.classList.add('flat');
S.mum = true; { const w = X.shop - (innerWidth > 760 ? 60 : -14); S.look(w, HI_(), 1); S.cam = w; S.ground = HI_(); S.calm = 1; }

const st = { v: { ...E.TOVA }, place: null, never: new Set(), banned: new Set() };

// ---- things pinned to the street ----
const card = $('#card'), says = []; let sayAt = 0, sayI = 0, sayPlace = null;
for (let i = 0; i < 2; i++) { const d = el('div', 'say'); $('#says').append(d); says.push({ d, x: 0, y: 0 }); }
const SPOT = { tram: [[150, 104], [318, 118]], cafe: [[612, 116], [780, 104]], office: [[1000, 112], [1116, 104]] };
function put(d, wx, wy) { const [x, y] = S.at(wx, wy), w = d.offsetWidth, h = d.offsetHeight; d.style.transform = `translate(${Math.round(Math.max(12, Math.min(innerWidth - w - 12, x - 20)))}px,${Math.round(Math.max(12, y - h))}px)`; }
S.after = () => {
  if (body.dataset.s === '0') { if (innerWidth < 761) card.style.transform = 'none'; else { const [x, y] = S.at(1640, 214); card.style.transform = `translate(${Math.round(Math.min(x, innerWidth - 292))}px,${Math.round(y)}px)`; } }
  if (sayPlace && performance.now() > sayAt) { // one talks, then another
    const list = E.PLACES[sayPlace].says, s = says[sayI % 2], q = list[sayI % list.length]; says[(sayI + 1) % 2].d.classList.toggle('on', innerWidth > 760 && sayI > 0);
    s.d.classList.remove('on'); const p = sayPlace, k = sayI % 2; setTimeout(() => { if (sayPlace !== p) return; s.d.textContent = q[0]; s.d.classList.toggle('cost', q[1] === 'cost'); [s.x, s.y] = SPOT[p][k]; s.d.classList.add('on'); }, 360); sayI++; sayAt = performance.now() + (sayI < 2 ? 1100 : 2700);
  }
  for (const s of says) if (s.x) put(s.d, s.x, s.y);
};
const talk = (p, wait = 0) => { sayPlace = p; sayI = 0; sayAt = performance.now() + wait; says.forEach(s => { s.d.classList.remove('on'); }); };

// ---- moving between steps ----
function step(i, build) {
  const from = +body.dataset.s; body.dataset.s = i;
  if (build) { sheet.innerHTML = ''; const box = el('div', 'box sw'); sheet.append(el('div', 'hatch'), box); build(box); }
  if (from !== i) { scrollTo({ top: 0, behavior: calm || from === 0 || from === 4 ? 'auto' : 'smooth' }); const h = sheet.querySelector('h2'); if (h && i !== 4) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
const NAMES = ['Where they stop', 'Where they are', 'Her week', 'What it means'];
const top_ = (b, i, h, p) => { const t = el('div', 'top', `<div class="eb"><span>0${i} / 04</span><i class="ds">${NAMES.map((_, k) => `<b class="${k === i - 1 ? 'f' : ''}"></b>`).join('')}</i><span>${NAMES[i - 1]}</span></div><h2>${h}</h2><p>${p}</p>`); b.append(t); return t; };
const btns = (b, ...x) => { const d = el('div', 'btns'); d.append(...x); b.append(d); return d; };
const btn = (t, f, soft) => { const d = el('button', soft ? 'pill soft' : 'pill', t); d.onclick = f; return d; };

// ---- 1. where they stop ----
const per = x => x < 1 ? `${n(x * 12)} umbrellas a year` : `${n(x)} umbrellas a month`;
const LO = Math.log(5), HI = Math.log(E.PEOPLE), toPos = v => (Math.log(v) - LO) / (HI - LO) * 100, fromPos = p => Math.exp(LO + p / 100 * (HI - LO));
const tidy = v => v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100;
const TICKS = [10, 100, 1000, 10000];
function one() {
  talk(null); S.walkers = []; S.look(X.shop - (innerWidth > 760 ? 90 : 0), LOW(), 0); S.rainTo = 1; S.mum = false;
  step(1, b => {
    const t = top_(b, 1, '', ''), h = t.querySelector('h2'), sub = t.querySelector('p'); t.classList.add('steady');
    const fr = el('div', 'frame', '<div class="white"><div class="row hd"><span>People who</span><span></span><span>Now</span><span>If she fixed only this</span></div></div><aside class="wov"><div class="note"><span>Right now her page lends</span><strong></strong></div></aside>'), tb = fr.firstChild; fr.lastChild.prepend(pic('one', 170, 190)); b.append(fr);
    const parts = E.STEPS.map(s => {
      const many = s.id === 'search', c = el('div', 'row', `<span class="nm">${s.name}</span><span class="bar"><i class="fill"></i>${many ? TICKS.map(k => `<em style="--p:${toPos(k) / 100}">${n(k)}</em>`).join('') : ''}<input type="range" min="${many ? 0 : 1}" max="100" step="${many ? .1 : 1}" aria-label="${s.name}"></span><span class="now"><b></b> <small>${many ? 'a month' : 'in 100'}</small></span><span class="then"></span>`);
      const r = c.querySelector('input'), fill = c.querySelector('.bar'), grow = () => fill.style.setProperty('--v', (r.value - r.min) / (100 - r.min)), set = () => { r.value = many ? toPos(st.v.search) : st.v[s.id]; }; set();
      r.oninput = () => { grow(); st.v[s.id] = many ? tidy(fromPos(+r.value)) : +r.value; ask(); };
      tb.append(c); return { s, c, r, set, grow, now: c.querySelector('b'), then: c.querySelector('.then') };
    });
    tb.append(el('p', 'tip', 'Drag any bar and watch the street. The place where they stop will move.'));
    const next = btn('Go and find them ' + ARROW, two), back = btn('Put her numbers back', () => { st.v = { ...E.TOVA }; parts.forEach(p => p.set()); paint(); }, 1); btns(b, back, next);
    let was = '', due = 0; const sold = fr.querySelector('strong');
    const ask = () => { if (!due) due = requestAnimationFrame(() => { due = 0; paint(); }); }; // one redraw a frame, however fast the drag
    function paint() {
      const f = E.findBlock(st.v), w = E.headline(st.v);
      if (was !== w.h) { h.textContent = w.h; sub.textContent = w.p; if (was) { t.classList.remove('sw'); void t.offsetWidth; t.classList.add('sw'); } parts.forEach(p => p.c.classList.toggle('on', !w.none && p.s.id === f.block)); was = w.h; }
      parts.forEach((p, i) => {
        const v = st.v[p.s.id], many = p.s.id === 'search'; p.grow();
        if (many) p.c.querySelectorAll('em').forEach(q => { q.style.opacity = +q.style.getPropertyValue('--p') > p.r.value / 100 + .09 ? 1 : 0; }); p.now.textContent = n(v); p.then.textContent = per(f.steps[i].then); p.r.setAttribute('aria-valuetext', many ? `${n(v)} people a month` : `${v} in 100`);
      });
      sold.textContent = per(f.now); next.hidden = w !== E.WORDS.search; back.hidden = Object.keys(E.TOVA).every(k => st.v[k] === E.TOVA[k]);
      S.flow = { rate: Math.max(.11, Math.min(2.2, (st.v.search / 9000) ** .5)), see: st.v.see / 100, click: st.v.click / 100, buy: st.v.buy / 100 };
    }
    paint();
  });
}

// ---- 2. where they are instead ----
const CAM = { tram: 236, cafe: 712, office: 1088 };
const quote = q => `<q class="${q[1] === 'cost' ? 'cost' : ''}">${q[0]}</q>`;
const SHOW = { tram: [3, 0, 1], cafe: [0, 3, 2], office: [0, 1, 2] };
function two() {
  st.place = null; S.mum = false; S.flow = null; S.walkers = []; S.look(CAM.tram, LOW(), 0); talk('tram', calm ? 0 : 2600);
  step(2, b => {
    top_(b, 2, 'They don’t search. They complain.', 'So go where they already talk about the rain. Tap a place and listen. <mark>Gold</mark> means it costs them time or money.');
    const cols = el('div', 'cols c3'), best = E.bestPlace(); b.append(cols);
    for (const id in E.PLACES) {
      const p = E.PLACES[id], k = E.costing(id), c = el('button', 'col', `<span class="ill">${SHOW[id].map(i => quote(p.says[i])).join('')}</span><span class="lab">${n(p.size)} ${p.who}</span><span class="h3">${p.name}</span><span class="tx">${k} of ${p.says.length} say the rain costs them time or money.</span>`);
      c.setAttribute('aria-pressed', false); c.onclick = () => { st.place = id; cols.querySelectorAll('.col').forEach(q => { q.classList.toggle('on', q === c); q.setAttribute('aria-pressed', q === c); }); S.look(CAM[id], LOW(), 0); talk(id, 500); note(); }; cols.append(c);
    }
    const say = el('p', 'say2'), next = btn('Plan her week ' + ARROW, three); b.append(say); btns(b, btn('Back', one, 1), next);
    function note() { const p = st.place; next.disabled = !p; say.innerHTML = !p ? 'The biggest crowd isn’t always the right one.' : p === best ? '<b>Start here.</b> The tram stop has more people, but the ones in the café are stuck.' : p === 'tram' ? 'A big crowd, and they’re all wet. But only one of them lost any money.' : 'For some of them it costs something. In the café, it’s most of them.'; }
    note();
  });
}

// ---- 3. a week she can stand ----
function three() {
  S.look(CAM[st.place], LOW(), 0);
  step(3, b => {
    top_(b, 3, 'A week she can stand.', 'Three posts, written for the crowd you picked. Some words don’t sound like her. <mark>Tap them</mark> and they leave every post.');
    const win = el('div', 'win', '<div class="wbar"><i></i><i></i><i></i><b>Tova’s week</b><span></span></div><div class="never"><span>She’d never</span></div><div class="posts"></div>'), nv = win.children[1], cols = win.children[2], sum = win.querySelector('.wbar span'); b.append(win);
    for (const k of E.NEVER) { const c = el('button', 'chip', `<i></i>${k.name.toLowerCase()}`); c.setAttribute('aria-pressed', st.never.has(k.id)); c.onclick = () => { st.never.has(k.id) ? st.never.delete(k.id) : st.never.add(k.id); c.setAttribute('aria-pressed', st.never.has(k.id)); paint(); }; nv.append(c); }
    const all = btn('Make it all sound like her', () => paint(E.PHRASES.filter(p => !st.banned.has(p))), 1); btns(b, btn('Back', two, 1), all, btn('Let the week pass ' + ARROW, four));
    let shown = []; const pl = E.PLACES[st.place];
    function art(i) { const d = el('div', 'art'); if (i.re == null) d.append(pic(i.pic, 200, 92)); else { d.append(pic('wet', 200, 92)); d.append(el('div', 'wrote', `<small>${pl.one}</small>${pl.says[i.re][0]}`)); d.classList.add('dim'); } return d; }
    function paint(ban) {
      if (ban) ban.forEach(x => st.banned.add(x)); const w = E.planWeek(st.place, st.never), short = st.never.has('long'); let left = 0;
      w.forEach((i, k) => {
        const same = shown[k] === i.title; let c = cols.children[k];
        if (!same) { c = el('article', 'post' + (shown.length ? ' new' : ''), `<div class="lab"><span>${i.day}</span><span>${i.where}</span></div><h3>${i.title}</h3><p></p><div class="g"><b>Why it works</b>${i.why}</div><div class="g">A guess: <b>${i.come} people come by</b></div>`); c.prepend(art(i)); }
        const p = c.querySelector('p'); p.textContent = '';
        for (const q of E.pieces(i.text, st.banned, short)) if (!q.id) p.append(q.t); else if (q.mine) p.append(Object.assign(el('span', ban && ban.includes(q.id) ? 'mine' : ''), { textContent: q.t })); else { left++; const s = el('span', q.id === 'ex' ? 'w x' : 'w'); s.textContent = q.t; s.tabIndex = 0; s.role = 'button'; s.setAttribute('aria-label', `She’d never say: ${q.t}`); s.onclick = () => paint([q.id]); s.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); paint([q.id]); } }; p.append(s); }
        if (!same) cols.children[k] ? cols.children[k].replaceWith(c) : cols.append(c);
      });
      shown = w.map(i => i.title); all.hidden = !left; st.sum = 3 + w.reduce((a, i) => a + i.come, 0); sum.innerHTML = `A guess: <b>${st.sum} visitors</b> instead of 3`;
    }
    paint();
  });
}

// ---- 4. the week passes ----
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function four() {
  talk(null); const from = X[st.place], n_ = st.sum - 3, trip = { tram: 8.5, cafe: 6.5, office: 5 }[st.place], span = 6.5, cnt = $('#cnt'), day = $('#day'); let c = 3; cnt.textContent = 3; day.textContent = DAYS[0];
  if (calm || !scene) { S.look(X.shop - 60, LOW(), 0); cnt.textContent = st.sum; return five(); }
  step(4); S.flow = null; $('#pass').classList.add('on'); S.look(CAM[st.place], HI_(), 1); S.mum = false;
  S.onArrive = () => { c++; cnt.textContent = Math.min(c, st.sum); }; week(S, from, n_, span, trip);
  const t0 = S.time, len = span + trip + 1.2, end = X.shop - 40;
  S.follow = () => { const t = Math.min(1, Math.max(0, (S.time - t0 - 1) / (trip + .8))), e = t * t * (3 - 2 * t); return CAM[st.place] + (end - CAM[st.place]) * e; };
  const tick = setInterval(() => { const t = (S.time - t0) / len; day.textContent = DAYS[Math.min(6, Math.floor(t * 7))]; if (t >= 1.06 || c >= st.sum && t > .97) { clearInterval(tick); cnt.textContent = st.sum; day.textContent = DAYS[6]; setTimeout(() => { $('#pass').classList.remove('on'); S.look(end, LOW(), 0); five(); }, 1300); } }, 100);
}

// ---- 5. what it means ----
function five() {
  S.crowd.forEach((p, i) => { if (i % 4 && !p.own) p.lent = p.open = true; }); S.flow = { rate: .55, see: 1, click: 1, buy: .85 };
  step(5, b => {
    top_(b, 4, `${st.sum} people came. Nobody searched.`, 'It’s a guess, made from the numbers on the page before. The order is the real part: find where people stop, then work on that one thing.');
    const G = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="8" cy="8" r="5"/><path d="M12 12l4 4"/></svg>';
    b.append(el('div', 'cols c3 end', `<div><span class="ill"><span class="ui sr">${G}borrow an umbrella near me</span><span class="ui rs"><b>Tova lends umbrellas</b>20 kronor, bring it back tomorrow</span></span><span class="lab">Hard to find</span><h3>SEO fixes this one</h3><p>People are searching and can’t find you. Better pages bring them in, and that’s worth paying for.</p></div><div><span class="ill"><span class="ui sr">${G}<span class="ph">Nobody typed anything</span></span><span class="ui rs"><b>0 searches today</b>8 people complained at the tram stop</span></span><span class="lab">Unknown</span><h3>SEO can’t fix this one</h3><p>Nobody types in the name of a thing they’ve never heard of. Someone has to go where they already are.</p></div><div><span class="ill"><span class="ui br"><i style="--w:8%" class="f"></i><i style="--w:92%"></i><i style="--w:41%"></i></span><span class="ui rs"><b>They stop at the first one</b>Work on that. Leave the rest.</span></span><span class="lab">So first</span><h3>Know which one you have</h3><p>A chat window only knows what you tell it. A real one of these would read the shop’s numbers every day, and say so when it changes.</p></div>`));
    const a = btn('Start again', () => { st.v = { ...E.TOVA }; st.never.clear(); st.banned.clear(); S.walkers = []; S.flow = null; S.crowd.forEach(p => { p.lent = false; p.open = p.own; }); S.rainTo = 1; S.mum = true; step(0); S.look(X.shop - (innerWidth > 760 ? 60 : -14), HI_(), 1); $('#open h1').focus({ preventScroll: true }); }, 1), c = btn('Try another crowd ' + ARROW, () => { S.crowd.forEach(p => { p.lent = false; p.open = p.own; }); S.rainTo = 1; two(); }); btns(b, a, c); b.append(el('div', 'hatch'));
    b.append(el('details', '', '<summary>What’s real here</summary><div class="g"><div><h3>Made up</h3><p>Tova, her shop, what people say and every number. The street is drawn after Gothenburg’s old wooden houses and trams.</p></div><div><h3>Working</h3><p>Change any number and it finds the new place they stop. Ban a word and it leaves every post. It’s plain code in this browser, and nothing is sent anywhere.</p></div><div><h3>What a real one needs</h3><p>The shop’s search and visitor numbers, read every day. A language model to read real messages and write first drafts. She does the counting herself, and she always presses send.</p></div></div>'));
    b.append(el('div', 'by', '<span>A concept by Ahmed Alshafee.</span><a href="https://portfolio.vindevs.xyz">See my work</a><a href="engine.js">Read the logic</a>'));
  });
}
$('#go').onclick = one;
window.__t = { S, st, one, two, three, four, five };
