// Builds the site into dist/, and the Markdown in docs/ from the same content.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import * as c from "./content/project.mjs";
import { systems } from "./content/systems.mjs";
import { figures, figureCss, figureJs } from "./figures/index.mjs";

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

const tests = phases.flatMap((p) => p.tests);
const met = tests.filter((t) => t.met).length;

// ---------- log entries ----------
const entries = readdirSync(join(root, "log")).filter((f) => f.endsWith(".md")).map((file) => {
  const raw = readFileSync(join(root, "log", file), "utf8");
  const [, head, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  if (!head) throw new Error(`log/${file} has no front matter`);
  const meta = Object.fromEntries(head.split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
  if (!meta.date || !meta.title || !meta.project) throw new Error(`log/${file} needs date, title and project`);
  return { ...meta, id: file.replace(/\.md$/, ""), html: marked.parse(body).replaceAll("../docs/findings.md", "findings.html").replaceAll("../docs/roadmap.md", "roadmap.html") };
}).sort((a, b) => b.id.localeCompare(a.id));

// ---------- layout ----------
const nav = [["robot.html", "Robot"], ["roadmap.html", "Roadmap"], ["findings.html", "Findings"], ["log.html", "Log"], ["arm.html", "First robot"]];

const page = (file, { title, description, body, figs = false }) => {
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
<meta name="theme-color" content="#f0601f">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/BarlowSemiCondensed-Bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">${figs ? '\n<link rel="stylesheet" href="figures.css">' : ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top band">
  <a class="brand" href="index.html">Jaxson Bie</a>
  <nav aria-label="Main">${each(nav, ([href, label]) => `<a href="${href}"${href === file ? ' aria-current="page"' : ""}>${label}</a>`)}</nav>
</header>
<main id="main">
${body}
</main>
<footer class="band foot">
  <div>
    <p class="big">Jaxson Bie</p>
    <p><a href="${site.github}">GitHub profile</a><br><a href="${site.repo}">This project's code</a><br><a href="${site.armRepo}">The robot arm's code</a></p>
  </div>
  <div>
    <p>I do the building, wiring and testing by hand. I use Claude Code, an AI coding assistant, to research parts, draw the 3D design, check plans, and help write software and these pages.</p>
    <p>Arm design by <a href="https://github.com/TheRobotStudio/SO-ARM100">TheRobotStudio</a>. π0.5 by <a href="https://github.com/Physical-Intelligence/openpi">Physical Intelligence</a>. Robot software from <a href="https://github.com/huggingface/lerobot">Hugging Face LeRobot</a>. Drawings made with the <a href="https://github.com/wheresryan22/anatomy">Anatomy</a> kit.</p>
    <p>Status as of ${long(site.asOf)}.</p>
  </div>
</footer>${figs ? '\n<script type="module" src="figures.js"></script>' : ""}
</body>
</html>
`;
  writeFileSync(join(dist, file), html.replace(/>[^<]*E-stop[^<]*/g, (t) => t.replaceAll("E-stop", "E\u2060-\u2060stop"))); // keep E-stop on one line
};

const intro = (title, text) => `<section class="band intro"><h1>${title}</h1><p>${text}</p></section>`;

// ---------- pieces ----------
const timeline = () => {
  const start = day("2026-10-01"), end = day("2028-10-15"), span = end - start;
  const pct = (d) => ((d - start) / span) * 100;
  const next = (iso) => new Date(day(iso).getTime() + 864e5);
  const ends = [];
  const bars = each(c.timeline, (t) => {
    let lane = ends.findIndex((e) => e < day(t.from)); if (lane < 0) lane = ends.length; ends[lane] = day(t.to);
    const l = pct(day(t.from)), w = pct(next(t.to)) - l;
    return `<li data-state="${t.state}" style="--l:${l.toFixed(3)}%;--w:${w.toFixed(3)}%;--r:${lane}"><a href="${t.href}"><b>${t.name}</b><span>${range(t.from, t.to)}</span></a></li>`;
  });
  const years = each([["2026-10-01", "Oct 2026"], ["2027-01-01", "Jan 2027"], ["2027-07-01", "Jul 2027"], ["2028-01-01", "Jan 2028"], ["2028-07-01", "Jul 2028"]],
    ([d, label]) => `<i style="--l:${pct(day(d)).toFixed(3)}%">${label}</i>`);
  return `<section class="band track" style="--rows:${ends.length}" aria-label="Project timeline">
  <div class="ruler" aria-hidden="true">${years}</div>
  <ol>${bars}</ol>
  <p class="here" style="--l:${pct(day(site.asOf)).toFixed(3)}%"><span>First design done, ${long(site.asOf)}</span></p>
</section>`;
};

const work = (p) => { const span = Math.round((day(p.to) - day(p.from)) / 6048e5); return span > p.weeks + 1 ? `about ${p.weeks} weeks of work` : `${p.weeks} weeks`; };
const testList = (p) => `<ul class="tests">${each(p.tests, (t) => `<li data-met="${Boolean(t.met)}"><span class="vh">${t.met ? "Met: " : "Not met yet: "}</span>${t.t}</li>`)}</ul>`;

const zones = () => `<div class="zones">${each(c.arm.zones, ([name, got, of, note]) => `<div class="zone"><p><b>${name}</b><span>${got} of ${of}</span></p><div class="bar"><i style="width:${(got / of) * 100}%"></i></div>${note ? `<small>${note}</small>` : ""}</div>`)}</div>`;

const footage = `<figure class="footage">
  <video id="footage" autoplay muted loop playsinline preload="metadata" poster="media/arm-first-pass-wide.jpg" aria-label="Two camera views of the robot arm picking up three bit strips and a screwdriver and putting them into a toolbox">
    <source src="media/arm-first-pass-stacked.mp4" type="video/mp4" media="(max-width: 700px)">
    <source src="media/arm-first-pass-wide.mp4" type="video/mp4">
  </video>
  <button type="button" id="play" aria-controls="footage">Pause</button>
  <figcaption>What my first arm sees while it works: the overhead camera and the one on its wrist. Nobody is controlling it. November 10, 2026, shown at 3× speed.</figcaption>
</figure>
<script>
{
  const v = document.getElementById("footage"), b = document.getElementById("play");
  const label = () => { b.textContent = v.paused ? "Play" : "Pause"; };
  v.addEventListener("play", label); v.addEventListener("pause", label);
  b.addEventListener("click", () => { v.paused ? v.play().catch(() => {}) : v.pause(); });
  if (matchMedia("(max-width: 700px)").matches) v.poster = "media/arm-first-pass-stacked.jpg";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { v.removeAttribute("autoplay"); v.pause(); }
  label();
}
</script>`;

const findingBody = (f) => `<dl><dt>What I expected</dt><dd>${f.before}</dd><dt>What I found</dt><dd>${f.found}</dd><dt>What changed</dt><dd>${f.after}</dd></dl>`;

// ---------- pictures of the robot ----------
const shots = JSON.parse(readFileSync(join(here, "content", "renders.json"), "utf8"));
const render = (name, alt, extra = "") => `<img src="media/${name}.webp" width="${shots[name].w}" height="${shots[name].h}" alt="${esc(alt)}"${extra}>`;
const lazy = ' loading="lazy"';

const opened = (name, alt) => {
  const list = c.inside[name], at = shots[name].at;
  return `<div class="opened"><div class="shot">${render(name, alt, lazy)}${each(list, ([, part, , dx = 0, dy = 0], i) => {
    if (!at[part]) throw new Error(`no position for "${part}" in ${name}`);
    return `<i aria-hidden="true" style="left:${(at[part][0] * 100 + dx).toFixed(2)}%;top:${(at[part][1] * 100 + dy).toFixed(2)}%">${i + 1}</i>`;
  })}</div><ol>${each(list, ([label, , text]) => `<li><b>${label}</b><span>${text}</span></li>`)}</ol></div>`;
};

const viewer = () => `<div class="viewer" data-viewer>
  <div class="view"><canvas tabindex="0" role="img" aria-label="Interactive 3D drawing of the robot, made from its CAD. Use the arrow keys to turn it."></canvas><p class="wait">Loading the drawing</p><output></output></div>
  <div class="tools"><label>Take apart <input type="range" min="0" max="100" value="0"></label><button type="button" class="act">Pause</button></div>
  <div class="panel">
    <div class="systems" role="group" aria-label="Choose a system">${each(systems, (s, i) => `<button type="button" data-show="${s.view}" aria-pressed="${!i}">${s.name}</button>`)}</div>
    <div aria-live="polite">${each(systems, (s, i) => `<div data-view="${s.view}"${i ? " hidden" : ""}><h3>${s.title}</h3><p>${s.text}</p>${s.facts ? `<dl class="specs">${each(s.facts, ([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>` : `<ul>${each(s.parts, ([a, b]) => `<li><button type="button" data-part-name="${a}" aria-pressed="false"><b>${a.replace(/ \d$/, "").replace(/^Post$/, "Posts").replace("Left arm ", "Arm ")}</b><span>${b}</span></button></li>`)}</ul>`}</div>`)}</div>
  </div>
</div>
<script src="robot3d/page.js" defer></script>`;

// Orthographic renders at 2 px per mm, 600 x 760 mm, floor at z = 0. Drawn in mm.
const sizes = () => {
  const Z = (z) => 710 - z;
  const line = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}"/>`;
  const tall = (x, z, from, text) => `<g>${line(x, Z(0), x, Z(z))}${line(x - 6, Z(0), x + 6, Z(0))}${line(from, Z(z), x + (from < x ? 6 : -6), Z(z))}<text x="${x}" y="${Z(z) - 9}" text-anchor="middle">${text}</text></g>`;
  const wide = (a, b, text) => `<g>${line(a, Z(-28), b, Z(-28))}${line(a, Z(-14), a, Z(-36))}${line(b, Z(-14), b, Z(-36))}<text x="${(a + b) / 2}" y="${Z(-56)}" text-anchor="middle">${text}</text></g>`;
  const view = (name, label, marks) => `<svg viewBox="-10 0 620 790" role="img" aria-label="${esc(label)}"><image href="media/${name}.webp" x="0" y="0" width="600" height="760"/>${marks}</svg>`;
  return `<div class="sizes">${view("size-front", "Front view: 388 mm wide and 671 mm tall, with the arm bases 298 mm above the floor",
    wide(106, 494, "388 mm") + tall(40, 671, 240, "671") + tall(556, 298, 440, "298"))}
  ${view("size-side", "Side view: 345 mm long, with the LiDAR beam 158 mm above the floor and wheels 102 mm in diameter",
    wide(240 - 197.4, 240 + 147.5, "345 mm") + tall(540, 158, 300, "158") + tall(460, 101.6, 350, "102"))}</div>`;
};

// ---------- pages ----------
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(here, "static"), dist, { recursive: true });
writeFileSync(join(dist, "figures.css"), figureCss);
writeFileSync(join(dist, "figures.js"), figureJs);

page("index.html", {
  title: "Mobile robot by Jaxson Bie",
  description: "A small mobile robot that picks up trash from the floor and drops it in a bin, designed and built from the motor up. The design, the roadmap, and what I find along the way.",
  body: `
<section class="band hero">
  <div class="lead">
    <h1>A mobile robot, built from the motor up</h1>
    <p>I built a robot arm that puts tools away on its own, as far as it can reach. This is the robot that will put two of them on wheels, to pick up trash from the floor. I'm building its electronics, its control code and the training system that teaches it.</p>
    <p class="go"><a href="robot.html">See inside the robot</a><a href="roadmap.html">Read the roadmap</a></p>
  </div>
  <figure>${render("hero", "Render of the robot: a white six-sided body on three omni wheels, two jointed arms at the front, and a camera head on a thin neck", ' fetchpriority="high"')}
  <figcaption>A render of the first design. The arm mounts are changing to reach the floor, and the base isn't built yet.</figcaption></figure>
</section>
${timeline()}
<section class="band split job-band">
  <div>
    <h2>What it will do</h2>
    <ol class="job">
      <li><b>Drive</b><span>Find its way to a piece of trash on the floor.</span></li>
      <li><b>Pick up</b><span>Grasp it with either arm, feeling for contact and slip.</span></li>
      <li><b>Carry</b><span>Fold its arms and drive to the trash bin without dropping it.</span></li>
      <li><b>Drop it in</b><span>Let go over the bin, then go back for the next piece.</span></li>
    </ol>
  </div>
  <figure>${render("front", "Render of the robot with its covers off, showing the decks, electronics and wheels", lazy)}</figure>
</section>
<section class="band split fill">
  <h2>Where it stands</h2>
  <div>
    <p class="count"><b>${met} of ${tests.length}</b> pass tests met</p>
    <p class="note">${status.not}</p>
    <dl class="status">
      ${each([["Done", status.done], ["Now", status.now], ["Next", status.next]], ([label, items]) => `<div><dt>${label}</dt><dd>${each(items, ([a, b]) => `<p><b>${a}</b>${b}</p>`)}</dd></div>`)}
    </dl>
  </div>
</section>
<section class="band">
  <div class="split"><h2>Six phases, each with tests to pass</h2><p class="prose">The tests are written before the work starts. A phase ends when they pass, not when the date arrives. Building the base, designing its electronics and scaling the training overlap through 2027. The arms and the real job come last. <a href="roadmap.html">Read the roadmap</a></p></div>
  <ol class="stages">${each(phases, (p) => `<li><a href="roadmap.html#phase-${p.id}">${p.id < 5 ? render(`stage-${p.id}`, "", lazy) : ""}<b>${p.name}</b><span>${p.goal}</span><small>${range(p.from, p.to)}</small></a></li>`)}</ol>
</section>
<section class="band dark">
  <h2>What the first robot proved</h2>
  ${footage}
  <div class="cols two proved">
    <div>
      <p>In six weeks I built two arms from parts, recorded 153 demonstrations, and fine-tuned π0.5, an open robot model, to put a set of tools into a box.</p>
      <p>The first model never solved the right side of the table. Only 8% of its examples were there. After I recorded more, that side became its best.</p>
      <p><a href="arm.html">How the arm was built and tested</a></p>
    </div>
    <div>
      <h3>Tools put away by the final model, by area of the table</h3>
      ${zones()}
    </div>
  </div>
</section>
<section class="band split">
  <h2>What I've found so far</h2>
  <div>
    <div class="cols three teasers">${each(["floor-reach", "design-check", "startup-theory"].map((id) => c.findings.find((f) => f.id === id)), (f) => `<a href="findings.html#${f.id}"><b>${f.title}</b><span>${f.after}</span></a>`)}</div>
    <p><a href="findings.html">All ${c.findings.length} findings</a></p>
  </div>
</section>
<section class="band split latest">
  <h2>Latest work</h2>
  <div>${each(entries.slice(0, 2), (e) => `<article><small>${long(e.date)}</small><h3><a href="log.html#${e.id}">${e.title}</a></h3>${e.html.match(/<p>[\s\S]*?<\/p>/)[0]}</article>`)}</div>
</section>`,
});

page("robot.html", {
  title: "The robot",
  description: "The first design: two arms on a three-wheeled base, a 24 V power system, a PLC, a LiDAR and a Raspberry Pi running ROS 2. What each part does and which ones I make myself.",
  figs: true,
  body: `
${intro("The robot", "Two arms on a small base with three wheels. It finds a piece of trash on the floor, picks it up and drops it in a bin. These are renders of the first design, drawn for a low bench. The arm mounts are changing so it can reach the floor, and none of the base is built yet.")}
<section class="band fill">
  <div class="split"><h2>How every part works</h2><p class="prose">Every shape comes from the robot's CAD. Pick a system to see how it works, drag to turn the robot, or slide it apart. The colored routes show what connects to what, not where the wires run.</p></div>
  ${viewer()}
</section>
<section class="band">
  <div class="split"><h2>With the covers off</h2><p class="prose">The heavy parts sit at the bottom, the LiDAR gets the open gap in the middle, and the computer and controls sit under the top deck.</p></div>
  ${opened("front", "The robot from the front with its body covers removed, showing three decks, the LiDAR and the electronics")}
  ${opened("back", "The robot from the back with its body covers removed, showing the PLC, the motor relay and the battery")}
</section>
<section class="band split fill">
  <h2>Size and numbers</h2>
  <div>${sizes()}
  <dl class="specs">${each(c.specs, ([k, v, tag]) => `<div><dt>${k}</dt><dd>${v}${tag ? ` <em>${tag}, not yet ${tag === "calculated" ? "tested" : "measured"}</em>` : ""}</dd></div>`)}</dl></div>
</section>
<section class="band">
  <h2>What happens when it runs</h2>
  ${figures.power ?? ""}
  ${each(c.chains, (ch) => `<div class="chain"><h3>${ch.name}</h3><p>${ch.why}</p><ol>${each(ch.steps, ([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`)}</ol></div>`)}
</section>
<section class="band split">
  <h2>Every major part</h2>
  <div>
    <p class="note">For most parts I make my own version. For the rest I use a proven one and learn how it works. The number is the phase it belongs to, and V2 is version 2.</p>
    ${each(c.parts, ([group, rows]) => `<h3>${group}</h3><ul class="parts">${each(rows, ([name, depth, what, when]) => `<li><b>${name}</b><span>${what}</span><small data-depth="${depth}">${depth === "build" ? "My own" : "Proven one"}</small><small>${/^\d$/.test(when) ? "Phase" : when.startsWith("V") ? "" : "Phases"} ${when}</small></li>`)}</ul>`)}
  </div>
</section>
<section class="band dark">
  <h2>Bought first, then replaced by mine</h2>
  <p class="wide">A bought part runs first, so there is always a working robot and a known result to beat. Mine goes on only after it passes the same test.</p>
  <table class="stack">
    <thead><tr><th>Part</th><th>Starts with</th><th>Then mine</th><th>Swapped in when</th></tr></thead>
    <tbody>${each(c.swaps, (r) => `<tr>${r.map((x, i) => `<td data-l="${["Part", "Starts with", "Then mine", "Swapped in when"][i]}">${i ? x : `<b>${x}</b>`}</td>`).join("")}</tr>`)}</tbody>
  </table>
</section>
<section class="band split">
  <h2>How it stops</h2>
  <div class="prose">
    <p><b>The E-stop never depends on software.</b> Its button breaks the coil circuit of the motor-power relay directly, so it should work even if a program hangs or an output sticks on. The pass test checks this with the PLC's output wired permanently on.</p>
    <p><b>It cuts the arms too.</b> The arms get their power after the same relay, so they drop when the button is pressed. Hands stay out from under them.</p>
    <p><b>The PLC can only take power away.</b> It brings the motors up in order, checks that the relay really opened and closed, watches the voltages and the computer's heartbeat, and stays off after a fault until someone presses reset. It is an ordinary controller, not a safety-rated one.</p>
    <p><b>The wheels stop on silence.</b> If commands stop arriving, each wheel actuator is set to stop by itself.</p>
    <p><b>It drives with its arms folded.</b> With both arms stretched out it could tip on an 8° slope. Folded, that rises to 21°. Both are calculated.</p>
  </div>
</section>
<section class="band split">
  <h2>Still open</h2>
  <dl class="open">${each(c.openQuestions, ([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`)}</dl>
</section>`,
});

page("roadmap.html", {
  title: "Roadmap",
  description: "Six phases from one motor on a bench to a robot that learns from its own runs, each with its goal, what gets built, and the tests that end it.",
  figs: true,
  body: `
${intro("Roadmap", `Six phases take the robot from one motor on a bench to a two-week trial with someone else using it. Phases 2, 3 and 5 overlap, because the parts are bought a few at a time and the training work doesn't need the arms. Each phase has a goal, a build, and tests that decide when it is finished. So far, ${met} of ${tests.length} tests are met. Phase 1 is planned to start on ${long(phases[0].from)}.`)}
${timeline()}
${each(phases, (p) => `<section class="band split phase" id="phase-${p.id}">
  <div class="side"><h2>${p.name}</h2><p class="when">Phase ${p.id}<br>${range(p.from, p.to)}<br>${work(p)}, ${p.state === "planned" ? "not started" : p.state === "now" ? "in progress" : "finished"}</p>${p.id < 5 ? render(`stage-${p.id}`, ["Render of one wheel and its motor, with the rest of the robot faded", "Render of the wheeled base with its decks, LiDAR and electronics, with the arms faded", "Render of the base with the touch fingertips added, with the arms faded", "Render of the whole robot"][p.id - 1], lazy) : ""}</div>
  <div>
    <p class="goal">${p.goal}</p>
    ${figures[p.id] ?? ""}
    <div class="cols two"><div><h3>Build</h3><p>${p.build}</p></div><div><h3>Train</h3><p>${p.train}</p></div></div>
    <h3>Learn</h3><p>${p.learn.join(", ")}.</p>
    <h3>Finished when</h3>${testList(p)}
  </div>
</section>`)}
<section class="band split" id="version-2">
  <h2>Version 2, April to October 2028</h2>
  <dl class="open">${each(c.version2, ([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>
</section>
<section class="band fill">
  <h2>What could go wrong</h2>
  <div class="cols three">${each(c.risks, ([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`)}</div>
</section>
<section class="band split">
  <h2>The course behind it</h2>
  <div class="prose">
    <p>The training half follows <a href="https://rail.eecs.berkeley.edu/deeprlcourse">CS 185, Deep Reinforcement Learning</a>, from UC Berkeley. I'm studying it on my own from the public lectures and homework, not as an enrolled student. Each homework becomes a working piece of the robot: imitation learning trains the arms, policy gradients drive the base, and offline RL improves the policy from saved runs.</p>
  </div>
</section>`,
});

page("findings.html", {
  title: "Findings",
  description: "What I expected, what I found and what changed, including the times I was wrong.",
  body: `
${intro("Findings", "The moments where the evidence changed the plan. Each one says what I expected, what I found, and what I did about it, including the times I was wrong.")}
${each(["Mobile robot", "Robot arm"], (proj) => `<section class="band split"><h2>${proj === "Mobile robot" ? "From planning the mobile robot" : "From building the arm"}</h2><div>${each(c.findings.filter((f) => f.project === proj), (f) => `<article class="finding" id="${f.id}"><h3>${f.title}</h3><small>${long(f.date)}</small>${findingBody(f)}</article>`)}</div></section>`)}
<section class="band fill"><h2>All 32 faults from the arm</h2><p class="wide">The arm's report lists every fault I hit, with its symptom, how I isolated it, the cause and the fix. <a href="${site.armRepo}/blob/main/REPORT.md#7-fault-log">Read the fault log</a></p></section>`,
});

page("log.html", {
  title: "Work log",
  description: "Dated notes on the work as it happens, newest first.",
  body: `
${intro("Work log", "Dated notes on the work as it happens, newest first.")}
<div class="band log">${each(entries, (e) => `<article id="${e.id}"><header><p>${long(e.date)}</p><small>${e.project}</small></header><div class="prose"><h2>${e.title}</h2>${e.html}</div></article>`)}</div>`,
});

page("arm.html", {
  title: "First robot",
  description: "Two SO-101 robot arms built from parts, and a π0.5 model fine-tuned to put tools into a toolbox on its own. Built and tested in six weeks.",
  body: `
${intro("The first robot", "Two SO-101 arms, built from parts between October 3 and November 15, 2026. I move one by hand and the other copies it. From those demonstrations, a model learned to put tools into a box by itself.")}
<section class="band dark figures">${each(c.arm.facts, ([n, t]) => `<p><b>${n}</b><span>${t}</span></p>`)}</section>
<section class="band split">
  <h2>The build</h2>
  <div>
    <p class="prose">I printed every part, set up 12 servos one at a time, wired both arms and calibrated them against each other. Some of the published parts didn't fit the real hardware, so I edited them and test-printed until they did.</p>
    <div class="photos">
      <figure><img src="media/2026-10-12-printing-parts.jpg" width="900" height="960" loading="lazy" alt="Black arm parts on the bed of a 3D printer"><figcaption>Printing, October 12</figcaption></figure>
      <figure><img src="media/2026-10-12-motor-setup-bench.jpg" width="1000" height="1482" loading="lazy" alt="Servo boxes, printed parts and a controller board on a desk"><figcaption>Servo setup, October 12</figcaption></figure>
      <figure><img src="media/2026-10-15-shoulder-assembly.jpg" width="900" height="1120" loading="lazy" alt="The arm's shoulder joint on its printed base"><figcaption>Shoulder assembly, October 15</figcaption></figure>
      <figure><img src="media/2026-11-08-camera-stand.jpg" width="1000" height="1334" loading="lazy" alt="A tall printed camera stand beside the arm and its toolbox"><figcaption>Overhead camera stand, November 8</figcaption></figure>
    </div>
  </div>
</section>
<section class="band split">
  <h2>More data, where it was missing</h2>
  <div>
    <p class="prose">The first model never put away a tool from the right side of the table. Mapping its examples showed why: only 8% of them were there. I recorded 103 more, checked every one, and kept 83.</p>
    <figure><img src="media/2026-11-11-coverage-before-after.jpg" width="1280" height="480" loading="lazy" alt="Tool positions in the training examples, before and after. The right side of the table goes from nearly empty to covered."><figcaption>Where the tools started in the training examples. Right of the box: 8% before, 40% after.</figcaption></figure>
  </div>
</section>
<section class="band split">
  <h2>The result</h2>
  <div>
    <div class="cols two"><div>
      <p>Every model gets the same 20 layouts, in the same order, with the same rules: hands off, 90 seconds, and a pass only when all four tools are in the box.</p>
      <p>The final model put away 42 of 80 tools and passed 3 layouts outright. Every failed trial came down to one skill, closing the gripper on the tool.</p>
      <p>One trial per layout is too few to rank two close models. The next test will repeat fewer layouts.</p></div>
      <div><h3>Tools put away, by area of the table</h3>${zones()}</div></div>
    <figure><img src="media/2026-11-12-layouts-results.jpg" width="1920" height="1152" loading="lazy" alt="Overhead photos of the 20 test layouts with the tools put away in each. Layouts 2, 9 and 10 are full passes."><figcaption>The 20 test layouts, with the tools put away in each. Green is a full pass.</figcaption></figure>
  </div>
</section>
<section class="band fill"><h2>Read the whole thing</h2><p class="wide">The <a href="${site.armRepo}/blob/main/REPORT.md">project report</a> covers the build, the test method and all 32 faults. The <a href="${site.armRepo}/blob/main/BUILD_LOG.md">build log</a> has the day-by-day notes, and the <a href="${site.armRepo}">repository</a> has the code, video and joint data.</p></section>`,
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

This is the first design, as of ${long(site.asOf)}. It was drawn for a low bench. The shoulders will now lean forward so the arms can [reach the floor](../hardware/cad/floor-reach.md). The picture is a render, and none of the base is built. The CAD source and measurements are in [hardware/cad](../hardware/cad).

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
- **It drives with its arms folded.** With both arms stretched out it could tip on an 8° slope. Folded, that rises to 21°. Both are calculated.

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
console.log(`built ${nav.length + 1} pages, ${entries.length} log entries, ${met}/${tests.length} tests met`);
