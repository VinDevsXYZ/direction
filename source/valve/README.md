# Which engine is lying?

Live: https://direction.vindevs.xyz/valve/

Six rocket engines pass the same test. One has a valve that opens a little later every time.

- `src/engine.ts` follows the current, pull and movement in each valve's coil, reads the opening moment back out of a noisy current, compares every valve with the others and works out when a slowing one will fail.
- `src/gl.ts` draws the engines, the gas and the flames in WebGL 2.
- `src/app.tsx` and `src/story.ts` are the page and its wording.
- `test.ts` makes thousands of test batches and checks every answer: `npx esbuild test.ts --bundle --platform=node --outfile=test.js && node test.js 2500`

The engine, the numbers and the wear are made up.

Result over 2,500 batches (15,000 engines): every faulty valve found, no false alarms.
