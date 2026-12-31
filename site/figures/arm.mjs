// Phase 4. The camera picks a point on the bench, and the arm's joint angles are worked out to reach it.
export const id = "arm";
export const model = (k, G, lib) => {
  const W = 720, H = 440, TAU = Math.PI * 2, U = 0.8;
  const BENCH = { x: -56, y: -120, w: 210, d: 240, r: 6 }, SH = [-96, 0, 44], L1 = 116 * U, L2 = 135 * U, L3 = 96;
  const K = lib({ width: W, height: H, pad: 16, azimuth: 36, elevation: 32, points: [...k.boxCorners(BENCH, -30, 0), [-150, -10, 200], [-60, 0, 190]] });
  const { P, S, L, D, at, box, post, bolts, screws } = K;
  const CAM = [-150, 0, 186];
  const back = () => {
    const out = [];
    // robot body behind the bench edge
    out.push(`<path class="iso-halo" d="${k.haloOf({ x: -180, y: -58, w: 112, d: 116, r: 14 }, -34, 10, P)}"/>`);
    out.push(box(-180, -58, 112, 116, -34, 32, { tone: "mid" }, 16, 1), L(k.planOutline({ x: -174, y: -52, w: 100, d: 104, r: 12 }, -2, P), { tone: "faint" }), bolts(-124, 0, 44, 8, -2));
    // camera on its neck
    out.push(post(CAM[0], 0, 10, -2, 6, {}, 0.6), post(CAM[0], 0, 4, 4, 168, { crease: "none" }), box(CAM[0] - 10, -26, 22, 52, 172, 28, { tone: "hi", crease: "lo" }, 8, 0.8));
    const F = G.frameOf([CAM[0] + 12, 0, 186], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    out.push(S(G.disc(0, 3, 9, F, P), { tone: "mid" }), `<g class="hub">${S(G.disc(3, 4.6, 5.4, F, P), { tone: "hi", lit: true })}</g>`);
    // bench
    out.push(`<path class="iso-halo" d="${k.haloOf(BENCH, -34, 10, P)}"/>`, `<g class="wood">${S(k.slabOf(BENCH, -30, 30, P, 6, 1.2), { tone: "hi", crease: "lo" })}</g>`);
    const grid = []; for (let x = BENCH.x + 30; x < BENCH.x + BENCH.w - 8; x += 25) grid.push(k.lineOnTop([x, BENCH.y + 14], [x, BENCH.y + BENCH.d - 14], 0, P)); for (let y = BENCH.y + 20; y <= BENCH.y + BENCH.d - 20; y += 25) grid.push(k.lineOnTop([BENCH.x + 10, y], [BENCH.x + BENCH.w - 10, y], 0, P));
    out.push(`<g class="grid">${L(grid.join(""), { tone: "lo" })}</g>`);
    // printed tags the camera uses to find the bench
    for (const [x, y] of [[BENCH.x + BENCH.w - 30, BENCH.y + 10], [BENCH.x + BENCH.w - 30, BENCH.y + BENCH.d - 30]]) {
      out.push(box(x, y, 20, 20, 0, 0.8, { tone: "hi" }, 1, 0));
      out.push(`<path class="ink" d="${[[2, 2, 16, 4], [2, 6, 4, 12], [14, 6, 4, 4], [8, 9, 4, 5], [6, 15, 12, 3]].map(([a, b, w, d]) => k.onTop([[x + a, y + b], [x + a + w, y + b], [x + a + w, y + b + d], [x + a, y + b + d]], 0.8, P, true)).join("")}"/>`);
    }
    return out.join("");
  };
  const solve = (x, y) => {
    let pan = Math.atan2(y - SH[1], x - SH[0]), r = Math.hypot(x - SH[0], y - SH[1]);
    r = Math.max(74, Math.min(186, r)); const h = L3 - SH[2] + 6, d = Math.min(L1 + L2 - 0.5, Math.hypot(r, h));
    const el = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)), sh = Math.atan2(h, r) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
    return { pan, r, sh, el };
  };
  const target = (x, y) => `<path class="accent" d="${k.ring(x, y, 9, 0.3, P)}"/><path class="mat" d="${k.ring(x, y, 5.6, 0.3, P)}"/>` + L(k.lineOnTop([x - 14, y], [x + 14, y], 0.3, P) + k.lineOnTop([x, y - 14], [x, y + 14], 0.3, P), { tone: "hi", free: true });
  const sight = (x, y) => L(k.segment([CAM[0] + 17, 0, 186], [x, y, 0], P), { tone: "hi", dashed: true, free: true });
  const arm = ({ pan, sh, el, r }, grip) => {
    const c = Math.cos(pan), s = Math.sin(pan), n = [-s, c, 0], u = [c, s, 0], v = [0, 0, 1], out = [];
    const J = (a, b) => [SH[0] + c * a, SH[1] + s * a, SH[2] + b];
    const E2 = [L1 * Math.cos(sh), L1 * Math.sin(sh)], fa = sh - (Math.PI - el), W2 = [E2[0] + L2 * Math.cos(fa), E2[1] + L2 * Math.sin(fa)];
    const facing = n[0] * k.towardViewer(P)[0] + n[1] * k.towardViewer(P)[1] > 0 ? 1 : -1;
    const link = (p, ang, len, r0, r1, w, style) => { const [px, py, pz] = J(...p), F = G.frameOf([px - n[0] * w, py - n[1] * w, pz], n, u, v), ca = Math.cos(ang), sa = Math.sin(ang); return S(G.prismOf(F, G.stadium(r0, r1, len, 28).map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]), 0, w * 2, P), { tone: "hi", crease: "lo", ...style }); };
    const joint = (p, r0, w) => { const [px, py, pz] = J(...p), F = G.frameOf([px, py, pz], [n[0] * facing, n[1] * facing, 0], u, v); return `<g class="hub">${S(G.disc(w, w + 2, r0, F, P), { tone: "hi", lit: true })}</g>` + `<g class="dark">${S(G.disc(w + 2, w + 3.4, r0 - 3, F, P), { tone: "mid" })}</g>` + D(G.dotsOf(F, w + 3.4, r0 - 6, 6, P, { all: true, phase: sh }), { size: 0.8, tone: "hi" }); };
    // shoulder pod and turntable
    out.push(post(SH[0], SH[1], 27, -30, 52, { tone: "hi", crease: "lo" }, 1), `<g class="hub">${post(SH[0], SH[1], 26, 22, 2.4, { tone: "hi", lit: true })}</g>`, `<g class="dark">${post(SH[0], SH[1], 24, 24.4, 6, {}, 0.6)}</g>`);
    out.push(`<g class="dark">${link([0, 0], -Math.PI / 2, 14, 15, 17, 11, { tone: "mid" })}</g>`);
    out.push(link([0, 0], sh, L1, 14.5, 13, 9), joint([0, 0], 13, 11));
    out.push(`<g class="dark">${link(E2, fa, 24, 13, 11.5, 9.6, { tone: "mid" })}</g>`, link(E2, fa, L2, 12.4, 11, 8.4), joint(E2, 12.4, 9.6));
    out.push(link(W2, -Math.PI / 2, 38, 11, 10, 9), joint(W2, 10.6, 9.4));
    // gripper: two fingers that close on the target
    const q = 4 + 11 * grip;
    const finger = (sign) => { const [px, py, pz] = J(W2[0], W2[1] - 46), F = G.frameOf([px - n[0] * 5, py - n[1] * 5, pz], n, u, v), poly = [[sign * 3, 0], [sign * (q + 8), -6], [sign * (q + 6), -22], [sign * (q * 0.55 + 3), -50], [sign * q * 0.55, -50], [sign * q, -20], [sign * 2, -8]]; return S(G.prismOf(F, G.hullOf(poly), 0, 10, P), { tone: "hi", crease: "lo" }); };
    out.push(`<g class="dark">${link([W2[0], W2[1] - 42], 0, 0.1, 12, 12, 7, { tone: "mid" })}</g>`, finger(-1), finger(1));
    return out.join("");
  };
  return { K, back, solve, target, sight, arm, SH, BENCH, W, H, U };
};
export const card = {
  title: "How the arm reaches a point it can see",
  hint: "Point anywhere on the board, or use the arrow keys.",
  caption: "The camera gives a point on a flat test board. Inverse kinematics turns that point into joint angles, using the arm's real link lengths of 116 mm and 135 mm. If the camera's position is even slightly wrong, the arm misses, so both are measured against printed tags.",
  label: "A robot arm on a white pod reaches over a wooden test board with a grid. A camera on a neck behind it looks at a marked point, and the gripper points straight down at it.",
};
export const build = (m) => { const g = m.K.g, q = m.solve(40, 30); return m.back() + g("target", m.target(40, 30)) + g("sight", m.sight(40, 30)) + g("arm", m.arm(q, 1)); };
export const live = (m, io) => {
  let x = 40, y = 30, tx = 40, ty = 30, ax = 40, ay = 30, grip = 1;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), B = m.BENCH;
  const aim = (a, b) => { a = cl(a, B.x + 20, B.x + B.w - 16); b = cl(b, B.y + 16, B.y + B.d - 16); const dx = a - m.SH[0], dy = b - m.SH[1], r = Math.hypot(dx, dy), q = cl(r, 80, 184) / r; tx = m.SH[0] + dx * q; ty = m.SH[1] + dy * q; };
  io.steer((fx, fy) => aim(...m.K.floorAt(fx, fy)), (_, d) => aim(tx + (d[0] - d[1]) * 9, ty - (d[0] + d[1]) * -9 * (d[0] ? -1 : 1)));
  io.tour((t) => { const p = [[40, 30], [70, -50], [10, 62], [78, 24], [-10, -40]][Math.floor(t / 2.8) % 5]; aim(...p); });
  io.frame((dt) => {
    const e = 1 - Math.exp(-dt / 0.12), f = 1 - Math.exp(-dt / 0.42); x += (tx - x) * e; y += (ty - y) * e; ax += (x - ax) * f; ay += (y - ay) * f;
    const miss = Math.hypot(ax - x, ay - y); grip += ((miss < 3 ? 0.35 : 1) - grip) * f;
    const q = m.solve(ax, ay), deg = (a) => Math.round((a * 180) / Math.PI);
    io.set("target", m.target(x, y)); io.set("sight", m.sight(x, y)); io.set("arm", m.arm(q, grip));
    io.say(`base ${deg(q.pan)}°, shoulder ${deg(q.sh)}°, elbow ${deg(q.el)}°`, miss < 3 ? "on the point" : "moving");
  });
};
