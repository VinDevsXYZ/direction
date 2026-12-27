(() => {
  const $ = s => document.querySelector(s), COUNTED = ['steel', 'groundworks', 'electrical', 'roofing'];
  const before = schedule(), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const dm = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }), ds = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const I = { arrow: '<path d="M3 8h10M9 4l4 4-4 4"/>', ask: '<path d="M5.5 6a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.8-1.1 1.6M8 12.6v.1"/>', tick: '<path d="M3 8.5l3.2 3L13 4.8"/>', copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>' };
  const icon = k => `<svg class="i" viewBox="0 0 16 16" aria-hidden="true">${I[k]}</svg>`;
  const FRESH = () => ({ role: 'planner', month: null, open: 'steel', interiors: false, answer: null, sure: false, asked: false, copied: false, opts: new Set(), added: null }), st = FRESH(), paper = () => st.interiors && st.answer !== 'crew';
  const lateBy = s => weekdays(before.end - 1, s.end - 1), LAG = '\u2019';
  const LIST = [
    { id: 'steel', name: 'Steel team', line: 'Steel arrives 9 days late', kind: 'moves' },
    { id: 'interiors', name: 'Interiors team', line: 'Now says 15 days, not 25', kind: 'check' },
    { id: 'groundworks', name: 'Ground team', line: 'Drains take 4 days longer', kind: 'none' },
    { id: 'electrical', name: 'Electrical team', line: 'Finishes 2 days sooner', kind: 'none' },
    { id: 'roofing', name: 'Roofing team', line: 'Added the gutters', kind: 'none' },
  ];
  const TAG = { moves: ['arrow', 'Makes us late'], check: ['ask', 'Ask them first'], none: ['tick', 'No problem'] };
  const ASK = 'Last month you planned 25 days for the interiors. Now it says 15. What changed, or is it a typo?';
  const calc = () => { const o = [...st.opts], u = st.interiors ? [...COUNTED, 'interiors'] : COUNTED, s = schedule(u, o); return { s, late: lateBy(s), noOpts: lateBy(schedule(u)) }; };

  function detail(id, now) {
    const j = now.s.jobs, dl = r => `<dl>${[...r, ['They work', TEAMS[id].says]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
    if (id === 'steel') return dl([['Planned', `Here by ${dm(dateOf(before.jobs.steel.end - 1))}`], ['Now', `Here by ${dm(dateOf(j.steel.end - 1))}`], ['They said', st.sure ? `“The factory moved our slot. ${dm(dateOf(j.steel.end - 1))} is confirmed.”` : '“The factory moved our slot.”'], ['So', 'Nobody can build the frame yet, and everything after it waits.']]);
    if (id === 'interiors' && st.answer === 'typo') return dl([['Planned', '25 days'], ['Now', '25 days'], ['They said', '“Sorry, that was a typo.”'], ['So', 'Nothing changes. The job still takes 25 days.']]);
    if (id === 'interiors' && st.answer === 'crew') return dl([['Planned', '25 days'], ['Now', '15 days'], ['They said', '“A second crew is joining us.”'], ['So', 'That’s a real reason, so you can use it. It wins back the days we lost to the steel.']]) + `<div class="acts"><button class="sw" role="switch" aria-checked="${st.interiors}" data-a="count">Use the 15 days</button></div>`;
    if (id === 'interiors') return dl([['Planned', '25 days'], ['Now', '15 days'], ['They said', 'Nothing'], ['So', 'If we just believe it, the building looks on time and nobody notices the late steel.']])
      + `<div class="acts"><button class="btn ghost" data-a="ask">${st.asked ? icon(st.copied ? 'tick' : 'copy') + (st.copied ? 'Copied' : 'Copy the question') : 'Write them a question'}</button><button class="sw" role="switch" aria-checked="${st.interiors}" data-a="count">Believe it anyway</button></div>`
      + (st.asked ? `<p class="q">${ASK}</p>` : '');
    if (id === 'groundworks') return dl([['Planned', '16 days'], ['Now', '20 days'], ['They said', '“We hit an old pipe.”'], ['So', 'Only the road waits for the drains, and it has months to spare.']]);
    if (id === 'electrical') return dl([['Planned', '11 days'], ['Now', '9 days'], ['They said', '“We found a faster way.”'], ['So', 'Good news, but the interiors still have to wait for the walls.']]);
    return dl([['Planned', 'Not in the plan'], ['Now', '6 days, after the roof'], ['They said', '“We forgot it last time.”'], ['So', 'No other job waits for it.']]);
  }

  // ---------- the schedule ----------
  let CHAIN = [], REST = [], ORDER = []; const T0 = Date.UTC(2027, 0, 1), T1 = Date.UTC(2027, 6, 31);
  const X = t => (t - T0) / (T1 - T0) * 100, xs = i => X(dateOf(i)), xe = i => X(dateOf(i));
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'], row = id => `<div class="row" role="listitem" data-j="${id}"><div class="nm"></div><div class="track"><div class="now-b"></div><div class="off"></div><div class="was-b"></div><div class="tip"></div></div></div>`;
  $('.months').innerHTML = MONTHS.map((m, i) => `<span style="left:${X(Date.UTC(2027, i, 1))}%">${m}</span>`).join('');
  // the rows follow the path the scheduler works out: jobs that set the finish date first, the rest below
  function rows(s) {
    if (CHAIN.join() === s.path.join()) return;
    CHAIN = s.path; REST = Object.keys(s.jobs).filter(id => !CHAIN.includes(id)); ORDER = [...CHAIN, ...REST];
    $('.rows').innerHTML = `<div class="top"><div class="plot"><div class="gap"></div><svg class="chain" aria-hidden="true"></svg></div>${CHAIN.map(row).join('')}<div class="row hand"><div class="nm">Finished</div><div class="track"><div class="dia was"></div><div class="dia nw"></div><div class="tip" id="fin"></div></div></div></div><p class="rest"></p>${REST.map(row).join('')}`;
  }
  const lateText = d => d > 0 ? `${pl(d, 'day')} late` : d < 0 ? `${pl(-d, 'day')} early` : 'on time';
  function draw(now) {
    rows(now.s); const tight = REST.filter(id => now.s.spare(id) === 0), names = tight.map(id => now.s.jobs[id].name).join(' and ');
    $('.rest').textContent = tight.length ? `${names} just became as urgent as the jobs above, with no days to spare. The other jobs still have some.` : 'These jobs have days to spare, so they don’t delay the building.';
    const small = $('.track').clientWidth < 440;
    for (const id of ORDER) {
      const r = $(`[data-j="${id}"]`), j = now.s.jobs[id], o = before.jobs[id], b = r.querySelector('.now-b'), w = r.querySelector('.was-b'), tip = r.querySelector('.tip'), main = CHAIN.includes(id), flag = id === 'fit' && paper(), d = o ? weekdays(o.end - 1, j.end - 1) : 0, mine = st.role === 'planner' || j.by === st.role, off = r.querySelector('.off'), shut = TEAMS[j.by].closed;
      r.classList.toggle('other', !mine); r.classList.toggle('mine', st.role !== 'planner' && mine);
      const s0 = shut ? dayNo('2027-03-26') : 0, s1 = shut ? dayNo('2027-04-05') : 0; off.hidden = !shut || j.start >= s0 || j.end <= s1; if (!off.hidden) off.style.cssText = `left:${xs(s0)}%;width:${xs(s1) - xs(s0)}%`;
      r.classList.toggle('sets', main); r.classList.toggle('dim', !main && !tight.includes(id)); r.classList.toggle('flag', flag); r.classList.toggle('fine', main && d <= 0 && !paper()); r.classList.toggle('late', main && d > 0);
      r.querySelector('.nm').textContent = j.name;
      b.style.left = xs(j.start) + '%'; b.style.width = xe(j.end) - xs(j.start) + '%';
      w.hidden = !o || !main; if (o) { w.style.left = xs(o.start) + '%'; w.style.width = xe(o.end) - xs(o.start) + '%'; }
      const longer = id === 'steel' ? j.end - o.end : 0; b.classList.toggle('ext', longer > 0); if (longer > 0) b.style.setProperty('--x', (xe(j.end) - xe(o.end)) / (xe(j.end) - xs(j.start)) * 100 + '%');
      if (flag) { tip.textContent = small ? '10 days cut' : '10 days cut, no reason'; tip.style.cssText = `right:${100 - xs(j.start)}%;padding:0 8px 0 0`; }
      else { tip.textContent = main ? lateText(d) : ''; tip.style.cssText = small && xe(j.end) > 68 ? `right:${100 - xs(j.start)}%;padding:0 8px 0 0` : `left:${Math.max(xe(j.end), CHAIN[CHAIN.indexOf(id) + 1] && main ? xs(now.s.jobs[CHAIN[CHAIN.indexOf(id) + 1]].start) : 0)}%`; }
      r.setAttribute('aria-label', `${j.name}, ${dm(dateOf(j.start))} to ${dm(dateOf(j.end - 1))}${o && main ? `, ${lateText(d)}` : ''}`);
    }
    const a = xe(before.end), z = xe(now.s.end), g = $('.gap'); g.style.left = Math.min(a, z) + '%'; g.style.width = Math.abs(z - a) + '%'; g.classList.toggle('early', z < a);
    $('.dia.was').style.left = a + '%'; $('.dia.nw').style.left = z + '%'; $('#fin').textContent = ds(now.s.handover); $('#fin').style.cssText = small ? `right:${100 - Math.min(a, z)}%;padding:0 16px 0 0` : `left:${Math.max(a, z)}%`;
    const box = $('.plot').getBoundingClientRect(), svg = $('svg.chain'); svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const y = id => $(`[data-j="${id}"]`).offsetTop + 18; let d = '';
    if (now.late > 0) for (let i = 1; i < CHAIN.length; i++) { const p = now.s.jobs[CHAIN[i - 1]], n = now.s.jobs[CHAIN[i]], x1 = xe(p.end) / 100 * box.width, x2 = xs(n.start) / 100 * box.width + 6, y1 = y(p.id), y2 = y(n.id) - 8; d += x2 > x1 ? `M${x1} ${y1}H${x2}V${y2}` : `M${x2} ${y1 + 8}V${y2}`; }
    svg.innerHTML = d ? `<path d="${d}"/>` : '';
  }

  // ---------- words ----------
  function words(now) {
    const l = now.late, held = !st.interiors, o = st.opts.size;
    let h, p;
    if (paper()) { h = l < 0 ? `Now it looks ${pl(-l, 'day')} early. Ask why first.` : 'Now it looks better. Ask why first.'; p = 'The interiors team cut 10 days from their job and didn’t say why. The steel is still 9 days late.'; }
    else if (st.interiors) { h = l < 0 ? `The building will be ${pl(-l, 'day')} early.` : 'The building is back on time.'; p = 'The second interiors crew wins back all the days we lost to the late steel.'; }
    else if (l > 0) { h = `The building will be ${pl(l, 'day')} late.`; p = st.opts.size ? `This plan saves ${pl(now.noOpts - l, 'day')} of the 9 we lost.` : 'The steel is late, and everything after it has to wait.' + (st.answer ? '' : ' One other team changed their dates without saying why.'); }
    else { h = 'The building is back on time.'; p = 'This plan saves all 9 days we lost to the late steel.'; }
    return { h, p };
  }
  // what each team sees about its own work
  const KEY = { steel: 'frame', groundworks: 'drain', roofing: 'roof', electrical: 'elec', interiors: 'fit' };
  function teamWords(now) {
    const t = st.role, id = KEY[t], j = now.s.jobs[id], o = before.jobs[id], d = weekdays(o.start, j.start), start = d > 0 ? `You start ${pl(d, 'day')} late.` : d < 0 ? `You start ${pl(-d, 'day')} early.` : 'You start on time.';
    if (t === 'steel') return { h: 'Your steel is 9 days late.', p: `Five jobs have to wait for it. You can start the frame on ${dm(dateOf(j.start))}.` };
    if (t === 'groundworks') return { h: 'You’re not holding anyone up.', p: 'Your drains take 4 days longer, but only your own road waits for them.' };
    if (t === 'roofing') return { h: start, p: `The late steel pushes the roof into your week off, so you finish it on ${dm(dateOf(j.end - 1))}. The outer walls come next.` };
    if (t === 'electrical') return { h: start, p: `The roof has to be done first. ` + (now.s.spare('elec') ? `You can take ${pl(now.s.spare('elec'), 'extra day')} on the electrics without delaying the building.` : 'There are no days to spare, so any delay here makes the building late.') };
    return { h: start, p: st.answer ? 'Thanks, the planner can see your answer.' : 'You also changed your job from 25 days to 15. The planner wants to know why.' };
  }
  function todo(now) {
    const t = st.role, li = x => `<p>${x}</p>`, sat = now.s.jobs.clad.on.filter(i => new Date(dateOf(i)).getUTCDay() === 6).map(i => ds(dateOf(i)));
    if (t === 'steel') return li(`Tell the planner that ${dm(dateOf(now.s.jobs.steel.end - 1))} is certain. If it moves again, everyone else moves too.`) + (st.sure ? `<p class="done">${icon('tick')}Confirmed. The planner can see it.</p>` : `<div class="acts"><button class="btn solid" data-a="sure">Confirm ${dm(dateOf(now.s.jobs.steel.end - 1))}</button></div>`);
    if (t === 'interiors') return (st.answer ? li(st.answer === 'crew' ? 'You said a second crew is joining, so 15 days is real.' : 'You said it was a typo, so your job is still 25 days.') + `<p class="done">${icon('tick')}Sent to the planner</p><div class="acts"><button class="btn ghost" data-a="redo">Change my answer</button></div>` : `<p class="q">${ASK}</p><div class="acts"><button class="btn solid" data-a="crew">A second crew is joining</button><button class="btn ghost" data-a="typo">It was a typo</button></div>`) + (st.opts.has('overlap') ? li(`Start on ${dm(dateOf(now.s.jobs.fit.start))}. The walls team will still be there for 6 days.`) : '');
    if (t === 'roofing' && sat.length) return li(`Work these Saturdays on the walls: ${sat.slice(0, -1).join(', ')} and ${sat[sat.length - 1]}.`);
    return li('Nothing today. If your dates move, you’ll see it here.');
  }
  const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July'];
  function calendar(now) {
    const t = st.role, mine = Object.values(now.s.jobs).filter(j => j.by === t).sort((a, b) => a.start - b.start), m = st.month === null ? new Date(dateOf(now.s.jobs[KEY[t]].start)).getUTCMonth() : st.month;
    $('.cal-says').textContent = `You work ${TEAMS[t].says}.`; $('.cal-nav h3').textContent = `${MN[m]} 2027`; $('[data-m="-1"]').disabled = m === 0; $('[data-m="1"]').disabled = m === 6;
    const first = new Date(Date.UTC(2027, m, 1)), pad = (first.getUTCDay() + 6) % 7, n = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate(), on = new Map(); mine.forEach(j => j.on.forEach(i => on.set(i, j)));
    let h = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<b>${d}</b>`).join('') + '<i></i>'.repeat(pad), busy = 0;
    for (let d = 1; d <= n; d++) { const i = dayNo(iso(Date.UTC(2027, m, d))), j = on.get(i); if (j) busy++; h += `<span class="${j ? 'on' : i < 0 || !works(t, i) ? 'no' : ''}">${d}</span>`; }
    const cal = $('.cal'); cal.innerHTML = h; cal.setAttribute('aria-label', `${MN[m]}: ${pl(busy, 'day')} on your jobs`);
    const a = dayNo(iso(Date.UTC(2027, m, 1))), z = a + n;
    const here = mine.filter(j => j.start < z && j.end > a); $('.cal-jobs').innerHTML = here.length ? here.map(j => `<li><strong>${j.name}</strong><span>${ds(dateOf(j.start))} to ${ds(dateOf(j.end - 1))}</span></li>`).join('') : '<li><span>No jobs for you this month.</span></li>'; st.shown = m;
  }
  function report(now) {
    const l = now.late, r = [], real = schedule(COUNTED), used = st.interiors && !paper(), done = dm(now.s.handover);
    r.push(`<b>What happened</b> ${used ? `The steel is 9 days late, but the building will still finish on ${done}.` : `The building will finish on ${dm(real.handover)}, not ${dm(before.handover)}. That’s ${pl(lateBy(real), 'working day')} late.`}`);
    r.push(`<b>Why</b> The steel arrives on ${dm(dateOf(real.jobs.steel.end - 1))}, because the factory moved the slot. ${used ? 'The interiors team added a second crew, which saves 10 days.' : st.answer === 'crew' ? 'The interiors team can add a second crew, which would save 10 days.' : st.answer === 'typo' ? '' : 'We’re also asking the interiors team why they cut 10 days from their job.'}`);
    const plan = [st.opts.has('saturdays') && 'work three Saturdays', st.opts.has('overlap') && 'start the interiors 6 days early'].filter(Boolean), end = used ? now.s : schedule(COUNTED, [...st.opts]);
    r.push(`<b>What we need from you</b> ${plan.length ? `A yes to our plan: ${plan.join(' and ')}. The building then finishes on ${dm(end.handover)}${end.end === before.end ? ', as planned' : ''}.` : used ? 'Nothing. We’re back on track.' : 'A choice. Accept the later date, or pay to catch up.'}`);
    return r;
  }

  const ROLES = [['planner', 'Planner', 'P'], ['steel', 'Steel', 'S'], ['groundworks', 'Ground', 'G'], ['roofing', 'Roofing', 'R'], ['electrical', 'Electrical', 'E'], ['interiors', 'Interiors', 'I']];
  $('.roles').insertAdjacentHTML('beforeend', ROLES.map(([id, n, i]) => `<button data-r="${id}"><span class="av" aria-hidden="true">${i}</span>${n}</button>`).join(''));
  function render(focus) {
    const now = calc(), me = st.role, team = me !== 'planner', w = team ? teamWords(now) : words(now), rep = report(now), key = rep.join(''), B = document.body.classList;
    B.toggle('ok', now.late <= 0 && !paper()); B.toggle('paper', paper()); B.toggle('is-team', team);
    document.querySelectorAll('[data-r]').forEach(e => { e.setAttribute('aria-pressed', e.dataset.r === me); });
    const k = team ? [before.jobs[KEY[me]].start, now.s.jobs[KEY[me]].start] : null;
    $('h1').textContent = w.h; $('#sub').textContent = w.p; $('#dp').textContent = team ? 'You planned to start' : 'Planned'; $('#dl').textContent = team ? 'You start' : paper() ? 'Looks like' : 'Now';
    $('#d0').textContent = ds(team ? dateOf(k[0]) : before.handover); $('#d1').textContent = ds(team ? dateOf(k[1]) : now.s.handover); $('#d1').className = team ? (k[1] > k[0] ? 'bad' : 'good') : '';
    $('#s1').textContent = team ? 'Your jobs' : 'What changed?'; $('.how').textContent = team ? 'Your jobs are in full colour. The faded ones belong to other teams.' : 'Each bar is one job, and the grey line under it is the plan. When one job runs late, the next has to wait.';
    if (team) { calendar(now); $('.todo').innerHTML = todo(now); }
    const LI = LIST.map(x => x.id !== 'interiors' || !st.answer ? x : st.answer === 'crew' ? { ...x, line: '15 days, with a second crew', kind: 'none', tag: 'They answered' } : { ...x, line: 'Still 25 days, it was a typo', kind: 'none' });
    $('#sum').innerHTML = paper() ? 'Ask the interiors team before you plan with these dates.' : `The building finishes on <b>${dm(now.s.handover)}</b>, ${now.late > 0 ? `${pl(now.late, 'day')} late` : now.late < 0 ? `${pl(-now.late, 'day')} early` : 'as planned'}.`;
    $('.ups').innerHTML = LI.map(u => { const open = st.open === u.id, [ic, t0] = TAG[u.kind], t = u.tag || t0; return `<li class="up${open ? ' open' : ''}"><button data-u="${u.id}" aria-expanded="${open}"><span><strong>${u.name}</strong><em>${u.line}</em></span><span class="tag t-${u.kind}">${icon(ic)}${t}</span></button>${open ? `<div class="det">${detail(u.id, now)}</div>` : ''}</li>`; }).join('');
    for (const k of ['saturdays', 'overlap']) { const e = $(`[data-o="${k}"]`), on = st.opts.has(k), others = [...st.opts].filter(x => x !== k), u = st.interiors ? [...COUNTED, 'interiors'] : COUNTED; e.setAttribute('aria-checked', on); e.querySelector('.gain').textContent = `Saves ${pl(lateBy(schedule(u, others)) - lateBy(schedule(u, [...others, k])), 'day')}`; }
    $('.rep').innerHTML = rep.map(x => `<p>${x}</p>`).join('');
    const stale = st.added && st.added !== key; $('#add').hidden = !!st.added && !stale; $('#add').textContent = stale ? 'Update the report' : 'Add to the report'; $('.done').hidden = !st.added || stale; $('.stale').hidden = !stale; $('#undo').hidden = !st.added;
    draw(now); if (focus) { const e = $(focus); e && e.focus({ preventScroll: true }); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const { u, a, o, r, m } = b.dataset;
    if (r) { st.role = r; st.month = null; render(`[data-r="${r}"]`); }
    else if (m) { st.month = Math.max(0, Math.min(6, st.shown + +m)); render(); }
    else if (u) { st.open = st.open === u ? null : u; render(`[data-u="${u}"]`); }
    else if (a === 'count') { st.interiors = !st.interiors; render('[data-a="count"]'); }
    else if (a === 'sure') { st.sure = true; render('[data-r="steel"]'); }
    else if (a === 'crew' || a === 'typo') { st.answer = a; st.interiors = false; st.open = 'interiors'; render('[data-a="redo"]'); }
    else if (a === 'redo') { st.answer = null; st.interiors = false; render('[data-a="crew"]'); }
    else if (a === 'ask') { if (!st.asked) st.asked = true; else { st.copied = true; if (navigator.clipboard) navigator.clipboard.writeText(ASK).catch(() => { st.copied = false; render(); }); setTimeout(() => { st.copied = false; render(document.activeElement && document.activeElement.dataset.a === 'ask' ? '[data-a="ask"]' : null); }, 1600); } render('[data-a="ask"]'); }
    else if (o) { st.opts.has(o) ? st.opts.delete(o) : st.opts.add(o); render(); }
    else if (b.id === 'add') { st.added = report(calc()).join(''); render('#undo'); }
    else if (b.id === 'undo') { st.added = null; render('#add'); }
    else if (b.id === 'reset') { Object.assign(st, FRESH()); render(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  });
  new ResizeObserver(() => draw(calc())).observe($('.sch'));
  render();
})();
