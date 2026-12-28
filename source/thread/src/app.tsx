import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { MESSAGES, START, TODAY } from './data'
import { check, ORDER, playbook, readMessage, say, type Found, type Message, type Verdict } from './engine'
import { CHANGES, lawOn, type Subject } from './laws'
import { Hang } from './hang'

const DAY = 864e5, num = (iso: string) => Math.round(Date.parse(iso + 'T00:00:00Z') / DAY), iso = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
const MON = 'January February March April May June July August September October November December'.split(' ')
const pretty = (d: string) => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`
const A = num(START), Z = num(TODAY), wait = (ms: number) => new Promise(r => setTimeout(r, ms)), WORD = 'No One Two Three Four Five Six Seven Eight'.split(' ')
const NAME: Record<Subject, string> = { page: 'Product pages', green: 'Green words', sale: 'Sales', withdraw: 'Returns', cancel: 'Cancelling', refund: 'Refunds', repair: 'Guarantee', odr: 'Complaints' }
const TRY: [string, Subject, string][] = [['Refund in 30 days', 'refund', 'We refund within 30 days, delivery included.'], ['Keep the delivery fee', 'refund', 'We refund within 14 days, but not the delivery.'], ['One year guarantee', 'repair', 'The guarantee is one year, plus 1 year after a repair.']]
type Row = { subject: Subject; found?: Found; older: Found[]; text: string; verdict?: Verdict }

export function App() {
  const [phase, setPhase] = useState<'pile' | 'reading' | 'board'>('pile'), [day, setDay] = useState(A), [playing, setPlaying] = useState(false), [seen, setSeen] = useState(false)
  const [messages, setMessages] = useState<Message[]>(MESSAGES), [editing, setEditing] = useState<{ subject: Subject; id: string } | null>(null), [sel, setSel] = useState<Subject | null>(null), [shown, setShown] = useState(0)
  const date = iso(day), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), hang = useRef<Hang | null>(null), strip = useRef<HTMLDivElement>(null), run = useRef(0), marks = useRef<{ s: Subject; t: string; r: DOMRect }[]>([])
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const rows: Row[] = useMemo(() => {
    const book = playbook(messages, date)
    return ORDER.map(subject => {
      const s = book.find(x => x.subject === subject)
      if (editing?.subject === subject) { const m = messages.find(x => x.id === editing.id)!, f = readMessage(m).find(x => x.fact.subject === subject); return { subject, found: f, older: s?.older ?? [], text: f ? say(f.fact) : 'No rule in this sentence', verdict: f && check(f.fact, date) } }
      return { subject, found: s?.found, older: s?.older ?? [], text: s?.text ?? 'No rule found', verdict: s && check(s.found.fact, date) }
    })
  }, [messages, date, editing])
  const loose = rows.filter(r => !r.verdict?.ok), live = useRef({ rows, shown }); live.current = { rows, shown }
  const readable = useMemo(() => new Map(MESSAGES.map(m => [m.id, readMessage(m)[0]])), [])

  useEffect(() => {
    if (phase !== 'board') { if (hang.current) { hang.current.on = false; hang.current = null } return }
    const h = hang.current = new Hang(canvas.current!, stage.current!, () => live.current.rows.map((r, i) => ({ key: r.subject, whole: !!r.verdict?.ok, shown: live.current.shown > i })))
    ;(window as any).__hang = h; h.wake()
    if (!still()) { const b = stage.current!.getBoundingClientRect(); for (const q of marks.current) {
      const i = ORDER.indexOf(q.s), e = document.createElement('div'); e.className = 'fly'; e.textContent = q.t; e.style.width = q.r.width + 'px'; document.body.append(e)
      const x = b.left + b.width * (i + .5) / 8 - q.r.width / 2, a = e.animate([{ transform: `translate(${q.r.left}px,${q.r.top + 24}px)`, opacity: 1 }, { opacity: 1, offset: .6 }, { transform: `translate(${x}px,${b.top + 40}px) scale(.12)`, opacity: 0 }], { duration: 950, delay: i * 110, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'both' }); a.onfinish = () => e.remove() } }
    let k = 0, id: any; const go = () => { setShown(++k); if (k < 9) id = setTimeout(go, still() ? 0 : 130) }; id = setTimeout(go, still() ? 0 : 700)
    return () => clearTimeout(id)
  }, [phase])
  useEffect(() => { hang.current?.wake() }, [rows, shown])

  const show = (s: Subject) => { setSel(s); const b = strip.current, el = b?.querySelector<HTMLElement>(`[data-tag="${s}"]`); if (b && el && b.scrollWidth > b.clientWidth + 4) b.scrollTo({ left: b.scrollWidth * (ORDER.indexOf(s) + .5) / 8 - b.clientWidth / 2, behavior: still() ? 'auto' : 'smooth' }); if (b && b.getBoundingClientRect().top < -40) b.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }) }
  const read = async () => { setPhase('reading'); if (!still()) await wait(3000)
    const book = playbook(MESSAGES, START); marks.current = [...document.querySelectorAll<HTMLElement>('#pile mark')].map(e => ({ s: book.find(b => b.found.message.id === e.dataset.id)?.subject!, t: e.textContent!, r: e.parentElement!.getBoundingClientRect() })).filter(x => x.s)
    scrollTo({ top: 0 }); setPhase('board') }
  const play = async () => {
    const me = ++run.current; setPlaying(true); setSel(null); setEditing(null); let d = day >= Z ? A : day, last = performance.now(); if (d === A) setDay(A)
    const stops = CHANGES.map(c => num(c.from)).filter(x => x > d)
    while (d < Z) {
      await new Promise(requestAnimationFrame); if (run.current !== me) return
      const now = performance.now(), nd = Math.min(Z, d + (now - last) / 1000 * 230); last = now; const hit = stops.find(x => x > d && x <= nd)
      if (hit) { d = hit; const c = CHANGES.find(x => num(x.from) === hit)!; show(c.subject); if (strip.current!.scrollWidth > strip.current!.clientWidth + 4) await wait(500); if (run.current !== me) return; setDay(hit); await wait(still() ? 1500 : 3400); if (run.current !== me) return; last = performance.now() } else { d = nd; setDay(Math.floor(nd)) }
    }
    setPlaying(false); setSeen(true); setSel(null)
  }
  const skip = () => { run.current++; setPlaying(false); setSeen(true); setSel(null); setDay(Z) }
  const tell = useCallback((text: string, on: string) => setMessages(m => [...m, { id: 'x' + m.length, date: on, who: 'You', where: 'Fix', text }]), [])
  const fixAll = async () => { for (const r of loose.filter(r => r.verdict?.fix)) { show(r.subject); tell(r.verdict!.fix!, date); await wait(still() ? 0 : 620) } setSel(null) }
  const again = () => { run.current++; setMessages(MESSAGES); setDay(A); setSeen(false); setPlaying(false); setShown(0); setSel(null); setEditing(null); setPhase('pile'); scrollTo({ top: 0 }) }
  const ready = shown >= 9, touched = messages.length > MESSAGES.length || messages.some((m, i) => m.text !== MESSAGES[i]?.text), cur = sel && rows.find(r => r.subject === sel), bad = !!cur && !cur.verdict?.ok

  let h: ReactNode, p: string
  if (phase === 'pile') { h = <>This shop has rules. Nobody wrote them down.</>; p = `They’re somewhere in ${MESSAGES.length} old emails, team chats and AI chats.` }
  else if (phase === 'reading') { h = <>Finding the rules</>; p = 'Most of it is lunch and scissors. The underlined parts are how the shop works.' }
  else if (cur && bad) { h = cur.verdict ? <>{NAME[cur.subject]} came loose</> : <>No rule found</>; p = cur.verdict?.why ?? 'Write a sentence with a rule in it, for example how many days a refund takes.' }
  else if (cur) { h = <>{NAME[cur.subject]}, holding</>; p = cur.verdict!.why }
  else if (!loose.length) { h = touched ? <>All eight hold again</> : <>Eight rules, all holding</>; p = touched ? 'Each knot is a place where a rule was put right.' : 'Each rule the shop lives by hangs from the EU law behind it.' }
  else { h = <>{day === Z ? 'Today, ' + WORD[loose.length].toLowerCase() : WORD[loose.length]} of eight {loose.length === 1 ? 'is loose' : 'are loose'}</>; p = touched || loose.length < 5 ? 'Pick a fallen rule to see what changed.' : 'Five of these laws changed in three years. The shop’s own notes stayed the same.' }
  const m = cur && (editing ? messages.find(x => x.id === editing.id) : cur.found?.message), law = cur && lawOn(cur.subject, date)

  if (phase !== 'board') return <><main className={'first ' + phase}>
    <header><h1>{h}</h1><div><p className="lead">{p}</p>{phase === 'pile' ? <button className="go" onClick={read}>Find the rules</button> : <span className="hold" />}</div></header>
    <div id="pile" aria-label="Old messages from the shop">{MESSAGES.map((m, i) => { const f = readable.get(m.id), t = m.text; return <p key={m.id} className={f ? 'hit' : 'junk'} style={{ '--d': `${200 + i * 70}ms` } as CSSProperties}><small>{m.who}, {m.where === 'AI chat' ? m.where : m.where.toLowerCase()}</small>{f ? <>{t.slice(0, f.start)}<mark data-id={m.id}>{t.slice(f.start, f.end)}</mark>{t.slice(f.end)}</> : t}</p> })}</div>
  </main><Foot /></>
  return <><main className="board">
    <div id="strip" ref={strip}><div id="stage" ref={stage} style={{ '--n': 8 } as CSSProperties}>
      <canvas ref={canvas} aria-hidden="true" />
      <div id="laws" aria-hidden="true">{rows.map(r => { const l = lawOn(r.subject, date); return <span key={l.id} className={l.from > START ? 'new' : ''}>{l.article.replace('new ', '')}</span> })}</div>
      {rows.map(r => <button key={r.subject} data-tag={r.subject} className={`tag ${r.verdict?.ok ? '' : 'bad'} ${sel === r.subject ? 'sel' : ''}`} aria-pressed={sel === r.subject} onClick={() => { if ((hang.current?.far ?? 0) > 8) return; if (playing) skip(); setEditing(null); setSel(sel === r.subject ? null : r.subject) }}><small>{NAME[r.subject]}</small><b>{r.text}</b></button>)}
    </div></div>
    <section id="say">
      <div><h1>{h}</h1><p className="lead" aria-live="polite">{p}</p>
        {ready && !playing && cur && bad && cur.verdict?.fix && <button className="line" onClick={() => tell(cur.verdict!.fix!, date)}>Tie it back up</button>}
      </div>
      <div id="why">{cur && law ? <>
        <div><small>{m!.who === 'You' ? 'You wrote' : `${m!.who} wrote`}, {pretty(m!.date)}</small>
          {editing ? <textarea autoFocus aria-label="Change what was written" value={m!.text} maxLength={140} onChange={e => setMessages(a => a.map(x => x.id === m!.id ? { ...x, text: e.target.value } : x))} onBlur={() => setEditing(null)} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); setEditing(null) } }} />
            : <button className="q" onClick={() => { if (playing) skip(); setSel(cur.subject); setEditing({ subject: cur.subject, id: m!.id }) }}>{cur.found ? cur.found.message.text.slice(cur.found.start, cur.found.end) : m!.text}{!playing && <em>Change the words</em>}</button>}</div>
        <div className="laki" key={law.id}><small>EU law since {pretty(law.from)}</small><q>{law.short}</q><a href={law.url} target="_blank" rel="noreferrer">{law.name}, {law.article.replace('new ', '')}</a></div>
      </> : ready && !playing && <div className="tip"><p>{seen && !loose.length ? 'Write a new rule for the shop and see if it holds.' : 'Pick a rule to see who wrote it, and which law it hangs from.'}</p>{seen && !loose.length && <div className="try" role="group" aria-label="Break a rule">{TRY.map(([l, s, t]) => <button key={l} className="line" onClick={() => { tell(t, date); show(s) }}>{l}</button>)}</div>}</div>}</div>
    </section>
    <aside id="dock" aria-label="Time">
      <p id="date">{pretty(date)}</p>
      <div id="time" style={{ '--p': (day - A) / (Z - A) } as CSSProperties}><i className="rail" /><i className="done" />{CHANGES.map(c => <i key={c.id} className={`bead ${day >= num(c.from) ? 'past' : ''}`} style={{ left: `${(num(c.from) - A) / (Z - A) * 100}%` }} />)}
        <input type="range" min={A} max={Z} value={day} aria-label="Move through time" aria-valuetext={`${pretty(date)}, ${loose.length} of 8 rules loose`} onChange={e => { run.current++; setPlaying(false); setSeen(true); setSel(null); setEditing(null); setDay(+e.target.value) }} />
        <div className="yrs" aria-hidden="true"><span>2024</span><span style={{ left: `${(num('2025-01-01') - A) / (Z - A) * 100}%` }}>2025</span><span style={{ left: `${(num('2026-01-01') - A) / (Z - A) * 100}%` }}>2026</span><span className="end">Today</span></div></div>
      {!ready ? <button className="go" aria-disabled="true">Let time pass</button> : playing ? <button className="go" onClick={skip}>Skip to today</button> : day === Z && loose.some(r => r.verdict?.fix) ? <button className="go" onClick={fixAll}>{loose.length > 1 ? 'Tie them back up' : 'Tie it back up'}</button> : day === Z ? <button className="go" onClick={again}>Start again</button> : <button className="go" onClick={play}>Let time pass</button>}
    </aside>
  </main><Foot /></>
}
const Foot = () => <footer>
  <div><h2>What’s real</h2><p>The laws, their words and their dates, copied from EUR-Lex. The shop and its messages are made up. EU law changed in other ways too in these three years, these five touch a small shop.</p><p>Each country writes EU directives into its own law, so words and start dates can differ. An example, not legal advice.</p></div>
  <div><h2>What’s working</h2><p>Change any message and the rule is read again as you type, in this browser. Nothing you type is sent anywhere.</p><p>The reader is plain code that knows these eight subjects. A language model would read any subject. Checking a rule against the law would stay plain code, so the answer is the same every time.</p></div>
  <div><h2>Where it goes</h2><p>The same code runs on your own computer as a connector for Claude, and reads a ChatGPT export. <a href="https://github.com/VinDevsXYZ/direction/tree/main/source/thread">See the code</a></p><p>Finns call the idea that holds a thing together <i lang="fi">punainen lanka</i>, the red thread.</p><p>A concept by Ahmed Alshafee, not an official Helsinki AI Labs page.</p></div>
</footer>
