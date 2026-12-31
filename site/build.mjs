// Builds the site into dist/, and the Markdown in docs/ from the same content.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import * as c from "./content/project.mjs";
import { features } from "./content/features.mjs";
import { systems } from "./content/systems.mjs";
import { figures, figureCss, figureJs } from "./figures/index.mjs";
import { modes } from "./modes.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const dist = join(root, "dist");
const { site, status, phases } = c;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const each = (list, fn) => list.map(fn).join("\n");
const day = (iso) => new Date(iso + "T00:00:00Z");
const fmt = (iso, opts) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(day(iso));
const long = (iso) => fmt(iso, { month: "long", day: "numeric", year: "numeric" });
const short = (iso) => fmt(iso, { month: "short", day: "numeric" });
const range = (a, b) => `${short(a)}${a.slice(0, 4) === b.slice(0, 4) ? "" : ", " + a.slice(0, 4)} to ${short(b)}, ${b.slice(0, 4)}`;
const work = (p) => { const span = Math.round((day(p.to) - day(p.from)) / 6048e5); return span > p.weeks + 1 ? `about ${p.weeks} weeks of work` : `${p.weeks} weeks`; };

const tests = phases.flatMap((p) => p.tests);
const met = tests.filter((t) => t.met).length;
const v2 = "April to October 2028";

// ---------- log entries ----------
const entries = readdirSync(join(root, "log")).filter((f) => f.endsWith(".md")).map((file) => {
  const raw = readFileSync(join(root, "log", file), "utf8");
  const [, head, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  if (!head) throw new Error(`log/${file} has no front matter`);
  const meta = Object.fromEntries(head.split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
  if (!meta.date || !meta.title || !meta.project) throw new Error(`log/${file} needs date, title and project`);
  return { ...meta, id: file.replace(/\.md$/, ""), html: marked.parse(body).replaceAll("../docs/findings.md", "findings.html").replaceAll("../docs/roadmap.md", "roadmap.html") };
}).sort((a, b) => b.date.localeCompare(a.date) || (b.order ?? 0) - (a.order ?? 0) || b.id.localeCompare(a.id)); // order: for days with several entries

// ---------- small parts ----------
const arrow = `<svg class="arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const chev = `<svg class="chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const more = (href, text) => `<p><a href="${href}" class="more">${text}${arrow}</a></p>`;
let count = 0;
const term = (word, text) => { const id = `t${++count}`; return `<span class="has"><button type="button" class="term" aria-describedby="${id}">${word}</button><span class="tip" role="tooltip" id="${id}">${text}</span></span>`; };
const swatch = (list, key) => each(list, ([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`);

// Pictures of the robot. Each has a dark twin in media/dark/ with the same name and size.
const shots = JSON.parse(readFileSync(join(here, "content", "renders.json"), "utf8"));
const render = (name, alt = "", { extra = "", cls = "", eager = false } = {}) => `<picture${cls ? ` class="${cls}"` : ""}><source srcset="media/dark/${name}.webp" media="(prefers-color-scheme: dark)"><img src="media/${name}.webp" width="${shots[name].w}" height="${shots[name].h}" alt="${esc(alt)}"${eager ? "" : ' loading="lazy"'}${extra}></picture>`;
const inSvg = (name, attrs) => `<image class="by-day" href="media/${name}.webp" ${attrs}/><image class="by-night" href="media/dark/${name}.webp" ${attrs}/>`;
const spotOf = (name, part, dx = 0, dy = 0) => {
  const at = shots[name].at[part];
  if (!at) throw new Error(`no position for "${part}" in ${name}`);
  return `left:${(at[0] * 100 + dx).toFixed(1)}%;top:${(at[1] * 100 + dy).toFixed(1)}%`;
};
const zoom = (file, w, h, alt, caption = "") => file.endsWith(".webp") ? `<figure class="photo haze">${render(file.slice(0, -5), alt)}${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>` : `<figure class="photo${h > w ? " tall" : ""}"><a href="media/${file}" data-zoom><img src="media/${file}" width="${w}" height="${h}" loading="lazy" alt="${esc(alt)}"></a>${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
const both = (file, img) => file.endsWith(".webp") ? `<picture><source srcset="media/dark/${file}" media="(prefers-color-scheme: dark)">${img}</picture>` : img;
const compare = ({ a, b, w, h, la, lb, alt, start = 50 }) => `<div class="compare" style="--at:${start}%">${both(a, `<img src="media/${a}" width="${w}" height="${h}" loading="lazy" alt="${esc(alt)}">`)}${both(b, `<img class="over" src="media/${b}" width="${w}" height="${h}" loading="lazy" alt="">`)}<b class="tag">${la}</b><b class="tag right">${lb}</b><i aria-hidden="true"></i><input type="range" min="0" max="100" value="${start}" aria-label="Compare: ${esc(la)} on the left, ${esc(lb)} on the right"></div>`;

// ---------- layout ----------
const pages = [
  ["index.html", "Home", "The project on one page"],
  ["robot.html", "Robot", "Every system, with a 3D model you can take apart"],
  ["roadmap.html", "Roadmap", "Six phases, and the tests that end each one"],
  ["findings.html", "Findings", "What I expected, what I found and what changed"],
  ["log.html", "Log", "Dated notes on the work, newest first"],
  ["arm.html", "First robot", "The arm that puts tools away on its own"],
];

const explore = (self) => {
  const extra = {
    "robot.html": render("front"),
    "arm.html": `<img src="media/2026-10-15-shoulder-assembly.jpg" width="900" height="1120" loading="lazy" alt="">`,
    "index.html": `<small>The robot and its ${features.length} planned features</small>`,
    "roadmap.html": `<small>Phase 1 is planned to start January&nbsp;4, 2027</small>`,
    "findings.html": `<small>${c.findings.length} so far, including the times I was wrong</small>`,
    "log.html": `<small>Latest: ${entries[0].title}, ${long(entries[0].date).replace(/ (\d)/, "&nbsp;$1")}</small>`,
  };
  const list = pages.filter(([f]) => f !== self && !(self === "index.html" && f === self)), pics = list.filter(([f]) => /robot|arm/.test(f)), rest = list.filter(([f]) => !/robot|arm/.test(f));
  return `<section class="wrap explore" id="more" data-spy="Explore">
  <h2>Explore the project</h2>
  <ul${pics.length < 2 ? ` class="one"` : ""}>${each(pics, ([f, name, what]) => `<li class="pic${f === "arm.html" ? " photo" : ""}"><a href="${f}">${extra[f]}<b>${name}${arrow}</b><span>${what}</span></a></li>`)}
  ${each(rest, ([f, name, what]) => `<li><a href="${f}"><b>${name}${arrow}</b><span>${what}</span>${extra[f]}</a></li>`)}</ul>
</section>`;
};

// The section button in the bar has room for about 95 px on a phone, so long names get a short form there. The list keeps the full name.
const NOW = { "Where it stands": "Status", "The first robot": "First robot", "What it will do": "The job", "Every feature": "Features", "Size and numbers": "Size", "When it runs": "Running", "Every major part": "Parts", "Bought, then mine": "Swaps", "How it stops": "Stopping", "Rolling base": "The base", "Own electronics": "Electronics", "Drive and grab": "Drive, grab", "Scale training": "Training", "Learn from runs": "Learning", "Month by month": "Months", "What could go wrong": "Risks", "Reaching the floor": "Floor reach", "Missing examples": "Examples", "From planning the robot": "Planning", "From building the arm": "The arm", "The fault log": "Faults" };

const page = (file, { title, description, body, scripts = [], styles = [] }) => {
  body += explore(file);
  if (!site.repoPublic) body = body.replace(new RegExp(`<a href="${site.repo}[^"]*">(.*?)</a>`, "gs"), "$1");
  body = body.replace(/ data-spy="([^"]+)"/g, (m, name) => (NOW[name] ? `${m} data-now="${NOW[name]}"` : m));
  const spots = [...body.matchAll(/ id="([^"]+)" data-spy="([^"]+)"/g)].map((m) => [m[1], m[2]]);
  const list = `<ol>${each(spots, ([id, name]) => `<li><a href="#${id}">${name}</a></li>`)}</ol>`;
  const at = (f) => (f === file ? ' aria-current="page"' : "");
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#faf9f7">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/MonaSans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">${styles.map((s) => `\n<link rel="stylesheet" href="${s}">`).join("")}
<script>document.documentElement.classList.add("js")</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar">
  <a class="brand" href="index.html">Jaxson Bie</a>
  <nav class="pages" aria-label="Pages">${each(pages, ([f, name, what], i) => f === "index.html" ? `<a href="${f}"${at(f)}>${name}</a>` : `<span class="has"><a href="${f}"${at(f)} aria-describedby="n${i}">${name}</a><span class="tip" role="tooltip" id="n${i}">${what}</span></span>`)}</nav>
  <button type="button" class="here" data-pop="toc" aria-expanded="false" aria-controls="toc"><span class="vh">On this page. Now at: </span><svg class="ring" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="8" pathLength="100"/></svg><span id="now">${spots[0][1]}</span>${chev}</button>
  <button type="button" class="burger" data-pop="menu" aria-expanded="false" aria-controls="menu">Menu</button>
</header>
<nav id="toc" class="pop" aria-label="On this page"><p>On this page</p>${list}</nav>
<nav id="menu" class="pop" aria-label="All pages"><ul>${each(pages, ([f, name, what]) => `<li><a href="${f}"${at(f)}><b>${name}</b><span>${what}</span></a></li>`)}</ul></nav>
<main id="main">
${body.replace("<!--contents-->", `<nav class="side-toc" aria-label="Contents">${list}</nav>`)}
</main>
<footer class="panel deep foot">
  <div><p class="name">Jaxson Bie</p><p><a href="${site.github}">GitHub profile</a>${site.repoPublic ? `<a href="${site.repo}">This project's code</a>` : ""}<a href="${site.armRepo}">The robot arm's code</a></p></div>
  <div>
    <p>I do the building, wiring and testing by hand. I use Claude Code, an AI coding assistant, to research parts, draw the 3D design, check plans, and help write software and these pages.</p>
    <p>Arm design by <a href="https://github.com/TheRobotStudio/SO-ARM100">TheRobotStudio</a>. π0.5 by <a href="https://github.com/Physical-Intelligence/openpi">Physical Intelligence</a>. Robot software from <a href="https://github.com/huggingface/lerobot">Hugging Face LeRobot</a>. Drawings made with the <a href="https://github.com/wheresryan22/anatomy">Anatomy</a> kit.</p>
    <p>Status as of ${long(site.asOf)}.</p>
  </div>
</footer>
<script src="app.js" defer></script>${scripts.map((s) => `\n<script src="${s}"${s === "figures.js" ? ' type="module"' : " defer"}></script>`).join("")}
</body>
</html>
`;
  writeFileSync(join(dist, file), html
    .replace(/>[^<]*E-stop[^<]*/g, (t) => t.replaceAll("E-stop", "E\u2060-\u2060stop")) // keep E-stop on one line
    .replace(/>[^<]*\d (?:mm|cm|kg|V|Ah|g|m|ms|Hz|Mbps)\b[^<]*/g, (t) => t.replace(/(\d) (mm|cm|kg|V|Ah|g|m|ms|Hz|Mbps)\b/g, "$1\u00a0$2")));
};

// ---------- the robot with its features ----------
const groups = [...new Set(features.map((f) => f.group))];
const planned = (f) => `Planned, ${f.phase ? `phase ${f.phase}` : `version 2, ${v2}`}${f.place === "inside" ? ". Inside the body" : f.place === "software" ? ". Software" : ""}`;
const still = "A render of the design. The base isn't built yet.";
const explorer = () => `<div class="bot spots">
    <div class="groups" role="radiogroup" aria-label="Planned features by group">${each(groups, (g, i) => `<label><input type="radio" name="group" value="${i}"${i ? "" : " checked"}><span>${g}</span></label>`)}</div>
    <figure>
    <div class="shot lit">
      ${each([1, 2, 3], (n) => render(`stage-${n}`, "", { cls: `st st${n}`, eager: true }))}
      ${render("hero", "Render of the robot: a white six-sided body on three omni wheels, two jointed arms at the front, and a camera head on a thin neck", { cls: "whole", eager: true, extra: ' fetchpriority="high"' })}
      <div class="dots" aria-hidden="true">${features.map((f, i) => f.dots.map((d) => `<i class="dot${f.place === "inside" ? " in" : ""}" data-g="${groups.indexOf(f.group)}" data-f="f${i}" style="${spotOf("hero", ...d)}"${f.group === groups[0] ? "" : " hidden"}></i>`).join("")).join("")}</div>
    </div>
    <figcaption>${still}</figcaption>
    </figure>
    <div class="feats">
      <p class="hint"><b>All planned.</b> <span class="mouse">Point at a name or a dot.</span><span class="touch">Tap a name or a dot.</span></p>
      ${each(groups, (g, gi) => `<ul class="rows" data-g="${gi}" aria-label="${g}, planned"${gi ? " hidden" : ""}>${features.map((f, i) => f.group !== g ? "" : `<li><button type="button" data-f="f${i}" aria-describedby="f${i}"><span>${f.name}</span><small>${f.phase ? `Phase ${f.phase}` : "Version 2"}</small></button><div class="card" role="tooltip" id="f${i}"><b>${f.name}</b>${f.text}<small>${planned(f)}</small></div></li>`).join("\n")}</ul>`)}
      <p class="key"><i class="dot"></i>On the outside <i class="dot in"></i>Inside the body</p>
      <p><a href="#features">Read all ${features.length} as a list</a></p>
    </div>
  </div>`;

// ---------- the first robot's results ----------
const film = `<figure class="film">
    <div class="screen">
      <video id="film" muted loop playsinline preload="metadata" poster="media/arm-first-pass-wide.jpg" aria-label="Two camera views of the robot arm picking up three bit strips and a screwdriver and putting them into a toolbox">
        <source src="media/arm-first-pass-stacked.mp4" type="video/mp4" media="(max-width: 700px)">
        <source src="media/arm-first-pass-wide.mp4" type="video/mp4">
      </video>
      <span class="cam a" aria-hidden="true">Overhead camera</span><span class="cam b" aria-hidden="true">Wrist camera</span>
      <button type="button" id="play">Play</button>
    </div>
    <figcaption>What my first arm sees while it works. Nobody is controlling it. November 10, 2026, shown at 3× speed.</figcaption>
  </figure>`;
const layouts = () => {
  let n = 0;
  return `<fieldset class="zones"><legend>Every layout in the test. <span class="mouse">Point at one</span><span class="touch">Tap one</span> to see it.</legend>${each(c.arm.layouts, ([zone, scores]) => {
    const [, got, of, note] = c.arm.zones.find((z) => z[0] === zone);
    if (scores.reduce((a, b) => a + b) !== got || scores.length * 4 !== of) throw new Error(`layouts in "${zone}" do not add up`);
    return `<div class="zone"><p><b>${zone}</b><span>${got} of ${of}</span></p><div class="tiles">${scores.map((s) => `<label class="tile"><input type="radio" name="layout" value="${++n}" data-got="${s}" data-zone="${zone}"${n === 9 ? " checked" : ""}><span class="vh">Layout ${n}, ${s} of 4 tools put away</span><span class="cells" aria-hidden="true">${[0, 1, 2, 3].map((k) => `<i${k < s ? ' class="on"' : ""}></i>`).join("")}</span></label>`).join("\n")}</div>${note ? `<small>${note}</small>` : ""}</div>`;
  })}</fieldset>
    <figure class="peek"><div id="peek" role="img" aria-label="Overhead photo of layout 9"></div><figcaption aria-live="polite"><b id="peek-a">Layout 9: 4 of 4 tools put away</b><span id="peek-b">Right of the box</span></figcaption></figure>`;
};

// ---------- phases ----------
const boxes = (p) => `<span class="boxes">${p.tests.map((t) => `<i${t.met ? ' class="on"' : ""}></i>`).join("")}<span class="vh">${p.tests.filter((t) => t.met).length} of ${p.tests.length} tests met</span></span>`;
const stageOf = (p) => [1, 2, 3, 4, 3, 4][p.id - 1];
const testList = (p) => `<ul class="tests">${each(p.tests, (t) => `<li data-met="${Boolean(t.met)}"><span class="vh">${t.met ? "Met: " : "Not met yet: "}</span>${t.t}</li>`)}</ul>`;
const stage = `<div class="stage lit" aria-hidden="true">${["stage-1", "stage-2", "stage-3", "hero"].map((n, i) => render(n, "", { cls: i ? "" : "on" })).join("")}<p class="cap"></p></div>`;
const phaseList = (jump) => `<ol class="list${jump ? " jump" : ""}">${each(phases, (p) => {
  const row = `<i>${p.id}</i><span class="name">${p.name}</span>${boxes(p)}<span class="date">${range(p.from, p.to)}</span>${jump ? arrow : chev}`;
  return jump ? `<li data-stage="${stageOf(p)}"><h3><a href="#phase-${p.id}">${row}</a></h3></li>` : `<li data-stage="${stageOf(p)}"><h3><button type="button" aria-expanded="${p.id === 1}" aria-controls="p${p.id}">${row}</button></h3>
<div class="fold${p.id === 1 ? " open" : ""}" id="p${p.id}"><div><p>${p.goal}</p>${p.id < 5 ? render(p.id < 4 ? `stage-${p.id}` : "hero") : ""}<h4>Finished when</h4>${testList(p)}</div></div></li>`;
})}</ol>`;

// ---------- findings ----------
const three = (f) => `<dl class="three"><div><dt>What I expected</dt><dd>${f.before}</dd></div><div><dt>What I found</dt><dd>${f.found}</dd></div><div><dt>What changed</dt><dd>${f.after}</dd></div></dl>`;
const finding = (id) => { const f = c.findings.find((x) => x.id === id); if (!f) throw new Error(`no finding "${id}"`); return f; };
const findingRow = (f, { open = false, name = "", id = false } = {}) => `<details${name ? ` name="${name}"` : ""}${id ? ` id="${f.id}" data-project="${f.project}"` : ""}${open ? " open" : ""}><summary><span>${f.title}</span>${id ? `<small>${long(f.date)}</small>` : ""}${chev}</summary>${three(f)}</details>`;
// The side view on a slope. The drawing is 888 x 900 mm, with the floor at y = 780 and the front wheels at x = 380.
const slopes = [["out", "Arms out", 7], ["fold", "Arms folded", 20]];
const ramp = `<figure class="panel haze ramp-view" data-pose="out"><div class="groups filter" role="radiogroup" aria-label="Arms">${each(slopes, ([k, t], i) => `<label><input type="radio" name="pose" value="${k}"${i ? "" : " checked"}><span>${t}</span></label>`)}</div>
      <svg viewBox="0 30 900 950" role="img" aria-label="Side view of the robot on a slope. It could tip at 7 degrees with both arms stretched out and loaded, and at 20 degrees with them folded.">
      <path class="level" d="M380 786H890"/>
      <g class="tilt">${slopes.map(([k]) => `<g class="pose-${k}">${inSvg(`side-${k}`, 'width="888" height="900"')}</g>`).join("")}<path class="ramp" d="M10 782H880"/></g>
      ${slopes.map(([k, , deg]) => `<text class="pose-${k}" x="24" y="960">${deg}° slope. Calculated</text>`).join("")}</svg></figure>`;

// Orthographic renders at 2 px per mm, 600 x 760 mm, floor at z = 0. Drawn in mm.
const sizes = () => {
  const Z = (z) => 710 - z;
  const line = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}"/>`;
  const tall = (x, z, from, text) => `<g>${line(x, Z(0), x, Z(z))}${line(x - 6, Z(0), x + 6, Z(0))}${line(from, Z(z), x + (from < x ? 6 : -6), Z(z))}<text x="${x}" y="${Z(z) - 9}" text-anchor="middle">${text}</text></g>`;
  const wide = (a, b, text) => `<g>${line(a, Z(-28), b, Z(-28))}${line(a, Z(-14), a, Z(-36))}${line(b, Z(-14), b, Z(-36))}<text x="${(a + b) / 2}" y="${Z(-56)}" text-anchor="middle">${text}</text></g>`;
  const view = (name, label, marks) => `<svg viewBox="-10 0 620 790" role="img" aria-label="${esc(label)}">${inSvg(name, `x="0" y="0" width="600" height="760"`)}${marks}</svg>`;
  return `<div class="sizes">${view("size-front", "Front view: 388 mm wide and 671 mm tall, with the shoulder mounts centered 335 mm above the floor",
    wide(106, 494, "388 mm") + tall(40, 671, 240, "671") + tall(556, 335, 420, "335"))}
  ${view("size-side", "Side view: 345 mm long from the back wheel to the front bumper, with the LiDAR beam 158 mm above the floor and wheels 102 mm in diameter",
    wide(240 - 197.4, 240 + 147.5, "345 mm") + tall(540, 158, 300, "158") + tall(460, 101.6, 350, "102"))}</div>`;
};

// ---------- pages ----------
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(here, "static"), dist, { recursive: true });
writeFileSync(join(dist, "style.css"), modes(readFileSync(join(here, "style.css"), "utf8"))("m"));
writeFileSync(join(dist, "app.js"), readFileSync(join(here, "app.js"), "utf8"));
writeFileSync(join(dist, "figures.css"), modes(figureCss)("n"));
writeFileSync(join(dist, "figures.js"), figureJs);
// The 3D drawing takes its line colors from the page.
{
  let js = readFileSync(join(dist, "robot3d", "anatomy.js"), "utf8");
  for (const [from, to] of [["const OR = [.94,.376,.122]", "const OR = theme.acc || [.94,.376,.122]"], [": [.62,.72,.92];", ": theme.data || [.62,.72,.92];"],
    ["if (w === W && h === H) return;", "if (w === W && h === H && opt.maxSamples === grain) return; grain = opt.maxSamples;"], ["let W = 0, H = 0,", "let grain, W = 0, H = 0,"],
    // Leaves room for the text around the drawing: room is the part of the canvas the robot may fill, lift moves it up.
    ["s = max((x1-x0)*pad/W, (y1-y0)*pad/H), g = [(x0+x1)/2, (y0+y1)/2,", "[rw, rh, lift] = opt.room || [1, 1, 0], s = max((x1-x0)*pad/(W*rw), (y1-y0)*pad/(H*rh)), g = [(x0+x1)/2, (y0+y1)/2 - lift*H*s,"]]) {
    if (!js.includes(from)) throw new Error(`robot3d/anatomy.js changed: no "${from}"`);
    js = js.replace(from, to);
  }
  writeFileSync(join(dist, "robot3d", "anatomy.js"), js);
}

// ---------- home ----------
page("index.html", {
  title: "Mobile robot by Jaxson Bie",
  description: "A small mobile robot meant to pick up trash from the floor and drop it in a bin, designed and built from the motor up. The design, the roadmap, and what I find along the way.",
  body: `
<section class="hero panel putty" id="top" data-spy="Overview">
  <div class="lead">
    <h1>A mobile robot, built from the motor up</h1>
    <p>I built a robot arm that puts tools away on its own, as far as it can reach. This robot will carry two, to pick up trash from the floor and drop it in a bin.</p>
    <p class="go"><a href="robot.html" class="btn">See inside it${arrow}</a><a href="#roadmap" class="btn quiet">Six phases</a></p>
    <p class="truth"><b>The base isn't built yet.</b> What you see is the finished 3D design. Every feature is planned, and every number is a target or a calculation.</p>
  </div>
  ${explorer()}
</section>
<section class="wrap status" id="status" data-spy="Where it stands">
  <h2>Where it stands</h2>
  <ol class="rail">${each([["done", "Done", status.done], ["now", "Now", status.now], ["next", "Next", status.next]], ([s, label, items]) => `<li data-state="${s}"><h3>${label}</h3>${each(items, ([a, b]) => `<p><b>${a}</b>${b}</p>`)}</li>`)}</ol>
</section>
<section class="panel deep" id="arm" data-spy="The first robot">
  <div class="head"><h2>What the first robot proved</h2><p>In six weeks I built two arms from parts, recorded 153 demonstrations, and fine-tuned ${term("π0.5", "An open robot model, made by Physical Intelligence.")} to put a set of tools into a box.</p></div>
  ${film}
  <div class="proof">
    <div class="score">
      <p class="big">42 of 80</p>
      <p>tools put away by the final model on a fixed 20-layout test.</p>
      <p>The first model never solved the right side of the table. Only 8% of its examples were there. After I recorded more, that side became its best.</p>
      ${more("arm.html", "How the arm was built and tested")}
    </div>
    ${layouts()}
  </div>
</section>
<section class="wrap job" id="job" data-spy="What it will do">
  <div>
  <h2>What it will do</h2>
  <ol class="steps">
    <li><h3>Drive</h3><p>Find its way to a piece of trash on the floor.</p></li>
    <li><h3>Pick up</h3><p>Grasp it with either arm, ${term("feeling for contact and slip", "The fingertips will be soft and printed, with magnets inside. A small board reads them. Planned for phase 3.")}.</p></li>
    <li><h3>Carry</h3><p>${term("Fold its arms", "With both arms stretched out it could tip on a 7° slope. Folded, that rises to 20°. Both are calculated.")} and drive to the trash bin without dropping it.</p></li>
    <li><h3>Drop it in</h3><p>Let go over the bin, then go back for the next piece.</p></li>
  </ol>
  </div>
  <figure class="panel haze">${render("job", "Render of the robot holding a crumpled paper over a trash bin with one arm, while the other picks an empty can up from the floor")}<figcaption>A render of poses from the simulation.</figcaption></figure>
</section>
<section class="wrap features" id="features" data-spy="Every feature">
  <h2>All ${features.length} planned features</h2>
  <p>None of these is on a robot yet. Each one names the phase that adds it.</p>
  ${each(groups, (g) => `<div class="set"><h3>${g}</h3><dl>${each(features.filter((f) => f.group === g), (f) => `<div><dt>${f.name}</dt><dd>${f.text}</dd><dd><small>${planned(f)}</small></dd></div>`)}</dl></div>`)}
</section>
<section class="panel putty phases" id="roadmap" data-spy="Six phases">
  ${stage}
  <div>
    <h2>Six phases, each with tests to pass</h2>
    <p>The tests are written before the work starts. A phase ends when they pass, not when the date arrives. Building the base, designing its electronics and scaling the training overlap through 2027. The arms and the real job come last. <b>So far, ${met} of ${tests.length} are met.</b></p>
    ${phaseList(false)}
    ${more("roadmap.html", "Read the full roadmap")}
  </div>
</section>
<section class="wrap finds" id="findings" data-spy="Findings">
  <h2>What I've found so far</h2>
  <div class="others">${each(["floor-reach", "mount-strength", "estop-arms", "startup-theory"], (id, i) => findingRow(finding(id), { open: id === "floor-reach", name: "find" }))}</div>
  <article class="tip-over">${ramp}<div><h3>${finding("tipping").title}</h3>${three(finding("tipping"))}</div></article>
  ${more("findings.html", `All ${c.findings.length} findings`)}
</section>`,
});

// ---------- robot ----------
const opened = (name, alt) => `<div class="opened spots"><div class="mat"><div class="shot">${render(name, alt)}<div class="dots" aria-hidden="true">${c.inside[name].map(([, part, , dx, dy], i) => `<i class="dot" data-f="${name}${i}" style="${spotOf(name, part, dx, dy)}"></i>`).join("")}</div></div></div>
  <details class="legend" open><summary><span>${name === "front" ? "From the front" : "From the back"}</span><small>${c.inside[name].length} parts</small>${chev}</summary><ul>${each(c.inside[name], ([label, , text], i) => `<li data-f="${name}${i}"><b>${label}</b><span>${text}</span></li>`)}</ul></details>
  <div class="card" aria-hidden="true"></div></div>`;

const part = (s) => s.replace(/ \d$/, "").replace(/^Post$/, "Posts").replace("Left arm ", "Arm ");
const viewer = `<section class="panel putty model" id="top" data-spy="3D robot" data-viewer>
  <div class="model-text"><h1>The robot</h1><p>Two arms on a small base with three wheels. It will find a piece of trash on the floor, pick it up and drop it in a bin.</p><p class="truth"><b>None of the base is built yet.</b> This is the 3D design, drawn from its CAD. Its numbers are calculated.</p></div>
  <div class="model-view"><div class="poster lit">${render("hero", "Render of the robot from the front corner", { eager: true })}</div><canvas tabindex="0" role="img" aria-label="Interactive 3D drawing of the robot, made from its CAD. Use the arrow keys to turn it."></canvas></div>
  <div class="model-tools"><p class="wait" role="status">Loading the 3D robot</p><button type="button" class="btn quiet load" hidden>Load the 3D robot</button><output></output><p class="drag">Drag to turn it</p><label class="slide">Take apart <input type="range" min="0" max="100" value="0"></label><button type="button" class="btn quiet act">Pause</button></div>
  <div class="tabs" role="group" aria-label="Choose a system">${each(systems, (s, i) => `<button type="button" data-show="${s.view}" aria-pressed="${!i}">${s.name}</button>`)}</div>
  <div class="model-card" aria-live="polite" tabindex="0" role="region" aria-label="About this view">${each(systems, (s, i) => `<div data-view="${s.view}"${i ? " hidden" : ""}><h2>${s.title}</h2><p>${s.text}</p>${s.facts ? `<dl class="facts">${swatch(s.facts)}</dl>` : `<ul>${each(s.parts, ([a, b]) => `<li><button type="button" data-part-name="${a}" aria-pressed="false"><b>${part(a)}</b><span>${b}</span></button></li>`)}</ul>`}</div>`)}</div>
</section>`;

const specGroups = [["Size and weight", ["Job", "Size", "Weight", "Tipping"]], ["Moving", ["Base", "Wheel motors", "Top speed", "Power", "Stopping"]], ["Arms", ["Arms", "Reach", "Commands"]], ["Control", ["Computer", "Network", "Senses"]]];
{ const listed = specGroups.flatMap((g) => g[1]), all = c.specs.map((s) => s[0]); if (listed.length !== all.length || all.some((k) => !listed.includes(k))) throw new Error("specs and their groups differ"); }

page("robot.html", {
  title: "The robot",
  description: "The design: two arms on a three-wheeled base, a 24 V power system, a PLC, a LiDAR and a Raspberry Pi running ROS 2. What each part does and which ones I make myself.",
  styles: ["figures.css"], scripts: ["figures.js", "robot3d/page.js"],
  body: `${viewer}
<div class="wrap with-toc"><!--contents--><div class="flow">
<section id="covers" data-spy="Covers off">
  <h2>With the covers off</h2>
  <p class="lede">The heavy parts sit at the bottom, the LiDAR gets the open gap in the middle, and the computer and controls sit under the top deck. <span class="mouse">Point at a dot.</span><span class="touch">Tap a dot.</span></p>
  ${opened("front", "The robot from the front with its body covers removed, showing three decks, the LiDAR and the electronics")}
  ${opened("back", "The robot from the back with its body covers removed, showing the PLC, the motor relay and the battery")}
</section>
<section id="size" data-spy="Size and numbers">
  <h2>Size and numbers</h2>
  <figure class="panel haze">${sizes()}</figure>
  <div class="spec-sets">${each(specGroups, ([g, keys]) => `<div><h3>${g}</h3><dl>${each(keys, (k) => { const [, v, tag] = c.specs.find((s) => s[0] === k); return `<div><dt>${k}</dt><dd>${v}${tag ? ` <em>${tag}, not yet ${tag === "calculated" ? "tested" : "measured"}</em>` : ""}</dd></div>`; })}</dl></div>`)}</div>
</section>
<section id="runs" data-spy="When it runs">
  <h2>What happens when it runs</h2>
  <div class="tabset"><div class="tabs" role="tablist" aria-label="Choose a chain">${each(c.chains, (ch, i) => `<button type="button" role="tab" id="tab${i}" aria-controls="chain${i}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${ch.name}</button>`)}</div>
  ${each(c.chains, (ch, i) => `<div class="chain" role="tabpanel" id="chain${i}" aria-labelledby="tab${i}"><h3>${ch.name}</h3><p>${ch.why}</p><ol>${each(ch.steps, ([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`)}</ol></div>`)}</div>
  ${figures.power}
</section>
<section id="parts" data-spy="Every major part">
  <h2>Every major part</h2>
  <p class="lede">For most parts I make my own version. For the rest I use a proven one and learn how it works.</p>
  <div class="groups filter" role="radiogroup" aria-label="Show parts">${each([["all", "All"], ["build", "My own"], ["use", "Proven ones"]], ([v, t], i) => `<label><input type="radio" name="depth" value="${v}"${i ? "" : " checked"}><span>${t}</span></label>`)}</div>
  ${each(c.parts, ([group, rows]) => `<div class="part-set"><h3>${group}</h3><ul>${each(rows, ([name, depth, what, when]) => `<li data-depth="${depth}"><b>${name}</b><span>${what}</span><small><i class="mark"></i>${depth === "build" ? "My own" : "Proven one"}. ${`${/^\d$/.test(when) ? "Phase" : when.startsWith("V") ? "" : "Phases"} ${when}`.trim().replace("V2", "version 2")}</small></li>`)}</ul></div>`)}
</section>
<section id="swaps" data-spy="Bought, then mine">
  <h2>Bought first, then replaced by mine</h2>
  <p class="lede">A bought part runs first, so there is always a working robot and a known result to beat. Mine goes on only after it passes the same test.</p>
  <table>
    <thead><tr><th>Part</th><th>Starts with</th><th>Then mine</th><th>Swapped in when</th></tr></thead>
    <tbody>${each(c.swaps, (r) => `<tr>${r.map((x, i) => `<td data-l="${["Part", "Starts with", "Then mine", "Swapped in when"][i]}">${i ? x : `<b>${x}</b>`}</td>`).join("")}</tr>`)}</tbody>
  </table>
</section>
<section id="stops" data-spy="How it stops">
  <h2>How it stops</h2>
  <div class="cards">
    <div><h3>The E-stop never depends on software</h3><p>Its button breaks the coil circuit of the motor-power relay directly, so it should work even if a program hangs or an output sticks on. The pass test checks this with the PLC's output wired permanently on.</p></div>
    <div><h3>It cuts the arms too</h3><p>The arms get their power after the same relay, so they drop when the button is pressed. Hands stay out from under them.</p></div>
    <div><h3>The PLC can only take power away</h3><p>It brings the motors up in order, checks that the relay really opened and closed, watches the voltages and the computer's heartbeat, and stays off after a fault until someone presses reset. It is an ordinary controller, not a safety-rated one.</p></div>
    <div><h3>The wheels stop on silence</h3><p>If commands stop arriving, each wheel actuator is set to stop by itself.</p></div>
    <div><h3>It drives with its arms folded</h3><p>With both arms stretched out it could tip on a 7° slope. Folded, that rises to 20°. Both are calculated.</p></div>
  </div>
</section>
<section id="open" data-spy="Still open">
  <h2>Still open</h2>
  <dl class="pairs">${swatch(c.openQuestions)}</dl>
</section>
</div></div>`,
});

// ---------- roadmap ----------
page("roadmap.html", {
  title: "Roadmap",
  description: "Six phases from one motor on a bench to a robot that learns from its own runs, each with its goal, what gets built, and the tests that end it.",
  styles: ["figures.css"], scripts: ["figures.js"],
  body: `
<section class="panel putty phases first" id="top" data-spy="Overview">
  ${stage}
  <div>
    <h1>Roadmap</h1>
    <p>Six phases take the robot from one motor on a bench to a two-week trial with someone else using it. Phases 2, 3 and 5 overlap, because the parts arrive in stages and the training work doesn't need the arms. Each square is a test. <b>So far, ${met} of ${tests.length} are met.</b></p>
    <h2 class="vh">The six phases</h2>
    ${phaseList(true)}
  </div>
</section>
<div class="wrap with-toc phase-pages"><div class="side"><!--contents-->${stage}</div><div class="flow">
${each(phases, (p) => `<section class="phase" id="phase-${p.id}" data-spy="${p.name}" data-stage="${stageOf(p)}">
  <p class="when">Phase ${p.id}. ${range(p.from, p.to)}, ${work(p)}. ${p.state === "planned" ? "Not started" : p.state === "now" ? "In progress" : "Finished"}</p>
  <h2>${p.name}</h2>
  <p class="goal">${p.goal}</p>
  <h3>Finished when</h3>${testList(p)}
  ${figures[p.id] ?? ""}
  <div class="trio"><div><h3>Build</h3><p>${p.build}</p></div><div><h3>Train</h3><p>${p.train}</p></div><div><h3>Learn</h3><p>${p.learn.join(", ")}.</p></div></div>
</section>`)}
<section id="months" data-spy="Month by month">
  <h2>Month by month</h2>
  <p class="lede">What I plan to build and train each month, and what should be done by the end of it.</p>
  <table class="wide">
    <thead><tr><th>Month</th><th>Build</th><th>Train</th><th>Done by month end</th></tr></thead>
    <tbody>${each(c.months, (r) => `<tr>${r.map((x, i) => `<td data-l="${["Month", "Build", "Train", "Done by month end"][i]}">${i ? x : `<b>${x}</b>`}</td>`).join("")}</tr>`)}</tbody>
  </table>
</section>
<section id="version-2" data-spy="Version 2">
  <h2>Version 2, ${v2}</h2>
  <div class="cards">${each(c.version2, ([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`)}</div>
</section>
<section id="risks" data-spy="What could go wrong">
  <h2>What could go wrong</h2>
  <div class="cards">${each(c.risks, ([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`)}</div>
</section>
<section id="course" data-spy="The course">
  <h2>The course behind it</h2>
  <p class="lede">The training half follows <a href="https://rail.eecs.berkeley.edu/deeprlcourse">CS 185, Deep Reinforcement Learning</a>, from UC Berkeley. I'm studying it on my own from the public lectures and homework, not as an enrolled student. Each homework becomes a working piece of the robot: imitation learning trains the arms, ${term("policy gradients", "A way to learn by trial: try actions, then make the ones that worked more likely.")} drive the base, and offline RL improves the policy from saved runs.</p>
</section>
</div></div>`,
});

// ---------- findings ----------
const leads = [
  ["floor-reach", compare({ a: "reach-first.webp", b: "reach-leaning.webp", w: 1200, h: 1104, la: "First design", lb: "Leaning shoulders", alt: "Side views of the robot reaching down. In the first design the fingertips stop above the floor. With leaning shoulders they touch it.", start: 60 })],
  ["tipping", ramp],
  ["coverage", compare({ a: "coverage-before.jpg", b: "coverage-after.jpg", w: 638, h: 438, la: "50 demonstrations", lb: "120 demonstrations", alt: "Where the tools started in the training examples, seen from above. The right side of the table goes from nearly empty to covered." })],
];
page("findings.html", {
  title: "Findings",
  description: "What I expected, what I found and what changed, including the times I was wrong.",
  body: `
<section class="wrap title" id="top" data-spy="Overview"><h1>Findings</h1><p>The moments where the evidence changed the plan. Each one says what I expected, what I found, and what I did about it, including the times I was wrong.</p>
<div class="groups filter" role="radiogroup" aria-label="Show findings from">${each([["all", "All"], ["Mobile robot", "Mobile robot"], ["Robot arm", "Robot arm"]], ([v, t], i) => `<label><input type="radio" name="project" value="${v}"${i ? "" : " checked"}><span>${t}</span></label>`)}</div></section>
<div class="wrap with-toc"><!--contents--><div class="flow">
${each(leads, ([id, picture]) => { const f = finding(id); return `<section class="lead-find" id="${id}" data-spy="${{ "floor-reach": "Reaching the floor", tipping: "Tipping", coverage: "Missing examples" }[id]}" data-project="${f.project}">${picture}<div><p class="when">${long(f.date)}</p><h2>${f.title}</h2>${three(f)}</div></section>`; })}
${each([["Mobile robot", "mobile", "From planning the robot"], ["Robot arm", "robot-arm", "From building the arm"]], ([project, id, label]) => `<section id="${id}" data-spy="${label}" data-project="${project}"><h2>${label}</h2><div class="others">${each(c.findings.filter((f) => f.project === project && !leads.some((l) => l[0] === f.id)), (f) => findingRow(f, { id: true }))}</div></section>`)}
<section id="faults" data-spy="The fault log" data-project="Robot arm"><h2>All 32 faults from the arm</h2><p class="lede">The arm's report lists every fault I hit, with its symptom, how I isolated it, the cause and the fix.</p>${more(`${site.armRepo}/blob/main/REPORT.md#7-fault-log`, "Read the fault log")}</section>
</div></div>`,
});

// ---------- log ----------
page("log.html", {
  title: "Work log",
  description: "Dated notes on the work as it happens, newest first.",
  body: `
<section class="wrap title" id="top" data-spy="Overview"><h1>Work log</h1><p>Dated notes on the work as it happens, newest first.</p></section>
<div class="wrap with-toc"><!--contents--><div class="flow log">
${each(entries, (e) => `<article id="${e.id}" data-spy="${esc(e.short ?? e.title)}" data-now="${short(e.date)}"><header><time datetime="${e.date}">${long(e.date)}</time><small data-project="${e.project}">${e.project}</small></header><div class="prose"><h2>${e.title}</h2>${e.html}${e.photo ? zoom(...e.photo.split("|").map((x, i) => (i === 1 || i === 2 ? +x : x.trim()))) : ""}</div></article>`)}
</div></div>`,
});

// ---------- first robot ----------
page("arm.html", {
  title: "First robot",
  description: "Two SO-101 robot arms built from parts, and a π0.5 model fine-tuned to put tools into a toolbox on its own. Built and tested in six weeks.",
  body: `
<section class="panel deep first" id="top" data-spy="Overview">
  <div class="head"><h1>The first robot</h1><p>Two ${term("SO-101", "An open-source robot arm by TheRobotStudio, with six servos and printed parts.")} arms, built from parts between October 3 and November 15, 2026. I move one by hand and the other copies it. From 153 of those demonstrations, a model learned to put tools into a box by itself.</p></div>
  ${film}
  <div class="proof" id="result" data-spy="The result">
    <div class="score">
      <h2 class="big">42 of 80</h2>
      <p>tools put away by the final model. It passed 3 of 20 layouts outright.</p>
      <p>Every model gets the same 20 layouts, in the same order, with the same rules: hands off, 90 seconds, and a pass only when all four tools are in the box. Every failed trial came down to one skill, closing the gripper on the tool.</p>
      <p>One trial per layout is too few to rank two close models. The next test will repeat fewer layouts.</p>
    </div>
    ${layouts()}
  </div>
</section>
<section class="wrap" id="build" data-spy="The build">
  <h2>The build</h2>
  <p class="lede">I printed every part, set up 12 servos one at a time, wired both arms and calibrated them against each other, to under 0.5° apart. Some of the published parts didn't fit the real hardware, so I edited them and test-printed until they did. Along the way I traced and logged 32 faults.</p>
  <div class="photos">
    ${zoom("2026-10-12-printing-parts.jpg", 900, 960, "Black arm parts on the bed of a 3D printer", "Printing, October 12")}
    ${zoom("2026-10-12-motor-setup-bench.jpg", 1000, 1482, "Servo boxes, printed parts and a controller board on a desk", "Servo setup, October 12")}
    ${zoom("2026-10-15-shoulder-assembly.jpg", 900, 1120, "The arm's shoulder joint on its printed base", "Shoulder assembly, October 15")}
    ${zoom("2026-11-08-camera-stand.jpg", 1000, 1334, "A tall printed camera stand beside the arm and its toolbox", "Overhead camera stand, November 8")}
  </div>
</section>
<section class="wrap job" id="data" data-spy="Missing examples">
  <div><h2>More data, where it was missing</h2>
  <p class="lede">The first model never put away a tool from the right side of the table. Mapping its examples showed why: only 8% of them were there. I recorded 103 more, checked every one, and kept 83. That raised it to 40%.</p>
  <p class="lede">The right side went from no tools at all to the best zone, 14 of 20.</p></div>
  <figure>${compare({ a: "coverage-before.jpg", b: "coverage-after.jpg", w: 638, h: 438, la: "Before: 50", lb: "After: 120", alt: "Where the tools started in the training examples, seen from above. The right side of the table goes from nearly empty to covered." })}<figcaption>Where the tools started in the training examples. Drag to compare.</figcaption></figure>
</section>
<section class="wrap" id="read" data-spy="Read it all">
  <h2>Read the whole thing</h2>
  <div class="cards links">
    <a href="${site.armRepo}/blob/main/REPORT.md"><b>Project report${arrow}</b><span>The build, the test method and all 32 faults</span></a>
    <a href="${site.armRepo}/blob/main/BUILD_LOG.md"><b>Build log${arrow}</b><span>Day-by-day notes</span></a>
    <a href="${site.armRepo}"><b>Code and data${arrow}</b><span>The repository, with video and joint data</span></a>
  </div>
</section>`,
});

// ---------- the same content as Markdown, for reading on GitHub ----------
const gen = "<!-- Generated from site/content/project.mjs by `npm run build`. Edit it there. -->\n\n";
writeFileSync(join(root, "docs", "roadmap.md"), `${gen}# Roadmap

Status as of ${long(site.asOf)}: **${met} of ${tests.length} pass tests met.** ${status.not}

${phases.map((p) => `## Phase ${p.id}: ${p.name}

${range(p.from, p.to)} · ${work(p)}

**${p.goal}**

- **Build:** ${p.build}
- **Train:** ${p.train}
- **Learn:** ${p.learn.join(", ")}.

Finished when:

${p.tests.map((t) => `- [${t.met ? "x" : " "}] ${t.t}`).join("\n")}
`).join("\n")}
## Month by month

| Month | Build | Train | Done by month end |
| --- | --- | --- | --- |
${c.months.map((r) => `| ${r.join(" | ")} |`).join("\n")}

## Version 2, April to October 2028

${c.version2.map(([a, b]) => `- **${a}:** ${b}`).join("\n")}

## What could go wrong

${c.risks.map(([a, b]) => `- **${a}.** ${b}`).join("\n")}
`);
writeFileSync(join(root, "docs", "findings.md"), `${gen}# Findings

What I expected, what I found and what changed, newest first.

${c.findings.map((f) => `## ${f.title}

${long(f.date)} · ${f.project}

- **Expected:** ${f.before}
- **Found:** ${f.found}
- **Changed:** ${f.after}
`).join("\n")}`);
const when = (w) => (/^\d$/.test(w) ? `Phase ${w}` : `Phases ${w}`).replace("Phases V2", "Version 2").replace("V2", "version 2");
writeFileSync(join(root, "docs", "robot.md"), `${gen}# The planned robot

<img src="../media/robot.jpg" width="420" alt="Render of the robot: a white six-sided body on three omni wheels, two jointed arms at the front, and a camera head on a thin neck">

Two arms on a small base with three wheels. It finds a piece of trash on the floor, picks it up and drops it in a bin. The arms keep the joint layout and servos of the SO-101 from the [first project](https://github.com/Jaxsonb04/so101-pi05), in printed bodies of my own.

This is the design as of ${long(site.asOf)}. The shoulders lean 45° forward so the arms can [reach the floor](../hardware/cad/floor-reach.md). The picture is a render, and none of the base is built. The CAD source and measurements are in [hardware/cad](../hardware/cad).

## At a glance

| | |
| --- | --- |
${c.specs.map(([k,v,t])=>`| **${k}** | ${v}${t?` (${t}, not yet ${t === "calculated" ? "tested" : "measured"})`:""} |`).join("\n")}

## How it works

${c.chains.map(ch=>`**${ch.name}.** ${ch.why}\n\n${ch.steps.map(([a,b],i)=>`${i+1}. **${a}:** ${b}`).join("\n")}`).join("\n\n")}

## How it stops

- **The E-stop never depends on software.** Its button breaks the coil circuit of the motor-power relay directly, so it should work even if a program hangs or an output sticks on. Its pass test runs with the PLC's output wired permanently on.
- **It cuts the arms too.** The arms get their power after the same relay, so they drop when the button is pressed. Hands stay out from under them.
- **The PLC can only take power away.** It brings the motors up in order, checks that the relay really opened and closed, watches the voltages and the computer's heartbeat, and stays off after a fault until someone presses reset. It is an ordinary controller, not a safety-rated one.
- **The wheels stop on silence.** If commands stop arriving, each wheel actuator is set to stop by itself. This gets tested on the bench first.
- **It drives with its arms folded.** With both arms stretched out it could tip on a 7° slope. Folded, that rises to 20°. Both are calculated.

## Every major part

"My own" means I make my own version. "Proven" means I use a bought or open-source one and learn how it works.

${c.parts.map(([g,rows])=>`### ${g}\n\n| Part | Which | What I do | When |\n| --- | --- | --- | --- |\n${rows.map(([n,d,w,t])=>`| ${n} | ${d==="build"?"My own":"Proven"} | ${w} | ${when(t)} |`).join("\n")}`).join("\n\n")}

## Bought first, then replaced by mine

A bought part runs first, so there is always a working robot and a known result to beat. Mine goes on only after it passes the same test.

| Part | Starts with | Then mine | Swapped in when |
| --- | --- | --- | --- |
${c.swaps.map(r=>`| ${r.join(" | ")} |`).join("\n")}

## Still open

${c.openQuestions.map(([q,a])=>`- **${q}** ${a}`).join("\n")}
`);
console.log(`built ${pages.length} pages, ${entries.length} log entries, ${met}/${tests.length} tests met`);
