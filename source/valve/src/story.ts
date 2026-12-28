import { Batch, Report, firing, real_failure, LIFE, LIMIT, TESTS } from './engine';
export const nf = (n: number) => Math.round(n).toLocaleString('en-GB');
export const ms = (n: number) => n.toFixed(1);
const round = (n: number, up: boolean) => { const s = n > 2000 ? 100 : 50; return (up ? Math.ceil(n / s) : Math.floor(n / s)) * s; };
export type Text = { title: string; body: string; next?: string };

export function story(b: Batch, r: Report) {
  const f = r.found[0], e = f ? f.engine + 1 : 0, v = f ? f.valve + 1 : 0, late = f ? f.opens - f.others : 0;
  const lit = b.valves.map((_, i) => firing(b, i, 0).lit), gap = f ? Math.round(lit[f.engine] * 10) / 10 - Math.round([...lit].sort((x, y) => x - y)[2] * 10) / 10 : 0, seen = !!f && f.late;
  const range = f && f.fails ? ([round(Math.max(TESTS, f.soon!), false), round(f.far!, true)] as const) : null;
  return {
    f, e, v, late, lit, seen, range,
    slow_end: (seen ? { title: `Engine ${e} lit last.`, body: `It was ${ms(gap)} thousandths of a second behind the rest. Nobody would ever see that, and the test still says it passed.`, next: `Look inside engine ${e}` }
      : f ? { title: 'All six lit together.', body: `So slow motion doesn't show it either. The 300 test firings do: one valve on engine ${e} is getting slower.`, next: `Look inside engine ${e}` }
      : { title: 'All six lit together.', body: 'No valve opened late, and none of the 24 got slower over 300 test firings. All six can ship.' }) as Text,
    inside: (!f ? { title: '', body: '' } : seen ? { title: `Valve ${v} is late.`, body: 'The engine can only light once all four valves are open. Three open together, then the gas sits and waits for this one.', next: 'See how it ends in space' }
      : { title: `Valve ${v} looks fine today.`, body: `It opens on time. But over 300 test firings it got ${(f.per_1000 * TESTS / 1000).toFixed(2)} thousandths of a second slower, and the other 23 valves didn't.`, next: 'See how it ends in space' }) as Text,
    verdict: !f ? 'All six can ship.' : f.slowing ? `Hold engine ${e}. Change valve ${v}, then test it again. The other five can ship.` : `Check engine ${e} before it ships. Valve ${v} is slow, but it isn't getting worse. The other five can ship.`,
  };
}
export function ahead(b: Batch, r: Report, k: number): { title: string; body: string; dead: boolean } {
  const f = r.found[0], x = firing(b, f.engine, k), end = real_failure(b), dead = !(x.lit < Infinity), t = x.opens[f.valve];
  if (dead) return { title: `Engine ${f.engine + 1} doesn't light.`, body: `Valve ${f.valve + 1} opens after the spark has stopped, or not at all. The satellite can't move, and nobody can go up and fix it.`, dead };
  if (!f.slowing) return { title: 'It still lights.', body: `Valve ${f.valve + 1} opens ${ms(t)} thousandths of a second in, the same as on the first day.`, dead };
  const left = end ? end - k : LIFE; return { title: left < 900 ? 'It only just lights.' : 'It still lights.', body: `Valve ${f.valve + 1} now opens ${ms(t)} thousandths of a second in. After ${LIMIT}, the spark is gone before the gas arrives.`, dead };
}
