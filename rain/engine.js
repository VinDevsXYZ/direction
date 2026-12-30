// The thinking behind the page. Plain code, no network, the same answer every time.
// Tova, the places, the messages and every number are made up.

export const PEOPLE = 38000; // people in the city who get caught in the rain
export const TOVA = { search: 14, see: 92, click: 41, buy: 3 };

export const STEPS = [
  { id: 'search', name: 'Search for it' },
  { id: 'see', name: 'See her page' },
  { id: 'click', name: 'Click on it' },
  { id: 'buy', name: 'Borrow one' },
];

export const WORDS = {
  search: { h: 'Nobody is searching for it.', p: 'It’s raining and they forgot their umbrella. They don’t know they can borrow one, so they never look it up.', fix: 'more people searched' },
  see: { h: 'They search, but can’t find her.', p: 'This is the one SEO fixes. More of the right pages, and a better place in the results.', fix: 'everyone who searched could find her' },
  click: { h: 'They see her, and scroll past.', p: 'She’s in the results, but the title and picture don’t make anyone curious. Rewrite those first.', fix: 'everyone who saw her clicked' },
  buy: { h: 'They look, and then they leave.', p: 'More visitors won’t help yet. The page has to answer their first question: how do I give it back?', fix: 'everyone who looked borrowed one' },
};

// The headline has to stay true when someone drags a bar a long way.
export function headline(v) {
  const f = findBlock(v), top = Math.max(...f.steps.map(s => s.gain));
  if (top < 1.15) return { none: true, h: 'Nobody stops any more.', p: 'Almost everyone caught in the rain finds her and borrows one. She’s going to need a lot more umbrellas.' };
  if (f.block === 'search' && v.search >= 300) return { h: 'Too few people search for it.', p: 'The page does its job now. But most people still don’t know they can borrow an umbrella.' };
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
// 'cost' = the rain costs them time or money. 'moan' = it annoys them.
export const PLACES = {
  tram: {
    name: 'The tram stop', size: 2600, who: 'in the tram group', one: 'In the tram group',
    says: [
      ['I bought an umbrella on Monday. It’s on the tram. I’m not.', 'cost'],
      ['My shoes are making a noise.', 'moan'],
      ['The app said sunny.', 'moan'],
      ['I’m soaked and it’s 8 in the morning.', 'moan'],
      ['Everyone has an umbrella except me.', 'moan'],
      ['I’m using my laptop bag as a hat.', 'moan'],
      ['It rains every day here. Why am I surprised?', 'moan'],
      ['My hair took an hour.', 'moan'],
    ],
  },
  cafe: {
    name: 'The café', size: 320, who: 'in the café’s group', one: 'In the café’s group',
    says: [
      ['I came for one coffee. That was two hours ago.', 'cost'],
      ['I live six minutes away. I’m taking a taxi.', 'cost'],
      ['We all just stand at the door and look at it.', 'moan'],
      ['I’ve bought four umbrellas this year. I own none.', 'cost'],
      ['Third coffee. Still raining.', 'cost'],
      ['I missed my train waiting for it to stop.', 'cost'],
      ['I’ll go when it stops. It’s not stopping.', 'moan'],
      ['I bought one at the station. It lasted one corner.', 'cost'],
    ],
  },
  office: {
    name: 'The office', size: 900, who: 'in the office next door', one: 'Works at the office',
    says: [
      ['I own three umbrellas. They’re all at home.', 'moan'],
      ['Somebody took mine. Again.', 'cost'],
      ['Lunch is across the road. I’m not going.', 'moan'],
      ['I walked into the meeting dripping.', 'moan'],
      ['My good shoes are finished.', 'cost'],
      ['I look like I swam to work.', 'moan'],
      ['I stayed an extra hour so I wouldn’t get wet.', 'cost'],
      ['There’s one umbrella here. Nobody knows whose it is.', 'moan'],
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
  { id: 'sell', name: 'Ask for money' },
  { id: 'long', name: 'Write long posts' },
];

// {id|what a machine writes first|what she'd say}. Ban an id once and it's gone from every post.
// reach: how many are asked or could see it. see and come: the share who do.
// re: the complaint it answers. pic: the picture it goes out with.
const I = (title, no, reach, see, come, where, why, x, text) => ({ title, no, reach, see, come, where, why, ...x, text });
export const IDEAS = {
  tram: [
    I('Film the tram stop', 'camera', 2600, .12, .05, 'A 20 second video', 'Everyone has stood there without one.', { pic: 'film' }, '{thrill|Thrilled to share a quick video|This is the tram stop at 8 in the morning, and nobody has an umbrella}{ex|!|.} You can borrow {sol|our innovative solution|one of mine} for 20 kronor{ex|!|.}'),
    I('Hand out 60 umbrellas', 'stranger', 60, 1, .2, 'The tram stop, 8 in the morning', 'They’re getting wet right now.', { pic: 'rail' }, '{hope|Greetings, fellow commuter|Hi, you’re getting soaked}{ex|!|.} Take this umbrella, and bring it back tomorrow. {cta|Follow us for more|The first one’s free}{ex|!|.}'),
    I('Post one photo', '', 2600, .1, .04, 'The tram group', 'You understand it without reading.', { pic: 'two' }, 'Same tram stop, same rain. The one on the left forgot their umbrella, and the one on the right borrowed {sol|our innovative solution|one from me for 20 kronor}{ex|!|.}'),
    I('Answer the noisy shoes', '', 2600, .06, .06, 'The tram group', 'Someone already started the conversation.', { re: 1 }, '{thrill|We love this story|Mine did that all of last winter}{ex|!|.} {seam|Our product seamlessly solves this|Next time, borrow an umbrella from me for 20 kronor and bring it back when it’s dry}{ex|!|.}'),
    I('Say the price', 'sell', 2600, .06, .06, 'The tram group', 'The price is the first thing people ask.', { pic: 'rail' }, 'Borrow an umbrella for 20 kronor. {elev|Elevate your daily commute|Take it when it rains, and bring it back tomorrow}{ex|!|.} {cta|Act now|If it breaks, that’s my problem}{ex|!|.}'),
    I('Count the wet heads', '', 2600, .08, .04, 'The tram group', 'A number makes people answer. An advert doesn’t.', { pic: 'wet' }, 'I counted 61 people at the tram stop this morning, and 40 had no umbrella. {sol|Our innovative solution|I have a whole shop of them, and borrowing one} {seam|seamlessly solves this|costs 20 kronor}{ex|!|.}'),
  ],
  cafe: [
    I('Film the café door', 'camera', 320, .4, .14, 'A 20 second video', 'Everyone has stood at that door.', { pic: 'filmdoor' }, '{thrill|Thrilled to share a quick video|Eleven people are standing at this door, waiting for the rain to stop}{ex|!|.} Borrow {sol|our innovative solution|one of my umbrellas} and go home. {cta|Don’t miss out|It’s 20 kronor, and you bring it back tomorrow}{ex|!|.}'),
    I('Leave ten by the door', 'sell', 320, .25, .18, 'The café’s group', 'It’s there the moment they need it.', { pic: 'rail' }, '{elev|Ready to elevate your rainy day?|Stuck in the café?} Borrow one of the ten green umbrellas by the door for 20 kronor, and bring it back tomorrow. {cta|Act now|Your family misses you}{ex|!|.}'),
    I('Count the coffees', '', 320, .3, .12, 'The café’s group', 'A number makes people answer. An advert doesn’t.', { pic: 'coffee' }, 'In one rainy hour, nine people in this café bought a second coffee because they couldn’t leave. {sol|Our innovative solution|Borrowing an umbrella from me} {seam|seamlessly solves this|costs less than that coffee}{ex|!|.}'),
    I('Write to 40 people', 'stranger', 40, 1, .25, 'One message each', 'It starts with their problem, not her shop.', { re: 1 }, '{hope|I hope this message finds you well.|Hi, I’m Tova from the umbrella shop round the corner.} You took a taxi for a six minute walk, and I lend {sol|an innovative solution|umbrellas} for 20 kronor. {cta|Let’s hop on a quick call!|Want me to leave one at the café with your name on it?}'),
    I('Answer the long coffee', '', 320, .2, .13, 'The café’s group', 'Someone already started the conversation.', { re: 0 }, '{thrill|We love this story|Your coffee must be cold by now}{ex|!|.} {seam|Our product seamlessly solves this|I lend umbrellas for 20 kronor, and I’m one minute from that café}{ex|!|.}'),
    I('Post one photo', '', 320, .24, .1, 'The café’s group', 'You understand it without reading.', { pic: 'two' }, 'Same café, same rain. The one on the left is running home, and the one on the right borrowed {sol|our innovative solution|an umbrella from me for 20 kronor}{ex|!|.}'),
  ],
  office: [
    I('Film the lunch run', 'camera', 900, .12, .12, 'A 20 second video', 'They all did it yesterday.', { pic: 'film' }, '{thrill|Thrilled to share a quick video|This is six people running through the rain to get lunch}{ex|!|.} Their umbrellas are at home, so borrow {sol|our innovative solution|one of mine} for 20 kronor{ex|!|.}'),
    I('Write to 60 people', 'stranger', 60, 1, .2, 'One message each', 'It starts with their problem, not her shop.', { re: 1 }, '{hope|I hope this message finds you well.|Hi, I’m Tova, and I heard somebody took your umbrella again.} I lend {sol|an innovative solution|bright green ones} for 20 kronor, so everyone can see it isn’t theirs. {cta|Let’s hop on a quick call!|Want me to leave one at the front desk for you?}'),
    I('Hang twenty by the door', 'sell', 900, .08, .14, 'A sign by the front door', 'It’s there the moment they need it.', { pic: 'rail' }, '{elev|Ready to elevate your workplace?|Forgot yours?} Borrow one of the twenty green umbrellas by this door for 20 kronor, and hang it back tomorrow. {cta|Act now|Go and get your lunch}{ex|!|.}'),
    I('Count the umbrellas', '', 900, .1, .1, 'The office chat', 'A number makes people answer. An advert doesn’t.', { pic: 'wet' }, 'It’s raining, 90 people work here, and I counted seven umbrellas. {sol|Our innovative solution|Borrowing one from me} {seam|seamlessly solves this|costs less than new shoes}{ex|!|.}'),
    I('Answer the missed lunch', '', 900, .08, .11, 'The office chat', 'Someone already started the conversation.', { re: 2 }, '{thrill|We love this story|Go, you need to eat}{ex|!|.} {seam|Our product seamlessly solves this|I lend umbrellas for 20 kronor, and you can bring it back after lunch}{ex|!|.}'),
    I('Post one photo', '', 900, .09, .09, 'The office chat', 'You understand it without reading.', { pic: 'two' }, 'Same office, same rain. The one on the left ran, and the one on the right borrowed {sol|our innovative solution|an umbrella from me for 20 kronor}{ex|!|.}'),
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
