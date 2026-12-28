import type { Message } from './engine'
const R: [string, string, string, string][] = [
  ['2023-09-04', 'Elias', 'Team chat', 'Refunds go out in 30 days, that’s what my old job did.'],
  ['2023-09-05', 'Noora', 'Team chat', 'Who took the good scissors?'],
  ['2023-09-11', 'Noora', 'AI chat', 'Write a friendly reply to a man whose lamp hums at night.'],
  ['2023-09-15', 'Noora', 'AI chat', 'If people change their mind they have 14 days. Make that sound kind, please.'],
  ['2023-09-20', 'Sanni', 'Email', 'For the sale banner, use the normal price from the shelf tag.'],
  ['2023-09-22', 'Noora', 'Team chat', 'Lunch is on me today, we hit 200 orders'],
  ['2023-09-28', 'Noora', 'Email', 'The product page shows a photo, the size and the price. Nothing else, keep it clean.'],
  ['2023-10-02', 'Sanni', 'Team chat', 'Refund done for Laura, she was so nice about it'],
  ['2023-10-03', 'Elias', 'Email', 'We don’t need a phone line. To cancel they email us, and we answer the same day.'],
  ['2023-10-10', 'Noora', 'AI chat', 'We call them eco-friendly on the front page. Give me three headlines around that.'],
  ['2023-10-12', 'Elias', 'Team chat', 'Printer is jammed again'],
  ['2023-10-16', 'Noora', 'Email', 'Elias, 30 days is too slow. We refund within 14 days, delivery included.'],
  ['2023-10-18', 'Sanni', 'Team chat', 'Green lamp goes in the window, yellow one at the back'],
  ['2023-10-20', 'Elias', 'Email', 'The mill sent the paper for the steel, it’s 80% recycled.'],
  ['2023-10-26', 'Sanni', 'Email', 'Noora, the lawyer called. A sale price counts from the lowest price of the last 30 days.'],
  ['2023-10-30', 'Elias', 'Team chat', 'Someone returned a lamp with a sandwich in the box'],
  ['2023-11-02', 'Noora', 'Email', 'The guarantee is two years, repaired or not. Please stop promising three.'],
  ['2023-11-08', 'Elias', 'AI chat', 'Why does our checkout look odd on an old iPad?'],
  ['2023-11-10', 'Noora', 'Team chat', 'Footer is done. It links to the EU complaints site like it has to.'],
  ['2023-11-17', 'Elias', 'Team chat', 'Can we have a plant in here?'],
  ['2023-11-21', 'Noora', 'AI chat', 'Name ideas for a small lamp shaped like a mushroom.'],
  ['2023-11-27', 'Elias', 'Email', 'Black Friday was good, 61 orders in one day.'],
]
export const MESSAGES: Message[] = R.map((r, i) => ({ id: 'm' + i, date: r[0], who: r[1], where: r[2], text: r[3] }))
export const START = '2024-01-01', TODAY = '2026-12-28'
