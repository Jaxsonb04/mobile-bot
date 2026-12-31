// Light and dark without the light-dark() function, which older browsers don't have.
// Every light-dark(a, b) in a stylesheet becomes a variable that is set once for each mode.
// The page follows the device. data-theme="light" or "dark" on <html> wins over it.
export const modes = (css) => {
  const seen = new Map();
  let out = "", at = 0;
  for (;;) {
    const start = css.indexOf("light-dark(", at);
    if (start < 0) { out += css.slice(at); break; }
    let i = start + 11, depth = 1, comma = -1;
    for (; depth; i++) { if (css[i] === "(") depth++; else if (css[i] === ")") depth--; else if (css[i] === "," && depth === 1 && comma < 0) comma = i; }
    const pair = [css.slice(start + 11, comma).trim(), css.slice(comma + 1, i - 1).trim()], key = pair.join("|");
    if (!seen.has(key)) seen.set(key, [`--m${seen.size}`, ...pair]);
    out += css.slice(at, start) + `var(${seen.get(key)[0]})`;
    at = i;
  }
  const all = [...seen.values()], set = (n) => all.map((v) => `${v[0]}:${v[n]}`).join(";");
  return (prefix) => (`:root{color-scheme:light;${set(1)}}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){color-scheme:dark;${set(2)}}}
:root[data-theme=dark]{color-scheme:dark;${set(2)}}
` + out).replace(/--m(\d+)/g, `--${prefix}$1`);
};
