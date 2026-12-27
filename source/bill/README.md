# What am I paying for?
A dentist's bill you can tap. Live at /bill.

- `scan.py` turns the scanned jaw into closed shapes: enamel, dentine, nerve, bone, gum, and each step of the three repairs. `overlap.py` checks no two parts sit inside each other.
- `bake.py` path traces the light on the enamel once. `pack.py` writes one file for the browser.
- `src/gl.js` draws the scan by adding up how much of each material a line of sight passes through. The flat slice is cut live from the same shapes.
- `src/calc.js` is the bill, in whole cents. `calc_test.mjs` checks it.

Teeth and jaw: BodyParts3D, (c) The Database Center for Life Science, CC BY-SA 2.1 JP. The adapted shapes keep the same licence. Patient, prices and insurance are made up.
