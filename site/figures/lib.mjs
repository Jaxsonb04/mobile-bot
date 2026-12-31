// Shared pieces for every figure. This function also runs in the browser, so it can only use its arguments.
export const lib = (k, G) => ({ width, height, points, pad = 26, azimuth = 45, elevation = 30, headroom = 0 }) => {
  const P = k.fitProjection(points, width, height, { pad, azimuth, elevation, headroom });
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const D = (points, style) => k.dotsSvg(points, style);
  const at = (p) => k.iso(p, P);
  const up = (x, y, z = 0) => G.frameOf([x, y, z], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const box = (x, y, w, d, z, h, style = {}, r = 2, bevel = 0.6) => S(k.slabOf({ x, y, w, d, r }, z, h, P, 4, bevel), { tone: "mid", ...style });
  const post = (x, y, r, z, h, style = {}, bevel = 0) => S(k.cylinder(x, y, r, z, h, P, Math.max(18, Math.min(72, Math.round(r * 2.6))), bevel), { tone: "mid", ...style });
  const screws = (plan, inset, z, r = 2) => {
    const c = k.corners(plan, inset);
    return L(c.map(([x, y]) => k.ring(x, y, r, z, P, 14)).join(""), { tone: "lo" }) + D(c.map(([x, y]) => at([x, y, z])), { size: 0.5 });
  };
  // A heavy base plate on feet, top at z = 0, with a groove, screws and a ruler along the near long edge.
  const plinth = (plan, { h = 12, ruler = true } = {}) => {
    const out = [`<path class="iso-halo" d="${k.haloOf(plan, -h - 6, h, P)}"/>`];
    for (const [x, y] of [...k.corners(plan, 20)].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P)))
      out.push(post(x, y, 8, -h - 6, 2, { tone: "lo" }), post(x, y, 6, -h - 4, 4));
    out.push(S(k.slabOf(plan, -h, h, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(plan, -h + 3, P, 8), { tone: "faint" }) }));
    out.push(L(k.planOutline(k.insetPlan(plan, 5), 0, P), { tone: "lo" }), screws(plan, 12, 0, 2.4));
    if (ruler) {
      const strip = { x: plan.x + 26, y: plan.y + plan.d - 15, w: plan.w - 52, d: 6.4, r: 1 };
      out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
      const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.7, 0.6, [2, 3.6], P);
      out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    }
    return out.join("");
  };
  // A cable lying on the floor plane at height z, through points, with rounded look.
  const cable = (points, { tone = "mid", w = 2.4, live = false } = {}) => {
    const d = k.pathOf(points.map(at));
    return `<path class="cable" d="${d}" style="stroke-width:${w + 1.4}px"/><path class="cable-core" data-tone="${tone}" d="${d}" style="stroke-width:${w}px"/>${live ? `<path class="cable-flow" d="${d}"/>` : ""}`;
  };
  const bolts = (x, y, r, n, z, phase = 0, size = 0.55, tone = "mid") => D(Array.from({ length: n }, (_, i) => at([x + r * Math.cos(phase + (i / n) * 6.28319), y + r * Math.sin(phase + (i / n) * 6.28319), z])), { size, tone });
  const g = (part, body = "", extra = "") => `<g data-part="${part}"${extra}>${body}</g>`;
  // The point on the plane at height z under a spot in the picture (0 to 1 across and down).
  const [ox, oy] = k.iso([0, 0, 0], P), [ax, ay] = k.axisVector(P, [1, 0, 0]), [bx, by] = k.axisVector(P, [0, 1, 0]), rise1 = k.axisVector(P, [0, 0, 1])[1];
  const floorAt = (fx, fy, z = 0) => {
    const x = fx * width - ox, y = fy * height - oy - rise1 * z, det = ax * by - ay * bx;
    return [(x * by - y * bx) / det, (ax * y - ay * x) / det];
  };
  return { floorAt, P, S, L, D, at, up, box, post, screws, plinth, cable, bolts, g, width, height };
};
