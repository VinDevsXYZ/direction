// A small critical path scheduler. Every team works to its own calendar.
const DAY = 864e5, D0 = Date.UTC(2027, 0, 4), iso = t => new Date(t).toISOString().slice(0, 10), dateOf = i => D0 + i * DAY, dayNo = s => Math.round((Date.parse(s) - D0) / DAY);
const HOLIDAYS = new Set(['2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30']);
const TEAMS = {
  steel: { name: 'Steel team', days: [1, 2, 3, 4, 5], says: 'Monday to Friday' },
  groundworks: { name: 'Ground team', days: [1, 2, 3, 4, 5, 6], says: 'Monday to Saturday' },
  roofing: { name: 'Roofing team', days: [1, 2, 3, 4, 5], closed: ['2027-03-30', '2027-04-02'], says: 'Monday to Friday, closed the week after Easter' },
  electrical: { name: 'Electrical team', days: [1, 2, 3, 4], says: 'Monday to Thursday, longer days' },
  interiors: { name: 'Interiors team', days: [1, 2, 3, 4, 5], says: 'Monday to Friday' },
};
const JOBS = [
  { id: 'steel', name: 'Steel arrives', by: 'steel', days: 20, after: [] },
  { id: 'slab', name: 'Concrete floor', by: 'groundworks', days: 16, after: [] },
  { id: 'frame', name: 'Steel frame', by: 'steel', days: 20, after: ['steel', 'slab'] },
  { id: 'roof', name: 'Roof', by: 'roofing', days: 15, after: ['frame'] },
  { id: 'clad', name: 'Outer walls', by: 'roofing', days: 20, after: ['roof'] },
  { id: 'elec', name: 'Electrics', by: 'electrical', days: 11, after: ['roof'] },
  { id: 'fit', name: 'Interiors', by: 'interiors', days: 25, after: ['clad', 'elec'] },
  { id: 'test', name: 'Final checks', by: 'electrical', days: 8, after: ['fit'] },
  { id: 'drain', name: 'Drains', by: 'groundworks', days: 16, after: ['slab'] },
  { id: 'road', name: 'Road', by: 'groundworks', days: 22, after: ['drain'] },
];
const GUTTERS = { id: 'gutter', name: 'Gutters', by: 'roofing', days: 6, after: ['roof'], isNew: true };
const UPDATES = {
  steel: { edit: p => { p.steel.days = 29; } },
  interiors: { edit: p => { p.fit.days = 15; } },
  groundworks: { edit: p => { p.drain.days = 20; } },
  electrical: { edit: p => { p.elec.days = 9; } },
  roofing: { edit: p => { p.gutter = { ...GUTTERS }; } },
};
const OPTIONS = {
  saturdays: { edit: p => { p.clad.saturdays = 3; } },
  overlap: { edit: p => { p.fit.early = { clad: 6 }; } }, // only the walls may still be going on, never the electrics
};

// does this team work on day i?
const works = (team, i, plus) => { const t = dateOf(i), d = new Date(t).getUTCDay(), s = iso(t), c = TEAMS[team]; if (HOLIDAYS.has(s) || (c.closed && s >= c.closed[0] && s <= c.closed[1])) return false; return c.days.includes(d) || !!(plus && d === 6); };
// ordinary weekdays between two days, used for "days late"
const weekdays = (a, b) => { let n = 0; const s = Math.sign(b - a); for (let i = Math.min(a, b); i < Math.max(a, b); i++) { const t = dateOf(i), d = new Date(t).getUTCDay(); if (d > 0 && d < 6 && !HOLIDAYS.has(iso(t))) n++; } return n * s; };

function run(p) {
  const done = {};
  const visit = id => {
    if (done[id]) return done[id]; const j = p[id]; let from = 0, driver = null;
    for (const a of j.after) {
      let e = visit(a).end;
      for (let k = (j.early && j.early[a]) || 0; k > 0;) { e--; if (works(j.by, e)) k--; }
      if (e > from || driver === null) { from = Math.max(from, e); driver = a; }
    }
    let i = from, left = j.days, sat = j.saturdays || 0; const on = [];
    while (left > 0) { const w = works(j.by, i), extra = !w && sat > 0 && on.length && works(j.by, i, true); if (w || extra) { on.push(i); left--; if (extra) sat--; } i++; }
    return done[id] = { ...j, start: on[0], end: i, on, driver };
  };
  Object.keys(p).forEach(visit); return done;
}
function schedule(updates = [], options = []) {
  const make = () => { const p = Object.fromEntries(JOBS.map(j => [j.id, { ...j }])); for (const u of updates) UPDATES[u].edit(p); for (const o of options) OPTIONS[o].edit(p); return p; };
  const jobs = run(make()), last = Object.values(jobs).reduce((a, b) => b.end > a.end ? b : a), end = last.end, path = [];
  for (let c = last.id; c; c = jobs[c].driver) path.unshift(c);
  // spare time: how many more of its own days a job can take before the building finishes later
  const spare = id => { let n = 0; for (; n < 90; n++) { const p = make(); p[id].days += n + 1; if (Math.max(...Object.values(run(p)).map(j => j.end)) > end) break; } return n; };
  return { jobs, end, handover: dateOf(end - 1), path, spare };
}
if (typeof module !== 'undefined') module.exports = { schedule, dateOf, weekdays, works, TEAMS, JOBS, UPDATES, OPTIONS, iso, HOLIDAYS };
