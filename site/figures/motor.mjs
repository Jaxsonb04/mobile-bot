// Phase 1. A brushless motor on a stand: three coil currents pull the magnets round, and a wood block loads it.
export const id = "motor";
export const model = (k, G, lib) => {
  const W = 720, H = 440, TAU = Math.PI * 2;
  const PLATE = { x: -136, y: -92, w: 292, d: 222, r: 10 };
  const M = [-56, -14], Z = 26, TOP = 58, RO = 62, RI = 52, RS = 45;
  const K = lib({ width: W, height: H, pad: 22, azimuth: 40, elevation: 38, points: [...k.boxCorners(PLATE, -18, 0), [M[0], M[1], 112], [118, -62, 92]] });
  const { P, S, L, D, at, box, post, plinth, cable, bolts } = K;
  const REST = 34, TOUCH = 0;
  const PH = [[116, -56], [116, -14], [116, 28]];
  const back = () => {
    const out = [plinth(PLATE)];
    // motor stand
    out.push(post(M[0], M[1], 40, 0, 6, {}, 0.8), bolts(M[0], M[1], 34, 8, 6), post(M[0], M[1], 24, 6, 20, { tone: "mid" }));
    // phase wires run from the stand to the three current gauges
    PH.forEach(([x, y], i) => out.push(cable([[M[0] + 30, y + (1 - i) * 30, 1.4], [44, y + (1 - i) * 30, 1.4], [52, y + (1 - i) * 24, 1.4], [52, y + (1 - i) * 6, 1.4], [60, y, 1.4], [x - 11, y, 1.4]], { tone: ["a", "b", "c"][i] })));
    // controller board, wired to the motor and to the CAN bus
    out.push(`<g class="board">${box(20, 58, 74, 40, 0, 3.4, { tone: "hi", crease: "lo" }, 2)}</g>`, K.screws({ x: 20, y: 58, w: 74, d: 40 }, 4, 3.4, 1.8));
    out.push(box(46, 70, 15, 15, 3.4, 2.4, {}, 0.8), box(68, 64, 8, 8, 3.4, 2, {}, 0.5), box(68, 76, 8, 8, 3.4, 2, {}, 0.5), box(80, 64, 8, 8, 3.4, 2, {}, 0.5), box(80, 76, 8, 8, 3.4, 2, {}, 0.5), box(28, 64, 10, 24, 3.4, 7, {}, 1), L([67, 71, 75, 79, 83].map((q) => k.lineOnTop([28, q], [38, q], 10.4, P)).join(""), { tone: "lo" }), post(66, 91, 3.4, 3.4, 6), post(76, 91, 3.4, 3.4, 6));
    return out.join("");
  };
  // Rotor: outer ring with a hole; the coils stand inside and are clipped by the rim of the hole.
  const magnets = (turn) => {
    const out = [];
    for (let i = 0; i < 14; i++) {
      const a0 = turn + (i / 14) * TAU + 0.05, a1 = turn + ((i + 1) / 14) * TAU - 0.05, ring = [];
      for (let j = 0; j <= 4; j++) { const a = a0 + ((a1 - a0) * j) / 4; ring.push([M[0] + (RI + 1) * Math.cos(a), M[1] + (RI + 1) * Math.sin(a)]); }
      for (let j = 4; j >= 0; j--) { const a = a0 + ((a1 - a0) * j) / 4; ring.push([M[0] + (RI + 5) * Math.cos(a), M[1] + (RI + 5) * Math.sin(a)]); }
      out.push(`<path class="${i % 2 ? "mag-s" : "mag-n"}" d="${k.onTop(ring, TOP, P, true)}"/>`);
    }
    const mark = [[RO - 0.5, 0], [RI + 5.6, -0.07], [RI + 5.6, 0.07]].map(([r, a]) => [M[0] + r * Math.cos(turn + a), M[1] + r * Math.sin(turn + a)]);
    out.push(`<path class="accent" d="${k.onTop(mark, TOP, P, true)}"/>`);
    // grip ribs on the outside of the wheel
    const ribs = [];
    for (let i = 0; i < 42; i++) { const a = turn + (i / 42) * TAU, d = [Math.cos(a), Math.sin(a)], t = k.towardViewer(P); if (d[0] * t[0] + d[1] * t[1] > 0.12) ribs.push(k.rise([M[0] + RO * d[0], M[1] + RO * d[1]], Z + 4, TOP - 4, P)); }
    out.push(L(ribs.join(""), { tone: "lo" }));
    return out.join("");
  };
  const teeth = (phase, amp) => {
    const out = [];
    const order = Array.from({ length: 12 }, (_, i) => i).sort((a, b) => k.depthOf([Math.cos((a / 12) * TAU), Math.sin((a / 12) * TAU), 0], P) - k.depthOf([Math.cos((b / 12) * TAU), Math.sin((b / 12) * TAU), 0], P));
    for (const i of order) {
      const a = (i / 12) * TAU, c = Math.cos(a), s = Math.sin(a), n = [-s, c], ph = i % 3;
      const quad = (r0, r1, h) => [[r0, -h], [r1, -h], [r1, h], [r0, h]].map(([r, t]) => [M[0] + c * r + n[0] * t, M[1] + s * r + n[1] * t]);
      const strength = Math.abs(Math.cos(phase - (ph * TAU) / 3)) * amp;
      out.push(S(k.extrude(quad(15, 36, 5.4), TOP - 14, 11, P), { tone: "mid", crease: "faint" }));
      out.push(`<path class="coil coil-${"abc"[ph]}" style="opacity:${(0.22 + 0.78 * strength).toFixed(2)}" d="${k.onTop(quad(17, 34, 4.4), TOP - 3, P, true)}"/>`);
      out.push(L([20, 23.5, 27, 30.5].map((r) => k.lineOnTop([M[0] + c * r - n[0] * 5.4, M[1] + s * r - n[1] * 5.4], [M[0] + c * r + n[0] * 5.4, M[1] + s * r + n[1] * 5.4], TOP - 3, P)).join(""), { tone: "lo" }));
      out.push(S(k.extrude(quad(36, RS, 8.6), TOP - 14, 12.4, P), { tone: "mid", crease: "lo" }));
    }
    out.push(post(M[0], M[1], 15, TOP - 14, 12, {}, 0.6), post(M[0], M[1], 7, TOP - 2, 5, { tone: "hi" }, 0.5));
    return out.join("");
  };
  const hole = () => k.ring(M[0], M[1], RI, TOP, P, 72);
  const rotor = () => {
    const out = [post(M[0], M[1], RO, Z, TOP - Z, { tone: "hi", crease: "lo", inner: L(k.sideArc(M[0], M[1], RO, Z + 4, P, 48) + k.sideArc(M[0], M[1], RO, TOP - 4, P, 48), { tone: "lo" }) }, 0.8)];
    out.push(`<path class="pit" d="${hole()}"/>`);
    return out.join("");
  };
  const rim = () => L(k.ring(M[0], M[1], RI, TOP, P, 72), { tone: "mid" }) + L(k.ring(M[0], M[1], RI + 6, TOP, P, 72), { tone: "faint" });
  // Field arrow: where the coils pull, a quarter turn ahead of the rotor's magnets.
  const field = (a, amp) => {
    const r1 = 16 + 24 * amp, c = Math.cos(a), s = Math.sin(a), z = TOP + 6, p = (r, t) => at([M[0] + c * r - s * t, M[1] + s * r + c * t, z]);
    return `<path class="field" d="${k.pathOf([p(0, -2.2), p(r1, -2.2), p(r1, -7), p(r1 + 13, 0), p(r1, 7), p(r1, 2.2), p(0, 2.2)], true)}"/>` + post(M[0], M[1], 4, z - 1, 3, { tone: "hi" });
  };
  // Three glass-style gauges: a piston in each shows that coil's current.
  const gauge = (i, v) => {
    const [x, y] = PH[i], base = 8, mid = base + 36, out = [];
    out.push(box(x - 12, y - 12, 24, 24, 0, base, {}, 3), D(k.corners({ x: x - 12, y: y - 12, w: 24, d: 24 }, 3).map(([a, b]) => at([a, b, base])), { size: 0.5 }));
    const lvl = v * 28;
    out.push(post(x - 8, y - 8, 1.3, base, 74, { crease: "none" }), post(x - 8, y + 8, 1.3, base, 74, { crease: "none" }), post(x + 8, y - 8, 1.3, base, 74, { crease: "none" }));
    out.push(S(k.cylinder(x, y, 2, base, 72, P, 16), { tone: "lo", crease: "none" }));
    out.push(`<g class="piston-${"abc"[i]}">${post(x, y, 7.4, mid + lvl - 4, 8, { tone: "hi", crease: "lo" }, 0.4)}</g>`);
    out.push(post(x + 8, y + 8, 1.3, base, 74, { crease: "none" }));
    out.push(L([-28, -14, 0, 14, 28].map((q) => k.segment([x + 9.2, y + 8.6, mid + q], [x + (q ? 11.4 : 13), y + 8.6, mid + q], P)).join(""), { tone: "mid", free: true }));
    out.push(box(x - 11, y - 11, 22, 22, base + 74, 4, {}, 3), post(x, y, 3, base + 78, 2.4));
    return out.join("");
  };
  // The wood block on a slide, pressed against the wheel's near side.
  const BX = M[0], BY = M[1] + RO;
  const slide = () => box(BX - 34, BY + 4, 5, 40, 0, 3, {}, 1, 0.3) + box(BX + 29, BY + 4, 5, 40, 0, 3, {}, 1, 0.3);
  const block = (gap) => {
    const y = BY + 0.6 + gap, out = [];
    out.push(box(BX - 36, y + 1, 72, 15, 3, 8, {}, 2));
    out.push(`<g class="wood">${box(BX - 22, y, 44, 14, 11, 40, { tone: "hi", crease: "lo" }, 1.5)}${L([-14, -7, 1, 9, 15].map((q) => k.segment([BX + q, y + 14, 11], [BX + q + 1.5, y + 14, 51], P)).join(""), { tone: "faint" })}</g>`);
    out.push(L(k.planOutline({ x: BX - 19, y: y + 3, w: 38, d: 8, r: 1 }, 51, P, 3), { tone: "faint" }));
    return out.join("");
  };
  return { K, back, rotor, magnets, teeth, hole, rim, field, gauge, slide, block, REST, TOUCH, TAU, W, H };
};
export const card = {
  title: "How a brushless motor turns",
  hint: "Move across the drawing, or use the arrow keys, to press the wood block on the wheel.",
  caption: "Current in the three sets of coils makes a magnetic field, the arrow. My code keeps it a quarter turn ahead of the magnets, so it always pulls. When the block slows the wheel, the code raises the current until the speed is back.",
  label: "A cutaway brushless motor on a stand. Twelve coils in three colours sit inside a ring of magnets. Three gauges show the current in each set of coils, and a wood block can be pressed against the wheel.",
};
export const build = (m) => {
  const g = m.K.g;
  return m.back() + g("rotor", m.rotor()) + `<clipPath id="motor-hole"><path d="${m.hole()}"/></clipPath><g clip-path="url(#motor-hole)">${g("teeth", m.teeth(0, 0.35))}</g>` + g("magnets", m.magnets(0)) + m.rim() + g("field", m.field(1.2, 0.35)) + g("gauges", [0, 1, 2].map((i) => m.gauge(i, Math.cos((-i * m.TAU) / 3) * 0.35)).join("")) + m.slide() + g("block", m.block(m.REST));
};
export const live = (m, io) => {
  // Simulated: a light wheel, a PI speed loop, and a load that follows the block's pressure.
  const TARGET = 60; let turn = 0, rpm = TARGET, integ = 0.3, press = 0, want = 0;
  io.steer((x) => { want = Math.max(0, Math.min(1, (x - 0.15) / 0.6)); }, (dir) => { want = Math.max(0, Math.min(1, want + dir * 0.2)); });
  io.tour((t) => { want = t % 9 < 4.5 ? 0 : 0.75; });
  io.frame((dt) => {
    press += (want - press) * (1 - Math.exp(-dt / 0.35));
    const load = Math.max(0, press - 0.12) * 0.72, err = (TARGET - rpm) / TARGET;
    integ = Math.max(0, Math.min(1, integ + err * dt * 2.2));
    const amp = Math.max(0.05, Math.min(1, integ + err * 1.6));
    rpm += (amp - 0.28 - load * 0.95) * dt * 170;
    rpm = Math.max(0, rpm); turn = (turn + (rpm / 60) * m.TAU * 0.35 * dt) % m.TAU;
    const elec = turn * 7;
    io.set("magnets", m.magnets(turn)); io.set("teeth", m.teeth(elec, amp)); io.set("field", m.field(turn + m.TAU / 4, amp));
    io.set("gauges", [0, 1, 2].map((i) => m.gauge(i, Math.cos(elec - (i * m.TAU) / 3) * amp)).join(""));
    io.set("block", m.block(m.REST * Math.max(0, 1 - press / 0.12)));
    io.say(`${Math.round(rpm)} rpm, current ${Math.round(amp * 100)}%`, press > 0.12 ? "holding speed under load" : "running free");
  });
};
