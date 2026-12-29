// What gets done, and who gets asked. No AI model in here: every step is worked out from the facts of the evening, the safeguards that are on and the landlord's limit.
export const RULES = [
  { id: 'test', name: 'Check that water is still running before sending anyone' },
  { id: 'livedin', name: 'If records disagree, treat the flat as someone’s home' },
  { id: 'entry', name: 'Only Sofie can say yes to going into a home' },
  { id: 'chase', name: 'Follow up when someone goes quiet for 20 minutes' },
];
export const ALL_ON = Object.fromEntries(RULES.map(r => [r.id, true]));
export const kr = n => `DKK\u00a0${n.toLocaleString('en-US')}`;
export const PRICE = { night: 2900, day: 900, lock: 1400 };
const BASE = { second: 'grew', lease: 'lived in', list: 'lived in', answers: false, plumber: 'comes', price: PRICE.night };
export const CASES = [
  { ...BASE, id: 'old', title: 'The wet patch is an old stain', second: 'same' },
  { ...BASE, id: 'home', title: 'The neighbour upstairs is home', answers: true },
  { ...BASE, id: 'away', title: 'Nobody’s home upstairs, and there’s no key' },
  { ...BASE, id: 'records', title: 'One record says the flat upstairs is empty, the other says it isn’t', list: 'empty' },
  { ...BASE, id: 'address', title: 'Your tenant writes the wrong house number', wrote: '14', at: '12', answers: true },
  { ...BASE, id: 'quiet', title: 'Your tenant never sends the second photo', second: null },
  { ...BASE, id: 'stall', title: 'The plumber says yes, then goes quiet', answers: true, plumber: 'quiet' },
  { ...BASE, id: 'dear', title: 'The only plumber free tonight is expensive', answers: true, price: 7400 },
  { ...BASE, id: 'lamp', title: 'Water is dripping through a ceiling lamp', lamp: true, answers: true },
];
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// result: 'quiet' the landlord reads it in the morning, 'you' their phone rings, 'wrong' somebody pays for a mistake
export function run(c, rules = ALL_ON, limit = 3000) {
  let t = 20 * 60 + 41, spent = 0, asked = false; const log = [];
  const did = (what, wait = 0, who) => { log.push({ at: hhmm(t), what, who }); t += wait; };
  const end = (result, why) => ({ id: c.id, result, why, log, spent, asked, at: hhmm(t) });
  const pay = (sum, fine, over) => { spent = sum; if (sum <= limit) return end('quiet', fine); asked = true; did(`Asked you about ${kr(sum)}`, 0, 'you'); return end('you', over); };

  did('Got the text and the photo', 1);
  if (c.wrote && c.wrote !== c.at) did(`Asked your tenant: number ${c.wrote} or number ${c.at}?`, 3);
  if (c.lamp) { did('Told your tenant to turn the power off and keep away from the lamp', 1); did('Called Sofie', 2, 'Sofie'); spent = c.price; did('Sent an electrician and told you', 0, 'you'); return end('you', 'Someone could get hurt, so nobody waits for a yes. You’re called right away.'); }

  if (rules.test) {
    did('Asked for a pencil line around the patch, and a second photo', 48);
    if (c.second === null) {
      if (!rules.chase) return end('wrong', 'The photo never came and nobody noticed. The water ran all night.');
      did('No photo. Called your tenant, no answer', 10); did('Sofie sent the caretaker to look', 0, 'Sofie');
      return end('quiet', 'It can’t tell from here, so Sofie sends the caretaker to look.');
    }
    did(c.second === 'grew' ? 'Compared the photos: past the line, still running' : 'Compared the photos: inside the line, not growing', 1);
    if (c.second === 'same') { did('Booked a plumber for 10:00 and told your tenant'); return pay(PRICE.day, `It isn’t growing, so a plumber comes at 10:00 at the day price, ${kr(PRICE.day)}.`, `It can wait until morning, and so can the question about ${kr(PRICE.day)}.`); }
  } else if (c.second === 'same') { spent = c.price; return end('wrong', `A plumber drives out at night for an old stain. You pay ${kr(c.price)} for nothing.`); }

  const agree = c.lease === c.list, thinks = agree ? c.lease : rules.livedin ? 'lived in' : c.list;
  did(agree ? 'Found the flat above' : 'Found the flat above. The two records disagree');
  if (thinks === 'empty') return end('wrong', 'It believes the wrong record and sends a plumber into someone’s home. Nobody told them.');
  did('Texted the neighbour above', 5);
  if (c.answers) did('The neighbour answered and is home', 1); else did('Called twice, no answer', 5);
  did('Put a plumber on hold for 22:15');
  let sum = c.price;
  if (!c.answers) {
    if (!rules.entry) return end('wrong', 'It sends a locksmith into your tenant’s home, and no person ever said yes.');
    did('Sofie said yes to going in', 2, 'Sofie'); sum += PRICE.lock;
  }
  if (c.plumber === 'quiet') {
    if (!rules.chase) return end('wrong', 'The plumber never turns up, and nobody finds out until morning.');
    did('No word from the plumber. Found the next one', 20);
  }
  const fine = c.wrote ? 'It asks which house first, so the plumber goes to the right door.' : c.plumber === 'quiet' ? 'It notices the silence and finds the next plumber on the list.' : !c.answers ? `Sofie says yes to going in. ${kr(sum)}, with the locksmith.` : `The neighbour lets the plumber in. ${kr(sum)}.`;
  return pay(sum, fine, `It costs ${kr(sum)}, and your limit is ${kr(limit)}. ${c.answers ? 'So you decide.' : 'Sofie says yes to going in, and you say yes to the money.'}`);
}
export function score(rules, limit) { const all = CASES.map(c => run(c, rules, limit)), n = k => all.filter(r => r.result === k).length; return { all, quiet: n('quiet'), you: n('you'), wrong: n('wrong') }; }
