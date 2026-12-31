// Connects the 3D drawing to the page around it. Until it runs, and wherever it can't, a picture of the robot stands in its place.
(() => {
  const root = document.querySelector("[data-viewer]"), $ = (s) => root.querySelector(s), all = (s) => Array.from(root.querySelectorAll(s));
  const wait = $(".wait"), read = $("output"), slider = $(".slide input"), act = $(".act"), load = $(".load"), tabs = all("[data-show]"), panels = all("[data-view]");
  let canvas = $("canvas"), fig, opt, view = "robot", paused = false, stopped = false, forced = false, busy = false;
  const wide = matchMedia("(min-width: 1100px)");
  const label = () => { const p = view === "power"; act.textContent = p ? (stopped ? "Reset and start" : "Press the E-stop") : paused ? "Play" : "Pause"; };
  const mark = (name) => all("[data-part-name]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.partName === name));
  const show = (v) => {
    if (view === "power" && stopped) stopped = fig ? fig.stop() : false;
    view = v; mark(null); if (fig) fig.view(v); label();
    tabs.forEach((b) => { const on = b.dataset.show === v; b.setAttribute("aria-pressed", on); if (on && b.parentElement.scrollWidth > b.parentElement.clientWidth) b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" }); });
    panels.forEach((p) => { p.hidden = p.dataset.view !== v; });
  };
  tabs.forEach((b) => b.addEventListener("click", () => show(b.dataset.show)));
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-part-name]"); if (!b) return; const on = b.getAttribute("aria-pressed") !== "true", n = on ? b.dataset.partName : null; mark(n); if (fig) fig.select(n); });
  slider.addEventListener("input", () => fig && fig.apart(slider.value / 100));
  act.addEventListener("click", () => { if (!fig) return; if (view === "power") stopped = fig.stop(); else paused = !fig.play(); label(); });

  // The drawing takes its colors from the page, and again when the page turns light or dark.
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const token = (name) => { probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); probe.fillRect(0, 0, 1, 1); return Array.from(probe.getImageData(0, 0, 1, 1).data).slice(0, 3).map((x) => x / 255); };
  const paint = () => { if (!fig) return; const bg = token("--panel"), dark = bg[0] < .5 ? 1 : 0; fig.theme({ bg, dark, ink: dark ? [.78, .74, .69] : [.12, .1, .09], paper: dark ? [.4, .365, .335] : [.98, .97, .95], acc: token("--acc"), data: dark ? [.93, .9, .87] : [.36, .32, .28] }); };

  const rest = (text, button) => { root.classList.remove("live"); wait.textContent = text; load.hidden = !button; if (button) load.textContent = button; };
  const fail = (e) => { if (e && e.message === "webgl2") rest("This browser can't draw the 3D robot. The pictures below show the same parts."); else rest("The 3D robot didn't load. The pictures below show the same parts.", "Try again"); };
  const script = () => window.RobotAnatomy ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "robot3d/anatomy.js"; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("script")); }; document.head.append(s); });
  const late = (ms) => new Promise((_, no) => setTimeout(() => no(new Error("late")), ms));

  // Counts frames for a moment. A slow device gets a coarser drawing first, and the picture back if that isn't enough.
  const pace = () => new Promise((ok) => { let n = 0, from = 0; const f = (t) => { if (document.hidden) { n = 0; from = 0; } else if (!from) from = t; else n++; if (from && t - from > 1100) ok(n / (t - from) * 1000); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const watch = async () => {
    await new Promise((ok) => setTimeout(ok, 500));
    for (const samples of [2e6, 1.1e6]) { if (await pace() > 22) return; opt.maxSamples = samples; fig.wake(); }
    if (await pace() < 7 && !forced) rest("The 3D robot runs slowly on this device, so here is a picture.", "Show it in 3D anyway");
  };
  const start = async () => {
    if (busy) return; busy = true; load.hidden = true; wait.textContent = "Loading the 3D robot";
    try {
      if (!fig) {
        if (!window.WebGL2RenderingContext) throw new Error("webgl2");
        await Promise.race([script(), late(20000)]);
        opt = { data: "robot3d/robot.json", view, get room() { return wide.matches ? [Math.max(.3, 1 - 800 / canvas.clientWidth), .82, .06] : null; }, maxSamples: matchMedia("(hover: none)").matches ? 3e6 : 6.5e6, onReadout: (s) => { if (read.textContent !== s) read.textContent = s; }, onApart: (x) => { slider.value = x * 100; }, onPart: (p) => mark(p && p.name) };
        fig = await Promise.race([RobotAnatomy.mount(canvas, opt), late(45000)]);
        canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); const c = canvas.cloneNode(false); canvas.replaceWith(c); canvas = c; fig = null; rest("The 3D robot stopped.", "Start it again"); }, { once: true });
      }
      paint(); fig.view(view); root.classList.add("live"); label(); watch();
    } catch (e) { fig = null; fail(e); }
    busy = false;
  };
  load.addEventListener("click", () => { forced = true; start(); });
  const net = navigator.connection || {}, light = net.saveData || /2g|3g/.test(net.effectiveType || "") || (navigator.deviceMemory && navigator.deviceMemory < 2);
  if (light) rest("The 3D robot is a 2.4 MB download.", "Load the 3D robot");
  else new IntersectionObserver((list, me) => { if (list.some((x) => x.isIntersecting)) { me.disconnect(); start(); } }, { rootMargin: "400px 0px" }).observe(root);
  const soon = () => setTimeout(paint, 60), night = matchMedia("(prefers-color-scheme: dark)");
  if (night.addEventListener) night.addEventListener("change", soon); else night.addListener(soon);
  new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  label();
})();
