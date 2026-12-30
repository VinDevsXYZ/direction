import { start, week, X, DOOR, GROUND } from './scene.js';
import * as E from './engine.js';

const $ = s => document.querySelector(s), el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, sheet = $('#sheet'), body = document.body, n = x => Math.round(x).toLocaleString('en');
const ARROW = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9h12M10 4l5 5-5 5"/></svg>';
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
const top_ = (b, h, p) => { const t = el('div', 'top', `<h2>${h}</h2><p>${p}</p>`); b.append(t); return t; };

// ---- 1. where they stop ----
const per = x => x < 1 ? `${n(x * 12)} cups a year` : `${n(x)} cups a month`;
const LO = Math.log(5), HI = Math.log(E.PEOPLE), toPos = v => (Math.log(v) - LO) / (HI - LO) * 100, fromPos = p => Math.exp(LO + p / 100 * (HI - LO));
const tidy = v => v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100;
function one() {
  talk(null); S.walkers = []; S.look(X.shop - (innerWidth > 760 ? 90 : 0), LOW(), 0); S.rainTo = 1; S.mum = false;
  step(1, b => {
    const t = top_(b, '', ''); t.classList.add('steady'); const cols = el('div', 'cols c4'), hl = el('div', 'hl'); cols.append(hl); b.append(cols);
    const parts = E.STEPS.map(s => {
      const c = el('div', 'col', `<div class="nm"><span>${s.name}</span></div><div class="hun">${'<i></i>'.repeat(100)}</div><div class="big"></div><input type="range" min="0" max="100" step="${s.id === 'search' ? .1 : 1}" aria-label="${s.name}"><div class="then"></div>`);
      const r = c.querySelector('input'); r.value = s.id === 'search' ? toPos(st.v.search) : st.v[s.id]; if (s.id !== 'search') r.min = 1;
      r.oninput = () => { st.v[s.id] = s.id === 'search' ? tidy(fromPos(+r.value)) : +r.value; paint(); };
      cols.append(c); return { s, c, r, sq: [...c.querySelectorAll('.hun i')] };
    });
    const foot = el('div', 'foot', '<div class="l"></div><div class="r"></div>'); b.append(foot);
    const next = el('button', 'pill'), back = el('button', 'pill soft', 'Put her numbers back'); foot.lastChild.append(back, next); next.onclick = two; back.onclick = () => { st.v = { ...E.TOVA }; parts.forEach(p => p.r.value = p.s.id === 'search' ? toPos(st.v.search) : st.v[p.s.id]); paint(); };
    let was = '';
    function paint() {
      const f = E.findBlock(st.v), w = E.WORDS[f.block];
      if (was !== f.block) { t.firstChild.textContent = w.h; if (was) { t.classList.remove('sw'); void t.offsetWidth; t.classList.add('sw'); } }
      t.lastChild.textContent = w.p(st.v.search);
      parts.forEach((p, i) => {
        const v = st.v[p.s.id], on = p.s.id === f.block, share = p.s.id === 'search' ? v / E.PEOPLE * 100 : v, full = share < .5 ? 0 : Math.round(share);
        p.c.classList.toggle('on', on); p.r.style.setProperty('--v', p.r.value + '%'); p.r.setAttribute('aria-valuetext', p.s.id === 'search' ? `${n(v)} people a month` : `${v} in 100`);
        p.sq.forEach((q, k) => q.classList.toggle('f', k < full)); const nm = p.c.querySelector('.nm'); let tag = nm.querySelector('.tag'); if (on && !tag) nm.append(el('span', 'tag', 'They stop here')); if (!on && tag) tag.remove();
        p.c.querySelector('.big').innerHTML = p.s.id === 'search' ? `${n(v)} <small>of ${n(E.PEOPLE)} people</small>` : `${v} <small>in 100</small>`;
        p.c.querySelector('.then').innerHTML = `If only this were perfect: <b>${per(f.steps[i].then)}</b>`;
      });
      foot.firstChild.innerHTML = `Right now the page sells <b>${per(f.now)}</b>. Drag any number and <b>watch the street</b>. The place where they stop will move.`;
      const tova = f.block === 'search'; next.innerHTML = 'Go and find them ' + ARROW; next.hidden = !tova; back.hidden = JSON.stringify(st.v) === JSON.stringify(E.TOVA);
      S.flow = { rate: Math.max(.11, Math.min(2.2, (st.v.search / 9000) ** .5)), see: st.v.see / 100, click: st.v.click / 100, buy: st.v.buy / 100 };
      place(); was = f.block;
    }
    function place() { const c = cols.querySelector('.col.on'); if (c) { hl.style.width = c.offsetWidth + 'px'; hl.style.height = c.offsetHeight + 'px'; hl.style.bottom = 'auto'; hl.style.transform = `translate(${c.offsetLeft}px,${c.offsetTop}px)`; } }
    paint(); hl.style.transition = 'none'; place(); requestAnimationFrame(() => { place(); hl.style.transition = ''; }); onresize = place;
  });
}

// ---- 2. where they are instead ----
const CAM = { tram: 236, cafe: 712, office: 1088 };
function two() {
  st.place = null; S.mum = false; S.flow = null; S.walkers = []; S.look(CAM.tram, LOW(), 0); talk('tram', calm ? 0 : 2600);
  step(2, b => {
    top_(b, 'They don’t search. They complain.', 'Most people think a dripping umbrella is just how it is, so they never look for a fix. They do talk about it, though. Tap a place and listen.');
    const cols = el('div', 'cols c3'), hl = el('div', 'hl'); hl.style.opacity = 0; cols.append(hl); b.append(cols); const best = E.bestPlace();
    for (const id in E.PLACES) {
      const p = E.PLACES[id], k = E.costing(id), c = el('button', 'col', `<span class="nm"><span>${p.name}</span>${id === best ? '<span class="tag">Start here</span>' : ''}</span><span class="meter">${p.says.map((_, i) => `<i class="${i < k ? 'f' : ''}"></i>`).join('')}</span><span class="then" style="margin:0"><b>${k} of ${p.says.length}</b> say it costs them time or money</span><span class="q">${n(p.size)} ${p.who}</span>`);
      c.setAttribute('aria-pressed', false); c.onclick = () => { const first = !st.place; st.place = id; cols.querySelectorAll('.col').forEach(q => { q.classList.toggle('on', q === c); q.setAttribute('aria-pressed', q === c); }); if (first) { hl.style.transition = 'opacity .3s'; place(); void hl.offsetWidth; hl.style.opacity = 1; setTimeout(() => hl.style.transition = '', 320); } else place(); S.look(CAM[id], LOW(), 0); talk(id, 500); note(); }; cols.append(c);
    }
    const foot = el('div', 'foot', '<div class="l"></div><div class="r"></div>'), next = el('button', 'pill'); next.onclick = three; const back = el('button', 'pill soft', 'Back'); back.onclick = one; foot.lastChild.append(back, next); b.append(foot);
    function note() { const p = st.place; next.disabled = !p; next.innerHTML = 'Plan her week ' + ARROW; foot.firstChild.innerHTML = !p ? 'The biggest crowd isn’t always the right one.' : p === best ? 'The biggest crowd is at the tram stop. But the café <b>pays for the puddle</b>, so the café buys first.' : p === 'tram' ? 'A big crowd, and wet shoes are annoying. But only <b>one of them</b> lost any money.' : 'Some of them pay for it. The café pays <b>more often</b>.'; }
    function place() { const c = cols.querySelector('.col.on'); if (c) { hl.style.width = c.offsetWidth + 'px'; hl.style.height = c.offsetHeight + 'px'; hl.style.transform = `translate(${c.offsetLeft}px,${c.offsetTop}px)`; } }
    note(); onresize = place;
  });
}

// ---- 3. a week she can stand ----
function three() {
  S.look(CAM[st.place], LOW(), 0);
  step(3, b => {
    top_(b, 'A week she can stand.', 'Here’s a first draft for three days. Some of it doesn’t sound like her yet. <b style="font-weight:600;color:var(--ink)">Tap the words she’d never say</b>, and they leave every post.');
    const nv = el('div', 'never', '<span>She’d never</span>'), cols = el('div', 'cols c3'), foot = el('div', 'foot', '<div class="l"></div><div class="r"></div>'); b.append(nv, cols, foot);
    for (const k of E.NEVER) { const c = el('button', 'chip', `<i></i>${k.name.toLowerCase()}`); c.setAttribute('aria-pressed', st.never.has(k.id)); c.onclick = () => { st.never.has(k.id) ? st.never.delete(k.id) : st.never.add(k.id); c.setAttribute('aria-pressed', st.never.has(k.id)); paint(); }; nv.append(c); }
    const all = el('button', 'pill soft', 'Take them all out'), next = el('button', 'pill', 'Let the week pass ' + ARROW), back = el('button', 'pill soft', 'Back'); all.onclick = () => { paint(E.PHRASES.filter(p => !st.banned.has(p))); }; next.onclick = four; back.onclick = two; foot.lastChild.append(back, all, next);
    let shown = [];
    function paint(ban) {
      if (ban) ban.forEach(x => st.banned.add(x)); const w = E.planWeek(st.place, st.never), short = st.never.has('long'); let left = 0;
      w.forEach((i, k) => {
        const same = shown[k] === i.title, c = same ? cols.children[k] : el('div', 'post' + (shown.length ? ' new' : ''), `<div class="d"><span>${i.day}</span></div><h3>${i.title}</h3><p></p><div class="g">A guess: <b>${i.come} would come</b></div>`), p = c.querySelector('p'); p.textContent = '';
        for (const q of E.pieces(i.text, st.banned, short)) if (!q.id) p.append(q.t); else if (q.mine) p.append(Object.assign(el('span', ban && ban.includes(q.id) ? 'mine' : ''), { textContent: q.t })); else { left++; const s = el('span', q.id === 'ex' ? 'w x' : 'w'); s.textContent = q.t; s.tabIndex = 0; s.role = 'button'; s.setAttribute('aria-label', `She’d never say: ${q.t}`); s.onclick = () => paint([q.id]); s.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); paint([q.id]); } }; p.append(s); }
        if (!same) cols.children[k] ? cols.children[k].replaceWith(c) : cols.append(c);
      });
      shown = w.map(i => i.title); all.hidden = !left; st.sum = 3 + w.reduce((a, i) => a + i.come, 0);
      foot.firstChild.innerHTML = `${left ? '' : 'Now it sounds like her. '}A guess for the week: <b>${st.sum} people instead of 3</b>.`;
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
  const tick = setInterval(() => { const t = (S.time - t0) / len; day.textContent = DAYS[Math.min(6, Math.floor(t * 7))]; S.rainTo = t > .7 ? .12 : 1; if (t >= 1.06 || c >= st.sum && t > .97) { clearInterval(tick); cnt.textContent = st.sum; day.textContent = DAYS[6]; setTimeout(() => { $('#pass').classList.remove('on'); S.look(end, LOW(), 0); five(); }, 1300); } }, 100);
}

// ---- 5. what it means ----
function five() {
  S.crowd.forEach((p, i) => { if (i % 3) p.cup = true; }); S.flow = { rate: .55, see: 1, click: 1, buy: .85 };
  step(5, b => {
    top_(b, `${st.sum} people came. Nobody searched.`, 'It’s a guess, made from the numbers on the page before. The order is the real part: find where people stop, then work on that one thing.');
    b.append(el('div', 'cols c3 end', '<div><h3>SEO fixes hard to find</h3><p>If people are already searching, better pages bring them in. Go back and raise her first number, and that’s what it tells you to do.</p></div><div><h3>It can’t fix unknown</h3><p>Nobody types in the name of a thing they’ve never heard of. Someone has to go where they already are.</p></div><div><h3>So it has to know which</h3><p>A chat window only knows what you tell it. A real one of these would read the shop’s numbers every day, and say so when the block moves.</p></div>'));
    const f = el('div', 'foot', '<div class="l">Pick a different crowd, or a different set of things she’d never do.</div><div class="r"></div>'), a = el('button', 'pill soft', 'Start again'), c = el('button', 'pill', 'Try another crowd ' + ARROW); a.onclick = () => { st.v = { ...E.TOVA }; st.never.clear(); st.banned.clear(); S.walkers = []; S.flow = null; S.crowd.forEach(p => { p.cup = false; }); S.rainTo = 1; S.mum = true; step(0); S.look(X.shop - (innerWidth > 760 ? 60 : -14), HI_(), 1); $('#open h1').focus({ preventScroll: true }); }; c.onclick = () => { S.crowd.forEach(p => { p.cup = false; }); S.rainTo = 1; two(); }; f.lastChild.append(a, c); b.append(f);
    b.append(el('details', '', '<summary>What’s real here</summary><div class="g"><div><h3>Made up</h3><p>Tova, her cup, what people say and every number. The street is drawn after Gothenburg’s old wooden houses and trams.</p></div><div><h3>Working</h3><p>Change any number and it finds the new block. Ban a word and it leaves every post. It’s plain code in this browser, and nothing is sent anywhere.</p></div><div><h3>What a real one needs</h3><p>The shop’s search and visitor numbers, read every day. A language model to read real messages and write first drafts. She counts the umbrellas herself, and she always presses send.</p></div></div>'));
    b.append(el('div', 'by', '<span>A concept by Ahmed Alshafee.</span><a href="https://portfolio.vindevs.xyz">See my work</a><a href="engine.js">Read the logic</a>'));
  });
}
$('#go').onclick = one;
window.__t = { S, st, one, two, three, four, five };
