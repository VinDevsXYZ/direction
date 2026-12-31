# Give it a bigger battery

Two camera drones, one pair of hands. Change the battery on one, fly both, and let go.

Live: https://direction.vindevs.xyz/heavy/

- `fly.py` is the flight model, in plain Python with no packages: four motors that take time to respond, lift, drag, and the software that keeps it level.
- `src/fly.js` is the same model for the browser. `check.py` flies 300 random flights in both and compares where every drone ends up.
- `src/world.js` draws the field and the drones. `src/main.js` has the controls. `drone.py` builds the drone in Blender.

```
python3 fly.py      # flight time and stopping distance for every battery
python3 check.py    # needs Node
```

A bigger battery adds flight time until the drone gets heavy enough that every extra gram costs more than it gives. About there, the motors also run out of spare lift for braking. Nobody retunes the flight software when the battery changes, because in real life nobody does.

The numbers are for a made-up 10-inch drone. They are worked out, not measured on a real one.

By Ahmed Alshafee.
