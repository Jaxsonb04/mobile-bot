// Phase 6. Each run is weighed against what was expected, then sorted, and the sorted runs become the next lesson.
export const id = "learn";
export const model = (k, G, lib) => {
  const W = 720, H = 440;
  const PLATE = { x: -112, y: -112, w: 244, d: 244, r: 10 }, PZ = 122, ARM = 74, q2 = Math.SQRT1_2;
  // The beam runs straight across the picture, so level looks level. a is across, b is toward the viewer.
  const on = (a, b) => [(a + b) * q2, (b - a) * q2], across = [q2, -q2, 0], front = [q2, q2, 0], upward = [0, 0, 1], Y = -34;
  const K = lib({ width: W, height: H, pad: 16, azimuth: 45, elevation: 30, points: [...k.boxCorners(PLATE, -18, 0), [...on(-ARM - 24, Y), 40], [...on(0, Y), PZ + 48]] });
  const { P, S, L, D, at, box, post, plinth, bolts } = K;
  const TR = [on(-78, 40), on(78, 40)];
  const F = (a, b, z) => G.frameOf([...on(a, b), z], front, across, upward);
  const p3 = (a, b, z) => [...on(a, b), z];
  const back = () => {
    const out = [plinth(PLATE, { ruler: false })], [x, y] = on(0, Y);
    out.push(post(x, y, 28, 0, 8, {}, 0.8), bolts(x, y, 22, 8, 8, 0, 0.8), post(x, y, 17, 8, 5, {}, 0.6));
    out.push(post(x, y, 7, 13, 92, { tone: "hi", crease: "lo" }), L([20, 24, 98].map((z) => k.sideArc(x, y, 7, z, P)).join(""), { tone: "lo" }), box(x - 10, y - 10, 20, 20, 105, 26, { tone: "hi", crease: "lo" }, 3));
    // dial plate behind the pointer
    const half = []; for (let q = 0; q <= 24; q++) half.push([-40 * Math.cos((q / 24) * Math.PI), 40 * Math.sin((q / 24) * Math.PI)]);
    out.push(S(G.prismOf(F(0, Y + 14, PZ + 6), half, 0, 4, P), { tone: "mid" }));
    out.push(L([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((q) => { const a = q * 0.16, r0 = q % 3 ? 33 : 30; return k.segment(p3(r0 * Math.sin(a), Y + 18, PZ + 6 + r0 * Math.cos(a)), p3(37 * Math.sin(a), Y + 18, PZ + 6 + 37 * Math.cos(a)), P); }).join(""), { tone: "mid", free: true }));
    return out.join("");
  };
  // Scale behind the pointer.
  const beam = (tilt) => {
    const out = [], c = Math.cos(tilt), s = Math.sin(tilt), f = F(0, Y + 4, PZ), rot = (pts) => pts.map(([x, z]) => [x * c - z * s, x * s + z * c]);
    const bar = S(G.prismOf(F(0, Y + 14, PZ), rot([[-ARM, -2.6], [-20, -7], [20, -7], [ARM, -2.6], [ARM, 2.6], [20, 7], [-20, 7], [-ARM, 2.6]]), 0, 6, P), { tone: "hi", crease: "lo" });
    out.push(bar, `<g class="hub">${S(G.disc(16, 19, 8, f, P), { tone: "hi", lit: true })}</g>`, D(G.dotsOf(f, 19, 4.5, 4, P, { all: true, phase: tilt }), { size: 0.8, tone: "hi" }));
    const n = rot([[-2.2, 7], [2.2, 7], [0, 37]]); out.push(`<path class="field" d="${k.pathOf(n.map(([x, z]) => at(p3(x, Y + 24, PZ + z))), true)}"/>`);
    return out.join("");
  };
  const pan = (side, tilt, stack, cls) => {
    const a = side * ARM * Math.cos(tilt), z = PZ + side * ARM * Math.sin(tilt), low = z - 74, out = [], b = Y + 17, [x, y] = on(a, b), top = [x, y, z];
    out.push(L([[-20, -8], [20, -8]].map(([u, w]) => k.segment(top, p3(a + u, b + w, low + 4), P)).join(""), { tone: "mid" }));
    out.push(post(x, y, 24, low, 4, { tone: "hi", crease: "lo" }, 0.6), L(k.ring(x, y, 20.5, low + 4, P), { tone: "faint" }));
    for (let i = 0; i < stack; i++) out.push(`<g class="${cls}">${post(x, y, 13, low + 4 + i * 4.2, 4, { tone: "hi", crease: "lo" }, 0.3)}</g>`);
    out.push(L(k.segment(top, p3(a, b + 21, low + 4), P), { tone: "mid" }), D([at(top)], { size: 2, tone: "hi" }), D([p3(a - 20, b - 8, low + 4), p3(a + 20, b - 8, low + 4), p3(a, b + 21, low + 4)].map(at), { size: 1.2, tone: "hi" }));
    return out.join("");
  };
  const spot = (i, j) => { const o = -29 + j * 19.4; return i ? [TR[1][0], TR[1][1] - o] : [TR[0][0] - o, TR[0][1]]; };
  const tray = (i, n) => {
    const [x, y] = TR[i], [w, d] = i ? [36, 92] : [92, 36], out = [box(x - w / 2, y - d / 2, w, d, 0, 5, { tone: "hi", crease: "lo" }, 5), L(k.planOutline({ x: x - w / 2 + 5, y: y - d / 2 + 5, w: w - 10, d: d - 10, r: 3 }, 5, P), { tone: "lo" })];
    // slots fill from the far end, so nearer stacks are drawn over farther ones
    for (const j of [0, 1, 2, 3].sort((a, b) => k.depthOf([...spot(i, a), 0], P) - k.depthOf([...spot(i, b), 0], P))) { const [a, b] = spot(i, j); out.push(L(k.ring(a, b, 8.6, 5, P), { tone: "lo" })); const c = Math.floor((n + 3 - j) / 4); for (let q = 0; q < c; q++) out.push(`<g class="${i ? "good" : "poor"}">${post(a, b, 7.6, 5 + q * 4.4, 4.2, { tone: "hi", crease: "lo" }, 0.3)}</g>`); }
    return out.join("");
  };
  const token = (x, y, z, good) => `<g class="${good ? "good" : "poor"}">${post(x, y, 7.6, z, 4.2, { tone: "hi", crease: "lo" }, 0.3)}</g>`;
  const slot = (i, n) => [...spot(i, n % 4), 5 + Math.floor(n / 4) * 4.4], start = [...on(ARM, Y + 17), 76];
  return { K, back, beam, pan, tray, token, slot, start, W, H };
};
export const card = {
  title: "How the robot learns from its own runs",
  hint: "Select the drawing, or press Enter, to weigh the next run.",
  caption: "One model learns how long a job should take. Each real run is weighed against that. Faster than expected goes in the clay-colored tray, slower in the dark one, and the policy retrains knowing which is which. The runs here are made up. Whether this beats the first policy is what phase 6 tests.",
  label: "A balance scale. The left pan holds the expected time for a run, the right pan holds the real time. Discs collect in two trays in front, one for runs that went better than expected and one for worse.",
};
export const build = (m) => { const g = m.K.g; return m.back() + g("left", m.pan(-1, 0.06, 6, "grey")) + g("right", m.pan(1, 0.06, 4, "pale")) + g("beam", m.beam(0.06)) + g("trays", m.tray(0, 2) + m.tray(1, 4)) + g("token", ""); };
export const live = (m, io) => {
  const runs = [44, 58, 39, 47, 63, 41, 36, 52, 40, 45, 34, 49]; let i = -1, expect = 50, good = 0, bad = 0, tilt = 0, rate = 0, goal = 0, fly = -1, took = 0, better = true, hold = 0, lastT = -9, rounds = 0;
  const next = () => {
    if (fly >= 0) return; i += 1; if (good + bad >= 12) { good = 0; bad = 0; rounds += 1; }
    took = runs[i % runs.length]; better = took < expect; goal = Math.max(-0.24, Math.min(0.24, (expect - took) * 0.019)); fly = 0;
    io.set("left", ""); hold = Math.round(expect);
  };
  io.press(next); io.tour((t) => { if (t < lastT) lastT = -9; if (t - lastT > 3.2) { lastT = t; next(); } });
  io.frame((dt) => {
    for (let q = 0; q < 4; q++) { rate += ((goal - tilt) * 60 - rate * (io.calm.matches ? 15 : 5)) * (dt / 4); tilt += rate * (dt / 4); }
    if (fly >= 0) {
      fly += dt; const u = Math.max(0, Math.min(1, (fly - 1.1) / 0.9)), e = u * u * (3 - 2 * u), s = m.slot(better ? 1 : 0, better ? good : bad), from = m.start;
      io.set("token", u > 0 && u < 1 ? m.token(from[0] + (s[0] - from[0]) * e, from[1] + (s[1] - from[1]) * e, from[2] + (s[2] - from[2]) * e + Math.sin(e * 3.14) * 26, better) : "");
      if (u >= 1) { better ? good++ : bad++; expect += (took - expect) * 0.12; fly = -1; io.set("trays", m.tray(0, bad) + m.tray(1, good)); }
      else if (good + bad === 0) io.set("trays", m.tray(0, 0) + m.tray(1, 0));
    }
    io.set("left", m.pan(-1, tilt, Math.round((hold || expect) / 8), "grey")); io.set("right", m.pan(1, tilt, Math.max(1, Math.round((took || expect) / 8)), better ? "good" : "poor")); io.set("beam", m.beam(tilt));
    io.say(`took ${took || Math.round(expect)} s, expected ${hold || Math.round(expect)} s`, i < 0 ? "" : better ? "better than expected" : "worse than expected");
  });
};
