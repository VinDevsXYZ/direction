// The thinking behind the page. Plain code, no network, the same answer every time.
// Tova, the places, the messages and every number are made up.

export const PEOPLE = 38000; // people in the city who get dripped on
export const TOVA = { search: 14, see: 92, click: 41, buy: 3 };

export const STEPS = [
  { id: 'search', name: 'Search for it' },
  { id: 'see', name: 'See her page' },
  { id: 'click', name: 'Click on it' },
  { id: 'buy', name: 'Buy a cup' },
];

export const WORDS = {
  search: { h: 'Nobody is searching for it.', p: 'Most people think a dripping umbrella is just how it is. They don’t know a cup exists, so they never type it in.', fix: 'more people searched' },
  see: { h: 'They search, but can’t find her.', p: 'This is the one SEO fixes. More of the right pages, and a better place in the results.', fix: 'everyone who searched could find her' },
  click: { h: 'They see her, and scroll past.', p: 'She’s in the results, but the title and picture don’t make anyone curious. Rewrite those first.', fix: 'everyone who saw her clicked' },
  buy: { h: 'They look, and then they leave.', p: 'More visitors won’t help yet. The page has to answer what they came to ask.', fix: 'everyone who looked bought one' },
};

// The headline has to stay true when someone drags a bar a long way.
export function headline(v) {
  const f = findBlock(v), top = Math.max(...f.steps.map(s => s.gain));
  if (top < 1.15) return { none: true, h: 'Nobody stops any more.', p: 'Almost everyone who gets dripped on finds her and buys one. She’s going to need a lot more cups.' };
  if (f.block === 'search' && v.search >= 300) return { h: 'Too few people search for it.', p: 'The page does its job now. But most people still don’t know a cup exists, so they never type it in.' };
  return WORDS[f.block];
}

export const sales = v => v.search * (v.see / 100) * (v.click / 100) * (v.buy / 100);

// For each step, ask one question: what if only this step were perfect?
// The step that would gain the most is where people stop.
export function findBlock(v) {
  const now = sales(v);
  const perfect = { search: PEOPLE, see: 100, click: 100, buy: 100 };
  const steps = STEPS.map(s => {
    const then = sales({ ...v, [s.id]: perfect[s.id] });
    return { ...s, now, then, gain: then / now };
  });
  const block = steps.reduce((a, b) => (b.gain > a.gain ? b : a));
  return { now, steps, block: block.id };
}

// ---- where they are instead ----
// k: 'cost' = it costs them time or money. 'moan' = it annoys them.
export const PLACES = {
  tram: {
    name: 'The tram stop', size: 2600, who: 'in the local tram group', one: 'On the tram',
    says: [
      ['Someone’s umbrella dripped into my shoe. My SHOE.', 'moan'],
      ['My trousers are soaked and it’s 8 in the morning.', 'moan'],
      ['I ruined a library book today. 300 kronor.', 'cost'],
      ['The seat is wet again.', 'moan'],
      ['I put it in my bag. I regret that.', 'moan'],
      ['Why is the whole floor a puddle?', 'moan'],
      ['Wet umbrella season. Love that for us.', 'moan'],
      ['I gave up and just got wet.', 'moan'],
    ],
  },
  cafe: {
    name: 'The café', size: 320, who: 'cafés in the city', one: 'Runs a café',
    says: [
      ['I mop this floor six times when it rains.', 'cost'],
      ['The wet floor sign lives here now. It has a name.', 'moan'],
      ['A customer slipped by the door. I can’t stop thinking about it.', 'cost'],
      ['I pay someone an extra hour just to dry the floor.', 'cost'],
      ['There’s a puddle under every chair.', 'moan'],
      ['We bought an umbrella stand. They walk right past it.', 'cost'],
      ['New doormat every autumn. 900 kronor.', 'cost'],
      ['The menus by the door have all gone wavy.', 'cost'],
    ],
  },
  office: {
    name: 'The office', size: 900, who: 'front desks', one: 'Works at a front desk',
    says: [
      ['The carpet by the door has gone green.', 'cost'],
      ['The lift smells like wet dog.', 'moan'],
      ['There are 40 umbrellas in my bin.', 'moan'],
      ['The new carpet tiles were 4,000 kronor.', 'cost'],
      ['Somebody took mine. Again.', 'moan'],
      ['We had the floor people in twice this autumn.', 'cost'],
      ['My laptop bag got dripped on.', 'moan'],
      ['Can we ban umbrellas? Asking for reception.', 'moan'],
    ],
  },
};
export const costing = id => PLACES[id].says.filter(s => s[1] === 'cost').length;
// Start with the people it costs, not with the biggest crowd.
export const bestPlace = () => Object.keys(PLACES).reduce((a, b) =>
  costing(b) / PLACES[b].says.length > costing(a) / PLACES[a].says.length ? b : a);

// ---- a week she can stand ----
export const NEVER = [
  { id: 'camera', name: 'Be on camera' },
  { id: 'stranger', name: 'Talk to strangers' },
  { id: 'sell', name: 'Ask people to buy' },
  { id: 'long', name: 'Write long posts' },
];

// {id|what a machine writes first|what she'd say}. Ban an id once and it's gone from every post.
// reach: how many are asked or could see it. see and come: the share who do.
// re: the complaint it answers. pic: the picture it goes out with.
const I = (title, no, reach, see, come, where, why, x, text) => ({ title, no, reach, see, come, where, why, ...x, text });
export const IDEAS = {
  tram: [
    I('Film the tram floor', 'camera', 2600, .12, .05, 'A 20 second video', 'Everyone on that tram has stood in the puddle.', { pic: 'film' }, '{thrill|Thrilled to share a quick video|This is the number 3 tram when it rains}{ex|!|.} All that water comes off umbrellas. With {sol|our innovative solution|a cup on the tip}, it stays off the floor{ex|!|.}'),
    I('Hand out 60 cups', 'stranger', 60, 1, .2, 'The tram stop, 8 in the morning', 'They’re holding a wet umbrella right now.', { pic: 'cups' }, '{hope|Greetings, fellow commuter|Hi, your umbrella’s dripping on your shoe}{ex|!|.} This cup clips on the tip and catches the water. {cta|Follow us for more|You can keep it}{ex|!|.}'),
    I('Post one photo', '', 2600, .1, .04, 'The local tram group', 'You understand it without reading.', { pic: 'two' }, 'Same tram, same rain. The umbrella on the left made a puddle. The one on the right has {sol|our innovative solution|a cup on the tip}{ex|!|.}'),
    I('Answer the wet shoe', '', 2600, .06, .06, 'The local tram group', 'Someone already started the conversation.', { re: 0 }, '{thrill|We love this story|Sorry about your shoe}{ex|!|.} {seam|Our product seamlessly solves this|It happened to me too, so I made a cup that clips on the tip and catches the drip}{ex|!|.}'),
    I('Say what it costs', 'sell', 2600, .06, .06, 'The local tram group', 'The price is the first thing people ask.', { pic: 'cups' }, 'A cup that stops your umbrella dripping, 79 kronor. {elev|Elevate your daily commute|It clips on the tip, and you empty it when you get off}{ex|!|.} {cta|Act now|It fits any umbrella}{ex|!|.}'),
    I('Count the umbrellas', '', 2600, .08, .04, 'The local tram group', 'A number makes people answer. An advert doesn’t.', { pic: 'puddle' }, 'I counted 61 wet umbrellas between two stops, and every one dripped on somebody. {sol|Our innovative solution|A small cup on the tip} {seam|seamlessly solves this|would have caught it}{ex|!|.}'),
  ],
  cafe: [
    I('Film a wet floor', 'camera', 320, .4, .14, 'A 20 second video', 'Every café owner knows that puddle.', { pic: 'film' }, '{thrill|Thrilled to share a quick video|This is a café floor after one hour of rain}{ex|!|.} Now the same hour, with {sol|our innovative solution|a cup on every umbrella}. {cta|Don’t miss out|No puddle, and nobody had to mop}{ex|!|.}'),
    I('Sell ten at a time', 'sell', 320, .25, .18, 'The café owners’ group', 'Ten is enough for one rainy evening.', { pic: 'cups' }, '{elev|Ready to elevate your customer experience?|Ten umbrella cups for your café, 700 kronor.} Leave them by the door. Guests clip one on, and the water stays in the cup. {cta|Act now|If your floor’s still wet, I’ll take them back}{ex|!|.}'),
    I('Count the puddles', '', 320, .3, .12, 'The café owners’ group', 'A number makes people answer. An advert doesn’t.', { pic: 'puddle' }, 'I sat in a café for one rainy hour and counted 19 puddles under 23 umbrellas. How often do you mop? {sol|Our innovative solution|I’m making a small cup that} {seam|seamlessly solves this|catches the drip}{ex|!|.}'),
    I('Write to 40 cafés', 'stranger', 40, 1, .25, 'Email', 'It starts with their problem, not her product.', { re: 0 }, '{hope|I hope this email finds you well.|Hi, I’m Tova and I live round the corner.} You said you mop six times when it rains. I make {sol|an innovative solution|a small cup} that clips on a wet umbrella and catches the water. {cta|Let’s hop on a quick call!|Can I leave two with you to try?}'),
    I('Answer the joke', '', 320, .2, .13, 'The café owners’ group', 'Someone already started the conversation.', { re: 1 }, '{thrill|We love this story|Maybe he can have a day off}{ex|!|.} {seam|Our product seamlessly solves this|I make a cup that clips on a wet umbrella and catches the water before it reaches the floor}{ex|!|.}'),
    I('Post one photo', '', 320, .24, .1, 'The café owners’ group', 'You understand it without reading.', { pic: 'two' }, 'Same café, same rain. The umbrella on the left made a puddle. The one on the right has {sol|our innovative solution|a cup on the tip}{ex|!|.}'),
  ],
  office: [
    I('Film the umbrella bin', 'camera', 900, .12, .12, 'A 20 second video', 'The front desk empties that bin every time it rains.', { pic: 'film' }, '{thrill|Thrilled to share a quick video|This is an office umbrella bin after one wet morning}{ex|!|.} There are two litres of rain in the bottom. With {sol|our innovative solution|a cup on each umbrella}, the bin stays dry{ex|!|.}'),
    I('Write to 60 front desks', 'stranger', 60, 1, .2, 'Email', 'It starts with their problem, not her product.', { re: 0 }, '{hope|I hope this email finds you well.|Hi, I’m Tova. You said the carpet by your door has gone green.} Wet umbrellas do that. I make {sol|an innovative solution|a small cup} that clips on the tip and catches the water. {cta|Let’s hop on a quick call!|Can I leave ten at your desk?}'),
    I('Offer a box of twenty', 'sell', 900, .08, .14, 'Email', 'A box is easy to say yes to.', { pic: 'cups' }, '{elev|Ready to elevate your workplace?|Twenty umbrella cups in a box, for your front desk.} People clip one on when they arrive, and hand it back when they leave. {cta|Act now|It costs less than a new carpet}{ex|!|.}'),
    I('Measure the water', '', 900, .1, .1, 'LinkedIn', 'A number makes people answer. An advert doesn’t.', { pic: 'bin' }, 'I emptied one office umbrella bin and measured it: two litres of rain. {sol|Our innovative solution|A small cup on each umbrella} {seam|seamlessly solves this|would have caught it}{ex|!|.}'),
    I('Answer the wet dog', '', 900, .08, .11, 'LinkedIn', 'Someone already started the conversation.', { re: 1 }, '{thrill|We love this story|It isn’t a dog, it’s 40 wet umbrellas}{ex|!|.} {seam|Our product seamlessly solves this|I make a cup that clips on the tip and catches the water before it gets to the lift}{ex|!|.}'),
    I('Post one photo', '', 900, .09, .09, 'LinkedIn', 'You understand it without reading.', { pic: 'two' }, 'Same office, same rain. The umbrella on the left soaked the carpet. The one on the right has {sol|our innovative solution|a cup on the tip}{ex|!|.}'),
  ],
};
export const PHRASES = ['thrill', 'ex', 'sol', 'cta', 'hope', 'game', 'seam', 'elev'];
export const come = i => Math.round(i.reach * i.see * i.come);

export function planWeek(place, never) {
  const ok = IDEAS[place].filter(i => !i.no || !never.has(i.no));
  return ok.map((i, n) => ({ ...i, n, come: come(i) }))
    .sort((a, b) => b.come - a.come || a.n - b.n).slice(0, 3)
    .map((i, n) => ({ ...i, day: ['Mon', 'Wed', 'Fri'][n] }));
}

// Turn a post into pieces the page can draw. A banned piece shows her words instead.
export function pieces(text, banned, short) {
  let out = [];
  const re = /\{(\w+)\|([^|]*)\|([^}]*)\}/g;
  let at = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > at) out.push({ t: text.slice(at, m.index) });
    out.push(banned.has(m[1]) ? { t: m[3], id: m[1], mine: true } : { t: m[2], id: m[1] });
    at = re.lastIndex;
  }
  if (at < text.length) out.push({ t: text.slice(at) });
  if (short) { // stop after the second sentence
    let seen = 0; const cut = [];
    for (const p of out) {
      const k = [...p.t.matchAll(/[.!?](?=\s|$)/g)];
      if (seen + k.length >= 2) { const e = k[1 - seen].index + 1; cut.push({ ...p, t: p.t.slice(0, e) }); break; }
      seen += k.length; cut.push(p);
    }
    out = cut;
  }
  return out;
}
export const plain = (text, banned, short) => pieces(text, banned, short).map(p => p.t).join('');
