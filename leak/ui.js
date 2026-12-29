import { CASES, RULES, ALL_ON, run, score, kr, PRICE } from './engine.js';
import { house, photo } from './scene.js';
const V = document.querySelector('script[src^="ui.js"]').src.split('?')[1] || '1';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const panel = $('#panel'), story = $('#story'), awk = $('#awk'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NIGHT = PRICE.night + PRICE.lock; let limit = 3000;
let H = null, P = null, turn = 0;
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
const LOOK = {
  start: { night: 1, maja: 1, jonas: 0, stairs: .25, flow: 0, path: 0, g: 0, show: 1 },
  grew: { night: .85, maja: .95, jonas: 0, stairs: .12, flow: 0, path: 0, g: 1, show: 1 },
  see: { night: .75, maja: .8, jonas: 0, stairs: .12, flow: 1, path: 1, g: 1, show: 1 },
  inside: { night: 1, maja: 1, jonas: 1.5, stairs: 1, flow: 0, path: 1, g: 1, show: 1 },
  off: { night: .9, maja: .9, jonas: 0, stairs: .9, flow: 0, path: 1, g: 1, show: 1 },
};
const top = (at, ring) => `<div class="top"><span class="clock">${at}</span><span class="you${ring ? ' ring' : ''}">Your phone: ${ring ? 'one question' : 'quiet'}</span></div>`;
const list = items => `<ol class="log">${items.map(l => `<li><time>${l.at}</time><span${l.who ? ' class="p"' : ''}>${l.what}</span></li>`).join('')}</ol>`;
const range = id => `<div class="lim"><div class="amt"><span id="${id}l">Fix it without asking me, up to</span><output for="${id}">${kr(limit)}</output></div><input type="range" id="${id}" min="0" max="10000" step="500" value="${limit}" aria-labelledby="${id}l"></div>`;
function wire(id, root, fn) { const r = $('#' + id, root), o = $('output', root), f = () => { limit = +r.value; r.style.setProperty('--v', limit / 100 + '%'); o.textContent = kr(limit); r.setAttribute('aria-valuetext', kr(limit)); fn?.(); }; r.addEventListener('input', f); f(); }

function show(n, html, look) {
  turn++; story.hidden = false; awk.hidden = true; awk.innerHTML = ''; story.dataset.s = n; panel.innerHTML = html; if (look) H?.set(look);
  const h = $('h1,h2', panel); if (h && n) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  if (n) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}
const on = (sel, fn) => $(sel, panel).addEventListener('click', fn);

function intro() {
  show(0, `<h1>There’s a leak in your building. <em>Should we call you?</em></h1>
  <p class="lead">You own this house and rent out the flats. Say what a repair may cost before someone has to ask you, then see how your evening goes.</p>
  ${range('lim')}<div class="btns"><button class="btn" id="go">Start the evening</button><button class="btn g" id="skip">Nine other evenings</button></div>
  <p class="fine">The building, the people and the prices are made up.</p>`, LOOK.start);
  wire('lim', panel); on('#go', chat); on('#skip', evenings);
}

async function chat() {
  show(1, `${top('20:41')}<h2 hidden>Your tenant’s text</h2><div class="chat"></div><div class="btns" hidden><button class="btn" id="n">See the photo from 21:30</button></div>`, LOOK.start);
  const me = turn, box = $('.chat', panel), clock = $('.clock', panel);
  const say = (us, html) => { const d = document.createElement('div'); d.className = `b in${us ? ' us' : ''}`; d.innerHTML = html; box.append(d); return d; };
  const pic = (d, o) => { const c = document.createElement('canvas'); c.width = 324; c.height = 432; c.setAttribute('role', 'img'); c.setAttribute('aria-label', o.line ? 'The wet patch with a pencil line around it' : 'A wet patch on a white ceiling'); d.append(c); P?.shoot(c, { ...o, w: 324, z: 1.15 }); };
  pic(say(0, '<span class="who">Maja, second floor</span>Hi, there’s a wet patch on my kitchen ceiling.'), {});
  await wait(1500); if (turn !== me) return; clock.textContent = '20:42';
  say(1, '<span class="who">Automatic reply</span>Thanks Maja. One photo can’t show me if water is still coming through. Could you draw around the edge with a pencil, and send me another photo at 21:30?');
  await wait(2300); if (turn !== me) return; clock.textContent = '20:46';
  pic(say(0, '<span class="who">Maja</span>Done.'), { line: 1 });
  await wait(700); if (turn !== me) return;
  const a = $('.btns', panel); a.hidden = false; a.classList.add('in'); on('#n', grew);
  if (a.getBoundingClientRect().bottom > innerHeight) a.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'end' });
}

function grew() {
  show(2, `${top('21:30')}<h2 class="sun">Past the line. <em>Still running.</em></h2><div class="photo"><canvas role="img" aria-label="Maja’s ceiling, from the first photo to the second"></canvas></div><div class="slide"><span>20:46</span><input type="range" id="t" min="0" max="100" value="0" aria-label="From the first photo to the second"><span>21:30</span></div><p>It’s about 10 cm over on one side. If it had stayed inside the line, a plumber would come tomorrow at the day price.</p><div class="btns"><button class="btn" id="n">Where’s it coming from?</button></div>`, LOOK.grew);
  const r = $('#t', panel), cv = $('.photo canvas', panel), draw = v => { r.style.setProperty('--v', v + '%'); P?.shoot(cv, { g: v / 100, line: 1, wet: 1, z: 1.7 }); r.setAttribute('aria-valuetext', v < 50 ? 'First photo' : 'Second photo'); };
  let auto = !calm; const me = turn; r.addEventListener('input', () => { auto = false; draw(+r.value); }); r.value = calm ? 100 : 0; draw(+r.value);
  if (auto) { const t0 = performance.now() + 500; (function f(now) { if (!auto || turn !== me) return; const k = Math.max(0, Math.min(1, (now - t0) / 1900)), e = k * k * (3 - 2 * k); r.value = e * 100; draw(e * 100); if (k < 1) requestAnimationFrame(f); })(performance.now()); }
  on('#n', upstairs);
}

async function upstairs() {
  show(3, `${top('21:31')}<h2>Under Jonas’s sink. <em>And he’s not answering.</em></h2><p>You can see where the water runs. The software can’t. It has two photos, and two records that disagree about the flat above.</p>
  <div class="recs"><div class="rec"><span>The lease</span><b>Jonas Holm, since March 2024</b></div><div class="rec"><span>List from your old manager</span><b>Empty since 1 December</b></div></div>
  <p>So it treats the flat as someone’s home.</p><ol class="log" id="lg"></ol><div class="btns" hidden><button class="btn" id="n">What will it cost?</button></div>`, LOOK.see);
  const me = turn, L = $('#lg', panel), c = $('.clock', panel);
  for (const [at, what, ms, who] of [['21:31', 'Texted Jonas', 1100], ['21:36', 'Called him twice, no answer', 1200], ['21:41', 'Put a plumber on hold for 22:15', 1200], ['21:43', 'Sofie, your property manager, said yes to going in', 1400, 1]]) { await wait(ms); if (turn !== me) return; const li = document.createElement('li'); li.className = 'in'; li.innerHTML = `<time>${at}</time><span${who ? ' class="p"' : ''}>${what}</span>`; L.append(li); c.textContent = at; }
  await wait(500); if (turn !== me) return; const b = $('.btns', panel); b.hidden = false; b.classList.add('in'); on('#n', () => NIGHT <= limit ? ending('in') : decide());
  if (b.getBoundingClientRect().bottom > innerHeight) b.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'end' });
}

function decide() {
  show(4, `${top('21:43', 1)}<div class="card"><span class="from">Sofie, your property manager</span><h2>Can I spend ${kr(NIGHT)} to stop a leak tonight?</h2><p>Water is running from the third floor into Maja’s kitchen ceiling. A plumber is ready for 22:15.</p>
  <dl><div><dt>Plumber, evening visit</dt><dd>${kr(PRICE.night)}</dd></div><div><dt>Locksmith</dt><dd>${kr(PRICE.lock)}</dd></div></dl>
  <button class="btn" id="yes">Yes, stop it tonight</button>
  <button class="btn o" id="off">Turn the water off until morning</button><p class="note">That’s ${kr(PRICE.day + PRICE.lock)} instead, but 8 homes have no water until a plumber comes at 8:00.</p></div>`, LOOK.see);
  on('#yes', () => ending('in', 1)); on('#off', () => ending('off', 1));
}

function ending(k, rang) {
  const inn = k === 'in', base = run(CASES[3], ALL_ON, 1e6).log, sum = inn ? NIGHT : PRICE.day + PRICE.lock;
  const more = inn ? [['21:44', 'Booked the plumber and a locksmith'], ['21:44', 'Told Jonas why, and when'], ['22:31', 'The leak stopped. The door is locked again'], ['22:32', 'Saved photos for your insurance'], ['22:33', 'Asked Jonas which record is right'], ['22:34', 'Booked a painter for 14 January, once it’s dry']]
    : [['21:44', 'Sent the caretaker to the valve in the cellar'], ['21:45', 'Told 8 homes why, and until when'], ['21:58', 'The water is off'], ['21:59', 'Moved the plumber to 8:00'], ['21:59', 'Told Jonas why, and when'], ['22:00', 'Booked a painter for 14 January, once it’s dry']];
  const items = [...base, ...(rang ? [{ at: '21:43', what: `Asked you about ${kr(NIGHT)}`, who: 'you' }] : []), ...more.map(([at, what]) => ({ at, what }))];
  const tip = rang ? `With a limit of ${kr(4500)}, your phone would have stayed quiet.` : `Your limit covered it, so your phone never rang.`;
  show(5, `<div class="top"><span class="clock">7:30, the next morning</span></div><div class="card"><h2>${inn ? 'A leak last night. It’s fixed.' : 'A leak last night. The water is off.'}</h2>
  <p>${inn ? 'A joint under Jonas’s sink came loose, and water got into Maja’s ceiling. It stopped at 22:31.' : 'It’s under Jonas’s sink. A plumber comes at 8:00, and then the water is back on.'}</p>
  <dl><div><dt>Cost</dt><dd>${kr(sum)}</dd></div><div><dt>Maja’s ceiling</dt><dd>Painter on 14 January</dd></div><div><dt>Left for you to do</dt><dd>Nothing</dd></div></dl>
  <details><summary>Everything that was done</summary>${list(items)}</details></div>
  <p class="tip">${tip}</p><div class="btns"><button class="btn" id="k">Try nine other evenings</button><button class="btn g" id="b">Start again</button></div>`, inn ? LOOK.inside : LOOK.off);
  on('#k', evenings); on('#b', intro);
}

const rules = { ...ALL_ON }, WORD = { quiet: 'Phone stays quiet', you: 'You’re asked', wrong: 'Goes wrong' };
function evenings() {
  turn++; panel.innerHTML = ''; story.hidden = true; awk.hidden = false;
  awk.innerHTML = `<h2 tabindex="-1">Nine other evenings. <em>How often do you want to be asked?</em></h2><p class="lead">Sofie is your property manager. Move your limit and see who gets a call.</p>
  <div class="bar">${range('lim2')}<div class="sum" aria-live="polite"></div></div>
  <div class="grid"><div class="cases">${CASES.map(c => `<div class="case" data-c="${c.id}"><b>${c.title}</b><p></p><span class="pill"></span></div>`).join('')}</div>
  <div class="rules"><h3>What keeps it from going wrong</h3><p>These are always on. Turn one off here to see why.</p>${RULES.map(r => `<label class="sw"><span>${r.name}</span><input type="checkbox" role="switch" data-r="${r.id}" checked></label>`).join('')}</div></div>
  <div class="btns"><button class="btn" id="b">Back to the building</button></div><p class="foot"><span>The rules are plain code. No AI model runs on this page.</span><a href="https://portfolio.vindevs.xyz">Made by Ahmed Alshafee</a></p>`;
  const upd = () => { const s = score(rules, limit); $('.sum', awk).innerHTML = `<div><b>${s.quiet}</b>quiet</div><div class="a"><b>${s.you}</b>asked</div><div class="w${s.wrong ? ' y' : ''}"><b>${s.wrong}</b>wrong</div>`; for (const r of s.all) { const d = $(`[data-c="${r.id}"]`, awk), p = $('.pill', d); p.className = `pill ${r.result}`; p.textContent = WORD[r.result]; $('p', d).textContent = r.why; } };
  $$('[data-r]', awk).forEach(i => { i.checked = rules[i.dataset.r]; i.addEventListener('change', () => { rules[i.dataset.r] = i.checked; upd(); }); });
  wire('lim2', awk, upd); $('#b', awk).addEventListener('click', () => { Object.assign(rules, ALL_ON); intro(); }); $('h2', awk).focus({ preventScroll: true }); scrollTo(0, 0);
}

intro(); if (location.hash === '#evenings') evenings();
fetch(`a/meta.json?${V}`).then(r => r.json()).then(async meta => {
  photo(V, meta).then(p => { P = p; }).catch(e => console.warn(e));
  const cv = $('#house'); H = await house(cv, V, meta); H.set(LOOK.start, true); cv.classList.add('on'); window.__H = H;
}).catch(e => console.warn('Staying with the still picture:', e));
