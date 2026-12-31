// Phase 3. A fingertip on a test stand: pressing or dragging it moves the magnets inside, and the sensors under it notice.
export const id = "touch";
export const model = (k, G, lib) => {
  const W = 720, H = 440;
  const PLATE = { x: -150, y: -86, w: 300, d: 180, r: 10 };
  const K = lib({ width: W, height: H, pad: 20, azimuth: 40, elevation: 32, points: [...k.boxCorners(PLATE, -18, 0), [-46, -40, 206], [120, -40, 110]] });
  const { P, S, L, D, at, box, post, plinth, cable, bolts, screws } = K;
  const C = [-46, 0], BZ = 12, LAYERS = 6, GAP = 11, T = 3.2, HALF = 30;
  const GX = [70, 106], PH = [[78, -40, "a"], [116, -40, "b"], [97, 14, "c"]];
  const back = () => {
    const out = [plinth(PLATE)];
    // frame of the test stand
    for (const y of [-58]) out.push(box(C[0] - 48, y - 9, 96, 18, 0, 6, {}, 3), post(C[0] - 34, y, 5, 6, 176, { crease: "none" }, 0), post(C[0] + 34, y, 5, 6, 176, { crease: "none" }, 0), box(C[0] - 46, y - 9, 92, 18, 182, 8, { tone: "mid" }, 3), bolts(C[0] - 34, y, 3, 4, 190), bolts(C[0] + 34, y, 3, 4, 190));
    out.push(L(Array.from({ length: 13 }, (_, i) => k.segment([C[0] - 34 + 5, -58, 30 + i * 10], [C[0] - 34 + (i % 5 ? 8 : 11), -58, 30 + i * 10], P)).join(""), { tone: "lo", free: true }));
    // sensor board
    out.push(box(C[0] - 44, -40, 100, 80, 0, 4, {}, 3), `<g class="board">${box(C[0] - 42, -38, 96, 76, 4, 3, { tone: "hi", crease: "lo" }, 2)}</g>`);
    const top = 7, bp = { x: C[0] - 42, y: -38, w: 96, d: 76 };
    out.push(screws(bp, 5, top, 2.2));
    out.push(box(C[0] + 36, -14, 12, 12, top, 3, {}, 0.6), D([-12, -9, -6, -3].flatMap((q) => [at([C[0] + 34.6, q, top]), at([C[0] + 49.4, q, top])]), { size: 0.6 }), box(C[0] + 36, 8, 10, 16, top, 5, {}, 1), box(C[0] + 38, -30, 5, 3, top, 2, {}, 0.3), box(C[0] + 38, -24, 5, 3, top, 2, {}, 0.3));
    for (const [x, y] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) out.push(box(C[0] + x - 4, y - 4, 8, 8, top, 2.4, { tone: "hi" }, 0.6));
    PH.forEach(([x, y, c], i) => out.push(cable([[C[0] + 46, 12 + i * 4, 9], [30 + i * 6, 12 + i * 4, 1.4], [30 + i * 6, y, 1.4], [x - 12, y, 1.4]].slice(0, 4), { tone: c, w: 1.8 })));
    return out.join("");
  };
  // Pad: springy layers that squash and lean, with magnets on the fourth one.
  const pad = (press, side) => {
    const out = [], z0 = BZ - 2.6, layers = [];
    for (let i = 0; i < LAYERS; i++) {
      const f = (i + 1) / LAYERS, z = z0 + (GAP + T) * i * (1 - 0.42 * press) + 0, dx = side * 20 * f * f;
      layers.push([z, dx]);
    }
    layers.forEach(([z, dx], i) => {
      const x = C[0] + dx, half = HALF - i * 0.6;
      if (i) {
        const [pz, pdx] = layers[i - 1], legs = [];
        for (const gy of [-22, 0, 22]) for (const gx of [-22, 0, 22]) legs.push([gx, gy]);
        legs.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
        for (const [gx, gy] of legs) { const a = at([C[0] + pdx + gx, gy, pz + T]), b = at([x + gx, gy, z]); out.push(`<path class="strut" d="${k.pathOf([a, b])}"/><path class="strut-in" d="${k.pathOf([a, b])}"/>`); }
      }
      out.push(S(k.slabOf({ x: x - half, y: -half, w: half * 2, d: half * 2, r: 7 }, z, T, P, 5, 0.4), { tone: "hi", crease: "lo" }));
      if (i === 3) for (const [mx, my] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) out.push(`<g class="hub">${S(k.cylinder(x + mx, my, 6, z + T, 3.4, P, 24), { tone: "hi", lit: true })}</g>`);
    });
    const [z, dx] = layers.at(-1);
    return { html: out.join(""), top: z + T, dx };
  };
  // The tool being held: a handle that comes down on the pad and gets pulled sideways.
  const tool = (z, dx, lift) => {
    const y = z + lift, x = C[0] + dx, out = [];
    out.push(box(x - 26, -16, 52, 32, y, 9, { tone: "hi", crease: "lo" }, 6, 0.8), L(k.planOutline({ x: x - 22, y: -12, w: 44, d: 24, r: 4 }, y + 9, P), { tone: "faint" }));
    out.push(post(x, 0, 11, y + 9, 5, {}, 0.5), post(x, 0, 7, y + 14, 22, { crease: "none" }), L([18, 21, 24, 27, 30].map((q) => k.sideArc(x, 0, 7, y + q, P)).join(""), { tone: "lo" }), post(x, 0, 13, y + 36, 14, { tone: "mid" }, 0.8), L(k.sideArc(x, 0, 13, y + 38, P) + k.sideArc(x, 0, 13, y + 48, P) + k.knurl(x, 0, 13, y + 38, y + 48, 40, P), { tone: "lo" }));
    out.push(box(x - 5, -52, 10, 46, y + 40, 6, {}, 1.5));
    return out.join("");
  };
  const carriage = (z, dx, lift) => { const y = z + lift; return box(C[0] - 44, -66, 88, 18, y + 32, 22, { tone: "mid" }, 3) + bolts(C[0] - 34, -58, 7, 6, y + 54) + bolts(C[0] + 34, -58, 7, 6, y + 54); };
  const gauge = (i, v) => {
    const [x, y, c] = PH[i], base = 7, out = [];
    out.push(box(x - 12, y - 12, 24, 24, 0, base, {}, 3), D(k.corners({ x: x - 12, y: y - 12, w: 24, d: 24 }, 3).map(([a, b]) => at([a, b, base])), { size: 0.6 }));
    for (const [a, b] of [[-8, -8], [-8, 8], [8, -8]]) out.push(post(x + a, y + b, 1.3, base, 74, { crease: "none" }));
    out.push(`<g class="piston-${c}">${post(x, y, 7, base, 8 + 56 * v, { tone: "hi", crease: "lo" }, 0.4)}</g>`, post(x + 8, y + 8, 1.3, base, 74, { crease: "none" }), box(x - 11, y - 11, 22, 22, base + 74, 4, {}, 3), post(x, y, 3, base + 78, 2.2));
    return out.join("");
  };
  const probe = (press, side, slip, lift) => { const p = pad(press, side); return [carriage(p.top, 0, lift), p.html, tool(p.top, p.dx + slip, lift)]; };
  return { K, back, probe, gauge, W, H };
};
export const card = {
  title: "How a soft fingertip feels something slip",
  hint: "Move down to press harder and sideways to pull the tool. The arrow keys work too.",
  caption: "The printed fingertip squashes and leans when it is touched. Magnets inside move with it, and sensors on the board below measure the change. Pressing and pulling move the magnets in different ways, so a slip shows up before the tool falls.",
  label: "A soft layered fingertip on a circuit board, under a test stand that presses a tool handle onto it. Orange magnets sit inside the layers. Three gauges show the magnetic field along three directions.",
};
export const build = (m) => {
  const g = m.K.g, [a, b, c] = m.probe(0.4, 0.2, 0, 0);
  return m.back() + g("carriage", a) + g("pad", b) + g("tool", c) + g("gauges", [0.4, 0.2, 0.4].map((v, i) => m.gauge(i, v)).join(""));
};
export const live = (m, io) => {
  let press = 0.4, pull = 0, wp = 0.5, wq = 0.2, slip = 0, lean = 0, t0 = 0;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  io.steer((x, y) => { wp = cl((y - 0.1) / 0.75); wq = cl((x - 0.15) / 0.65); }, (_, d) => { wp = cl(wp + d[1] * 0.15); wq = cl(wq + d[0] * 0.15); });
  io.tour((t) => { const q = t % 12; wp = q < 2 ? 0.1 : q < 9 ? 0.55 : 0.9; wq = q < 4 ? 0.05 : q < 8.5 ? 0.85 : 0.8; });
  io.frame((dt) => {
    const e = 1 - Math.exp(-dt / 0.3); press += (wp - press) * e; pull += (wq - pull) * e; t0 += dt;
    const lift = Math.max(0, 0.14 - press) * 90, held = press > 0.14 ? (press - 0.1) * 1.05 : 0, slips = press > 0.14 && pull > held;
    const target = press > 0.14 ? Math.min(pull, held) : 0;
    lean += (target - lean) * (1 - Math.exp(-dt / 0.08)); const jitter = slips && !io.calm.matches ? Math.sin(t0 * 34) * 0.035 : 0;
    slip += ((slips ? cl(pull - held) * 26 : 0) - slip) * (1 - Math.exp(-dt / 0.25));
    const sq = Math.max(0, press - 0.14) / 0.86, [a, b, c] = m.probe(sq, lean + jitter, slip, lift);
    io.set("carriage", a); io.set("pad", b); io.set("tool", c);
    io.set("gauges", [cl(lean + jitter * 3), cl(0.12 + lean * 0.35 + Math.abs(jitter)), sq].map((v, i) => m.gauge(i, v)).join(""));
    io.say(`press ${Math.round(sq * 100)}%, pull ${Math.round(pull * 100)}%`, press <= 0.14 ? "not touching" : slips ? "slipping, so grip harder" : "holding");
  });
};
