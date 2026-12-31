// Runs in the browser: moves a figure only while it is on screen, and holds it still when the reader prefers that.
export const runtime = (k, G, L, figures) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  for (const root of document.querySelectorAll("[data-figure]")) {
    const f = figures[root.dataset.figure]; if (!f) continue;
    const m = f.model(k, G, L), stage = root.querySelector(".iso-stage"), svg = stage.querySelector("svg");
    const out = root.querySelector("output"), note = root.querySelector(".fig-top span");
    const parts = Object.fromEntries([...svg.querySelectorAll("[data-part]")].map((el) => [el.dataset.part, el]));
    let onPoint, onKey, onPress, tour, step, frame = 0, last = 0, clock = 0, idle = 0, seen = false, touched = false, left = 0;
    const kick = (s = 3) => { left = s; if (!frame && seen) { last = 0; frame = requestAnimationFrame(tick); } };
    const hands = () => { touched = true; clearTimeout(idle); idle = setTimeout(() => { touched = false; clock = 0; kick(); }, 6000); kick(6); };
    const tick = (now) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60; last = now; left -= dt;
      if (!touched && !calm.matches && tour) { clock += dt; tour(clock); }
      step(dt);
      frame = seen && (!calm.matches || left > 0) ? requestAnimationFrame(tick) : 0;
    };
    const io = {
      parts, svg,
      set: (name, html) => { parts[name].innerHTML = html; },
      move: (name, by) => parts[name].setAttribute("transform", k.translateAlong(m.K.P, by)),
      say: (a, b = "") => { if (out.textContent !== a) out.textContent = a; if (note.textContent !== b) note.textContent = b; },
      steer: (point, key) => { onPoint = point; onKey = key; },
      press: (fn) => { onPress = fn; stage.style.cursor = "pointer"; },
      tour: (fn) => { tour = fn; },
      frame: (fn) => { step = fn; },
      calm,
    };
    f.live(m, io);
    const place = (e) => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
    stage.addEventListener("pointermove", (e) => { if (onPoint) { onPoint(...place(e)); hands(); } });
    stage.addEventListener("click", (e) => { if (onPoint) onPoint(...place(e)); if (onPress) onPress(...place(e)); hands(); });
    stage.addEventListener("keydown", (e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (dir && onKey) onKey(dir[0] || -dir[1], dir); else if ((e.key === "Enter" || e.key === " ") && onPress) onPress(); else return;
      e.preventDefault(); hands();
    });
    step(1 / 60);
    new IntersectionObserver((list) => { seen = list.at(-1).isIntersecting; if (seen) kick(0.1); }, { rootMargin: "60px 0px" }).observe(stage);
  }
};
