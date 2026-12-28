// Reads what people said, writes down what the shop does, and holds each step against the law on a given day.
// Plain rules, no language model: it only understands the eight subjects below.
import { lawOn, type Law, type Subject } from './laws'
export type Message = { id: string; date: string; who: string; where: string; text: string }
export type Fact =
  | { subject: 'withdraw'; days: number } | { subject: 'refund'; days: number; delivery?: boolean }
  | { subject: 'cancel'; ways: ('email' | 'phone' | 'letter' | 'button')[] } | { subject: 'sale'; days: number }
  | { subject: 'page'; shows: string[] } | { subject: 'green'; vague: boolean; words: string }
  | { subject: 'repair'; years: number; extra: number } | { subject: 'odr'; link: boolean }
export type Found = { message: Message; fact: Fact; start: number; end: number }
export type Step = { subject: Subject; found: Found; older: Found[]; text: string }
export type Verdict = { ok: boolean; law: Law; why: string; fix?: string }

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fourteen: 14, fifteen: 15, twenty: 20, thirty: 30, sixty: 60, ninety: 90 }
const NUM = `(\\d+|${Object.keys(WORDS).sort((a, b) => b.length - a.length).join('|')})`
const n = (s: string) => /^\d+$/.test(s) ? +s : WORDS[s.toLowerCase()]
export function days(s: string): number | undefined {
  if (/\bfortnight\b/i.test(s)) return 14
  const m = s.match(new RegExp(`\\b${NUM}[ -]+(?:(?:working|business|calendar) )?(day|week|month|year)s?\\b`, 'i'))
  if (!m) return
  const k = n(m[1]), u = m[2].toLowerCase()
  if (/working|business/i.test(m[0])) return Math.ceil(k * (u === 'day' ? 1.4 : 7))
  return u === 'day' ? k : u === 'week' ? k * 7 : u === 'month' ? k * 30 : k * 365
}
const years = (s: string) => {
  const y = s.match(new RegExp(`\\b${NUM}[ -]+years?\\b`, 'i')); if (y) return n(y[1])
  const m = s.match(new RegExp(`\\b${NUM}[ -]+months?\\b`, 'i')); return m ? n(m[1]) / 12 : undefined
}
const VAGUE = /\b(eco[- ]?friendly|environmentally friendly|climate[- ]friendly|good for the planet|gentle on the environment|ecological|sustainable|green(?= (?:product|choice|shop)s?))\b/i
const NOT = /\b(not|never|no longer|don[’']t|doesn[’']t|won[’']t|stop|without|except|minus|keep)\b/i

// One sentence in, one fact out, or nothing.
function read(s: string): Fact | undefined {
  const t = s.toLowerCase(), d = days(s)
  if (/\b(odr|(eu|european|official) (complaints?|disputes?) (site|page|platform|website)|complaints? (site|platform) (of|from) the eu)\b/.test(t) || /\bcomplain/.test(t) && /\b(footer|email|e-mail)\b/.test(t)) {
    const linked = /\b(link|links|linked|footer)\b/.test(t) && /\b(odr|eu|european|official)\b/.test(t)
    return { subject: 'odr', link: linked && !/\b(remove|removed|take out|took out|no longer|gone|delete|deleted|without|instead of|not|never|no|don[’']t|stop)\b/.test(t) }
  }
  if (/\b(repair|repaired|repairs|guarantee|warranty|guaranteed)\b/.test(t)) {
    const plus = s.match(new RegExp(`(?:plus|extra|another|adds?|and|extended by|grows by|gets?)\\s+(?:an? extra |another |an? )?(?:${NUM})?[ -]*(?:more |extra )?(year|months?)(?: more| extra| on top)?(?=[^.]*\\b(?:repair)|\\b)`, 'i'))
    const first = years(s); if (first === undefined) return
    const no = /\b(or not|doesn[’']t change|don[’']t change|stays the same|same guarantee|still)\b/.test(t)
    let extra = 0
    if (!no && plus && /repair/.test(t) && plus.index! > s.search(new RegExp(`\\b${NUM}[ -]+(?:year|month)`, 'i'))) extra = /month/i.test(plus[2]) ? (plus[1] ? n(plus[1]) : 1) : (plus[1] ? n(plus[1]) : 1) * 12
    return { subject: 'repair', years: first, extra }
  }
  if (/\b(sale|discount|crossed[- ]out|reduced|price cut|black friday)\b/.test(t) && d !== undefined && /\b(price|prices)\b/.test(t)) return { subject: 'sale', days: /\blowest\b/.test(t) ? d : 0 }
  if (/\b(sale|discount|crossed[- ]out)\b/.test(t) && /\b(normal|usual|recommended|original|old) price\b/.test(t)) return { subject: 'sale', days: 0 }
  if (/\b(refund|refunds|refunded|money back|pay (?:them )?back|gets? it back)\b/.test(t) && d !== undefined) {
    const del = /\b(delivery|shipping|postage)\b/.test(t)
    const cut = del && (/\b(not|no|never|without|except|minus|keep|don[’']t|excluding|less)\b[^.,]*\b(delivery|shipping|postage)\b/.test(t) || /\b(delivery|shipping|postage)\b[^.,]*\b(not included|isn[’']t|excluded|stays with us|is not|not refunded)\b/.test(t))
    return { subject: 'refund', days: d, delivery: del ? !cut : undefined }
  }
  if (/\b(cancel|cancels|cancelling|call it off|send it back|withdraw)\b/.test(t) && !(d !== undefined)) {
    const no = (w: string) => new RegExp(`\\b(not|no|never|don[’']t|without)\\b[^.,]*\\b(${w})`).test(t)
    const ways: ('email' | 'phone' | 'letter' | 'button')[] = []
    if (/\b(e-?mail|write to us)/.test(t) && !no('e-?mail')) ways.push('email')
    if (/\b(phone|call us|ring us|telephone)\b/.test(t) && !no('phone|call|ring')) ways.push('phone')
    if (/\b(letter|by post)\b/.test(t) && !no('letter|post')) ways.push('letter')
    if (/\bbutton\b/.test(t) && !no('button')) ways.push('button')
    if (ways.length) return { subject: 'cancel', ways }
  }
  if (/\b(change (?:their|your|his|her) mind|changes (?:their|his|her) mind|return (?:it|things|a lamp|lamps|an order)|send (?:it|things) back)\b/.test(t) && d !== undefined) return { subject: 'withdraw', days: d }
  if (/\b(product|lamp) pages?\b/.test(t) && /\b(show|shows|list|lists|has|have|say|says|need|needs|add|put)\b/.test(t)) {
    const shows = ([['photo', /\b(photo|picture|image)s?\b/], ['size', /\b(size|height|dimensions|measurements)\b/], ['price', /\bprices?\b/], ['bulb', /\bbulbs?\b/], ['maker', /\b(maker|manufacturer|who made)\b/], ['address', /\b(address|contact)\b/]] as [string, RegExp][]).filter(x => x[1].test(t)).map(x => x[0])
    if (shows.length > 1) return { subject: 'page', shows }
  }
  if (/\b(we call|call them|call it|we say|label|describe|banner|the site says|we write)\b/.test(t)) {
    const v = s.match(VAGUE), exact = s.match(/\b\d+ ?(?:%|per ?cent) recycled(?: \w+)?/i)
    if (v && !NOT.test(t.slice(0, v.index))) return { subject: 'green', vague: true, words: v[0].toLowerCase() }
    if (exact) return { subject: 'green', vague: false, words: exact[0].replace(/ per ?cent/i, '%') }
  }
}
export function readMessage(m: Message): Found[] {
  const out: Found[] = []
  for (const x of m.text.matchAll(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]+)*[.!?]*/g)) {
    const raw = x[0], fact = read(raw); if (!fact) continue
    const pad = raw.length - raw.trimStart().length
    out.push({ message: m, fact, start: x.index! + pad, end: x.index! + raw.trimEnd().length })
  }
  return out
}
const list = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]
const plural = (k: number, w: string) => `${k} ${w}${k === 1 ? '' : 's'}`
export function say(f: Fact): string {
  switch (f.subject) {
    case 'withdraw': return `They have ${plural(f.days, 'day')} to change their mind`
    case 'refund': return `Refund within ${plural(f.days, 'day')}, ${f.delivery === false ? 'not the delivery' : 'delivery included'}`.replace(f.delivery === undefined ? ', delivery included' : '#', '')
    case 'cancel': return f.ways.includes('button') ? (f.ways.length > 1 ? `They cancel on the site, or by ${f.ways.filter(w => w !== 'button').join(' or ')}` : 'They cancel with a button on the site') : `They cancel by ${f.ways.length > 1 ? f.ways.join(' or ') : f.ways[0]}`
    case 'sale': return f.days ? `Sales use the lowest price of ${plural(f.days, 'day')}` : 'Sales use the normal price'
    case 'page': return `Pages show ${list([...f.shows.filter(x => x !== 'maker' && x !== 'address'), ...(f.shows.includes('maker') ? [f.shows.includes('address') ? 'maker' : 'maker’s name only'] : f.shows.includes('address') ? ['an address'] : [])])}`
    case 'green': return f.vague ? `We call our lamps “${f.words}”` : `We say our lamps are ${f.words}`
    case 'repair': return `${Math.round(f.years * 10) / 10} year guarantee, ${f.extra ? `plus ${f.extra % 12 ? plural(f.extra, 'month') : f.extra / 12} after a repair` : 'repaired or not'}`
    case 'odr': return f.link ? 'The footer links to the EU complaints site' : 'Complaints come to our own email'
  }
}
export const ORDER: Subject[] = ['page', 'green', 'sale', 'withdraw', 'cancel', 'refund', 'repair', 'odr']
// The newest thing said on a subject is what the shop does now. Older ones are kept, so you can see what it replaced.
export function playbook(messages: Message[], date = '9999'): Step[] {
  const all = messages.filter(m => m.date <= date).flatMap(readMessage).map((f, i) => [f, i] as const).sort((a, b) => a[0].message.date < b[0].message.date ? -1 : a[0].message.date > b[0].message.date ? 1 : a[1] - b[1]).map(x => x[0])
  return ORDER.flatMap(subject => {
    const mine = all.filter(f => f.fact.subject === subject); if (!mine.length) return []
    const found = mine[mine.length - 1]
    return [{ subject, found, older: mine.slice(0, -1).reverse(), text: say(found.fact) }]
  })
}
export function check(f: Fact, date: string): Verdict {
  const law = lawOn(f.subject, date), bad = (why: string, fix?: string): Verdict => ({ ok: false, law, why, fix }), ok: Verdict = { ok: true, law, why: law.plain }
  switch (f.subject) {
    case 'withdraw': return f.days < 14 ? bad(`The law gives them 14 days, and this says ${f.days}.`, 'Customers have 14 days to change their mind.') : ok
    case 'refund': return f.days > 14 ? bad(`The money has to be back within 14 days, and this says ${f.days}.`, 'We refund everything within 14 days, delivery included.') : f.delivery === false ? bad('Standard delivery has to be paid back too.', 'We refund everything within 14 days, delivery included.') : ok
    case 'cancel':
      if (law.id === 'cancel2') return f.ways.includes('button') ? ok : bad('Online shops need a cancel button on the site itself.', 'They cancel with a button on the site, or by email.')
      return f.ways.includes('email') || f.ways.includes('letter') || f.ways.includes('button') ? ok : bad('A phone call can’t be the only way. Any clear message has to count.', 'They cancel by email.')
    case 'sale': return f.days < 30 ? bad(f.days ? `It has to look back 30 days, and this says ${f.days}.` : 'It has to be the lowest price of the last 30 days, and this uses the normal price.', 'The sale price is measured from the lowest price of the last 30 days.') : ok
    case 'page':
      if (law.id === 'page2') return f.shows.includes('maker') && f.shows.includes('address') ? ok : bad('Product pages now have to say who made the product and how to reach them.', 'Product pages show photo, size, price, maker and their address.')
      return ok
    case 'green': return law.id === 'green2' && f.vague ? bad(`“${f.words[0].toUpperCase() + f.words.slice(1)}” is too vague now. Say exactly what you mean.`, 'We say they are made of 80% recycled steel.') : ok
    case 'repair':
      if (f.years < 2) return bad(`The law says 2 years, and this says ${plural(Math.round(f.years * 10) / 10, 'year')}.`, law.id === 'repair2' ? 'The guarantee is 2 years, plus 1 year after a repair.' : 'The guarantee is 2 years, repaired or not.')
      return law.id === 'repair2' && f.years * 12 + f.extra < 36 ? bad('A repair now adds a year to the guarantee.', `The guarantee is ${f.years} years, plus 1 year after a repair.`) : ok
    case 'odr':
      if (law.id === 'odr1') return f.link ? ok : bad('The footer has to link to the EU complaints site.', 'The footer links to the EU complaints site.')
      return f.link ? bad('The EU closed its complaints site, so the link leads nowhere.', 'We removed the EU link, complaints come to our own email.') : ok
  }
}
