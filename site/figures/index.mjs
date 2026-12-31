// Draws every figure once at build time, and bundles the code that moves them.
import { readFileSync } from "node:fs";
import * as k from "../anatomy/iso-kit.mjs";
import * as G from "../anatomy/lathe.mjs";
import { lib } from "./lib.mjs";
import * as motor from "./motor.mjs";
import * as base from "./base.mjs";
import * as touch from "./touch.mjs";
import * as arm from "./arm.mjs";
import * as scale from "./scale.mjs";
import * as learn from "./learn.mjs";
import * as power from "./power.mjs";
import { runtime } from "./runtime.mjs";

const all = { 1: motor, 2: base, 3: touch, 4: arm, 5: scale, 6: learn, power };
const L = lib(k, G);

export const figures = Object.fromEntries(Object.entries(all).map(([key, f]) => {
  const m = f.model(k, G, L), { title, hint, caption, label } = f.card;
  const svg = k.figureSvg({ width: m.W, height: m.H, label, body: f.build(m) });
  return [key, `<figure class="figure iso" data-figure="${f.id}">
  <div class="fig-top"><b>${title}</b><p aria-live="off"><output></output><span></span></p></div>
  <div class="iso-stage" tabindex="0" role="application" aria-label="${title}. ${hint}">${svg}</div>
  <figcaption><p>${caption}</p><p class="hint"><b class="try">Try it</b>${hint}</p></figcaption>
</figure>`];
}));

const file = (name) => readFileSync(new URL(`../anatomy/${name}`, import.meta.url), "utf8");
const names = (src) => [...src.matchAll(/^export (?:const|function) (\w+)/gm)].map((x) => x[1]).filter((n) => n !== "ISO_CSS");
const strip = (src) => src.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const kit = file("iso-kit.mjs"), lathe = file("lathe.mjs");
const lean = kit.replace(/^export const ISO_CSS = `[\s\S]*?`;$/m, "");

export const figureJs = `// Built from site/figures. Drawing kit: Anatomy, MIT License, Copyright (c) 2026 Ryan.
const k = (() => {${strip(lean)}
return { ${names(kit).join(", ")} }; })();
const G = (({ cameraOf, iso, pathOf }) => {${strip(lathe)}
return { ${names(lathe).join(", ")} }; })(k);
const L = (${lib.toString()})(k, G);
const figures = {
${Object.values(all).map((f) => `${f.id}: { model: ${f.model.toString()}, live: ${f.live.toString()} }`).join(",\n")}
};
(${runtime.toString()})(k, G, L, figures);
`;

const css = k.ISO_CSS, from = css.indexOf(".iso-svg{display:block"), to = css.indexOf(".iso-figure{margin");
export const figureCss = `/* Line and tone rules from the Anatomy kit, MIT License, Copyright (c) 2026 Ryan. Colours are this site's. */
${css.slice(from, to)}
${readFileSync(new URL("./figures.css", import.meta.url), "utf8")}`;
