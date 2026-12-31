// Phase 2. The rolling base on a moving floor: pick a direction and see how each wheel has to turn.
export const id = "base";
export const model = (k, G, lib) => {
  const W = 720, H = 440, TAU = Math.PI * 2, R = 96, WR = 25;
  const PLATE = { x: -150, y: -150, w: 300, d: 300, r: 14 };
  const K = lib({ width: W, height: H, pad: 16, azimuth: 38, elevation: 40, points: [...k.boxCorners(PLATE, -12, 0), [0, 0, 100]] });
  const { P, S, L, D, at, box, post, plinth, bolts, cable } = K;
  const ANG = [-TAU / 6, TAU / 2, TAU / 6];
  const FLOOR = k.insetPlan(PLATE, 10);
  const back = () => plinth(PLATE, { ruler: false }) + `<path class="mat" d="${k.planOutline(FLOOR, 0, P)}"/>`;
  // Floor tiles that slide and turn under the robot.
  const floor = (x, y, turn) => {
    const out = [], c = Math.cos(turn), s = Math.sin(turn), step = 40, n = 7, rot = (p, q) => [p * c - q * s, p * s + q * c];
    const wrap = (v) => ((v % step) + step) % step, ox = wrap(x), oy = wrap(y);
    for (let i = -n; i <= n; i++) { out.push(k.lineOnTop(rot(i * step + ox, -300), rot(i * step + ox, 300), 0, P), k.lineOnTop(rot(-300, i * step + oy), rot(300, i * step + oy), 0, P)); }
    return L(out.join(""), { tone: "lo" });
  };
  const hexagon = (r, a0 = 0) => { const pts = []; for (let i = 0; i < 6; i++) { const a = a0 + (i / 6) * TAU + TAU / 12; for (const d of [-0.11, -0.04, 0.04, 0.11]) pts.push([r * Math.cos(a + d) * (1 - Math.abs(d) * 0.06), r * Math.sin(a + d) * (1 - Math.abs(d) * 0.06)]); } return pts; };
  const wheel = (i, roll) => {
    const a = ANG[i], c = Math.cos(a), s = Math.sin(a), F = G.frameOf([c * (R - 9), s * (R - 9), WR], [c, s, 0], [-s, c, 0], [0, 0, 1]), out = [];
    const face = c * k.towardViewer(P)[0] + s * k.towardViewer(P)[1] > 0, rows = face ? [0, 10] : [10, 0];
    const mount = S(G.disc(-34, 0, 16, F, P), { tone: "mid" }) + L([-28, -22, -16, -10].map((q) => G.arcOf(F, q, 16, P)).join(""), { tone: "lo" });
    if (face) out.push(mount);
    for (const q of rows) {
      const phase = roll + (q ? TAU / 16 : 0);
      out.push(`<g class="tyre">${S(G.disc(q, q + 8, WR, F, P, { bevel: 0.5 }), { tone: "mid" })}${L(G.ribsOf(F, q + 0.6, q + 7.4, WR, 16, P, { phase, least: 0.1 }), { tone: "mid" })}</g>`);
      const sEnd = face ? q + 8 : q;
      const gaps = []; for (let j = 0; j < 8; j++) { const b = phase + (j / 8) * TAU; gaps.push(k.segment(G.pointOf(F, sEnd, 15.5, b), G.pointOf(F, sEnd, 24.4, b), P)); }
      out.push(L(gaps.join("") + G.circleOf(F, sEnd, 15.5, P), { tone: "mid" }));
    }
    const s1 = face ? 18 : 0, h0 = face ? 18 : -3;
    out.push(`<g class="hub">${S(G.disc(h0, h0 + 3, 9.5, F, P), { tone: "hi", lit: true })}</g>`, D(G.dotsOf(F, face ? 21 : -3, 6.2, 5, P, { phase: roll, all: true }), { size: 1, tone: "hi" }));
    if (!face) out.push(mount);
    return out.join("");
  };
  const arrow = (from, dir, len, cls, z = 0.4, w = 4) => {
    const n = [-dir[1], dir[0]], p = (r, t) => at([from[0] + dir[0] * r + n[0] * t, from[1] + dir[1] * r + n[1] * t, z]), head = Math.min(15, Math.max(6, Math.abs(len) * 0.55)), sg = Math.sign(len) || 1, e = Math.abs(len);
    if (e < 3) return `<path class="${cls}" d="${k.pathOf([p(-3, -3), p(3, -3), p(3, 3), p(-3, 3)], true)}"/>`;
    return `<path class="${cls}" d="${k.pathOf([p(0, -w), p(sg * Math.max(0, e - head), -w), p(sg * Math.max(0, e - head), -w * 2.3), p(sg * e, 0), p(sg * Math.max(0, e - head), w * 2.3), p(sg * Math.max(0, e - head), w), p(0, w)], true)}"/>`;
  };
  // How fast each wheel's rim has to move along its own rolling direction.
  const speeds = (vx, vy, w) => ANG.map((a) => -Math.sin(a) * vx + Math.cos(a) * vy + w);
  const pushes = (v) => ANG.map((a, i) => arrow([Math.cos(a) * (R + 26), Math.sin(a) * (R + 26)], [-Math.sin(a), Math.cos(a)], v[i] * 46, v[i] >= 0 ? "push" : "push rev")).join("");
  const body = () => {
    const out = [`<path class="iso-halo" d="${k.onTop(hexagon(76), 0, P, true)}" style="opacity:.35"/>`];
    out.push(S(k.extrude(hexagon(74), 9, 5, P, { bevel: 0.6 }), { tone: "mid" }), bolts(0, 0, 60, 12, 14));
    out.push(box(-26, -34, 46, 68, 14, 24, { tone: "mid" }, 3), L(k.planOutline({ x: -22, y: -30, w: 38, d: 60, r: 2 }, 38, P), { tone: "lo" }));
    for (const [x, y] of [...Array(6)].map((_, i) => [62 * Math.cos((i / 6) * TAU + TAU / 12), 62 * Math.sin((i / 6) * TAU + TAU / 12)]).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P))) out.push(post(x, y, 3, 14, 38, { crease: "none" }));
    return out.join("");
  };
  const deck = (scan) => {
    const z = 52, out = [S(k.extrude(hexagon(74), z, 5, P, { bevel: 0.6 }), { tone: "hi", crease: "lo" }), L(k.onTop(hexagon(69), z + 5, P, true), { tone: "faint" }), bolts(0, 0, 62, 6, z + 5, TAU / 12, 0.9, "hi")];
    const top = z + 5;
    out.push(box(-58, -20, 26, 40, top, 3, {}, 2), box(-55, -15, 9, 9, top + 3, 3, {}, 1), box(-43, -15, 8, 6, top + 3, 5, {}, 0.6), box(-43, -5, 8, 6, top + 3, 5, {}, 0.6), box(-55, 6, 18, 7, top + 3, 2, {}, 0.6), D([[-52, 1], [-48, 1], [-44, 1]].map(([x, y]) => at([x, y, top + 3])), { size: 0.7 }));
    out.push(cable([[-32, 6, top + 1], [-22, 6, top + 1], [-16, 3, top + 1]], { w: 1.4, tone: "dark" }));
    out.push(post(0, 0, 20, top, 12, {}, 0.6), L([3, 6, 9].map((q) => k.sideArc(0, 0, 20, top + q, P)).join(""), { tone: "faint" }), post(0, 0, 17, top + 12, 14, { tone: "hi", crease: "lo" }, 0.8));
    out.push(`<path class="accent" d="${k.onTop([[15.5, 0], [6, -4.5], [6, 4.5]].map(([x, y]) => [x * Math.cos(scan) - y * Math.sin(scan), x * Math.sin(scan) + y * Math.cos(scan)]), top + 26, P, true)}"/>`);
    return out.join("");
  };
  const heading = (vx, vy) => { const l = Math.hypot(vx, vy); return l < 0.04 ? "" : arrow([(vx / l) * 24, (vy / l) * 24], [vx / l, vy / l], 40 * l, "field", 57.6, 3.4); };
  const mat = () => k.planOutline(FLOOR, 0, P);
  return { K, mat, back, floor, body, wheel, deck, pushes, speeds, heading, FLOOR, TAU, W, H, WR, R };
};
export const card = {
  title: "How three wheels drive in any direction",
  hint: "Point where the robot should go, or use the arrow keys.",
  caption: "Each wheel can only push along its own rim, but the small rollers let it slide sideways. Mixing three pushes gives any direction, or a turn on the spot. The floor arrows show how fast each wheel turns, and which way.",
  label: "A six-sided robot base with three omni wheels on a floor of moving tiles. An arrow on the deck shows the direction of travel and an arrow beside each wheel shows its speed.",
};
export const build = (m) => {
  const g = m.K.g, v = m.speeds(1, 0, 0);
  return m.back() + `<clipPath id="base-mat"><path d="${m.mat()}"/></clipPath>` + g("floor", m.floor(0, 0, 0), ' clip-path="url(#base-mat)"') + g("pushes", m.pushes(v)) + g("far", m.wheel(1, 0) + m.wheel(0, 0)) + m.body() + g("near", m.wheel(2, 0)) + g("deck", m.deck(0)) + g("heading", m.heading(1, 0));
};
export const live = (m, io) => {
  let vx = 0, vy = 0, w = 0, tx = 1, ty = 0, tw = 0, x = 0, y = 0, turn = 0, scan = 0; const roll = [0, 0, 0];
  const aim = (a, b, c = 0) => { tx = a; ty = b; tw = c; };
  io.steer((fx, fy) => { const [px, py] = m.K.floorAt(fx, fy), l = Math.hypot(px, py); l < 22 ? aim(0, 0) : aim((px / l) * Math.min(1, l / 90), (py / l) * Math.min(1, l / 90)); },
    (_, d) => { const [a, b] = m.K.floorAt(0.5 + d[0] * 0.3, 0.5 + d[1] * 0.3), [c, e] = m.K.floorAt(0.5, 0.5), l = Math.hypot(a - c, b - e); aim((a - c) / l, (b - e) / l); });
  io.tour((t) => { const q = Math.floor(t / 2.6) % 5; [[1, 0], [0.5, 0.87], [0, -1], [-0.87, 0.5], [0, 0, 0.8]].forEach((p, i) => { if (i === q) aim(...p); }); });
  io.frame((dt) => {
    const e = 1 - Math.exp(-dt / 0.3); vx += (tx - vx) * e; vy += (ty - vy) * e; w += (tw - w) * e;
    const c = Math.cos(-turn), s = Math.sin(-turn); x -= (vx * c - vy * s) * 60 * dt; y -= (vx * s + vy * c) * 60 * dt; turn -= w * 0.62 * dt; scan += dt * 5;
    const v = m.speeds(vx, vy, w); v.forEach((q, i) => { roll[i] += (q * 60 * dt) / m.WR; });
    io.set("floor", m.floor(x, y, turn)); io.set("pushes", m.pushes(v)); io.set("far", m.wheel(1, roll[1]) + m.wheel(0, roll[0])); io.set("near", m.wheel(2, roll[2])); io.set("deck", m.deck(scan)); io.set("heading", m.heading(vx, vy));
    io.say(`wheels ${v.map((q) => `${Math.round(q * 100) || 0}%`).join(", ")}`, Math.abs(w) > 0.3 ? "turning on the spot" : Math.hypot(vx, vy) < 0.1 ? "standing still" : "driving");
  });
};
