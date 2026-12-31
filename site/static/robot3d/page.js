// Connects the 3D drawing to the page around it. The model loads only when the drawing is about to be seen.
{
  const root = document.querySelector("[data-viewer]"), $ = (s) => root.querySelector(s), all = (s) => [...root.querySelectorAll(s)];
  const canvas = $("canvas"), wait = $(".wait"), read = $("output"), slider = $("input"), act = $(".act"), tabs = all(".systems button"), panels = all("[data-view]");
  let fig, view = "robot", paused = false, stopped = false;
  const label = () => { const p = view === "power"; act.textContent = p ? (stopped ? "Reset and start" : "Press the E-stop") : paused ? "Play" : "Pause"; act.classList.toggle("stop", p && !stopped); };
  const mark = (name) => all("[data-part-name]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.partName === name));
  const show = (v) => {
    if (view === "power" && stopped) stopped = fig?.stop();
    view = v; mark(null); fig?.view(v); label();
    tabs.forEach((b) => b.setAttribute("aria-pressed", b.dataset.show === v)); panels.forEach((p) => { p.hidden = p.dataset.view !== v; });
  };
  tabs.forEach((b) => b.addEventListener("click", () => show(b.dataset.show)));
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-part-name]"); if (!b) return; const on = b.getAttribute("aria-pressed") !== "true", n = on ? b.dataset.partName : null; mark(n); fig?.select(n); });
  slider.addEventListener("input", () => fig?.apart(slider.value / 100));
  act.addEventListener("click", () => { if (!fig) return; if (view === "power") stopped = fig.stop(); else paused = !fig.play(); label(); });
  const rgb = (el, prop) => { const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.fillStyle = getComputedStyle(el)[prop]; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => x / 255); };
  const paint = () => { const bg = rgb($(".view"), "backgroundColor"), dark = bg[0] < 0.5 ? 1 : 0; fig?.theme({ bg, dark, ink: dark ? [0.85, 0.83, 0.81] : [0.12, 0.1, 0.09], paper: dark ? [0.19, 0.17, 0.155] : [1, 1, 1] }); };
  const load = async () => {
    try {
      await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "robot3d/anatomy.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
      fig = await RobotAnatomy.mount(canvas, { data: "robot3d/robot.json", view, onReadout: (s) => { if (read.textContent !== s) read.textContent = s; }, onApart: (x) => { slider.value = x * 100; }, onPart: (p) => mark(p && p.name) });
      paint(); fig.view(view); wait.hidden = true;
    } catch (e) { wait.textContent = e.message === "webgl2" ? "This drawing needs WebGL 2, which this browser has turned off. The pictures below show the same parts." : "The drawing couldn't load. The pictures below show the same parts."; }
  };
  new IntersectionObserver((list, me) => { if (list.some((x) => x.isIntersecting)) { me.disconnect(); load(); } }, { rootMargin: "400px 0px" }).observe(root);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => setTimeout(paint, 60));
  new MutationObserver(() => setTimeout(paint, 60)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  label();
}
