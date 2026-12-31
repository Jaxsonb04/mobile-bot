// Built from site/figures. Drawing kit: Anatomy, MIT License, Copyright (c) 2026 Ryan.
const k = (() => {const AZIMUTH = 45;
const ELEVATION = 30;
const SHADES = 4;
const RADIANS = Math.PI / 180;
const UNIT = Math.sqrt(1.6);
function cameraOf({ scale, azimuth = AZIMUTH, elevation = ELEVATION }) {
    const a = azimuth * RADIANS;
    const e = elevation * RADIANS;
    return { sinA: Math.sin(a), cosA: Math.cos(a), sinE: Math.sin(e), cosE: Math.cos(e), k: scale * UNIT };
}
function iso([x, y, z], projection) {
    const { origin } = projection;
    const { sinA, cosA, sinE, cosE, k } = cameraOf(projection);
    return [origin[0] + (x * sinA - y * cosA) * k, origin[1] + ((x * cosA + y * sinA) * sinE - z * cosE) * k];
}
function towardViewer(projection) {
    const { sinA, cosA } = cameraOf(projection);
    return [cosA, sinA];
}
function depthOf([x, y, z], projection) {
    const { sinA, cosA, sinE, cosE } = cameraOf(projection);
    return (x * cosA + y * sinA) * cosE + z * sinE;
}
const tenth = (value) => {
    const text = (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
    return text === "-0" ? "0" : text;
};
function pathOf(points, closed = false) {
    if (!points.length)
        return "";
    return points.map(([x, y], at) => `${at ? "L" : "M"}${tenth(x)} ${tenth(y)}`).join("") + (closed ? "Z" : "");
}
const joinPaths = (paths) => paths.filter(Boolean).join("");
function roundedPlan({ x, y, w, d, r }, steps = 8) {
    const radius = Math.max(0, Math.min(r, w / 2, d / 2));
    const corners = [
        [x + w - radius, y + radius, -90],
        [x + w - radius, y + d - radius, 0],
        [x + radius, y + d - radius, 90],
        [x + radius, y + radius, 180],
    ];
    const out = [];
    for (const [cx, cy, start] of corners) {
        const count = radius > 0 ? steps : 0;
        for (let step = 0; step <= count; step++) {
            const angle = (start + (count ? (90 * step) / count : 45)) * RADIANS;
            out.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
        }
    }
    return out;
}
function signedArea(points) {
    let area = 0;
    for (let index = 0; index < points.length; index++) {
        const [ax, ay] = points[index];
        const [bx, by] = points[(index + 1) % points.length];
        area += ax * by - bx * ay;
    }
    return area / 2;
}
const oriented = (points) => (signedArea(points) < 0 ? [...points].reverse() : points);
function convexHull(points) {
    const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (sorted.length < 3)
        return sorted;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [];
    for (const point of sorted) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0)
            lower.pop();
        lower.push(point);
    }
    const upper = [];
    for (let index = sorted.length - 1; index >= 0; index--) {
        const point = sorted[index];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0)
            upper.pop();
        upper.push(point);
    }
    return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
function runsOf(flags, want) {
    const count = flags.length;
    const runs = [];
    const start = flags.findIndex((flag, index) => flag !== flags[(index + count - 1) % count]);
    if (start < 0)
        return flags[0] === want ? [Array.from({ length: count + 1 }, (_, index) => index % count)] : [];
    let run = null;
    for (let step = 0; step < count; step++) {
        const index = (start + step) % count;
        if (flags[index] === want) {
            if (!run)
                run = [index];
            run.push((index + 1) % count);
        }
        else if (run) {
            runs.push(run);
            run = null;
        }
    }
    if (run)
        runs.push(run);
    return runs;
}
function extrude(ring, z, height, projection, options = {}) {
    const convex = options.convex ?? true;
    const count = ring.length;
    const counter = signedArea(ring) > 0;
    const [vx, vy] = towardViewer(projection);
    const { sinA, cosA } = cameraOf(projection);
    const normals = ring.map(([ax, ay], index) => {
        const [bx, by] = ring[(index + 1) % count];
        const dx = bx - ax;
        const dy = by - ay;
        const length = Math.hypot(dx, dy) || 1;
        return (counter ? [dy / length, -dx / length] : [-dy / length, dx / length]);
    });
    const facing = normals.map(([nx, ny]) => nx * vx + ny * vy > 1e-9);
    const top = ring.map(([x, y]) => iso([x, y, z + height], projection));
    const bottom = ring.map(([x, y]) => iso([x, y, z], projection));
    const outline = [];
    const crease = [];
    for (const run of runsOf(facing, false))
        outline.push(pathOf(run.map((index) => top[index])));
    for (const run of runsOf(facing, true)) {
        crease.push(pathOf(run.map((index) => top[index])));
        if (height > 0)
            outline.push(pathOf(run.map((index) => bottom[index])));
    }
    if (height > 0) {
        for (let index = 0; index < count; index++) {
            if (facing[(index + count - 1) % count] !== facing[index])
                outline.push(pathOf([top[index], bottom[index]]));
        }
    }
    let fill;
    if (convex) {
        fill = pathOf(convexHull([...top, ...bottom]), true);
    }
    else {
        const parts = [pathOf(oriented(top), true), pathOf(oriented(bottom), true)];
        for (let index = 0; index < count; index++) {
            if (!facing[index])
                continue;
            const next = (index + 1) % count;
            parts.push(pathOf(oriented([top[index], top[next], bottom[next], bottom[index]]), true));
        }
        fill = parts.join("");
    }
    const buckets = Array.from({ length: SHADES }, () => []);
    if (height > 0) {
        const [lx, ly] = [-sinA, cosA];
        for (let index = 0; index < count; index++) {
            if (!facing[index])
                continue;
            const [nx, ny] = normals[index];
            const lit = (nx * lx + ny * ly + 1) / 2;
            const shade = Math.min(SHADES - 1, Math.max(0, Math.floor(lit * SHADES)));
            const next = (index + 1) % count;
            buckets[shade].push(pathOf(oriented([top[index], top[next], bottom[next], bottom[index]]), true));
        }
    }
    let bevel;
    if (options.bevel && options.bevel > 0) {
        const by = options.bevel;
        const inset = ring.map(([x, y], index) => {
            const [ax, ay] = normals[(index + count - 1) % count];
            const [bx, by2] = normals[index];
            const mx = ax + bx;
            const my = ay + by2;
            const length = Math.hypot(mx, my) || 1;
            return [x - (mx / length) * by, y - (my / length) * by];
        });
        const insetTop = inset.map(([x, y]) => iso([x, y, z + height], projection));
        bevel = runsOf(facing, true)
            .map((run) => pathOf([top[run[0]], ...run.slice(1, -1).map((index) => insetTop[index]), top[run[run.length - 1]]]))
            .join("");
    }
    return {
        fill,
        outline: outline.join(""),
        crease: crease.join(""),
        top: pathOf(oriented(top), true),
        shades: buckets.map((paths) => paths.join("")),
        bevel,
    };
}
const ringOf = (plan, steps = 8) => roundedPlan(plan, steps);
function slabOf(plan, z, height, projection, steps = 8, bevel = 0) {
    return extrude(ringOf(plan, steps), z, height, projection, { convex: true, bevel });
}
function circleRing(cx, cy, radius, steps = 40) {
    return Array.from({ length: steps }, (_, step) => {
        const angle = (step / steps) * Math.PI * 2;
        return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
    });
}
function cylinder(cx, cy, radius, z, height, projection, steps = 32, bevel = 0) {
    return extrude(circleRing(cx, cy, radius, steps), z, height, projection, { convex: true, bevel });
}
const insetPlan = ({ x, y, w, d, r }, by) => ({ x: x + by, y: y + by, w: w - by * 2, d: d - by * 2, r: Math.max(0, r - by) });
function onTop(points, z, projection, closed = false) {
    return pathOf(points.map(([x, y]) => iso([x, y, z], projection)), closed);
}
const planOutline = (plan, z, projection, steps = 8) => onTop(ringOf(plan, steps), z, projection, true);
const lineOnTop = (from, to, z, projection) => onTop([from, to], z, projection);
const segment = (from, to, projection) => pathOf([iso(from, projection), iso(to, projection)]);
const rise = (at, from, to, projection) => segment([at[0], at[1], from], [at[0], at[1], to], projection);
const ring = (cx, cy, radius, z, projection, steps = 40) => onTop(circleRing(cx, cy, radius, steps), z, projection, true);
const pointsAt = (points, projection) => points.map((point) => iso(point, projection));
function dotGrid(x, y, columns, rows, gap, z, projection) {
    const dots = [];
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++)
            dots.push(iso([x + column * gap, y + row * gap, z], projection));
    }
    return dots;
}
function corners({ x, y, w, d }, inset = 0) {
    return [
        [x + inset, y + inset],
        [x + w - inset, y + inset],
        [x + inset, y + d - inset],
        [x + w - inset, y + d - inset],
    ];
}
function boxCorners({ x, y, w, d }, z0, z1) {
    const out = [];
    for (const px of [x, x + w])
        for (const py of [y, y + d])
            for (const z of [z0, z1])
                out.push([px, py, z]);
    return out;
}
function knurl(cx, cy, radius, z0, z1, count, projection, inset = 0.4) {
    const [vx, vy] = towardViewer(projection);
    const lines = [];
    for (let index = 0; index < count; index++) {
        const angle = (index / count) * Math.PI * 2;
        const nx = Math.cos(angle);
        const ny = Math.sin(angle);
        if (nx * vx + ny * vy < 0.15)
            continue;
        lines.push(segment([cx + radius * nx, cy + radius * ny, z0 + inset], [cx + radius * nx, cy + radius * ny, z1 - inset], projection));
    }
    return lines.join("");
}
function sideArc(cx, cy, radius, z, projection, steps = 24) {
    const [vx, vy] = towardViewer(projection);
    const facing = Math.atan2(vy, vx);
    const points = [];
    for (let step = 0; step <= steps; step++) {
        const angle = facing - Math.PI / 2 + (step / steps) * Math.PI;
        points.push(iso([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), z], projection));
    }
    return pathOf(points);
}
function ringSeam(ring, z, projection) {
    const count = ring.length;
    const counter = signedArea(ring) > 0;
    const [vx, vy] = towardViewer(projection);
    const facing = ring.map(([ax, ay], index) => {
        const [bx, by] = ring[(index + 1) % count];
        const dx = bx - ax;
        const dy = by - ay;
        const [nx, ny] = counter ? [dy, -dx] : [-dy, dx];
        return nx * vx + ny * vy > 1e-9;
    });
    return runsOf(facing, true).map((run) => pathOf(run.map((index) => iso([ring[index][0], ring[index][1], z], projection)))).join("");
}
const sideSeam = (plan, z, projection, steps = 8) => ringSeam(ringOf(plan, steps), z, projection);
function sideRing(center, radius, axis, projection, steps = 20) {
    const [px, py, pz] = center;
    const points = [];
    for (let step = 0; step < steps; step++) {
        const angle = (step / steps) * Math.PI * 2;
        const u = radius * Math.cos(angle);
        const v = radius * Math.sin(angle);
        points.push(iso(axis === "x" ? [px, py + u, pz + v] : [px + u, py, pz + v], projection));
    }
    return pathOf(points, true);
}
function coil(from, to, center, radius, turns, axis, projection, perTurn = 16) {
    const count = Math.max(1, Math.round(turns * perTurn));
    const back = [];
    const front = [];
    let run = [];
    let near = null;
    for (let index = 0; index <= count; index++) {
        const share = index / count;
        const angle = share * turns * Math.PI * 2;
        const u = radius * Math.cos(angle);
        const v = radius * Math.sin(angle);
        const along = from + (to - from) * share;
        const point = axis === "x" ? [along, center[0] + u, center[1] + v] : [center[0] + u, along, center[1] + v];
        const normal = axis === "x" ? [0, Math.cos(angle), Math.sin(angle)] : [Math.cos(angle), 0, Math.sin(angle)];
        const facing = depthOf(normal, projection) > 0;
        const flat = iso(point, projection);
        if (near === null)
            near = facing;
        if (facing !== near) {
            run.push(flat);
            (near ? front : back).push(pathOf(run));
            run = [flat];
            near = facing;
            continue;
        }
        run.push(flat);
    }
    if (run.length > 1)
        (near ? front : back).push(pathOf(run));
    return { back: back.join(""), front: front.join("") };
}
function topTicks(from, to, step, every, edge, z, lengths, projection, axis = "x") {
    const minor = [];
    const major = [];
    const first = Math.ceil(from / step) * step;
    for (let at = first, index = Math.round(first / step); at <= to + 1e-9; at += step, index++) {
        const big = index % every === 0;
        const length = big ? lengths[1] : lengths[0];
        const a = axis === "x" ? [at, edge] : [edge, at];
        const b = axis === "x" ? [at, edge + length] : [edge + length, at];
        (big ? major : minor).push(lineOnTop(a, b, z, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
function sideTicks(from, to, step, every, face, top, lengths, projection, axis = "x") {
    const minor = [];
    const major = [];
    const first = Math.ceil(from / step) * step;
    for (let at = first, index = Math.round(first / step); at <= to + 1e-9; at += step, index++) {
        const big = index % every === 0;
        const length = big ? lengths[1] : lengths[0];
        const a = axis === "x" ? [at, face, top] : [face, at, top];
        const b = axis === "x" ? [at, face, top - length] : [face, at, top - length];
        (big ? major : minor).push(segment(a, b, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
function radialTicks(cx, cy, radius, count, every, z, lengths, projection, from = 0, span = Math.PI * 2) {
    const minor = [];
    const major = [];
    const closed = Math.abs(span - Math.PI * 2) < 1e-9;
    const steps = closed ? count : count + 1;
    for (let index = 0; index < steps; index++) {
        const angle = from + (index / count) * span;
        const big = index % every === 0;
        const inner = radius - (big ? lengths[1] : lengths[0]);
        const sx = Math.sin(angle);
        const sy = -Math.cos(angle);
        (big ? major : minor).push(lineOnTop([cx + sx * inner, cy + sy * inner], [cx + sx * radius, cy + sy * radius], z, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
const haloOf = (plan, z, height, projection) => slabOf(plan, z, height, projection).fill;
function axisVector(projection, [dx, dy, dz]) {
    const origin = iso([0, 0, 0], projection);
    const moved = iso([dx, dy, dz], projection);
    return [moved[0] - origin[0], moved[1] - origin[1]];
}
const fine = (value) => Math.round(value * 100) / 100;
function translateAlong(projection, by) {
    const [x, y] = axisVector(projection, by);
    return `translate(${fine(x)} ${fine(y)})`;
}
const thousandth = (value) => Math.round(value * 1000) / 1000;
function axesAt(at, z, projection) {
    const origin = iso([at[0], at[1], z], projection);
    const along = (point) => {
        const [px, py] = iso(point, projection);
        return [px - origin[0], py - origin[1]];
    };
    return { origin, x: along([at[0] + 1, at[1], z]), y: along([at[0], at[1] + 1, z]), z: along([at[0], at[1], z + 1]) };
}
const matrixOf = (u, v, origin) => `matrix(${thousandth(u[0])} ${thousandth(u[1])} ${thousandth(v[0])} ${thousandth(v[1])} ${thousandth(origin[0])} ${thousandth(origin[1])})`;
function holdStill(element, [dx, dy]) {
    const text = dx || dy ? `translate(${-dx} ${-dy})` : "";
    element.querySelectorAll("[data-hold]").forEach((node) => (text ? node.setAttribute("transform", text) : node.removeAttribute("transform")));
}
function topMatrix(at, z, projection, along = "x") {
    const { origin, x, y } = axesAt(at, z, projection);
    return along === "x" ? matrixOf(x, y, origin) : matrixOf([-y[0], -y[1]], x, origin);
}
function sideMatrix(at, z, projection, face) {
    const { origin, x, y, z: up } = axesAt(at, z, projection);
    const down = [-up[0], -up[1]];
    return face === "left" ? matrixOf(x, down, origin) : matrixOf([-y[0], -y[1]], down, origin);
}
function screenRise(height, projection) {
    const { cosE, k } = cameraOf(projection);
    return height * cosE * k;
}
function fitProjection(points, width, height, { pad = 24, headroom = 0, azimuth = AZIMUTH, elevation = ELEVATION } = {}) {
    const unit = { origin: [0, 0], scale: 1, azimuth, elevation };
    const flat = points.map((point) => iso(point, unit));
    const xs = flat.map(([x]) => x);
    const ys = flat.map(([, y]) => y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const up = Math.min(...ys);
    const down = Math.max(...ys);
    const scale = Math.min((width - pad * 2) / (right - left), (height - pad * 2 - headroom) / (down - up));
    return {
        origin: [width / 2 - ((left + right) / 2) * scale, headroom + (height - headroom) / 2 - ((up + down) / 2) * scale],
        scale,
        azimuth,
        elevation,
    };
}
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attrs = (pairs) => Object.entries(pairs)
    .filter(([, value]) => value !== undefined && value !== false)
    .map(([key, value]) => ` ${key}="${escape(String(value))}"`)
    .join("");
function solidSvg(paths, { tone = "hi", crease = "faint", halo = false, lit = false, flat = false, className, inner = "" } = {}) {
    const parts = [];
    if (halo)
        parts.push(`<path class="iso-halo" d="${paths.fill}"/>`);
    parts.push(`<path class="iso-fill" d="${paths.fill}"/>`);
    if (!flat) {
        paths.shades.forEach((d, shade) => {
            if (d)
                parts.push(`<path class="iso-shade" data-shade="${shade}" d="${d}"/>`);
        });
        parts.push(`<path class="iso-top" d="${paths.top}"/>`);
    }
    if (crease !== "none" && paths.crease)
        parts.push(`<path class="iso-line iso-crease" data-tone="${crease}" d="${paths.crease}"/>`);
    if (crease !== "none" && paths.bevel)
        parts.push(`<path class="iso-line iso-bevel" data-tone="${crease}" d="${paths.bevel}"/>`);
    if (inner)
        parts.push(inner);
    parts.push(`<path class="iso-line iso-edge" data-tone="${tone}" d="${paths.outline}"/>`);
    return `<g${attrs({ class: className ? `iso-solid ${className}` : "iso-solid", "data-lit": lit ? "" : undefined, "data-seamless": paths.seamless ? "" : undefined })}>${parts.join("")}</g>`;
}
function lineSvg(d, { tone = "lo", dotted = false, dashed = false, flow = false, className, free } = {}) {
    if (!d)
        return "";
    return `<path${attrs({
        class: className ? `iso-line ${className}` : "iso-line",
        "data-tone": tone,
        "data-free": free === true ? "" : free || undefined,
        "data-dotted": dotted ? "" : undefined,
        "data-dashed": dashed ? "" : undefined,
        "data-flow": flow ? "" : undefined,
        d,
    })}/>`;
}
function dotsSvg(points, { size = 0.5, tone = "mid", pulse = false } = {}) {
    const dots = points
        .map(([x, y, alpha], index) => `<circle cx="${tenth(x)}" cy="${tenth(y)}" r="${size}"${alpha !== undefined && alpha < 1 ? ` fill-opacity="${Math.max(0, alpha).toFixed(2)}"` : ""}${pulse ? ` data-pulse="" style="--pulse-at:${(index * 137) % 1600}ms"` : ""}/>`)
        .join("");
    return `<g class="iso-dots" data-tone="${tone}">${dots}</g>`;
}
function fadedSvg(list, style = {}) {
    const groups = new Map();
    for (const entry of list) {
        const [d, alpha] = Array.isArray(entry) ? entry : [entry.d, entry.alpha];
        if (!d || !(alpha > 0.02))
            continue;
        const level = Math.min(1, Math.round(alpha * 20) / 20);
        groups.set(level, (groups.get(level) ?? "") + d);
    }
    return [...groups].map(([alpha, d]) => (alpha >= 1 ? lineSvg(d, style) : `<g opacity="${alpha.toFixed(2)}">${lineSvg(d, style)}</g>`)).join("");
}
function fadeLineSvg(points, { fade = [0, 0], tone = "lo", className, stops = 6 } = {}) {
    if (points.length < 2)
        return "";
    const ease = (t) => t * t * (3 - 2 * t);
    const hashOf = (text) => {
        let hash = 2166136261;
        for (let index = 0; index < text.length; index++)
            hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
        return (hash >>> 0).toString(36);
    };
    const lengths = [0];
    for (let index = 1; index < points.length; index++)
        lengths.push(lengths[index - 1] + Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]));
    const at = (length) => {
        let index = 1;
        while (index < points.length - 1 && lengths[index] < length)
            index++;
        const span = lengths[index] - lengths[index - 1] || 1;
        const t = Math.max(0, Math.min(1, (length - lengths[index - 1]) / span));
        return [points[index - 1][0] + (points[index][0] - points[index - 1][0]) * t, points[index - 1][1] + (points[index][1] - points[index - 1][1]) * t];
    };
    const pieceOf = (from, to) => [at(from), ...points.filter((_, index) => lengths[index] > from + 1e-6 && lengths[index] < to - 1e-6), at(to)];
    const total = lengths[lengths.length - 1];
    if (total < 1e-6)
        return "";
    let [start, end] = Array.isArray(fade) ? fade : [fade, fade];
    if (start + end > total) {
        const share = total / (start + end);
        start *= share;
        end *= share;
    }
    const paint = `var(--anatomy-${tone})`;
    const ramp = (piece, rising) => {
        const d = pathOf(piece);
        const [x1, y1] = piece[0];
        const [x2, y2] = piece[piece.length - 1];
        const id = `iso-fade-${hashOf(`${d}|${tone}|${rising}`)}`;
        const marks = Array.from({ length: stops + 1 }, (_, index) => {
            const t = index / stops;
            const alpha = ease(rising ? t : 1 - t);
            return `<stop offset="${t.toFixed(3)}" stop-opacity="${alpha.toFixed(3)}" style="stop-color:${paint}"/>`;
        }).join("");
        const gradient = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${tenth(x1)}" y1="${tenth(y1)}" x2="${tenth(x2)}" y2="${tenth(y2)}">${marks}</linearGradient>`;
        return `<defs>${gradient}</defs><path${attrs({ class: className ? `iso-line ${className}` : "iso-line", "data-tone": tone, "data-free": rising ? "start" : "end", d, style: `stroke:url(#${id})` })}/>`;
    };
    const parts = [];
    if (start > 0.05)
        parts.push(ramp(pieceOf(0, start), true));
    if (total - end - start > 0.05)
        parts.push(lineSvg(pathOf(pieceOf(start, total - end)), { tone, className }));
    if (end > 0.05)
        parts.push(ramp(pieceOf(total - end, total), false));
    return `<g class="iso-fade">${parts.join("")}</g>`;
}
function wireSvg(from, to, { via = [], tone = "lo", dotted = false, dashed = false, flow = false, ends = "both", size = 1.2 } = {}) {
    const d = pathOf([from, ...via, to]);
    const end = ([x, y]) => `<circle class="iso-wire-end" cx="${tenth(x)}" cy="${tenth(y)}" r="${size}"/>`;
    return `<g class="iso-wire" data-tone="${tone}">${lineSvg(d, { tone, dotted, dashed, flow })}${ends === "both" || ends === "from" ? end(from) : ""}${ends === "both" || ends === "to" ? end(to) : ""}</g>`;
}
function faceTextSvg(transform, text, { size = 3, tone = "mid", anchor = "start" } = {}) {
    return `<text class="iso-face-text" data-tone="${tone}" transform="${transform}" font-size="${size}" text-anchor="${anchor}">${escape(text)}</text>`;
}
function groupSvg(children, extra = {}) {
    return `<g${attrs(extra)}>${Array.isArray(children) ? children.join("") : children}</g>`;
}
function figureSvg({ width, height, label, body, standalone = false, className }) {
    const style = standalone ? `<style>${ISO_CSS}</style>` : "";
    return `<svg${attrs({
        xmlns: "http://www.w3.org/2000/svg",
        class: `iso-svg${standalone ? " iso" : ""}${className ? ` ${className}` : ""}`,
        "data-theme": standalone || undefined,
        viewBox: `0 0 ${width} ${height}`,
        role: "img",
        "aria-label": label,
    })}>${style}${Array.isArray(body) ? body.join("") : body}</svg>`;
}
function swatchSvg(mark) {
    if (mark === "raised" || mark === "flat" || mark === "lit") {
        const body = mark === "flat" ? "M2 6.5 8 3.5 14 6.5 8 9.5Z" : "M2 4.5 8 1.5 14 4.5 14 6 8 9 2 6Z";
        const crease = mark === "flat" ? "" : `<path class="iso-swatch-crease" d="M2 4.5 8 7.5 14 4.5"/>`;
        return `<svg class="iso-swatch" data-mark="${mark}" viewBox="0 0 16 10" aria-hidden="true"><path d="${body}"/>${crease}</svg>`;
    }
    return `<svg class="iso-swatch" data-mark="${mark}" viewBox="0 0 16 10" aria-hidden="true"><path d="M1.5 5h13"/></svg>`;
}
function plateHtml({ fig, title, hint, readout = "", keys = [], caption, body }) {
    const corner = (name, text, extra = "") => `<span class="iso-plate-corner" data-corner="${name}"${extra}>${escape(text)}</span>`;
    const legend = keys.length || caption
        ? `<figcaption class="iso-legend">${keys.length ? `<span class="iso-keys">${keys.map((key) => `<span class="iso-key">${swatchSvg(key.mark)}${escape(key.label)}</span>`).join("")}</span>` : ""}${caption ? `<span class="iso-caption">${escape(caption)}</span>` : ""}</figcaption>`
        : "";
    return `<figure class="iso-figure"><div class="iso-plate"><div class="iso-plate-corners" aria-hidden="true">${corner("fig", fig)}${title ? corner("title", title) : ""}${hint ? corner("hint", hint) : ""}${corner("readout", readout, " data-readout")}</div>${body}</div>${legend}</figure>`;
}
function pageHtml({ title, theme = "dark", body, script = "", width = 650 }) {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title><style>${ISO_CSS}${PAGE_CSS.replace("__WIDTH__", String(width))}</style></head><body class="iso" data-theme="${theme}"><main class="iso-page">${body}</main>${script ? `<script type="module">${script.replace(/<\/(script)/gi, "<\\/$1")}</script>` : ""}</body></html>`;
}
const PAGE_CSS = `
*{box-sizing:border-box}
html{color-scheme:dark}
body[data-theme="light"]{color-scheme:light}
body{margin:0;background:var(--anatomy-page);color:var(--anatomy-text);font:14px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.iso-page{width:min(__WIDTH__px,100% - 32px);margin:64px auto 96px}
`;


return { AZIMUTH, ELEVATION, SHADES, cameraOf, iso, towardViewer, depthOf, pathOf, joinPaths, roundedPlan, extrude, ringOf, slabOf, circleRing, cylinder, insetPlan, onTop, planOutline, lineOnTop, segment, rise, ring, pointsAt, dotGrid, corners, boxCorners, knurl, sideArc, ringSeam, sideSeam, sideRing, coil, topTicks, sideTicks, radialTicks, haloOf, axisVector, translateAlong, holdStill, topMatrix, sideMatrix, screenRise, fitProjection, solidSvg, lineSvg, dotsSvg, fadedSvg, fadeLineSvg, wireSvg, faceTextSvg, groupSvg, figureSvg, plateHtml, pageHtml }; })();
const G = (({ cameraOf, iso, pathOf }) => {

const TAU = Math.PI * 2;
const LIGHT_UP = 1.2;
const BANDS = [0, 0.2, 0.42, 0.62];

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const unit3 = (a) => {
  const length = len3(a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function viewOf(P) {
  const { sinA, cosA, sinE, cosE } = cameraOf(P);
  return [cosA * cosE, sinA * cosE, sinE];
}

function lightOf(P) {
  const { sinA, cosA } = cameraOf(P);
  return unit3([-sinA, cosA, LIGHT_UP]);
}

const scaleOf = (P) => cameraOf(P).k;

function bandOf(score) {
  let tone = 0;
  while (tone < BANDS.length && score >= BANDS[tone]) tone++;
  return tone;
}

const toneOf = (normal, P) => bandOf(dot3(unit3(normal), lightOf(P)));

function frameAlong(o, a) {
  const axis = unit3(a);
  const helper = Math.abs(axis[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const u = unit3(cross3(helper, axis));
  const v = cross3(axis, u);
  return { o, a: axis, u, v };
}

const frameOf = (o, a, u, v) => ({ o, a, u, v });

function pointOf(F, s, r, angle) {
  const c = Math.cos(angle);
  const n = Math.sin(angle);
  return [
    F.o[0] + F.a[0] * s + r * (c * F.u[0] + n * F.v[0]),
    F.o[1] + F.a[1] * s + r * (c * F.u[1] + n * F.v[1]),
    F.o[2] + F.a[2] * s + r * (c * F.u[2] + n * F.v[2]),
  ];
}

const radialOf = (F, angle) => {
  const c = Math.cos(angle);
  const n = Math.sin(angle);
  return [c * F.u[0] + n * F.v[0], c * F.u[1] + n * F.v[1], c * F.u[2] + n * F.v[2]];
};

const tangentOf = (F, angle) => {
  const c = Math.cos(angle);
  const n = Math.sin(angle);
  return [-n * F.u[0] + c * F.v[0], -n * F.u[1] + c * F.v[1], -n * F.u[2] + c * F.v[2]];
};

const angleToward = (F, direction) => Math.atan2(dot3(direction, F.v), dot3(direction, F.u));

function hullTagged(points) {
  const sorted = [...points].sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  if (sorted.length < 3) return sorted;
  const cross = (o, a, b) => (a.p[0] - o.p[0]) * (b.p[1] - o.p[1]) - (a.p[1] - o.p[1]) * (b.p[0] - o.p[0]);
  const lower = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 1e-9) lower.pop();
    lower.push(point);
  }
  const upper = [];
  for (let index = sorted.length - 1; index >= 0; index--) {
    const point = sorted[index];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 1e-9) upper.pop();
    upper.push(point);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const hullOf = (points) => hullTagged(points.map((p) => ({ p }))).map(({ p }) => p);

function runsOf(flags) {
  const count = flags.length;
  const start = flags.findIndex((flag, index) => flag !== flags[(index + count - 1) % count]);
  if (start < 0) return flags[0] ? [Array.from({ length: count + 1 }, (_, index) => index % count)] : [];
  const runs = [];
  let run = null;
  for (let step = 0; step < count; step++) {
    const index = (start + step) % count;
    if (flags[index]) {
      if (!run) run = [index];
      run.push((index + 1) % count);
    } else if (run) {
      runs.push(run);
      run = null;
    }
  }
  if (run) runs.push(run);
  return runs;
}

function groupsOf(keys) {
  const count = keys.length;
  const out = [];
  const start = keys.findIndex((key, index) => key !== keys[(index + count - 1) % count]);
  if (start < 0) {
    if (keys[0] !== null) out.push({ key: keys[0], run: Array.from({ length: count + 1 }, (_, index) => index % count) });
    return out;
  }
  let current = null;
  for (let step = 0; step < count; step++) {
    const index = (start + step) % count;
    const key = keys[index];
    if (current && current.key === key) {
      current.run.push((index + 1) % count);
      continue;
    }
    if (current && current.key !== null) out.push(current);
    current = { key, run: [index, (index + 1) % count] };
  }
  if (current && current.key !== null) out.push(current);
  return out;
}

const stepsFor = (radius, least = 16, most = 112, scale = 0) => Math.max(least, Math.min(most, scale ? Math.ceil((TAU * radius * scale) / 3) : Math.round((radius * 1.3) / 4) * 4));

function chains(edges) {
  const out = [];
  let current = null;
  for (const [a, b, keep] of edges) {
    if (!keep) {
      if (current) out.push(current);
      current = null;
      continue;
    }
    if (!current) current = [a];
    current.push(b);
  }
  if (current) out.push(current);
  if (out.length > 1 && edges[0][2] && edges[edges.length - 1][2]) {
    const last = out.pop();
    out[0] = [...last, ...out[0].slice(1)];
  }
  return out;
}

function labelledArcs(nr, na, view, light, gr = nr, ga = na) {
  const cuts = [];
  if (Math.abs(gr) > 1e-9) {
    const visibleCut = -(ga * view.a) / (gr * view.flat);
    if (visibleCut > -1 && visibleCut < 1) {
      const d = Math.acos(visibleCut);
      cuts.push(view.phi - d, view.phi + d);
    }
  }
  if (Math.abs(nr) > 1e-9) {
    for (const threshold of BANDS) {
      const c = (threshold - na * light.a) / (nr * light.flat);
      if (c > -1 && c < 1) {
        const d = Math.acos(c);
        cuts.push(light.phi - d, light.phi + d);
      }
    }
  }
  const wrap = (angle) => ((angle % TAU) + TAU) % TAU;
  const sorted = [...new Set(cuts.map((angle) => Math.round(wrap(angle) * 1e9) / 1e9))].sort((a, b) => a - b);
  const label = (angle) => {
    const facing = gr * view.flat * Math.cos(angle - view.phi) + ga * view.a;
    if (facing <= 1e-9) return -1;
    return bandOf(nr * light.flat * Math.cos(angle - light.phi) + na * light.a);
  };
  if (!sorted.length) {
    const tone = label(0);
    return tone < 0 ? [] : [{ tone, from: 0, to: TAU, full: true }];
  }
  const arcs = sorted.map((from, index) => {
    const to = index + 1 < sorted.length ? sorted[index + 1] : sorted[0] + TAU;
    return { tone: label((from + to) / 2), from, to };
  });
  const merged = [];
  for (const arc of arcs) {
    const last = merged[merged.length - 1];
    if (last && last.tone === arc.tone && Math.abs(last.to - arc.from) < 1e-9) last.to = arc.to;
    else merged.push({ ...arc });
  }
  if (merged.length > 1 && merged[0].tone === merged[merged.length - 1].tone && Math.abs(merged[merged.length - 1].to - TAU - merged[0].from) < 1e-9) {
    const last = merged.pop();
    merged[0].from = last.from - TAU;
  }
  return merged.filter((arc) => arc.tone >= 0);
}

function hermiteSlopes(run) {
  const n = run.length - 1;
  const h = Array.from({ length: n }, (_, j) => run[j + 1][0] - run[j][0]);
  const delta = h.map((value, j) => (run[j + 1][1] - run[j][1]) / value);
  const d = new Array(n + 1).fill(0);
  const end = (h0, h1, d0, d1) => {
    let value = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    if (Math.sign(value) !== Math.sign(d0)) value = 0;
    else if (Math.sign(d0) !== Math.sign(d1) && Math.abs(value) > Math.abs(3 * d0)) value = 3 * d0;
    return value;
  };
  if (n === 1) d[0] = d[1] = delta[0];
  else {
    d[0] = end(h[0], h[1], delta[0], delta[1]);
    d[n] = end(h[n - 1], h[n - 2], delta[n - 1], delta[n - 2]);
  }
  for (let k = 1; k < n; k++) {
    if (delta[k - 1] * delta[k] <= 0) continue;
    const w1 = 2 * h[k] + h[k - 1];
    const w2 = h[k] + 2 * h[k - 1];
    d[k] = (w1 + w2) / (w1 / delta[k - 1] + w2 / delta[k]);
  }
  return d;
}

function curveRuns(meridian) {
  const m = meridian.length;
  const segments = new Array(m - 1).fill(null);
  let start = 0;
  while (start < m - 1) {
    let end = start + 1;
    while (end < m - 1 && meridian[end][2] && Math.abs(meridian[end + 1][0] - meridian[end][0]) > 1e-9 && Math.abs(meridian[end][0] - meridian[end - 1][0]) > 1e-9) end++;
    const run = meridian.slice(start, end + 1);
    const n = run.length - 1;
    if (n >= 2 && run.every((point, j) => j === 0 || Math.abs(point[0] - run[j - 1][0]) > 1e-9)) {
      const d = hermiteSlopes(run);
      for (let j = 0; j < n; j++) {
        const [s0, r0] = run[j];
        const [s1, r1] = run[j + 1];
        const hj = s1 - s0;
        const d0 = d[j];
        const d1 = d[j + 1];
        const radius = (s) => {
          const t = (s - s0) / hj;
          return (2 * t ** 3 - 3 * t ** 2 + 1) * r0 + (t ** 3 - 2 * t ** 2 + t) * hj * d0 + (-2 * t ** 3 + 3 * t ** 2) * r1 + (t ** 3 - t ** 2) * hj * d1;
        };
        const slope = (s) => {
          const t = (s - s0) / hj;
          return ((6 * t ** 2 - 6 * t) * r0 + (6 * t - 6 * t ** 2) * r1) / hj + (3 * t ** 2 - 4 * t + 1) * d0 + (3 * t ** 2 - 2 * t) * d1;
        };
        segments[start + j] = { radius, slope };
      }
    }
    start = end;
  }
  return segments;
}

function curved(meridian, P, segments, { error = 0.2, depth = 6 } = {}) {
  const k = scaleOf(P);
  const out = [meridian[0]];
  for (let i = 0; i < meridian.length - 1; i++) {
    const curve = segments[i];
    const [s0] = meridian[i];
    const [s1] = meridian[i + 1];
    if (curve) {
      const split = (a, b, level) => {
        const mid = (a + b) / 2;
        const chord = (curve.radius(a) + curve.radius(b)) / 2;
        if (level < depth && Math.abs(curve.radius(mid) - chord) * k > error) {
          split(a, mid, level + 1);
          out.push([mid, curve.radius(mid), 1]);
          split(mid, b, level + 1);
        }
      };
      split(s0, s1, 0);
    }
    out.push(meridian[i + 1]);
  }
  return out;
}

function smoothRows(meridian, F, P, { rows = 6, slope = null, radius = null, steps = 48, error = 0.35, depth: deepest = 8, fineness = 0.1 } = {}) {
  const V = viewOf(P);
  const L = lightOf(P);
  const view = { a: dot3(F.a, V), flat: Math.hypot(dot3(F.u, V), dot3(F.v, V)), phi: Math.atan2(dot3(F.v, V), dot3(F.u, V)) };
  const light = { a: dot3(F.a, L), flat: Math.hypot(dot3(F.u, L), dot3(F.v, L)), phi: Math.atan2(dot3(F.v, L), dot3(F.u, L)) };
  const m = meridian.length;
  const faces = [];
  for (let i = 0; i < m - 1; i++) {
    const ds = meridian[i + 1][0] - meridian[i][0];
    const dr = meridian[i + 1][1] - meridian[i][1];
    const length = Math.hypot(ds, dr) || 1;
    faces.push([ds / length, -dr / length]);
  }
  const splines = slope ? null : curveRuns(meridian);
  const vertexNormal = (k, own) => {
    if (k <= 0 || k >= m - 1 || !meridian[k][2]) return own;
    const a = faces[k - 1];
    const b = faces[k];
    const x = a[0] + b[0];
    const y = a[1] + b[1];
    const length = Math.hypot(x, y) || 1;
    return [x / length, y / length];
  };
  const normalAt = (i, u) => {
    const [s0] = meridian[i];
    const [s1] = meridian[i + 1];
    const s = s0 + (s1 - s0) * u;
    const sign = Math.sign(s1 - s0) || 1;
    const g = slope ? slope(s) : splines[i] ? splines[i].slope(s) : null;
    if (g !== null) {
      const length = Math.hypot(1, g);
      return [sign / length, (-sign * g) / length];
    }
    const a = vertexNormal(i, faces[i]);
    const b = vertexNormal(i + 1, faces[i]);
    const x = a[0] + (b[0] - a[0]) * u;
    const y = a[1] + (b[1] - a[1]) * u;
    const length = Math.hypot(x, y) || 1;
    return [x / length, y / length];
  };
  const pointAt = (i, u, angle) => {
    const [s0, r0] = meridian[i];
    const [s1, r1] = meridian[i + 1];
    const s = s0 + (s1 - s0) * u;
    return iso(pointOf(F, s, radius ? radius(s) : splines && splines[i] ? splines[i].radius(s) : r0 + (r1 - r0) * u, angle), P);
  };
  const buckets = [[], [], [], [], []];
  const fine = TAU / Math.max(24, Math.min(192, steps * 1.5));
  const arcPoints = (i, u, from, to) => {
    const count = Math.max(1, Math.ceil((to - from) / fine));
    return Array.from({ length: count + 1 }, (_, index) => pointAt(i, u, from + ((to - from) * index) / count));
  };
  const centreOf = (arc, reference) => {
    let mid = (arc.from + arc.to) / 2 - reference;
    mid = ((mid % TAU) + TAU) % TAU;
    return mid;
  };
  const levelOf = (i, u) => {
    const [nr, na] = normalAt(i, u);
    const groups = new Map();
    for (const arc of labelledArcs(nr, na, view, light, faces[i][0], faces[i][1])) {
      if (!groups.has(arc.tone)) groups.set(arc.tone, []);
      groups.get(arc.tone).push(arc);
    }
    for (const list of groups.values()) list.sort((x, y) => centreOf(x, light.phi) - centreOf(y, light.phi));
    return { i, u, groups };
  };
  const same = (x, y) => {
    if (x.groups.size !== y.groups.size) return false;
    for (const [tone, list] of x.groups) if ((y.groups.get(tone) ?? []).length !== list.length) return false;
    return true;
  };
  const align = (reference, arc) => {
    const out = { ...arc };
    const centre = (reference.from + reference.to) / 2;
    while ((out.from + out.to) / 2 - centre > Math.PI) {
      out.from -= TAU;
      out.to -= TAU;
    }
    while (centre - (out.from + out.to) / 2 > Math.PI) {
      out.from += TAU;
      out.to += TAU;
    }
    return out;
  };
  const strayOf = (i, a, mid, b) => {
    let worst = 0;
    for (const [tone, list] of mid.groups) {
      list.forEach((arc, index) => {
        const lo = align(arc, a.groups.get(tone)[index]);
        const hi = align(arc, b.groups.get(tone)[index]);
        for (const key of ["from", "to"]) {
          const p = pointAt(i, mid.u, arc[key]);
          const p0 = pointAt(i, a.u, lo[key]);
          const p1 = pointAt(i, b.u, hi[key]);
          worst = Math.max(worst, Math.hypot(p[0] - (p0[0] + p1[0]) / 2, p[1] - (p0[1] + p1[1]) / 2));
        }
      });
    }
    return worst;
  };
  const sheet = (tone, levels) => {
    levels[0].groups.get(tone).forEach((arc, index) => {
      const chain = [arc];
      for (let k = 1; k < levels.length; k++) chain.push(align(chain[k - 1], levels[k].groups.get(tone)[index]));
      const last = levels.length - 1;
      const points = [...arcPoints(levels[0].i, levels[0].u, chain[0].from, chain[0].to)];
      for (let k = 1; k < last; k++) points.push(pointAt(levels[k].i, levels[k].u, chain[k].to));
      points.push(...arcPoints(levels[last].i, levels[last].u, chain[last].from, chain[last].to).reverse());
      for (let k = last - 1; k >= 1; k--) points.push(pointAt(levels[k].i, levels[k].u, chain[k].from));
      buckets[tone].push(pathOf(oriented(points), true));
    });
  };
  const overlap = (x, y) => Math.min(x.to, y.to) - Math.max(x.from, y.from);
  const strip = (tone, a, b) => {
    const below = a.groups.get(tone) ?? [];
    const above = (b.groups.get(tone) ?? []).map((arc) => ({ arc, used: false }));
    const quad = (lo, hi) => {
      const points = [...arcPoints(a.i, a.u, lo.from, lo.to), ...arcPoints(b.i, b.u, hi.from, hi.to).reverse()];
      buckets[tone].push(pathOf(oriented(points), true));
    };
    for (const arc of below) {
      let best = null;
      let score = -Infinity;
      for (const entry of above) {
        if (entry.used) continue;
        const aligned = align(arc, entry.arc);
        const value = overlap(arc, aligned);
        if (value > score) (score = value), (best = entry);
      }
      if (best && score > -0.05) {
        best.used = true;
        quad(arc, align(arc, best.arc));
      } else {
        const centre = (arc.from + arc.to) / 2;
        quad(arc, { from: centre, to: centre });
      }
    }
    for (const entry of above) {
      if (entry.used) continue;
      const centre = (entry.arc.from + entry.arc.to) / 2;
      quad({ from: centre, to: centre }, entry.arc);
    }
  };
  const k = scaleOf(P);
  let run = [];
  const flush = () => {
    const tones = [...new Set(run.flatMap((level) => [...level.groups.keys()]))].sort((x, y) => x - y);
    for (const tone of tones) {
      const countOf = (level) => (level.groups.get(tone) ?? []).length;
      let start = 0;
      for (let at = 1; at <= run.length; at++) {
        if (at < run.length && countOf(run[at - 1]) === countOf(run[at])) continue;
        if (at - 1 > start && countOf(run[start])) sheet(tone, run.slice(start, at));
        if (at < run.length) strip(tone, run[at - 1], run[at]);
        start = at;
      }
    }
    run = [];
  };
  for (let i = 0; i < m - 1; i++) {
    const ds = meridian[i + 1][0] - meridian[i][0];
    if (Math.abs(ds) < 1e-9) {
      flush();
      continue;
    }
    const count = Math.max(1, rows);
    const reach = (Math.hypot(ds, meridian[i + 1][1] - meridian[i][1]) * k) / count;
    const limit = Math.max(1, Math.min(deepest, Math.ceil(Math.log2(Math.max(2, reach / fineness)))));
    const coarse = Array.from({ length: count + 1 }, (_, index) => levelOf(i, index / count));
    run.push(coarse[0]);
    const refine = (a, b, depth) => {
      const mid = levelOf(i, (a.u + b.u) / 2);
      const split = depth < limit && (!same(a, b) || !same(a, mid) || (depth < 6 && strayOf(i, a, mid, b) > error));
      if (!split) {
        run.push(b);
        return;
      }
      refine(a, mid, depth + 1);
      refine(mid, b, depth + 1);
    };
    for (let index = 1; index <= count; index++) refine(coarse[index - 1], coarse[index], 0);
  }
  flush();
  return buckets;
}

function sideOf(meridian) {
  const m = meridian.length;
  let first = 0;
  let last = m - 1;
  if (meridian[0][1] <= 1e-9) first = 1;
  if (meridian[m - 1][1] <= 1e-9) last = m - 2;
  const side = meridian.slice(first, last + 1);
  for (let index = 1; index < side.length; index++) if (side[index][0] - side[index - 1][0] <= 1e-9) return null;
  return side.length >= 3 ? side : null;
}

function surfaceOf(side, F, P, rims, { samples = 96, slope = null } = {}) {
  const V = viewOf(P);
  const aV = dot3(F.a, V);
  const facing = Math.atan2(dot3(F.v, V), dot3(F.u, V));
  const [left, right] = silhouettePoints(side, F, P, { samples, slope });
  if (left.length <= samples || right.length <= samples) return null;
  const s0 = side[0][0];
  const s1 = side[side.length - 1][0];
  const angleOf = (point) => angleToward(F, sub3(point, add3(F.o, mul3(F.a, dot3(sub3(point, F.o), F.a)))));
  const wrap = (angle) => ((angle % TAU) + TAU) % TAU;
  const arc = (s, r, from, to, through) => {
    let sweep = wrap(to - from);
    if (wrap(through - from) > sweep) sweep -= TAU;
    const count = Math.max(4, Math.ceil(Math.abs(sweep) / (TAU / 96)), Math.ceil((Math.abs(sweep) * r * scaleOf(P)) / 1.5));
    return Array.from({ length: count + 1 }, (_, index) => iso(pointOf(F, s, r, from + (sweep * index) / count), P));
  };
  const r0 = side[0][1];
  const r1 = side[side.length - 1][1];
  const bottom = -aV > 0 ? facing + Math.PI : facing;
  const top = aV > 0 ? facing + Math.PI : facing;
  const L = left.map((point) => iso(point, P));
  const R = right.map((point) => iso(point, P));
  const topArc = arc(s1, r1, angleOf(left[left.length - 1]), angleOf(right[right.length - 1]), top);
  const bottomArc = arc(s0, r0, angleOf(right[0]), angleOf(left[0]), bottom);
  const keepFirst = rims === "all" || rims === "first" || rims === "ends";
  const keepLast = rims === "all" || rims === "last" || rims === "ends";
  const fill = pathOf([...L, ...topArc, ...[...R].reverse(), ...bottomArc], true);
  const outline = [pathOf(L), pathOf(R), keepLast ? pathOf(topArc) : "", keepFirst ? pathOf(bottomArc) : ""].join("");
  const hull = hullOf([...arc(s0, r0, 0, TAU - 1e-6, Math.PI), ...arc(s1, r1, 0, TAU - 1e-6, Math.PI), ...L, ...R]);
  let gap = 0;
  for (const p of [...L, ...R]) {
    let best = Infinity;
    for (let index = 0; index < hull.length; index++) {
      const a = hull[index];
      const b = hull[(index + 1) % hull.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t));
    }
    gap = Math.max(gap, best);
  }
  return { fill, outline, gap };
}

const softOf = (meridian) => meridian.some((point) => Boolean(point[2]));

function lathe(meridian, F, P, { steps = stepsFor(Math.max(...meridian.map(([, r]) => r)), 32, 160, scaleOf(P)), fill = "auto", hole = null, bevel = 0, rims = "all", smooth: asked = "auto", waist = 0.5 } = {}) {
  const smooth = asked === "auto" ? softOf(meridian) : asked;
  const V = viewOf(P);
  const L = lightOf(P);
  const aV = dot3(F.a, V);
  const uV = dot3(F.u, V);
  const vV = dot3(F.v, V);
  const aL = dot3(F.a, L);
  const uL = dot3(F.u, L);
  const vL = dot3(F.v, L);
  const n = steps;
  const m = meridian.length;
  const rings = meridian.map(([s, r]) => Array.from({ length: n }, (_, j) => iso(pointOf(F, s, r, (j / n) * TAU), P)));
  const midC = [];
  const midS = [];
  for (let j = 0; j < n; j++) {
    const t = ((j + 0.5) / n) * TAU;
    midC.push(Math.cos(t));
    midS.push(Math.sin(t));
  }
  const seen = [];
  const tones = [];
  for (let i = 0; i < m - 1; i++) {
    const ds = meridian[i + 1][0] - meridian[i][0];
    const dr = meridian[i + 1][1] - meridian[i][1];
    const length = Math.hypot(ds, dr);
    const row = [];
    const toneRow = [];
    for (let j = 0; j < n; j++) {
      if (length < 1e-9) {
        row.push(false);
        toneRow.push(0);
        continue;
      }
      const facing = ds * (midC[j] * uV + midS[j] * vV) - dr * aV;
      const lit = (ds * (midC[j] * uL + midS[j] * vL) - dr * aL) / length;
      row.push(facing > 1e-6 * length);
      toneRow.push(bandOf(lit));
    }
    seen.push(row);
    tones.push(toneRow);
  }
  const buckets = [[], [], [], [], []];
  const all = [];
  const smoothed = smooth ? smoothRows(meridian, F, P, { steps, ...(smooth === true ? {} : smooth) }) : null;
  if (smoothed) smoothed.forEach((list, tone) => list.forEach((d) => (buckets[tone].push(d), all.push(d))));
  for (let i = 0; i < m - 1; i++) {
    if (smoothed && Math.abs(meridian[i + 1][0] - meridian[i][0]) > 1e-9) continue;
    const keys = seen[i].map((visible, j) => (visible ? tones[i][j] : null));
    for (const { key, run } of groupsOf(keys)) {
      const a = run.map((j) => rings[i][j]);
      const b = run.map((j) => rings[i + 1][j]).reverse();
      const d = pathOf(oriented([...a, ...b]), true);
      buckets[key].push(d);
      all.push(d);
    }
  }
  const phi = Math.atan2(vV, uV);
  const flatV = Math.hypot(uV, vV);
  const rangeOf = (i) => {
    const ds = meridian[i + 1][0] - meridian[i][0];
    const dr = meridian[i + 1][1] - meridian[i][1];
    if (Math.hypot(ds, dr) < 1e-9) return null;
    if (Math.abs(ds) < 1e-9 || flatV < 1e-9) return -dr * aV > 1e-9 ? [-1, 1] : null;
    const c = (dr * aV) / (ds * flatV);
    return ds > 0 ? [Math.max(-1, c), 1] : [-1, Math.min(1, c)];
  };
  const arcsOf = (ranges) => {
    if (ranges.some((range) => !range)) return [];
    const lo = Math.max(...ranges.map(([x]) => x));
    const hi = Math.min(...ranges.map(([, x]) => x));
    if (lo >= hi - 1e-9) return [];
    const near = Math.acos(Math.min(1, hi));
    const far = Math.acos(Math.max(-1, lo));
    if (hi >= 1 && lo <= -1) return [[phi, phi + TAU]];
    if (hi >= 1) return [[phi - far, phi + far]];
    if (lo <= -1) return [[phi + near, phi + TAU - near]];
    return [[phi + near, phi + far], [phi - far, phi - near]];
  };
  const along = (s, r, [from, to]) => {
    const count = Math.max(2, Math.ceil(((to - from) * Math.max(r, 1e-6) * scaleOf(P)) / 1.5));
    return Array.from({ length: count + 1 }, (_, j) => iso(pointOf(F, s, r, from + ((to - from) * j) / count), P));
  };
  const creases = [];
  for (let i = 1; i < m - 1; i++) {
    if (meridian[i][2] || meridian[i][1] <= 1e-9) continue;
    for (const arc of arcsOf([rangeOf(i - 1), rangeOf(i)])) creases.push(pathOf(along(meridian[i][0], meridian[i][1], arc)));
  }
  let bevelPath = "";
  if (bevel > 0 && m > 2) {
    const ends = [];
    if (meridian[0][1] <= 1e-9) ends.push([0, 1, 1]);
    if (meridian[m - 1][1] <= 1e-9) ends.push([m - 2, m - 2, m - 3]);
    for (const [cap, rim, side] of ends) {
      const [s, r] = meridian[rim];
      for (const arc of arcsOf([rangeOf(cap), rangeOf(side)])) {
        const inset = along(s, Math.max(0, r - bevel), arc);
        const edge = along(s, r, arc);
        bevelPath += pathOf([edge[0], ...inset.slice(1, -1), edge[edge.length - 1]]);
      }
    }
  }
  const { fill: fillPath, outline } = outlineOf(meridian, F, P, { steps: n, fill, hole, rims, smooth, waist, all });
  return {
    fill: fillPath,
    outline,
    crease: creases.join(""),
    top: buckets[4].join(""),
    shades: buckets.slice(0, 4).map((list) => list.join("")),
    bevel: bevelPath || undefined,
    seamless: Boolean(smoothed),
  };
}

function shapeOf(meridian, P, smooth) {
  if (smooth && smooth.radius) {
    const segments = meridian.slice(0, -1).map(([s0], index) => (Math.abs(meridian[index + 1][0] - s0) > 1e-9 ? { radius: smooth.radius, slope: smooth.slope } : null));
    return curved(meridian, P, segments);
  }
  const curves = smooth && !smooth.slope ? curveRuns(meridian) : null;
  return curves && curves.some(Boolean) ? curved(meridian, P, curves) : meridian;
}

function outlineOf(meridian, F, P, { steps = stepsFor(Math.max(...meridian.map(([, r]) => r)), 32, 160, scaleOf(P)), fill = "auto", hole = null, rims = "all", smooth: asked = "auto", waist = 0.5, all = null } = {}) {
  const smooth = asked === "auto" ? softOf(meridian) : asked;
  const n = steps;
  let fillPath;
  let outline;
  const shape = shapeOf(meridian, P, smooth);
  const side = fill === "auto" || fill === "surface" ? sideOf(shape) : null;
  const surface = side && !hole ? surfaceOf(side, F, P, rims, { slope: smooth && smooth.slope ? smooth.slope : null }) : null;
  if (surface && (fill === "surface" || surface.gap > waist)) {
    fillPath = surface.fill;
    outline = surface.outline;
  } else if (fill === "hull" || fill === "auto" || fill === "surface") {
    const most = Math.max(...shape.map(([, r]) => r));
    const around = Math.min(320, Math.max(n, Math.ceil((TAU * most * scaleOf(P)) / 1.5)));
    const tagged = [];
    shape.forEach(([s, r], index) => {
      for (let j = 0; j < around; j++) tagged.push({ p: iso(pointOf(F, s, r, (j / around) * TAU), P), ring: index });
    });
    const hull = hullTagged(tagged);
    const holePath = hole ? pathOf(Array.from({ length: around }, (_, j) => iso(pointOf(F, hole[0], hole[1], (j / around) * TAU), P)), true) : "";
    fillPath = pathOf(hull.map(({ p }) => p), true) + holePath;
    if (rims === "all") {
      outline = pathOf(hull.map(({ p }) => p), true) + holePath;
    } else {
      const keepFirst = rims === "first" || rims === "ends";
      const keepLast = rims === "last" || rims === "ends";
      const edges = hull.map((a, index) => {
        const b = hull[(index + 1) % hull.length];
        const same = a.ring === b.ring;
        const keep = !same || (a.ring !== 0 && a.ring !== shape.length - 1) || (keepFirst && a.ring === 0) || (keepLast && a.ring === shape.length - 1);
        return [a.p, b.p, keep];
      });
      outline = chains(edges).map((points) => pathOf(points)).join("") + holePath;
    }
  } else {
    fillPath = all ? all.join("") : (({ shades, top }) => [...shades, top].join(""))(lathe(meridian, F, P, { steps: n, fill: "auto", hole, rims, smooth, waist }));
    outline = "";
  }
  return { fill: fillPath, outline };
}

const signedArea = (points) => points.reduce((sum, [x, y], index) => {
  const [nx, ny] = points[(index + 1) % points.length];
  return sum + x * ny - nx * y;
}, 0);

const oriented = (points) => (signedArea(points) < 0 ? [...points].reverse() : points);

const saddleStart = (R, a, angle) => Math.sqrt(Math.max(0, R * R - a * a * Math.cos(angle) ** 2));

function saddleOf(F, a, start, s1, P, { steps = stepsFor(a, 24) } = {}) {
  const V = viewOf(P);
  const L = lightOf(P);
  const n = steps;
  const angle = (j) => (j / n) * TAU;
  const from = typeof start === "function" ? start : (t) => saddleStart(start, a, t);
  const low = Array.from({ length: n }, (_, j) => iso(pointOf(F, from(angle(j)), a, angle(j)), P));
  const high = Array.from({ length: n }, (_, j) => iso(pointOf(F, s1, a, angle(j)), P));
  const seen = [];
  const tones = [];
  for (let j = 0; j < n; j++) {
    const normal = radialOf(F, angle(j + 0.5));
    seen.push(dot3(normal, V) > 1e-6);
    tones.push(bandOf(dot3(normal, L)));
  }
  const buckets = [[], [], [], [], []];
  const fills = [];
  const keys = seen.map((visible, j) => (visible ? tones[j] : null));
  for (const { key, run } of groupsOf(keys)) {
    const d = pathOf(oriented([...run.map((j) => low[j]), ...run.map((j) => high[j]).reverse()]), true);
    buckets[key].push(d);
    fills.push(d);
  }
  const capSeen = dot3(F.a, V) > 1e-6;
  if (capSeen) {
    const d = pathOf(oriented(high), true);
    buckets[bandOf(dot3(F.a, L))].push(d);
    fills.push(d);
  }
  const front = runsOf(seen);
  const back = runsOf(seen.map((visible) => !visible));
  const edges = [];
  for (const run of front) {
    edges.push(pathOf(run.map((j) => low[j])));
    edges.push(pathOf([low[run[0]], high[run[0]]]), pathOf([low[run[run.length - 1]], high[run[run.length - 1]]]));
  }
  for (const run of capSeen ? back : front) edges.push(pathOf(run.map((j) => high[j])));
  return {
    fill: fills.join(""),
    outline: edges.join(""),
    crease: capSeen ? front.map((run) => pathOf(run.map((j) => high[j]))).join("") : "",
    top: buckets[4].join(""),
    shades: buckets.slice(0, 4).map((list) => list.join("")),
    seamless: true,
  };
}

function prismOf(F, polygon, s0, s1, P) {
  const V = viewOf(P);
  const L = lightOf(P);
  const ring = oriented(polygon.map(([x, y]) => [x, y]));
  const n = ring.length;
  const at = (s, [x, y]) => [F.o[0] + F.a[0] * s + F.u[0] * x + F.v[0] * y, F.o[1] + F.a[1] * s + F.u[1] * x + F.v[1] * y, F.o[2] + F.a[2] * s + F.u[2] * x + F.v[2] * y];
  const low = ring.map((point) => iso(at(s0, point), P));
  const high = ring.map((point) => iso(at(s1, point), P));
  const buckets = [[], [], [], [], []];
  const seen = [];
  for (let j = 0; j < n; j++) {
    const [x0, y0] = ring[j];
    const [x1, y1] = ring[(j + 1) % n];
    const normal = unit3(add3(mul3(F.u, y1 - y0), mul3(F.v, -(x1 - x0))));
    const visible = dot3(normal, V) > 1e-6;
    seen.push(visible);
    if (visible) buckets[bandOf(dot3(normal, L))].push(pathOf([low[j], low[(j + 1) % n], high[(j + 1) % n], high[j]], true));
  }
  const ends = [[s0, low, mul3(F.a, -1)], [s1, high, F.a]];
  const capSeen = ends.map(([, , normal]) => dot3(normal, V) > 1e-6);
  ends.forEach(([, points, normal], index) => capSeen[index] && buckets[bandOf(dot3(normal, L))].push(pathOf(points, true)));
  const hull = hullOf([...low, ...high]);
  const creases = [];
  for (let j = 0; j < n; j++) {
    const prev = (j - 1 + n) % n;
    const a = [ring[j][0] - ring[prev][0], ring[j][1] - ring[prev][1]];
    const b = [ring[(j + 1) % n][0] - ring[j][0], ring[(j + 1) % n][1] - ring[j][1]];
    const sharp = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]) || 1) < Math.cos(0.35);
    if (sharp && seen[j] && seen[prev]) creases.push(pathOf([low[j], high[j]]));
    ends.forEach(([, points], index) => capSeen[index] && seen[j] && creases.push(pathOf([points[j], points[(j + 1) % n]])));
  }
  return { fill: pathOf(hull, true), outline: pathOf(hull, true), crease: creases.join(""), top: buckets[4].join(""), shades: buckets.slice(0, 4).map((list) => list.join("")) };
}

function stadium(r0, r1, offset, steps = 32) {
  const circle = (cx, r) => Array.from({ length: steps }, (_, index) => [cx + r * Math.cos((index / steps) * TAU), r * Math.sin((index / steps) * TAU)]);
  return hullOf([...circle(0, r0), ...circle(offset, r1)]);
}

function sphereOf(centre, r, P, { steps = 48 } = {}) {
  const V = viewOf(P);
  const L = lightOf(P);
  const F = frameAlong(centre, V);
  const flat = (p) => iso(p, P);
  const rim = Array.from({ length: steps }, (_, index) => pointOf(F, 0, r, (index / steps) * TAU));
  const outline = pathOf(rim.map(flat), true);
  const capOf = (threshold) => {
    const points = rim.filter((p) => dot3(sub3(p, centre), L) / r >= threshold).map(flat);
    const c = dot3(L, V);
    const LF = frameAlong(add3(centre, mul3(L, r * threshold)), L);
    const radius = r * Math.sqrt(Math.max(0, 1 - threshold * threshold));
    for (let index = 0; index < steps; index++) {
      const p = pointOf(LF, 0, radius, (index / steps) * TAU);
      if (dot3(sub3(p, centre), V) >= -1e-9) points.push(flat(p));
    }
    if (c > threshold) points.push(flat(add3(centre, mul3(V, r))));
    return points.length > 2 ? pathOf(hullOf(points), true) : "";
  };
  const shades = [outline, capOf(BANDS[1]), capOf(BANDS[2]), capOf(BANDS[3])];
  return { fill: outline, outline, crease: "", top: "", shades, seamless: true };
}

const disc = (s0, s1, r, F, P, options = {}) =>
  lathe(
    [
      [s0, 0],
      [s0, r],
      [s1, r],
      [s1, 0],
    ],
    F,
    P,
    { steps: stepsFor(r, 32, 160, scaleOf(P)), ...options },
  );

const ringBand = (s0, s1, rIn, rOut, F, P, options = {}) =>
  lathe(
    [
      [s0, rIn],
      [s0, rOut],
      [s1, rOut],
      [s1, rIn],
    ],
    F,
    P,
    { steps: stepsFor(rOut, 32, 160, scaleOf(P)), hole: null, ...options },
  );

function solidOf(profile, F, P, options = {}) {
  const first = profile[0];
  const last = profile[profile.length - 1];
  const meridian = [[first[0], 0], ...profile, [last[0], 0]];
  const most = Math.max(...profile.map(([, r]) => r));
  return lathe(meridian, F, P, { steps: stepsFor(most, 32, 160, scaleOf(P)), ...options });
}

function bandOfProfile(profile, F, P, options = {}) {
  const most = Math.max(...profile.map(([, r]) => r));
  return lathe(profile, F, P, { steps: stepsFor(most, 32, 160, scaleOf(P)), ...options });
}

function silhouettePoints(profile, F, P, { samples = 72, slope: given = null, radius = null } = {}) {
  const V = viewOf(P);
  const aV = dot3(F.a, V);
  const uV = dot3(F.u, V);
  const vV = dot3(F.v, V);
  const facing = Math.atan2(vV, uV);
  const flat = Math.hypot(uV, vV) || 1e-9;
  const s0 = profile[0][0];
  const s1 = profile[profile.length - 1][0];
  const radiusAt = radius ?? ((s) => {
    let index = 1;
    while (index < profile.length - 1 && profile[index][0] < s) index++;
    const [sa, ra] = profile[index - 1];
    const [sb, rb] = profile[index];
    return ra + ((rb - ra) * (s - sa)) / (sb - sa || 1);
  });
  const side = (sign) => {
    const points = [];
    for (let step = 0; step <= samples; step++) {
      const s = s0 + ((s1 - s0) * step) / samples;
      const h = (s1 - s0) / samples / 2 || 0.01;
      const slope = given ? given(s) : (radiusAt(Math.min(s1, s + h)) - radiusAt(Math.max(s0, s - h))) / (Math.min(s1, s + h) - Math.max(s0, s - h) || 1);
      const c = (slope * aV) / flat;
      if (Math.abs(c) > 1) continue;
      points.push(pointOf(F, s, radiusAt(s), facing + sign * Math.acos(c)));
    }
    return points;
  };
  return [side(1), side(-1)];
}

const silhouetteOf = (profile, F, P, options = {}) =>
  silhouettePoints(profile, F, P, options)
    .map((points) => pathOf(points.map((point) => iso(point, P))))
    .join("");

function profileCurve(profile, { slope = null, radius = null } = {}) {
  for (let index = 1; index < profile.length; index++) if (profile[index][0] - profile[index - 1][0] <= 1e-9) throw new Error(`profileCurve: s must rise along the profile (point ${index} at s = ${profile[index][0]})`);
  const segments = curveRuns(profile);
  const s0 = profile[0][0];
  const s1 = profile[profile.length - 1][0];
  const find = (s) => {
    let lo = 0;
    let hi = profile.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (profile[mid][0] <= s) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const linear = (index, s) => {
    const [sa, ra] = profile[index];
    const [sb, rb] = profile[index + 1];
    return [ra + ((rb - ra) * (s - sa)) / (sb - sa), (rb - ra) / (sb - sa)];
  };
  const radiusAt = radius ?? ((s) => {
    const at = Math.max(s0, Math.min(s1, s));
    const index = find(at);
    return segments[index] ? segments[index].radius(at) : linear(index, at)[0];
  });
  const slopeAt = slope ?? ((s) => {
    const at = Math.max(s0, Math.min(s1, s));
    const index = find(at);
    return segments[index] ? segments[index].slope(at) : linear(index, at)[1];
  });
  return { s0, s1, radius: radiusAt, slope: slopeAt, analytic: Boolean(slope && radius) };
}

function bandsOf(profile, cuts, F, P, { slope = null, radius = null, steps, rows = 6, rims = "none", fill = "auto", samples = 72 } = {}) {
  const curve = profileCurve(profile, { slope, radius });
  const { s0, s1 } = curve;
  const stops = [s0, ...[...new Set(cuts)].filter((s) => s > s0 + 1e-6 && s < s1 - 1e-6).sort((a, b) => a - b), s1];
  const most = Math.max(...profile.map(([, r]) => r), ...stops.map((s) => curve.radius(s)));
  const n = steps ?? stepsFor(most, 32, 160, scaleOf(P));
  const knot = (s, soft) => (soft ? [s, curve.radius(s), 1] : [s, curve.radius(s)]);
  const meridianOf = (a, b) => [knot(a), ...profile.filter(([s]) => s > a + 1e-9 && s < b - 1e-9).map(([s, , soft]) => knot(s, soft)), knot(b)];
  const shading = { slope: curve.slope, radius: curve.radius, rows };
  const bands = stops.slice(0, -1).map((a, index) => {
    const b = stops[index + 1];
    const meridian = meridianOf(a, b);
    const paths = lathe(meridian, F, P, { steps: n, rims, fill, smooth: shading });
    const seam = index < stops.length - 2 ? arcOf(F, b, curve.radius(b), P, { slope: curve.slope(b) }) : "";
    return { s0: a, s1: b, profile: meridian, paths: { ...paths, outline: "" }, outline: paths.outline, seam };
  });
  const sidesOf = (from = s0, to = s1, { ends = false, count = samples } = {}) => {
    const span = [Math.max(s0, from), Math.min(s1, to)];
    const dense = Array.from({ length: count + 1 }, (_, index) => knot(span[0] + ((span[1] - span[0]) * index) / count, true));
    const points = silhouettePoints(dense, F, P, { samples: count, slope: curve.slope, radius: curve.radius });
    const rim = (s) => arcOf(F, s, curve.radius(s), P, { slope: curve.slope(s) });
    const rimsAt = ends === true ? span : ends === "first" ? [span[0]] : ends === "last" ? [span[1]] : [];
    return { d: points.map((list) => pathOf(list.map((point) => iso(point, P)))).join("") + rimsAt.map(rim).join(""), points };
  };
  return { bands, sidesOf, radius: curve.radius, slope: curve.slope, steps: n, s0, s1 };
}

function arcOf(F, s, r, P, { slope = 0, steps = 0, least = 0.02, inward = false, from = 0, to = TAU, trim = 0.3 } = {}) {
  const V = viewOf(P);
  const aV = dot3(F.a, V);
  const uV = dot3(F.u, V);
  const vV = dot3(F.v, V);
  const flat = Math.hypot(uV, vV);
  const phi = Math.atan2(vV, uV);
  const norm = Math.hypot(1, slope);
  const full = Math.abs(to - from - TAU) < 1e-9;
  let visible;
  if (flat < 1e-9) visible = (inward ? slope * aV / norm > least : -slope * aV / norm > least) ? [[phi, phi + TAU]] : [];
  else if (inward) {
    const c = (slope * aV - least * norm) / flat;
    visible = c <= -1 ? [] : c >= 1 ? [[phi, phi + TAU]] : [[phi + Math.acos(c), phi + TAU - Math.acos(c)]];
  } else {
    const c = (least * norm + slope * aV) / flat;
    visible = c >= 1 ? [] : c <= -1 ? [[phi, phi + TAU]] : [[phi - Math.acos(c), phi + Math.acos(c)]];
  }
  const at = (t) => iso(pointOf(F, s, r, t), P);
  const speed = (t) => {
    const a = at(t - 1e-3);
    const b = at(t + 1e-3);
    return Math.hypot(b[0] - a[0], b[1] - a[1]) / 2e-3;
  };
  const count = (span) => Math.max(2, Math.ceil(((steps || stepsFor(r, 24, 112)) * span) / TAU), Math.ceil((span * r * scaleOf(P)) / 1.5));
  const out = [];
  for (const [a, b] of visible) {
    if (b - a >= TAU - 1e-9 && full) {
      const n = count(TAU);
      out.push(pathOf(Array.from({ length: n }, (_, j) => at(from + (j / n) * TAU)), true));
      continue;
    }
    const pieces = full ? [[a, b, true, true]] : [];
    if (!full)
      for (let turn = -2; turn <= 2; turn++) {
        const lo = Math.max(a + turn * TAU, from);
        const hi = Math.min(b + turn * TAU, to);
        if (hi - lo > 1e-6) pieces.push([lo, hi, lo > from + 1e-9, hi < to - 1e-9]);
      }
    for (const [lo, hi, limb0, limb1] of pieces) {
      const span = hi - lo;
      const cut0 = limb0 && trim > 0 ? Math.min(span * 0.25, trim / (speed(lo) || 1)) : 0;
      const cut1 = limb1 && trim > 0 ? Math.min(span * 0.25, trim / (speed(hi) || 1)) : 0;
      const t0 = lo + cut0;
      const t1 = hi - cut1;
      const n = count(t1 - t0);
      out.push(pathOf(Array.from({ length: n + 1 }, (_, j) => at(t0 + ((t1 - t0) * j) / n))));
    }
  }
  return out.join("");
}

function circleOf(F, s, r, P, steps = 0) {
  const count = steps || stepsFor(r, 24, 112);
  return pathOf(
    Array.from({ length: count }, (_, j) => iso(pointOf(F, s, r, (j / count) * TAU), P)),
    true,
  );
}

function spokesOf(F, s, r0, r1, count, P, { phase = 0, sweep = 0, from = 0, to = TAU } = {}) {
  const lines = [];
  for (let index = 0; index < count; index++) {
    const t = phase + from + (index / count) * (to - from);
    lines.push(pathOf([iso(pointOf(F, s, r0, t), P), iso(pointOf(F, s, r1, t + sweep), P)]));
  }
  return lines.join("");
}

const fadeOf = (value, [lo, hi]) => {
  const t = Math.max(0, Math.min(1, (value - lo) / (hi - lo || 1e-9)));
  return t * t * (3 - 2 * t);
};

function ribsOf(F, s0, s1, r, count, P, { phase = 0, twist = 0, least = 0.12, r1 = r, fade = null, seams = false } = {}) {
  const V = viewOf(P);
  const lines = [];
  const slope = (r1 - r) / (s1 - s0 || 1);
  for (let index = 0; index < count; index++) {
    const t = phase + (index / count) * TAU;
    const radial = radialOf(F, t + twist / 2);
    const normal = unit3([radial[0] - slope * F.a[0], radial[1] - slope * F.a[1], radial[2] - slope * F.a[2]]);
    const facing = dot3(normal, V);
    const d = pathOf([iso(pointOf(F, s0, r, t), P), iso(pointOf(F, s1, r1, t + twist), P)]);
    if (fade) {
      const alpha = fadeOf(facing, fade);
      if (alpha > 0.02) lines.push({ d, alpha });
      continue;
    }
    if (facing < least) continue;
    lines.push(d);
  }
  const ends = seams ? [seams === "last" ? "" : arcOf(F, s0, r, P, { slope }), seams === "first" ? "" : arcOf(F, s1, r1, P, { slope })].filter(Boolean) : [];
  if (fade) return [...lines, ...ends.map((d) => ({ d, alpha: 1 }))];
  return [...lines, ...ends].join("");
}

function rodOut(F, from, to, r, P, { stroke = 0, ...options } = {}) {
  const pad = 0.35 / scaleOf(P);
  const ring = (s) => Array.from({ length: 48 }, (_, index) => iso(pointOf(F, s, r + pad, (index / 48) * TAU), P));
  return {
    paths: disc(from - stroke, to, r, F, P, options),
    clip: pathOf(hullOf([...ring(from), ...ring(to + stroke)]), true),
    from,
    to,
    stroke,
    reach: to + stroke,
  };
}

function dotsOf(F, s, r, count, P, { phase = 0, slope = 0, least = 0.08, all = false, fade = null } = {}) {
  const V = viewOf(P);
  const out = [];
  for (let index = 0; index < count; index++) {
    const t = phase + (index / count) * TAU;
    let alpha = 1;
    if (!all) {
      const radial = radialOf(F, t);
      const normal = unit3([radial[0] - slope * F.a[0], radial[1] - slope * F.a[1], radial[2] - slope * F.a[2]]);
      const facing = dot3(normal, V);
      if (fade) alpha = fadeOf(facing, fade);
      else if (facing < least) continue;
      if (alpha <= 0.02) continue;
    }
    const [x, y] = iso(pointOf(F, s, r, t), P);
    out.push(alpha < 1 ? [x, y, alpha] : [x, y]);
  }
  return out;
}

function facingOf(F, angle, P, slope = 0) {
  const radial = radialOf(F, angle);
  return dot3(unit3([radial[0] - slope * F.a[0], radial[1] - slope * F.a[1], radial[2] - slope * F.a[2]]), viewOf(P));
}

function fillet(points, radius, perArc = 7, { P = null, tube = 0, margin = 1.3 } = {}) {
  if (points.length < 3) return points.map((p) => [...p]);
  const V = P && tube ? viewOf(P) : null;
  const out = [[...points[0]]];
  for (let index = 1; index < points.length - 1; index++) {
    const prev = points[index - 1];
    const here = points[index];
    const next = points[index + 1];
    const into = unit3(sub3(here, prev));
    const outOf = unit3(sub3(next, here));
    const cosTurn = Math.max(-1, Math.min(1, dot3(into, outOf)));
    const turn = Math.acos(cosTurn);
    if (turn < 1e-3) {
      out.push([...here]);
      continue;
    }
    const room = Math.min(len3(sub3(here, prev)), len3(sub3(next, here))) * 0.48;
    const facing = V ? Math.abs(dot3(unit3(cross3(into, outOf)), V)) : 1;
    const bend = V ? Math.max(radius, (margin * tube) / (0.7 * Math.max(0.05, facing) ** 2)) : radius;
    const cut = Math.min(bend * Math.tan(turn / 2), room);
    const a = sub3(here, mul3(into, cut));
    const b = add3(here, mul3(outOf, cut));
    const count = Math.max(2, Math.ceil((perArc * turn) / (Math.PI / 2)));
    for (let step = 0; step <= count; step++) {
      const t = step / count;
      const p0 = lerp3(a, here, t);
      const p1 = lerp3(here, b, t);
      out.push(lerp3(p0, p1, t));
    }
  }
  out.push([...points[points.length - 1]]);
  return out;
}

function resample(points, spacing) {
  const lengths = [0];
  for (let index = 1; index < points.length; index++) lengths.push(lengths[index - 1] + len3(sub3(points[index], points[index - 1])));
  const total = lengths[lengths.length - 1];
  const count = Math.max(1, Math.round(total / spacing));
  const out = [];
  let segment = 1;
  for (let step = 0; step <= count; step++) {
    const at = (total * step) / count;
    while (segment < points.length - 1 && lengths[segment] < at) segment++;
    const a = points[segment - 1];
    const b = points[segment];
    const span = lengths[segment] - lengths[segment - 1] || 1;
    out.push(lerp3(a, b, Math.min(1, Math.max(0, (at - lengths[segment - 1]) / span))));
  }
  return out;
}

function pathLength(points) {
  let total = 0;
  for (let index = 1; index < points.length; index++) total += len3(sub3(points[index], points[index - 1]));
  return total;
}

function cut(points, from, to) {
  const out = [];
  let walked = 0;
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1];
    const b = points[index];
    const length = len3(sub3(b, a));
    const start = walked;
    const end = walked + length;
    if (end >= from && start <= to) {
      const t0 = Math.max(0, (from - start) / (length || 1));
      const t1 = Math.min(1, (to - start) / (length || 1));
      if (!out.length) out.push(lerp3(a, b, t0));
      out.push(lerp3(a, b, t1));
    }
    walked = end;
  }
  return out;
}

const pointAlong = (points, at) => {
  const piece = cut(points, at, at + 0.01);
  return piece[0] ?? points[points.length - 1];
};

function tangentAlong(points, at) {
  const total = pathLength(points);
  const a = pointAlong(points, Math.max(0, at - 0.6));
  const b = pointAlong(points, Math.min(total, at + 0.6));
  return unit3(sub3(b, a));
}

function spiral(F, s, r0, r1, a0, a1, steps = 28) {
  const out = [];
  for (let index = 0; index <= steps; index++) {
    const t = index / steps;
    out.push(pointOf(F, s, r0 + (r1 - r0) * t, a0 + (a1 - a0) * t));
  }
  return out;
}

function arcPoints(F, s, r, a0, a1, steps = 24) {
  return Array.from({ length: steps + 1 }, (_, index) => pointOf(F, s, r, a0 + ((a1 - a0) * index) / steps));
}

return { dot3, add3, sub3, mul3, len3, unit3, cross3, lerp3, viewOf, lightOf, scaleOf, bandOf, toneOf, frameAlong, frameOf, pointOf, radialOf, tangentOf, angleToward, hullOf, runsOf, stepsFor, curveRuns, softOf, lathe, outlineOf, saddleStart, saddleOf, prismOf, stadium, sphereOf, disc, ringBand, solidOf, bandOfProfile, silhouettePoints, silhouetteOf, profileCurve, bandsOf, arcOf, circleOf, spokesOf, fadeOf, ribsOf, rodOut, dotsOf, facingOf, fillet, resample, pathLength, cut, pointAlong, tangentAlong, spiral, arcPoints }; })(k);
const L = ((k, G) => ({ width, height, points, pad = 26, azimuth = 45, elevation = 30, headroom = 0 }) => {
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
})(k, G);
const figures = {
motor: { model: (k, G, lib) => {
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
}, live: (m, io) => {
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
} },
base: { model: (k, G, lib) => {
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
}, live: (m, io) => {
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
} },
touch: { model: (k, G, lib) => {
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
}, live: (m, io) => {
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
} },
arm: { model: (k, G, lib) => {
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
}, live: (m, io) => {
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
} },
scale: { model: (k, G, lib) => {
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
}, live: (m, io) => {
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
} },
learn: { model: (k, G, lib) => {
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
}, live: (m, io) => {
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
} },
power: { model: (k, G, lib) => {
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
}, live: (m, io) => {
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
} }
};
((k, G, L, figures) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  for (const root of document.querySelectorAll("[data-figure]")) {
    const f = figures[root.dataset.figure]; if (!f) continue;
    const stage = root.querySelector(".iso-stage"), svg = stage.querySelector("svg");
    let m;
    const out = root.querySelector("output"), note = root.querySelector(".fig-top span");
    const parts = Object.fromEntries([...svg.querySelectorAll("[data-part]")].map((el) => [el.dataset.part, el]));
    let onPoint, onKey, onPress, tour, step, frame = 0, last = 0, clock = 0, idle = 0, seen = false, touched = false, left = 0;
    const kick = (s = 3) => { left = s; if (!frame && seen) { last = 0; frame = requestAnimationFrame(tick); } };
    const hands = () => { touched = true; clearTimeout(idle); idle = setTimeout(() => { touched = false; clock = 0; kick(); }, 6000); kick(6); };
    const tick = (now) => {
      if (!seen) { frame = 0; return; }
      const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60; last = now; left -= dt;
      if (!touched && !calm.matches && tour) { clock += dt; tour(clock); }
      step(dt);
      frame = seen && (!calm.matches || left > 0) ? requestAnimationFrame(tick) : 0;
    };
    const previous = {};
    const io = {
      parts, svg,
      set: (name, html) => { if (previous[name] !== html) { parts[name].innerHTML = html; previous[name] = html; } },
      move: (name, by) => parts[name].setAttribute("transform", k.translateAlong(m.K.P, by)),
      say: (a, b = "") => { if (out.textContent !== a) out.textContent = a; if (note.textContent !== b) note.textContent = b; },
      steer: (point, key) => { onPoint = point; onKey = key; },
      press: (fn) => { onPress = fn; stage.style.cursor = "pointer"; },
      tour: (fn) => { tour = fn; },
      frame: (fn) => { step = fn; },
      calm,
    };

    const place = (e) => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
    stage.addEventListener("pointermove", (e) => { if (onPoint) { onPoint(...place(e)); hands(); } });
    stage.addEventListener("click", (e) => { if (onPoint) onPoint(...place(e)); if (onPress) onPress(...place(e)); hands(); });
    stage.addEventListener("keydown", (e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (dir && onKey) onKey(dir[0] || -dir[1], dir); else if ((e.key === "Enter" || e.key === " ") && onPress) onPress(); else return;
      e.preventDefault(); hands();
    });
    new IntersectionObserver((list) => {
      seen = list.at(-1).isIntersecting;
      if (!seen) return;
      if (!m) { m = f.model(k, G, L); f.live(m, io); }
      kick(.1);
    }).observe(stage);
  }
})(k, G, L, figures);
