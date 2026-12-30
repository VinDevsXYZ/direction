// The thinking behind the page. Plain code, no network, the same answer every time.
// Tova, the places, the messages and every number are made up.

export const PEOPLE = 38000; // people in the city who get dripped on
export const TOVA = { search: 14, see: 92, click: 41, buy: 3 };

export const STEPS = [
  { id: 'search', name: 'They search' },
  { id: 'see', name: 'They see her' },
  { id: 'click', name: 'They click' },
  { id: 'buy', name: 'They buy' },
];

export const WORDS = {
  search: { h: 'Nobody is searching for it.', p: n => `Only ${n.toLocaleString('en')} people a month type it in. Google can’t send her anyone else, however good the page is.` },
  see: { h: 'They search, but they can’t find her.', p: () => 'This is the one SEO fixes. More of the right pages, and a better place in the results.' },
  click: { h: 'They see her, and scroll past.', p: () => 'The page is there, but the title and picture don’t make anyone curious. Rewrite those first.' },
  buy: { h: 'They look, and then they leave.', p: () => 'More visitors won’t help yet. The page has to answer what they came to ask.' },
};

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
    name: 'The tram stop', size: 2600, who: 'people in the local tram group',
    says: [
      ['My trousers are soaked and it’s 8 in the morning.', 'moan'],
      ['Someone’s umbrella dripped into my shoe. My SHOE.', 'moan'],
      ['I ruined a library book today. 300 kronor.', 'cost'],
      ['The seat is wet again.', 'moan'],
      ['I put it in my bag. I regret that.', 'moan'],
      ['Why is the whole floor a puddle?', 'moan'],
      ['Wet umbrella season. Love that for us.', 'moan'],
      ['I gave up and just got wet.', 'moan'],
    ],
  },
  cafe: {
    name: 'The café', size: 320, who: 'cafés in the city',
    says: [
      ['I mop this floor six times when it rains.', 'cost'],
      ['A customer slipped by the door. I can’t stop thinking about it.', 'cost'],
      ['The wet floor sign lives here now. It has a name.', 'moan'],
      ['I pay someone an extra hour just to dry the floor.', 'cost'],
      ['We bought a stand. They walk right past it.', 'cost'],
      ['There’s a puddle under every chair.', 'moan'],
      ['New doormat every autumn. 900 kronor.', 'cost'],
      ['The menus by the door have all gone wavy.', 'cost'],
    ],
  },
  office: {
    name: 'The office', size: 900, who: 'reception desks',
    says: [
      ['There are 40 umbrellas in my bin.', 'moan'],
      ['The new carpet tiles were 4,000 kronor.', 'cost'],
      ['The lift smells like wet dog.', 'moan'],
      ['Somebody took mine. Again.', 'moan'],
      ['The carpet by the door has gone green.', 'cost'],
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
const I = (title, no, reach, see, come, text) => ({ title, no, reach, see, come, text });
export const IDEAS = {
  tram: [
    I('Film your wet shoe', 'camera', 2600, .12, .05, '{thrill|Thrilled to share a quick video|Here’s my shoe on the number 3 tram}{ex|!|.} Then the same ride with {sol|our innovative solution|a cup on the tip}. {cta|Don’t miss out|One dry sock, one wet one}{ex|!|.}'),
    I('Take 60 to the stop', 'stranger', 60, 1, .2, '{hope|Greetings, fellow commuter|Morning. Yours is dripping on your shoe}{ex|!|.} This clips on the tip and keeps the water. {cta|Follow us for more|Keep it, it’s raining}{ex|!|.}'),
    I('Post one photo', '', 2600, .1, .04, 'Two umbrellas, same tram, same rain. {game|One uses our game-changing technology|One of them has a cup on it}{ex|!|.}'),
    I('Answer the one about the shoe', '', 2600, .06, .06, '{thrill|We love this story|I’m sorry about your shoe}{ex|!|.} {seam|Our product seamlessly solves this|I make a cup that stops that, because it happened to me too}{ex|!|.}'),
    I('Say what it costs', 'sell', 2600, .06, .06, 'One cup, 79 kronor. {elev|Elevate your daily commute|It clips on, it holds the water, and you pour it out when you get off}{ex|!|.} {cta|Act now|That’s all it does}{ex|!|.}'),
    I('Count something', '', 2600, .08, .04, 'I counted 61 wet umbrellas between two stops. {sol|Our innovative solution|A small cup} {seam|seamlessly manages|keeps} the drip off the person next to you{ex|!|.}'),
  ],
  cafe: [
    I('Film yourself mopping', 'camera', 320, .4, .14, '{thrill|Thrilled to share a quick video|Me, a mop and one wet umbrella}{ex|!|.} Then the same umbrella with {sol|our innovative solution|a cup on the end}. {cta|Don’t miss out|The mop had nothing to do}{ex|!|.}'),
    I('Offer ten to try', 'sell', 320, .25, .18, '{elev|Ready to elevate your customer experience?|Ten cups, for the next ten people through your door.} Leave them by the entrance when it rains. {cta|Act now|If the floor’s still wet, send them back}{ex|!|.}'),
    I('Count something', '', 320, .3, .12, 'I sat in a café for one rainy hour. 23 umbrellas, 19 puddles, one very tired mop. {sol|Our innovative solution|A small cup} {seam|seamlessly manages|catches} the drip{ex|!|.}'),
    I('Write to 40 cafés', 'stranger', 40, 1, .25, '{hope|I hope this email finds you well.|Hi, I’m Tova, from round the corner.} You wrote that you mop six times when it rains. I make {sol|an innovative solution|a cup} that clips on the umbrella and keeps the water. {cta|Let’s hop on a quick call!|Can I leave you two to try?}'),
    I('Answer the wet floor sign', '', 320, .2, .13, 'What’s the sign’s name? {seam|Our product seamlessly solves this|I make a cup that might let him retire}{ex|!|.}'),
    I('Post one photo', '', 320, .24, .1, 'Two umbrellas, one café floor. {game|One uses our game-changing technology|One of them has a cup on it}{ex|!|.}'),
  ],
  office: [
    I('Film the umbrella bin', 'camera', 900, .12, .12, '{thrill|Thrilled to share a quick video|Me, emptying the umbrella bin}{ex|!|.} It holds more water than umbrellas. {sol|Our innovative solution|A cup on each tip} fixes that. {cta|Don’t miss out|I wore boots}{ex|!|.}'),
    I('Write to 60 receptions', 'stranger', 60, 1, .2, '{hope|I hope this email finds you well.|Hi, I’m Tova. I read about your carpet.} I make {sol|an innovative solution|a cup} that clips on a wet umbrella and keeps the water. {cta|Let’s hop on a quick call!|Can I leave a few at the desk?}'),
    I('Offer a box for the front desk', 'sell', 900, .08, .14, '{elev|Ready to elevate your workplace?|Twenty cups in a box, for the front desk.} People take one in and leave one on the way out. {cta|Act now|Cheaper than carpet}{ex|!|.}'),
    I('Count something', '', 900, .1, .1, '40 umbrellas in one bin, two litres of water at the bottom. I measured. {sol|Our innovative solution|A small cup} {seam|seamlessly manages|catches} it first{ex|!|.}'),
    I('Answer the one about the lift', '', 900, .08, .11, '{thrill|We love this story|It’s not a dog, it’s 40 umbrellas}{ex|!|.} {seam|Our product seamlessly solves this|I make a cup for that}{ex|!|.}'),
    I('Post one photo', '', 900, .09, .09, 'Two umbrellas, one office carpet. {game|One uses our game-changing technology|One of them has a cup on it}{ex|!|.}'),
  ],
};
export const PHRASES = ['thrill', 'ex', 'sol', 'cta', 'hope', 'game', 'seam', 'elev'];
export const come = i => Math.round(i.reach * i.see * i.come);

export function planWeek(place, never) {
  const ok = IDEAS[place].filter(i => !i.no || !never.has(i.no));
  return ok.map((i, n) => ({ ...i, n, come: come(i) }))
    .sort((a, b) => b.come - a.come || a.n - b.n).slice(0, 3)
    .map((i, n) => ({ ...i, day: ['Monday', 'Wednesday', 'Friday'][n] }));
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
