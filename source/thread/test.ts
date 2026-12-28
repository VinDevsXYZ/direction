// Writes messages whose meaning is known, lets the reader read them, and compares its verdicts with the answers worked out separately.
import { check, playbook, readMessage, type Message } from './src/engine'
import { CHANGES, LAWS, lawOn } from './src/laws'
import { MESSAGES, TODAY } from './src/data'
let seed = 11, wrong = 0, runs = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)], W: Record<number, string[]> = { 7: ['7 days', 'seven days', 'one week', 'a week'], 10: ['10 days', 'ten days'], 20: ['14 working days', '20 days'], 14: ['14 days', 'fourteen days', 'two weeks', 'a fortnight'], 21: ['21 days', 'three weeks'], 28: ['28 days', 'four weeks'], 30: ['30 days', 'a month', 'thirty days', 'one month'], 60: ['60 days', 'two months'] }
const bad = (...a: unknown[]) => { if (wrong++ < 12) console.log('WRONG', ...a) }
const noise = ['Who took the scissors?', 'Printer is jammed again.', 'Lunch is on me.', 'Thanks!', '']
const wrap = (s: string) => pick([s, `${pick(noise)} ${s}`.trim(), `${s} ${pick(noise)}`.trim()])
const day = () => { const a = Date.UTC(2024, 0, 1), b = Date.UTC(2026, 11, 28); return new Date(a + rnd() * (b - a)).toISOString().slice(0, 10) }
type Case = [string, string, (d: string) => boolean]
const make: (() => Case)[] = [
  () => { const n = +pick(Object.keys(W)), t = pick(W[n]); return ['withdraw', pick([`People have ${t} to change their mind.`, `They can return things for ${t}.`, `If someone changes their mind they have ${t}.`]), () => n >= 14] },
  () => { const n = +pick(Object.keys(W)), t = pick(W[n]), k = pick([0, 1, 2]); return ['refund', k === 0 ? pick([`We refund within ${t}, delivery included.`, `Refunds go out in ${t}.`, `They get their money back in ${t}.`]) : k === 1 ? pick([`We refund within ${t}, but not the delivery.`, `Refund in ${t} without the shipping.`, `We refund in ${t} and we keep the postage.`]) : `Money back within ${t}, shipping included.`, () => n <= 14 && k !== 1] },
  () => { const [t, a, b] = pick<[string, boolean, boolean]>([['To cancel they email us.', true, false], ['They can only cancel by phone.', false, false], ['They cancel with a button on the site, or by email.', true, true], ['There is a button on the site to cancel an order.', true, true], ['To cancel, call us.', false, false], ['People cancel by letter or email.', true, false]]); return ['cancel', t, d => d < '2026-06-19' ? a : b] },
  () => { const [t, a] = pick<[string, boolean]>([[`The sale price is the lowest price of the last ${pick(W[30])}.`, true], [`The sale price is the lowest price of the last ${pick(W[14])}.`, false], ['On sale we cross out the normal price.', false], [`Sale prices count from the lowest price in ${pick(W[60])}.`, true]]); return ['sale', t, () => a] },
  () => { const [t, m] = pick<[string, boolean]>([['The product page shows a photo and the price.', false], ['Product pages list the size, the price and the bulb.', false], ['The product page shows a photo, the price, and the maker’s name and address.', true], ['Lamp pages show the size, the manufacturer and their contact address.', true], ['The product page shows the price and the maker.', false]]); return ['page', t, d => d < '2024-12-13' || m] },
  () => { const [t, v] = pick<[string, boolean]>([['We call them eco-friendly.', true], ['The banner says they are good for the planet.', true], ['On the label we write environmentally friendly.', true], ['We say they are made of 80% recycled steel.', false], ['We say 65 percent recycled brass on the box.', false]]); return ['green', t, d => d < '2026-09-27' || !v] },
  () => { const [t, y, x] = pick<[string, number, number]>([['The guarantee is two years, repaired or not.', 2, 0], ['The guarantee is 2 years, plus 1 year after a repair.', 2, 12], ['The guarantee is one year.', 1, 0], ['The guarantee is 2 years, plus 6 months after a repair.', 2, 6], ['Guarantee is 24 months.', 2, 0], ['The warranty is three years.', 3, 0], ['The guarantee is 2 years, and a repair adds another year.', 2, 12], ['The guarantee is two years, plus 12 months after a repair.', 2, 12]]); return ['repair', t, d => y >= 2 && (d < '2026-07-31' || y * 12 + x >= 36)] },
  () => { const [t, l] = pick<[string, boolean]>([['The footer links to the EU complaints site.', true], ['We link to the ODR platform.', true], ['We removed the link to the EU complaints site.', false], ['There is no link to the ODR site in the footer.', false], ['Complaints come to our own email.', false]]); return ['odr', t, d => (d < '2025-07-20') === l] },
]
const N = +(process.argv[2] ?? 20000)
for (let i = 0; i < N; i++) {
  const on = day(), cases = make.map(f => f()), ms: Message[] = []
  cases.forEach((c, k) => { if (rnd() < .4) ms.push({ id: 'o' + k, date: '2023-01-05', who: '', where: '', text: wrap(pick([make[k]()[1]])) }); ms.push({ id: 'n' + k, date: '2023-06-01', who: '', where: '', text: wrap(c[1]) }) })
  ms.sort(() => rnd() - .5); const book = playbook(ms, on)
  cases.forEach((c, k) => { runs++; const s = book.find(x => x.subject === c[0]); if (!s) return bad('not read', c[1]); if (s.found.message.id !== 'n' + k) return bad('older one won', c[1]); const v = check(s.found.fact, on); if (v.ok !== c[2](on)) bad(on, c[1], v.ok, JSON.stringify(s.found.fact))
    if (!v.ok) { const f = readMessage({ id: 'f', date: on, who: '', where: '', text: v.fix! })[0]; if (!f || f.fact.subject !== c[0] || !check(f.fact, on).ok) bad('fix does not hold', on, v.fix) } })
}
for (const m of noise.concat(MESSAGES.filter(m => /scissors|boxes|hums|Courier|brass|Lunch|bulbs|Laura|receipts|packing|Printer|Green lamp|mill|cord|sandwich|Thursday|iPad|hotel|plant|mushroom|Tape|Black Friday/.test(m.text)).map(m => m.text))) { runs++; const f = readMessage({ id: '', date: '', who: '', where: '', text: m }); if (f.length) bad('read a rule in', m, JSON.stringify(f[0].fact)) }
for (const s of new Set(LAWS.map(l => l.subject))) for (let t = Date.UTC(2024, 0, 1); t <= Date.parse(TODAY); t += 864e5) { runs++; const d = new Date(t).toISOString().slice(0, 10); if (LAWS.filter(l => l.subject === s && l.from <= d && (!l.to || d < l.to)).length !== 1 || !lawOn(s, d)) bad('laws overlap or leave a gap', s, d) }
for (const l of LAWS) { runs++; if (!l.full.toLowerCase().includes(l.short.toLowerCase())) bad('short is not inside full', l.id) }
console.log(`${N} made-up shops, ${runs} checks, ${wrong} wrong, ${CHANGES.length} law changes`)
process.exit(wrong ? 1 : 0)
