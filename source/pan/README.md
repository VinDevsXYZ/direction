# What if this part was plastic?

A car's oil pan on a scale. Type in the weight, cost and number of parts, change it from metal to plastic, and see the difference.

- `sdf2.py` builds the three pans (aluminium, steel, plastic) from distance fields and thins the meshes out.
- `scene.py`, `bake.py`, `env.py` set up the studio light. `light.py` works out how much of it reaches each point of the pan. `ground.py` bakes the shadow on the table.
- `ov.py` checks that no two parts sit inside each other.
- `src/` is the page. `src/calc.js` has the sums, and `test.mjs` checks them.

The percentages are Envalior's own: https://www.envalior.com/en-us/industry/automotive/engine/oil-lubrification

A concept by Ahmed Alshafee. Not an official Envalior page.
