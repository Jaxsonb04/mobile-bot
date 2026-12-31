// Connects the 3D drawing to the page around it. Until it runs, and wherever it can't, a picture of the robot stands in its place.
(() => {
  const root = document.querySelector("[data-viewer]"), $ = (s) => root.querySelector(s), all = (s) => Array.from(root.querySelectorAll(s));
  const wait = $(".wait"), read = $("output"), slider = $(".slide input"), act = $(".act"), stop = $(".stop"), load = $(".load"), tabs = all("[data-show]"), panels = all("[data-view]");
  let canvas = $("canvas"), fig, opt, view = "robot", paused = matchMedia("(prefers-reduced-motion: reduce)").matches, stopped = false, forced = false, busy = false;
  const wide = matchMedia("(min-width: 1100px)");
  const label = () => {
    stop.hidden = view !== "power";
    act.hidden = !stop.hidden;
    stop.textContent = stopped ? "Reset" : "E-stop";
    act.classList.toggle("paused", paused);
    act.title = paused ? "Play animation" : "Pause animation";
    act.setAttribute("aria-label", act.title);
  };
  const mark = (name) => all("[data-part-name]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.partName === name));
  const show = (v) => {
    if (v === view) return;
    stopped = false;
    $(".model-card").scrollTop = 0;
    view = v; mark(null); if (fig) fig.view(v); label();
    for (const b of tabs) b.setAttribute("aria-pressed", b.dataset.show === v);
    panels.forEach((p) => { p.hidden = p.dataset.view !== v; });
  };
  tabs.forEach((b) => b.addEventListener("click", () => show(b.dataset.show)));
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-part-name]"); if (!b) return; const on = b.getAttribute("aria-pressed") !== "true", n = on ? b.dataset.partName : null; mark(n); if (fig) fig.select(n); });
  slider.addEventListener("input", () => fig && fig.apart(slider.value / 100));
  act.addEventListener("click", () => fig?.play());
  stop.addEventListener("click", () => { if (fig) { stopped = fig.stop(); label(); } });

  // The drawing takes its colors from the page, and again when the page turns light or dark.
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const token = (name) => { probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); probe.fillRect(0, 0, 1, 1); return Array.from(probe.getImageData(0, 0, 1, 1).data).slice(0, 3).map((x) => x / 255); };
  const paint = () => { if (!fig) return; const bg = token("--panel"), dark = bg[0] < .5 ? 1 : 0; fig.theme({ bg, dark, ink: dark ? [.78, .74, .69] : [.12, .1, .09], paper: dark ? [.4, .365, .335] : [.98, .97, .95], acc: token("--acc"), data: dark ? [.93, .9, .87] : [.36, .32, .28] }); };

  const rest = (text, button) => { root.classList.remove("live"); wait.textContent = text; load.hidden = !button; if (button) load.textContent = button; };
  const fail = (e) => { if (e && e.message === "webgl2") rest("3D unavailable. Explore the parts below."); else rest("3D model unavailable.", "Try again"); };
  const script = () => window.RobotAnatomy ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "robot3d/anatomy.js"; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("script")); }; document.head.append(s); });
  const late = (ms) => new Promise((_, no) => setTimeout(() => no(new Error("late")), ms));

  // Counts frames for a moment. A slow device gets a coarser drawing first, and the picture back if that isn't enough.
  const pace = () => new Promise((ok) => { let n = 0, from = 0; const f = (t) => { if (document.hidden) { n = 0; from = 0; } else if (!from) from = t; else n++; if (from && t - from > 1100) ok(n / (t - from) * 1000); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const watch = async () => {
    await new Promise((ok) => setTimeout(ok, 500));
    for (const samples of [2e6, 1.1e6]) {
      if (paused || !fig) return;
      if (opt.maxSamples <= samples) continue;
      if (await pace() > 22 || paused || !fig) return;
      opt.maxSamples = samples;
      fig.wake();
    }
    if (await pace() < 7 && fig && !forced && !paused) {
      fig.play(false);
      rest("3D playback is slow on this device.", "Show in 3D");
    }
  };
  const start = async () => {
    if (busy) return; busy = true; load.hidden = true; wait.textContent = "Loading 3D model";
    try {
      if (!fig) {
        if (!window.WebGL2RenderingContext || !canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })) throw new Error("webgl2");
        const [, data] = await Promise.race([
          Promise.all([script(), fetch("robot3d/robot.json").then(r => r.json())]), late(45000)
        ]);
        opt = { data, view, onPlay: (on) => { paused = !on; label(); }, get room() { return wide.matches ? [Math.max(.3, 1 - 800 / canvas.clientWidth), .82, .06] : null; }, maxSamples: matchMedia("(hover: none)").matches ? 1.8e6 : 3e6, onReadout: (s) => { if (read.textContent !== s) read.textContent = s; }, onApart: (x) => { slider.value = x * 100; }, onPart: (p) => mark(p && p.name) };
        fig = await RobotAnatomy.mount(canvas, opt);
        delete opt.data;
        canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); const c = canvas.cloneNode(false); canvas.replaceWith(c); canvas = c; fig = null; rest("The 3D robot stopped.", "Start it again"); }, { once: true });
      }
      paint(); fig.view(view);
      if (forced && !matchMedia("(prefers-reduced-motion: reduce)").matches) paused = false;
      if (paused) { fig.play(false); fig.wake(); } else fig.play(true);
      root.classList.add("live"); label(); watch();
    } catch (e) { fig = null; fail(e); }
    busy = false;
  };
  root.addEventListener("pointerdown", () => { forced = true; });
  root.addEventListener("keydown", () => { forced = true; });
  load.addEventListener("click", () => { forced = true; start(); });
  const net = navigator.connection || {}, light = net.saveData || /2g|3g/.test(net.effectiveType || "") || (navigator.deviceMemory && navigator.deviceMemory < 2);
  if (light) rest("The 3D robot is a 2.4 MB download.", "Load the 3D robot");
  else new IntersectionObserver((list, me) => { if (list.some((x) => x.isIntersecting)) { me.disconnect(); start(); } }, { rootMargin: "400px 0px" }).observe(root);
  const soon = () => setTimeout(paint, 60), night = matchMedia("(prefers-color-scheme: dark)");
  if (night.addEventListener) night.addEventListener("change", soon); else night.addListener(soon);
  new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  label();
})();
