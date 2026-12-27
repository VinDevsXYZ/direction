# Source for the two demos

Each page in `/planlab` and `/scope` is one built file. This is the readable version.

- `scope/src/data.js` holds the readings and every rule. `app.js` only draws the page.
- `planlab/src/schedule.js` is the scheduler. `app.js` only draws the page.

Run the tests with Node:

```
node source/scope/test.js
node source/planlab/test.js
```
