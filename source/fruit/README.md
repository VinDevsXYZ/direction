# Where should each crate go?

Live: https://direction.vindevs.xyz/fruit/

Twelve crates of avocados, four trucks, one hour. Scan the crates, send them out by age or by ripeness, then watch the week go by.

- `src/plan.ts` follows all 216 avocados through the week and tries every way to share the crates out (369,600 of them).
- `src/draw.ts` draws the crates. Each avocado was rendered at four ages, and the page blends between them, so every one ripens on its own.
- `src/sw.js` keeps the page on the device, so it opens and scans with no internet.
- `render/` has the Blender scripts for the avocados, crates and tables.
- `test.ts` runs 1,000 made-up mornings: `npx esbuild test.ts --bundle --platform=node --outfile=test.js && node test.js 1000`

Result: sending the oldest first threw away 11.3% of the fruit. Sending by ripeness threw away 1.1%. It did worse on 2 mornings out of 1,000.

The fruit, the shops and the sales are made up.
