"""Two drones, one pair of hands. The flight model behind direction.vindevs.xyz/heavy

A 10-inch quadcopter worked out motor by motor. The only thing that changes is the battery.
Plain Python, no packages. The browser runs the same steps in src/fly.js, and check.py compares the two.
"""
from math import sqrt, sin, cos, pi

G, RHO = 9.81, 1.225
FRAME = 1.2          # kg, everything except the battery
STOCK = 0.6          # kg, the battery it was built around
ARM = 0.225          # m, centre to motor
PROP_R = 0.127       # m, a 10-inch propeller
MOTOR_MAX = 12.5     # N, the most one motor can lift
MOTOR_LAG = 0.055    # s, how long a motor takes to follow an order
YAW_K = 0.016        # m, twist a propeller gives back per newton of lift
EFF = 0.55           # propeller, motor and electronics together
WH_KG, USABLE = 200, 0.8
CELL = 2050          # kg per cubic metre of battery pack
DRAG_LIN, CDA = 0.10, 0.028
MAX_TILT = 35 * pi / 180
ROOM = 0.92          # share of the lift the pilot software may plan with
V_MAX = 8.0         # m/s with the stick fully forward
CRUISE = 28 / 3.6    # m/s, the speed every stopping test starts from
DT = 1 / 500


def pack(mb):
    """Size of the battery in metres: length, height, width. It grows long and tall, so it stays clear of the propellers."""
    t = (mb - STOCK) / 3.6
    l, w = 0.150 + 0.085 * t, 0.062 + 0.016 * t
    return l, mb / CELL / (l * w), w


def body(mb):
    """Mass and how hard it is to turn, about x, y (up) and z."""
    l, h, w = pack(mb)
    up = 0.032 + h / 2
    ix = 0.0105 + mb * ((h * h + w * w) / 12 + up * up)
    iz = 0.0105 + mb * ((h * h + l * l) / 12 + up * up)
    iy = 0.0190 + mb * (l * l + w * w) / 12
    return FRAME + mb, (ix, iy, iz)


def power(lift):
    """Watts to hold one propeller at this lift."""
    return max(lift, 0) ** 1.5 / sqrt(2 * RHO * pi * PROP_R ** 2) / EFF


def minutes(mb):
    """How long it can hover. None if it can't leave the ground."""
    each = (FRAME + mb) * G / 4
    if each * 4 > MOTOR_MAX * 4 * ROOM:
        return None
    return mb * WH_KG * USABLE / (4 * power(each)) * 60


def new(mb, height=2.2):
    m, inertia = body(mb)
    hover = min(m * G / 4, MOTOR_MAX) if height > 0 else 0.0
    return dict(mb=mb, m=m, I=inertia, p=[0.0, height, 0.0], v=[0.0, 0.0, 0.0],
                q=[1.0, 0.0, 0.0, 0.0], w=[0.0, 0.0, 0.0], f=[hover] * 4, hold=max(height, 0.0), wh=0.0)


def rot(q):
    a, b, c, d = q
    return ((1 - 2 * (c * c + d * d), 2 * (b * c - a * d), 2 * (b * d + a * c)),
            (2 * (b * c + a * d), 1 - 2 * (b * b + d * d), 2 * (c * d - a * b)),
            (2 * (b * d - a * c), 2 * (c * d + a * b), 1 - 2 * (b * b + c * c)))


def step(s, want, height, heading=0.0, wind=(0.0, 0.0, 0.0)):
    """One 2 ms step. want is the speed asked for along x and z, height is where to hold."""
    p, v, q, w, f, m, inertia = s['p'], s['v'], s['q'], s['w'], s['f'], s['m'], s['I']
    R = rot(q)
    up = (R[0][1], R[1][1], R[2][1])

    # the pilot software: what push would give the speed that was asked for
    ay = 5.0 * (height - p[1]) - 3.6 * v[1]
    ay = max(-4.0, min(5.0, ay))
    ax, az = 2.6 * (want[0] - v[0]), 2.6 * (want[1] - v[2])
    fy = m * (G + ay)
    most = 4 * MOTOR_MAX * ROOM
    fy = min(fy, most)
    side = m * sqrt(ax * ax + az * az)
    room = min(fy * sin(MAX_TILT) / cos(MAX_TILT), sqrt(max(most * most - fy * fy, 0.0)))
    k = room / side if side > room else 1.0
    fx, fz = m * ax * k, m * az * k
    total = sqrt(fx * fx + fy * fy + fz * fz)
    zb = (fx / total, fy / total, fz / total)

    # turn the body so its lift points that way. The gains were set for the stock battery and nobody retuned them
    ex = up[1] * zb[2] - up[2] * zb[1]
    ey = up[2] * zb[0] - up[0] * zb[2]
    ez = up[0] * zb[1] - up[1] * zb[0]
    e = [R[0][i] * ex + R[1][i] * ey + R[2][i] * ez for i in range(3)]
    face = (R[0][0], R[2][0])
    yaw = -(face[0] * sin(heading) + face[1] * cos(heading))
    tx = 1.9 * e[0] - 0.25 * w[0]
    tz = 1.9 * e[2] - 0.25 * w[2]
    ty = -0.30 * yaw - 0.16 * w[1]
    lift = max(fx * up[0] + fy * up[1] + fz * up[2], 0.0)

    # share it between four motors. None can pull more than it has, or less than nothing
    a = ARM / sqrt(2)
    sx, sz, sy = tx / (4 * a), tz / (4 * a), ty / (4 * YAW_K)
    ask = (lift / 4 - sx + sz + sy, lift / 4 + sx + sz - sy, lift / 4 + sx - sz + sy, lift / 4 - sx - sz - sy)
    for i in range(4):
        f[i] += (max(0.0, min(MOTOR_MAX, ask[i])) - f[i]) * DT / MOTOR_LAG
    lift = f[0] + f[1] + f[2] + f[3]
    t = ((-f[0] + f[1] + f[2] - f[3]) * a, (f[0] - f[1] + f[2] - f[3]) * YAW_K, (f[0] + f[1] - f[2] - f[3]) * a)

    # move it
    air = [v[i] - wind[i] for i in range(3)]
    speed = sqrt(air[0] ** 2 + air[1] ** 2 + air[2] ** 2)
    drag = DRAG_LIN + 0.5 * RHO * CDA * speed
    acc = [(lift * up[i] - drag * air[i]) / m for i in range(3)]
    acc[1] -= G
    for i in range(3):
        v[i] += acc[i] * DT
        p[i] += v[i] * DT
    if p[1] <= 0:
        p[1] = 0.0
        v[0] = v[2] = 0.0
        v[1] = max(v[1], 0.0)
    ix, iy, iz = inertia
    w[0] += (t[0] - (iz - iy) * w[1] * w[2]) / ix * DT
    w[1] += (t[1] - (ix - iz) * w[2] * w[0]) / iy * DT
    w[2] += (t[2] - (iy - ix) * w[0] * w[1]) / iz * DT
    if p[1] <= 0:
        w[0] = w[1] = w[2] = 0.0
        s['q'] = q = [1.0, 0.0, 0.0, 0.0]
    a0, b, c, d = q
    h = DT / 2
    n = [a0 + h * (-b * w[0] - c * w[1] - d * w[2]), b + h * (a0 * w[0] + c * w[2] - d * w[1]),
         c + h * (a0 * w[1] - b * w[2] + d * w[0]), d + h * (a0 * w[2] + b * w[1] - c * w[0])]
    r = sqrt(sum(x * x for x in n))
    s['q'] = [x / r for x in n]
    s['wh'] += sum(power(x) for x in f) * DT / 3600


H = 0.95             # m, how high the test is flown


def runup(m):
    """The steady speed to ask for so a drone of this weight settles at 28 km/h. The little extra pays for air drag."""
    return CRUISE + (DRAG_LIN + 0.5 * RHO * CDA * CRUISE) * CRUISE / (2.6 * m)


def stop(mb, seconds=8.0):
    """Fly forward, let go, and measure how far it slides. Returns metres, seconds, and the lowest point."""
    if minutes(mb) is None:
        return None
    s, n = new(mb, H), round(seconds / DT)
    for _ in range(n):
        step(s, (runup(s['m']), 0.0), H)
    x0, v0, far, low, t = s['p'][0], s['v'][0], 0.0, 9.0, None
    for i in range(round(14 / DT)):
        step(s, (0.0, 0.0), H)
        far, low = max(far, s['p'][0] - x0), min(low, s['p'][1])
        if t is None and s['v'][0] < 0.3:
            t = i * DT
    return far, t, low, v0


if __name__ == '__main__':
    print('battery  minutes  stops in  after   lowest  speed')
    for i in range(6, 43, 2):
        mb = i / 10
        a, b = minutes(mb), stop(mb)
        print(f'{mb:4.1f} kg  ' + (f'{a:5.1f}   {b[0]:6.1f} m  {b[1] or -1:4.1f} s  {b[2]:5.2f}  {b[3]:5.2f}' if a else 'stays on the ground'))
