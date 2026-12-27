# He went for a walk. What did the nurse miss?

A patient with a wristband walks out of signal and comes back. Every reading that arrives late lands in the minute it was taken, and the nurse hears about it once.

- `src/engine.js` is the part that matters: the wristband that keeps readings until they're confirmed, a connection that can lose, double and mix up messages, and the cloud that sorts it out. The page and the test run this same file.
- `test.mjs` runs it on made-up patients: `node test.mjs 20000`.
- `ward.py` models and renders the ward in Blender. `overlap.py` checks that nothing sits inside anything else. `view.py` prepares the picture.

The patient is made up and this isn't medical software. A concept by Ahmed Alshafee, not an official Corsano page.
