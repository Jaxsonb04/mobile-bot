// The E-stop and the PLC both sit in the relay's coil circuit, so either one can cut motor power.
export const id = "power";
export const model = (k, G, lib) => {
  const W = 720, H = 440, TAU = Math.PI * 2;
  const PLATE = { x: -176, y: -92, w: 352, d: 196, r: 10 };
  const K = lib({ width: W, height: H, pad: 18, azimuth: 52, elevation: 34, points: [...k.boxCorners(PLATE, -18, 0), [-130, -60, 84], [134, -50, 84]] });
  const { P, S, L, D, at, box, post, plinth, cable, bolts, screws } = K;
  const RX = 24, RY = -44, WX = 132, WY = -44;
  const face = (x0, x1, z0, z1, y) => k.pathOf([at([x0, y, z0]), at([x1, y, z0]), at([x1, y, z1]), at([x0, y, z1])], true);
  const lamp = (x, y, z, on, r = 3) => { const [a, b] = at([x, y, z]); return `<circle class="${on ? "led" : "led off"}" cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${r}"/>`; };
  const back = () => {
    const out = [plinth(PLATE)];
    // battery
    out.push(box(-164, -72, 74, 56, 0, 5, {}, 4), `<g class="dark">${box(-160, -69, 66, 50, 5, 52, { tone: "hi", crease: "lo" }, 4, 0.8)}</g>`, L(k.planOutline({ x: -155, y: -64, w: 56, d: 40, r: 3 }, 57, P), { tone: "lo" }), `<g class="hub">${post(-112, -56, 5, 57, 5, { tone: "hi", lit: true }, 0.4)}</g>`, post(-112, -32, 5, 57, 5, {}, 0.4), box(-150, -48, 20, 8, 57, 5, {}, 2));
    // fuse
    out.push(box(-68, -56, 48, 24, 0, 8, {}, 3), box(-64, -50, 6, 12, 8, 12, {}, 1), box(-30, -50, 6, 12, 8, 12, {}, 1));
    const f = G.frameOf([-58, -44, 16], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    out.push(S(G.disc(0, 28, 5, f, P), { tone: "hi" }), L([7, 21].map((q) => G.arcOf(f, q, 5, P)).join(""), { tone: "mid" }));
    return out.join("");
  };
  const powerLines = (on) => cable([[-88, -44, 2], [-68, -44, 2]], { tone: "a", w: 5, live: on }) + cable([[-20, -44, 2], [RX - 30, -44, 2]], { tone: "a", w: 5, live: on }) + cable([[RX + 30, -44, 2], [WX - 38, -44, 2]], { tone: on ? "a" : "dark", w: 5, live: on });
  const controlLines = (stop, plc, coil) => cable([[-112, -18, 1.4], [-112, 34, 1.4]], { tone: "b", w: 1.8, live: coil }) + cable([[-80, 52, 1.4], [-30, 52, 1.4]], { tone: stop ? "dark" : "b", w: 1.8, live: coil }) + cable([[36, 34, 1.4], [36, -20, 1.4]], { tone: coil ? "b" : "dark", w: 1.8, live: coil });
  // The relay: a coil that pulls a copper bar down onto two contacts.
  const relay = (lift) => {
    const out = [box(RX - 34, RY - 22, 68, 44, 0, 7, {}, 4, 0.8), screws({ x: RX - 34, y: RY - 22, w: 68, d: 44 }, 5, 7, 2)];
    out.push(post(RX, RY, 11, 7, 24, { tone: "hi", crease: "lo" }), L([10, 13, 16, 19, 22, 25, 28].map((z) => k.sideArc(RX, RY, 11, z, P)).join(""), { tone: "mid" }), `<g class="dark">${post(RX, RY, 5, 31, 2, {}, 0)}</g>`);
    for (const s of [-1, 1]) out.push(box(RX + s * 25 - 6, RY - 9, 12, 18, 7, 26, { tone: "hi", crease: "lo" }, 1.5), `<g class="copper">${post(RX + s * 25, RY, 4, 33, 2.4, { tone: "hi" }, 0.3)}</g>`);
    const z = 35.4 + lift;
    out.push(L([-1, 1].map((s) => { const pts = []; for (let q = 0; q <= 24; q++) pts.push(at([RX + s * 9 + 2.6 * Math.cos(q * 1.57), RY + 2.6 * Math.sin(q * 1.57), 33 + ((z - 33) * q) / 24])); return k.pathOf(pts); }).join(""), { tone: "mid", free: true }));
    out.push(`<g class="copper">${box(RX - 32, RY - 6, 64, 12, z, 4, { tone: "hi", crease: "lo" }, 2)}</g>`, D([-25, 25].map((q) => at([RX + q, RY, z + 4])), { size: 1, tone: "hi" }));
    return out.join("");
  };
  const wheel = (turn, on) => {
    const out = [box(WX - 36, WY - 20, 62, 40, 0, 6, {}, 4), box(WX - 20, WY - 14, 26, 28, 6, 14, {}, 3)], F = G.frameOf([WX - 7, WY - 20, 44], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
    out.push(S(G.disc(0, 24, 18, F, P), { tone: "mid" }), L([5, 10, 15, 20].map((q) => G.arcOf(F, q, 18, P)).join(""), { tone: "lo" }));
    out.push(`<g class="tyre">${S(G.disc(28, 44, 30, F, P, { bevel: 0.6 }), { tone: "mid" })}${L(G.ribsOf(F, 28.6, 43.4, 30, 20, P, { phase: turn, least: 0.1 }), { tone: "mid" })}</g>`, L(Array.from({ length: 10 }, (_, j) => { const b = turn + (j / 10) * TAU; return k.segment(G.pointOf(F, 44, 19, b), G.pointOf(F, 44, 29.4, b), P); }).join("") + G.circleOf(F, 44, 19, P), { tone: "mid" }));
    out.push(`<g class="${on ? "hub" : "dark"}">${S(G.disc(44, 47, 12, F, P), { tone: "hi", lit: on })}</g>`, D(G.dotsOf(F, 47, 8, 6, P, { phase: turn, all: true }), { size: 1.1, tone: "hi" }));
    return out.join("");
  };
  const estop = (down, reset) => {
    const x = -112, y = 52, out = [box(x - 32, y - 18, 64, 38, 0, 24, { tone: "hi", crease: "lo" }, 5, 0.8), screws({ x: x - 32, y: y - 18, w: 64, d: 38 }, 5, 24, 1.8)];
    out.push(`<g class="yellow">${post(x - 8, y + 1, 15, 24, 4, { tone: "hi", crease: "lo" }, 0.6)}</g>`, `<g class="red">${post(x - 8, y + 1, 7, 28, 7 - 4 * down, { crease: "none" })}${post(x - 8, y + 1, 13, 33 - 4 * down, 7, { tone: "hi", crease: "lo" }, 1.6)}</g>`);
    out.push(post(x + 20, y + 1, 6.5, 24, 2, {}, 0.3), `<g class="bluebtn">${post(x + 20, y + 1, 4.6, 26, 3 - 2 * reset, { tone: "hi", crease: "lo" }, 0.4)}</g>`);
    return out.join("");
  };
  const plc = (ok) => {
    const x = -30, y = 34, w = 96, d = 40, h = 44, out = [`<g class="teal">${box(x, y, w, d, 0, h, { tone: "hi", crease: "lo" }, 4, 0.8)}</g>`], f = y + d;
    out.push(`<path class="blade" d="${face(x + 8, x + 58, 14, 34, f)}"/>`, L([18, 23, 28].map((z) => k.segment([x + 13, f, z], [x + (z === 23 ? 46 : 38), f, z], P)).join(""), { tone: "mid", free: true }));
    out.push([0, 1, 2, 3].map((q) => lamp(x + 67 + q * 7, f, 30, q < 3 || ok, 2.4)).join(""), lamp(x + 77, f, 17, ok, 4.4));
    for (let q = 0; q < 8; q++) out.push(box(x + 8 + q * 10.4, y + 5, 7, 9, h, 3, {}, 1, 0.2), D([at([x + 11.5 + q * 10.4, y + 9.5, h + 3])], { size: 1, tone: "hi" }));
    out.push(L(k.planOutline({ x: x + 8, y: y + 19, w: w - 16, d: 14, r: 2 }, h, P), { tone: "lo" }));
    return out.join("");
  };
  return { K, back, powerLines, controlLines, relay, wheel, estop, plc, TAU, W, H };
};
export const card = {
  title: "Why the E-stop works even if the software doesn't",
  hint: "Select the drawing, or press Enter, to press the button, release it, then reset.",
  caption: "The relay's coil only pulls the copper bar down while current flows through both the E-stop button and the PLC's output. Pressing the button breaks that circuit by hand, so the bar springs up and every motor loses power. The one wheel here stands in for all the wheels and arms. Letting go isn't enough. Someone has to press reset.",
  label: "A battery, a fuse, a relay and a wheel joined by a thick clay-colored cable. A thin dark circuit runs through an emergency stop button and a teal controller to the relay's coil.",
};
export const build = (m) => { const g = m.K.g; return m.back() + g("power", m.powerLines(true)) + g("control", m.controlLines(false, true, true)) + g("relay", m.relay(0)) + g("wheel", m.wheel(0, true)) + g("estop", m.estop(0, 0)) + g("plc", m.plc(true)); };
export const live = (m, io) => {
  let state = 0, lift = 0, rate = 0, down = 0, reset = 0, turn = 0, speed = 1, since = 0, mark = 0, was = -1;
  const next = () => { state = (state + 1) % 3; if (state === 0) reset = 1; since = 0; };
  io.press(next); io.tour((t) => { if (t < mark) mark = 0; if (t - mark > [5, 2.6, 2.4][state]) { mark = t; next(); } });
  io.frame((dt) => {
    since += dt; const on = state === 0;
    for (let q = 0; q < 4; q++) { rate += (((on ? 0 : 13) - lift) * 700 - rate * (io.calm.matches ? 53 : 24)) * (dt / 4); lift += rate * (dt / 4); if (lift < 0) { lift = 0; rate = 0; } }
    down += ((state === 1 ? 1 : 0) - down) * (1 - Math.exp(-dt / 0.05)); reset = Math.max(0, reset - dt * 2.5);
    speed += ((on ? 1 : 0) - speed) * (1 - Math.exp(-dt / (on ? 0.5 : 0.14))); turn += speed * 3.2 * dt;
    if (was !== state) { was = state; io.set("power", m.powerLines(on)); io.set("control", m.controlLines(state === 1, on, on)); io.set("plc", m.plc(on)); }
    io.set("relay", m.relay(lift)); io.set("wheel", m.wheel(turn, on)); io.set("estop", m.estop(down, reset));
    io.say(on ? "motor power on" : "motor power off", ["relay closed", "button pressed, relay open", "button released, waiting for reset"][state]);
  });
};
