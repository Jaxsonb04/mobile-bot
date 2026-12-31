// Fails on broken internal links, missing files, repeated ids, images without alt text and values that did not render.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const pages = Object.fromEntries(readdirSync(dist).filter((f) => f.endsWith(".html")).map((f) => [f, readFileSync(join(dist, f), "utf8")]));
const problems = [];
for (const [name, html] of Object.entries(pages)) {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of ids) if (ids.filter((x) => x === id).length > 1) problems.push(`${name}: id "${id}" is used twice`);
  for (const [, url] of html.matchAll(/(?:href|src|srcset|poster)="([^"]+)"/g)) {
    if (/^https:/.test(url)) continue;
    const [file, hash] = url.split("#");
    const target = file || name;
    if (!existsSync(join(dist, target))) problems.push(`${name}: ${url} does not exist`);
    else if (hash && !new RegExp(`\\sid="${hash}"`).test(pages[target] ?? "")) problems.push(`${name}: ${url} has no such anchor`);
  }
  for (const [tag] of html.matchAll(/<img[^>]*>/g)) if (!/ alt="/.test(tag)) problems.push(`${name}: image without alt text`);
  if (/undefined|\[object|NaN/.test(html)) problems.push(`${name}: a value did not render`);
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`checked ${Object.keys(pages).length} pages, no problems`);
