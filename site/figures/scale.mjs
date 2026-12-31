// Phase 5. Four machines share one training job. Pull one out and the job goes back to its last saved point.
export const id = "scale";
export const model = (k, G, lib) => {
  const W = 720, H = 440, TAU = Math.PI * 2;
  const PLATE = { x: -170, y: -96, w: 340, d: 200, r: 10 }, XS = [-126, -46, 34, 114], CW = 50, CD = 56, CH = 104, Y0 = -78, FY = Y0 + CD;
  const K = lib({ width: W, height: H, pad: 18, azimuth: 52, elevation: 31, points: [...k.boxCorners(PLATE, -18, 0), [XS[0], Y0, CH + 14], [XS[3], Y0, CH + 14]] });
  const { P, S, L, D, at, box, post, plinth, cable, bolts, screws } = K;
  const HUB = [-6, 26], RY = 74, R0 = -132, R1 = 132, SAVE = 5;
  const face = (x0, x1, z0, z1, y = FY) => k.pathOf([at([x0, y, z0]), at([x1, y, z0]), at([x1, y, z1]), at([x0, y, z1])], true);
  const lane = (i) => [[XS[i], FY + 2, 1.6], [XS[i], FY + 14 + (i === 0 || i === 3 ? 0 : 12), 1.6], [HUB[0] + (i - 1.5) * 9, FY + 14 + (i === 0 || i === 3 ? 0 : 12), 1.6], [HUB[0] + (i - 1.5) * 9, HUB[1] - 12, 1.6]];
  const back = () => plinth(PLATE, { ruler: false });
  const rail = () => {
    const out = [box(R0 - 10, RY - 10, R1 - R0 + 20, 26, 0, 4, {}, 4), box(R0, RY - 5, R1 - R0, 4, 4, 3, {}, 1, 0.3), box(R0, RY + 5, R1 - R0, 4, 4, 3, {}, 1, 0.3)];
    const t = k.topTicks(R0, R1, (R1 - R0) / 50, 10, RY + 10.4, 4, [2.4, 4.6], P);
    out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    return out.join("");
  };
  const cabinet = (i, on, busy) => {
    const x = XS[i] - CW / 2, out = [];
    out.push(box(x - 3, Y0 - 3, CW + 6, CD + 6, 0, 5, {}, 3), box(x, Y0, CW, CD, 5, CH, { tone: "hi", crease: "lo" }, 3, 0.8));
    out.push(`<path class="pit" d="${face(x + 5, x + CW - 5, 13, 101)}"/>`);
    for (let j = 0; j < 6; j++) {
      const z = 15 + j * 14.2;
      out.push(`<path class="blade" d="${face(x + 6.5, x + CW - 6.5, z, z + 12)}"/>`);
      const slots = []; for (let q = 0; q < 7; q++) slots.push(k.segment([x + 10 + q * 2.8, FY, z + 3], [x + 10 + q * 2.8, FY, z + 9], P));
      out.push(L(slots.join(""), { tone: "lo", free: true }));
      const lit = on && (busy + j * 0.37 + i * 0.21) % 1 < 0.62;
      out.push(`<circle class="${lit ? "led" : "led off"}" cx="${at([x + CW - 13, FY, z + 6])[0].toFixed(1)}" cy="${at([x + CW - 13, FY, z + 6])[1].toFixed(1)}" r="2.6"/>`);
    }
    const top = CH + 5; out.push(screws({ x, y: Y0, w: CW, d: CD }, 5, top, 1.8));
    const fan = (y) => post(XS[i], y, 10, top, 2, {}, 0.4) + L(k.ring(XS[i], y, 8, top + 2, P, 24) + k.ring(XS[i], y, 3, top + 2, P, 14), { tone: "lo" }) + L([0, 1, 2, 3, 4].map((q) => { const a = (q / 5) * TAU + (on ? busy * 9 : 0); return k.lineOnTop([XS[i] + 3 * Math.cos(a), y + 3 * Math.sin(a)], [XS[i] + 8 * Math.cos(a + 0.5), y + 8 * Math.sin(a + 0.5)], top + 2, P); }).join(""), { tone: "mid" });
    out.push(fan(Y0 + 16), fan(Y0 + 40));
    return on ? out.join("") : `<g class="gone">${out.join("")}</g>`;
  };
  const cables = (on, flow) => XS.map((_, i) => cable(lane(i), { tone: on[i] ? "a" : "dark", w: 2.2, live: on[i] && flow })).join("");
  const hub = (beat) => {
    const [x, y] = HUB;
    return box(x - 34, y - 12, 68, 26, 0, 14, { tone: "hi", crease: "lo" }, 4, 0.8) + bolts(x, y + 1, 0, 1, 14) + `<g class="hub">${post(x, y + 1, 3 + 4 * beat, 14, 3, { tone: "hi", lit: true }, 0.4)}</g>` + L(k.ring(x, y + 1, 9, 14, P), { tone: "lo" }) + D([-26, -20, 20, 26].map((q) => at([x + q, y + 1, 14])), { size: 1, tone: "hi" });
  };
  // The carriage is the training step. A post goes up each time the model is saved.
  const progress = (p) => {
    const out = [], X = R0 + (R1 - R0) * p, saved = Math.floor(p * SAVE + 1e-6);
    const peg = (j) => { const x = R0 + ((R1 - R0) * j) / SAVE, up = j <= saved; return up ? `<g class="hub">${post(x, RY + 2, 4.4, 4, 16, { tone: "hi", lit: true }, 0.4)}</g>` : post(x, RY + 2, 4.4, 4, 2.4, { tone: "mid" }); };
    const car = box(X - 8, RY - 8, 16, 20, 7, 9, { tone: "hi", crease: "lo" }, 3) + `<g class="dark">${post(X, RY + 2, 5, 16, 5, {}, 0.4)}</g>`;
    for (let j = 0; j <= SAVE; j++) { const x = R0 + ((R1 - R0) * j) / SAVE; if (x > X && !out.car) { out.push(car); out.car = 1; } out.push(peg(j)); }
    if (!out.car) out.push(car);
    return out.join("");
  };
  return { K, back, rail, cabinet, cables, hub, progress, XS, SAVE, W, H, FY };
};
export const card = {
  title: "How training survives a lost machine",
  hint: "Select a machine to pull it out. With the keyboard, press Enter.",
  caption: "Four machines each work on part of the data, then agree on one update before the next step. If one drops out, the job can't continue as it was. It reloads the last saved copy, the clay-colored posts, and carries on with the machines that are left.",
  label: "Four computer cabinets joined by cables to a hub. In front of them a carriage moves along a rail, and clay-colored posts rise at each saved point.",
};
export const build = (m) => { const g = m.K.g, on = [1, 1, 1, 1]; return m.back() + g("cabs", on.map((_, i) => m.cabinet(i, 1, 0)).join("")) + g("cables", m.cables(on, true)) + g("hub", m.hub(0.6)) + m.rail() + g("progress", m.progress(0.47)); };
export const live = (m, io) => {
  let p = 0.07, busy = 0, wait = 0, lost = -1, back = 0, show = p, auto = 0, beat = 0; const TOTAL = 5000;
  const pull = (i) => { if (lost >= 0) return; lost = i; back = 7; wait = 1.8; p = Math.floor(p * m.SAVE + 1e-6) / m.SAVE; io.set("cables", m.cables(on(), false)); };
  const on = () => m.XS.map((_, i) => i !== lost);
  io.press((fx, fy) => { if (fx === undefined) return pull(Math.floor(Math.random() * 4)); let best = 0, d = 1e9; m.XS.forEach((x, i) => { const [a, b] = m.K.at([x, m.FY, 55]), q = Math.hypot(a - fx * m.W, b - fy * m.H); if (q < d) { d = q; best = i; } }); pull(best); });
  io.tour((t) => { if (t < auto) auto = 0; if (t - auto > 11) { auto = t; pull([2, 0, 3, 1][Math.floor(t / 11) % 4]); } });
  let flowing = true;
  io.frame((dt) => {
    busy += dt * 0.9; const n = lost < 0 ? 4 : 3;
    if (wait > 0) { wait -= dt; if (wait <= 0) io.set("cables", m.cables(on(), true)); }
    else { p += dt * 0.0125 * n; if (p >= 1) p = 0; beat = (beat + dt * n * 0.35) % 1; }
    if (lost >= 0) { back -= dt; if (back <= 0) { lost = -1; io.set("cables", m.cables(on(), true)); } }
    show += (p - show) * (1 - Math.exp(-dt / 0.18));
    io.set("cabs", m.XS.map((_, i) => m.cabinet(i, i !== lost, wait > 0 ? 0.99 : busy)).join("")); io.set("hub", m.hub(wait > 0 ? 0 : 0.5 + 0.5 * Math.sin(beat * 6.283))); io.set("progress", m.progress(Math.max(0, show)));
    io.say(`step ${(Math.round((show * TOTAL) / 10) * 10).toLocaleString("en-US")}, ${n} of 4 machines`, wait > 0 ? "machine lost, reloading the last save" : lost >= 0 ? "running on three" : "running");
  });
};
