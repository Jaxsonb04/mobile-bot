// Builds the site into dist/, and docs/roadmap.md and docs/findings.md from the same content.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import * as c from "./content/project.mjs";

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

const page = (file, { title, description, body }) => {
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
<meta name="theme-color" content="#ff6b2c">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/BarlowSemiCondensed-Bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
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
    <p>I do the building, wiring and testing by hand. I use Claude Code, an AI coding assistant, to research parts, check plans, and help write software and these pages.</p>
    <p>Arm design by <a href="https://github.com/TheRobotStudio/SO-ARM100">TheRobotStudio</a>. π0.5 by <a href="https://github.com/Physical-Intelligence/openpi">Physical Intelligence</a>. Robot software from <a href="https://github.com/huggingface/lerobot">Hugging Face LeRobot</a>.</p>
    <p>Status as of ${long(site.asOf)}.</p>
  </div>
</footer>
</body>
</html>
`;
  writeFileSync(join(dist, file), html);
};

const intro = (title, text) => `<section class="band intro"><h1>${title}</h1><p>${text}</p></section>`;

// ---------- pieces ----------
const timeline = () => {
  const start = day("2026-10-01"), end = day("2028-08-01"), span = end - start;
  const pct = (d) => ((d - start) / span) * 100;
  const next = (iso) => new Date(day(iso).getTime() + 864e5);
  const bars = each(c.timeline, (t) => {
    const l = pct(day(t.from)), w = pct(next(t.to)) - l;
    return `<li data-state="${t.state}" style="--l:${l.toFixed(3)}%;--w:${w.toFixed(3)}%"><a href="${t.href}"><b>${t.name}</b><span>${range(t.from, t.to)}</span></a></li>`;
  });
  const years = each([["2026-10-01", "Oct 2026"], ["2027-01-01", "Jan 2027"], ["2027-07-01", "Jul 2027"], ["2028-01-01", "Jan 2028"]],
    ([d, label]) => `<i style="--l:${pct(day(d)).toFixed(3)}%">${label}</i>`);
  return `<section class="band track" aria-label="Project timeline">
  <div class="ruler" aria-hidden="true">${years}</div>
  <ol>${bars}</ol>
  <p class="here" style="--l:${pct(day(site.asOf)).toFixed(3)}%"><span>Designing the robot, ${long(site.asOf)}</span></p>
</section>`;
};

const testList = (p) => `<ul class="tests">${each(p.tests, (t) => `<li data-met="${Boolean(t.met)}"><span class="vh">${t.met ? "Met: " : "Not met yet: "}</span>${t.t}</li>`)}</ul>`;

const zones = () => `<div class="zones">${each(c.arm.zones, ([name, got, of, note]) => `<div class="zone"><p><b>${name}</b><span>${got} of ${of}</span></p><div class="bar"><i style="width:${(got / of) * 100}%"></i></div>${note ? `<small>${note}</small>` : ""}</div>`)}</div>`;

const footage = `<figure class="footage">
  <video id="footage" autoplay muted loop playsinline preload="metadata" poster="media/arm-first-pass-wide.jpg" aria-label="Two camera views of the robot arm picking up three bit strips and a screwdriver and putting them into a toolbox">
    <source src="media/arm-first-pass-stacked.mp4" type="video/mp4" media="(max-width: 700px)">
    <source src="media/arm-first-pass-wide.mp4" type="video/mp4">
  </video>
  <button type="button" id="play" aria-controls="footage">Pause</button>
  <figcaption>What my first robot sees while it works: the overhead camera and the one on its wrist. Nobody is controlling it. November 10, 2026, shown at 3× speed.</figcaption>
</figure>
<script>
{
  const v = document.getElementById("footage"), b = document.getElementById("play");
  const label = () => { b.textContent = v.paused ? "Play" : "Pause"; };
  v.addEventListener("play", label); v.addEventListener("pause", label);
  b.addEventListener("click", () => { v.paused ? v.play().catch(() => {}) : v.pause(); });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { v.removeAttribute("autoplay"); v.pause(); }
  label();
}
</script>`;

const findingBody = (f) => `<dl><dt>What I expected</dt><dd>${f.before}</dd><dt>What I found</dt><dd>${f.found}</dd><dt>What changed</dt><dd>${f.after}</dd></dl>`;

// ---------- pages ----------
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(here, "static"), dist, { recursive: true });

page("index.html", {
  title: "Mobile robot by Jaxson Bie",
  description: "A small mobile robot that drives to a tool, picks it up and puts it away, designed and built from the motor up. The design, the roadmap, and what I find along the way.",
  body: `
<section class="band hero">
  <div class="lead">
    <h1>A mobile robot, built from the motor up</h1>
    <p>I built a robot arm that puts tools away on its own, as far as it can reach. Now I'm designing the robot that will carry it across the room: its electronics, its control code, and the training system that teaches it.</p>
  </div>
  ${footage}
</section>
${timeline()}
<section class="band split">
  <h2>Where it stands</h2>
  <div>
    <p class="count"><b>${met} of ${tests.length}</b> pass tests met</p>
    <p class="note">${status.not}</p>
    <dl class="status">
      ${each([["Done", status.done], ["Now", status.now], ["Next", status.next]], ([label, items]) => `<div><dt>${label}</dt><dd>${each(items, ([a, b]) => `<p><b>${a}</b>${b}</p>`)}</dd></div>`)}
    </dl>
  </div>
</section>
<section class="band fill">
  <h2>What it will do</h2>
  <ol class="job">
    <li><b>Drive</b><span>Find its way to a low bench, about 30 cm high.</span></li>
    <li><b>Pick up</b><span>Grasp a tool with the arm, feeling for contact and slip.</span></li>
    <li><b>Carry</b><span>Drive back across the room without dropping it.</span></li>
    <li><b>Put away</b><span>Place it in the toolbox, then go back for the next one.</span></li>
  </ol>
  <p class="after">The robot should weigh about 8 kg by calculation. It runs on 24 V and rolls in any direction on three omni wheels. <a href="robot.html">See the whole robot</a></p>
</section>
<section class="band split">
  <h2>Six phases, each with a test to pass</h2>
  <div>
    <ol class="phases">${each(phases, (p) => `<li><a href="roadmap.html#phase-${p.id}"><b>${p.name}</b><span>${p.goal}</span><small>${range(p.from, p.to)}</small></a></li>`)}</ol>
    <p>The tests are written before the work starts. A phase ends when they pass, not when the date arrives. <a href="roadmap.html">Read the roadmap</a></p>
  </div>
</section>
<section class="band dark">
  <h2>What the first robot proved</h2>
  <div class="cols two">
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
    <div class="cols three teasers">${each(["hours", "battery-voltage", "startup-theory"].map((id) => c.findings.find((f) => f.id === id)), (f) => `<a href="findings.html#${f.id}"><b>${f.title}</b><span>${f.after}</span></a>`)}</div>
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
  description: "The planned robot: three omni wheels, a 24 V power system, a PLC, a Raspberry Pi running ROS 2, and the SO-101 arm. What each part does and which ones I make myself.",
  body: `
${intro("The robot", "A small base on three wheels carries the arm I already built. It drives to a low bench, picks up a tool, and brings it back to the toolbox. This is the plan. The full 3D design is being drawn now, and none of the base is built.")}
<section class="band split">
  <h2>At a glance</h2>
  <dl class="specs">${each(c.specs, ([k, v, tag]) => `<div><dt>${k}</dt><dd>${v}${tag ? ` <em>${tag}, not yet tested</em>` : ""}</dd></div>`)}</dl>
</section>
<section class="band fill">
  <h2>How it works</h2>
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
  <h2>Safety</h2>
  <div class="prose">
    <p><b>The E-stop never depends on software.</b> Its button breaks the coil circuit of the motor-power relay directly, so it works even if a program hangs or an output sticks on. The pass test proves this with the PLC's output wired permanently on.</p>
    <p><b>The PLC can only take power away.</b> It brings the motors up in order, checks that the relay really opened and closed, watches the voltages and the computer's heartbeat, and stays off after a fault until someone presses reset. It is an ordinary controller, not a safety-rated one.</p>
    <p><b>The wheels stop on silence.</b> If commands stop arriving, each wheel actuator stops by itself.</p>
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
  body: `
${intro("Roadmap", `Six phases take the robot from one motor on a bench to a two-week trial with someone else using it. Each phase has a goal, a build, and tests that decide when it is finished. So far, ${met} of ${tests.length} tests are met. Phase 1 is planned to start on ${long(phases[0].from)}.`)}
${timeline()}
${each(phases, (p) => `<section class="band split phase" id="phase-${p.id}">
  <div><h2>${p.name}</h2><p class="when">Phase ${p.id}<br>${range(p.from, p.to)}<br>${p.weeks} weeks, ${p.state === "planned" ? "not started" : p.state === "now" ? "in progress" : "finished"}</p></div>
  <div>
    <p class="goal">${p.goal}</p>
    <div class="cols two"><div><h3>Build</h3><p>${p.build}</p></div><div><h3>Train</h3><p>${p.train}</p></div></div>
    <h3>Learn</h3><p>${p.learn.join(", ")}.</p>
    <h3>Finished when</h3>${testList(p)}
  </div>
</section>`)}
<section class="band split" id="version-2">
  <h2>Version 2, January to July 2028</h2>
  <dl class="open">${each(c.version2, ([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>
</section>
<section class="band fill">
  <h2>What could go wrong</h2>
  <div class="cols three">${each(c.risks, ([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`)}</div>
</section>
<section class="band split">
  <h2>The course behind it</h2>
  <div class="prose">
    <p>The training half follows <a href="https://rail.eecs.berkeley.edu/deeprlcourse">CS 185, Deep Reinforcement Learning</a>, from UC Berkeley. I'm studying it on my own from the public lectures and homework, not as an enrolled student. Each homework becomes a working piece of the robot: imitation learning trains the arm, policy gradients drive the base, and offline RL improves the policy from saved runs.</p>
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

${range(p.from, p.to)} · ${p.weeks} weeks

**${p.goal}**

- **Build:** ${p.build}
- **Train:** ${p.train}
- **Learn:** ${p.learn.join(", ")}.

Finished when:

${p.tests.map((t) => `- [${t.met ? "x" : " "}] ${t.t}`).join("\n")}
`).join("\n")}
## Version 2, January to July 2028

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
console.log(`built ${nav.length + 1} pages, ${entries.length} log entries, ${met}/${tests.length} tests met`);
