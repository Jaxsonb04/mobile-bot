// Everything on the page works without this file except the shortcuts it adds. Nothing here is a library.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const root = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 699px)");
  const hear = (q, fn) => (q.addEventListener ? q.addEventListener("change", fn) : q.addListener(fn));
  const mouse = (fn) => (e) => { if (e.pointerType === "mouse") fn(e); };

  // Light or dark. The page follows the device by itself. This adds the browser's bar color, and data-theme for the pictures.
  const night = matchMedia("(prefers-color-scheme: dark)"), nights = $$("source[media*=dark]");
  const paint = () => {
    const set = root.dataset.theme, dark = set === "dark" || (set !== "light" && night.matches);
    $("meta[name=theme-color]").content = dark ? "#1b1917" : "#faf9f7";
    for (const s of nights) s.media = !set ? "(prefers-color-scheme: dark)" : dark ? "all" : "not all";
  };
  hear(night, paint);
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  paint();

  // Menus
  const menus = $$("[data-pop]").map((b) => [b, document.getElementById(b.dataset.pop)]);
  const close = (except) => { for (const [b, p] of menus) if (p !== except) { p.classList.remove("on"); b.setAttribute("aria-expanded", "false"); } };
  for (const [b, p] of menus) {
    b.addEventListener("click", () => { const on = !p.classList.contains("on"); close(p); p.classList.toggle("on", on); b.setAttribute("aria-expanded", on); if (on) { const a = $("a[aria-current]", p) || $("a", p); if (a) a.focus({ preventScroll: true }); } });
    p.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
    p.addEventListener("focusout", (e) => { if (e.relatedTarget && !p.contains(e.relatedTarget) && e.relatedTarget !== b) close(); });
  }
  for (const el of document.body.children) el.addEventListener("click", () => {}); // iOS only sends a click from a plain area if something under body listens for it
  addEventListener("click", (e) => { if (!e.target.closest(".pop, [data-pop]")) close(); });
  addEventListener("keydown", (e) => { if (e.key !== "Escape") return; const open = menus.find(([, p]) => p.classList.contains("on")); if (open) { close(); open[0].focus(); } });

  // Where you are: names the section in the middle of the window, fills the ring, and marks the contents list.
  const spy = $$("[data-spy]").filter((s) => s.id), marks = $$("#toc a, .side-toc a"), side = $(".side .stage"), sideToc = $(".side") || $(".with-toc > .side-toc");
  let here = null, waiting = false;
  const where = () => {
    waiting = false;
    const max = root.scrollHeight - innerHeight, seen = spy.filter((s) => s.offsetParent !== null || s.getClientRects().length);
    let at = seen[0];
    for (const s of seen) if (s.getBoundingClientRect().top < innerHeight * .45) at = s;
    if (scrollY >= max - 4 && scrollY > 0) at = seen[seen.length - 1];
    $(".ring").style.setProperty("--read", max > 0 ? Math.min(1, scrollY / max) : 0);
    if (!at || at === here) return;
    here = at;
    $("#now").textContent = at.dataset.now || at.dataset.spy;
    for (const a of marks) {
      if (a.hash !== "#" + at.id) { a.removeAttribute("aria-current"); continue; }
      a.setAttribute("aria-current", "true");
      if (sideToc && sideToc.contains(a) && sideToc.scrollHeight > sideToc.clientHeight) sideToc.scrollTop = a.offsetTop - sideToc.clientHeight / 2;
    }
    if (side) stageOn(side, at.dataset.stage || 4, at.dataset.stage ? at.dataset.spy : "");
  };
  const soon = () => { if (!waiting) { waiting = true; requestAnimationFrame(where); } };

  // Small cards on terms and menu links: hover and focus are CSS. This adds tap and Escape, and keeps the card inside the window.
  const has = $$(".has");
  const place = (h) => {
    const w = $(".tip", h).offsetWidth, r = h.firstElementChild.getBoundingClientRect(), left = r.left + r.width / 2 - w / 2, edge = root.clientWidth - 16;
    h.style.setProperty("--shift", `${Math.max(16 - left, 0) + Math.min(edge - left - w, 0)}px`);
  };
  for (const h of has) {
    for (const on of ["pointerenter", "focusin"]) h.addEventListener(on, () => place(h));
    for (const out of ["pointerleave", "focusout"]) h.addEventListener(out, () => { delete h.dataset.mute; });
  }
  addEventListener("click", (e) => {
    const b = e.target.closest(".term"), h = b && b.parentElement;
    for (const o of has) if (o !== h) delete o.dataset.open;
    if (h) { place(h); if ("open" in h.dataset) delete h.dataset.open; else h.dataset.open = ""; }
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    for (const h of has) { delete h.dataset.open; if (h.matches(":hover, :focus-within")) h.dataset.mute = ""; }
  });

  // Dots on a robot picture. A dot and its row open the same card. The row, or the plain list, is the keyboard route.
  const ease = "cubic-bezier(.22,1,.36,1)";
  for (const bot of $$(".spots")) {
    const dots = $$(".dot[data-f]", bot), layer = $(".dots", bot), rows = $$(".rows button", bot), one = bot.matches(".opened") && $(".card", bot);
    let shown = null, pinned = false, later;
    const hide = () => {
      clearTimeout(later);
      if (shown === null) return;
      for (const el of $$(".on", bot)) {
        el.classList.remove("on");
        if (el.matches("button")) el.setAttribute("aria-expanded", "false");
      }
      layer.classList.remove("busy"); shown = null; pinned = false;
    };
    const show = (f, from, preview = false) => {
      clearTimeout(later);
      if (shown === f && preview) return;
      hide(); shown = f;
      const card = one || document.getElementById(f), mine = dots.filter((d) => d.dataset.f === f), row = $(`[data-f="${f}"]:not(.dot)`, bot);
      if (one) one.innerHTML = row.innerHTML;
      for (const el of [row, ...mine]) if (el) el.classList.add("on");
      if (mine.length) layer.classList.add("busy");
      if (preview) return;
      if (!one) row.setAttribute("aria-expanded", "true");
      card.classList.add("on");
      if (narrow.matches) return;
      const b = bot.getBoundingClientRect(), dot = from && from.matches(".dot") ? from : mine[0], a = (dot || row).getBoundingClientRect();
      let x = dot ? a.left + a.width / 2 - 135 : a.left - 282, y = dot ? a.bottom - 4 : a.top - 10;
      if (y + card.offsetHeight > innerHeight - 8 && dot) y = a.top - card.offsetHeight + 4;
      y = Math.max(76, Math.min(y, innerHeight - card.offsetHeight - 8));
      x = Math.max(16, Math.min(x, root.clientWidth - 286));
      card.style.left = x - b.left + "px"; card.style.top = y - b.top + "px";
    };
    const leave = mouse(() => { if (!pinned) { clearTimeout(later); later = setTimeout(hide, 180); } });
    for (const el of [...rows, ...dots]) {
      const f = el.dataset.f;
      el.addEventListener("pointerenter", mouse(() => { if (!pinned) show(f, el, !one); }));
      el.addEventListener("pointerleave", leave);
      el.addEventListener("focus", () => { if (el.matches(":focus-visible")) show(f, el, !one); });
      el.addEventListener("blur", hide);
      el.addEventListener("click", () => { if (pinned && shown === f) return hide(); show(f, el); pinned = true; });
    }
    if (one) for (const li of $$("li[data-f]", bot)) {
      const lit = (on) => mouse(() => { for (const d of dots) if (d.dataset.f === li.dataset.f) d.classList.toggle("on", on); layer.classList.toggle("busy", on); });
      li.addEventListener("pointerenter", lit(true)); li.addEventListener("pointerleave", lit(false));
    }
    for (const card of $$(".card", bot)) { card.addEventListener("pointerenter", () => clearTimeout(later)); card.addEventListener("pointerleave", leave); }
    addEventListener("click", (e) => { if (!e.target.closest(".rows button, .dot, .card")) hide(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
    addEventListener("resize", hide);
    const turn = () => {
      const pick = $("[name=group]:checked", bot);
      if (!pick) return;
      hide();
      for (const el of $$("[data-g]", bot)) el.hidden = el.dataset.g !== pick.value;
    };
    for (const pick of $$("[name=group]", bot)) pick.addEventListener("change", turn);
    turn(); // a browser may restore an earlier choice when you come back
  }
  if (narrow.matches) for (const d of $$(".legend")) d.open = false;

  // Video: plays by itself only when motion is welcome, and only while you can see it.
  const film = $("#film");
  if (film) {
    const play = $("#play"), small = matchMedia("(max-width: 700px)");
    const label = () => {
      play.classList.toggle("paused", film.paused);
      play.title = film.paused ? "Play video" : "Pause video";
      play.setAttribute("aria-label", play.title);
    };
    film.addEventListener("play", label); film.addEventListener("pause", label);
    let auto = !still.matches, visible = false;
    const go = () => { const p = film.play(); if (p) p.catch(() => {}); };
    // Some browsers ignore media on a video source, and none of them look again when the window changes.
    const fit = () => {
      const want = `media/arm-first-pass-${small.matches ? "stacked" : "wide"}`, was = film.currentSrc || "";
      film.poster = want + ".jpg";
      if (was.includes(want)) return;
      const on = !film.paused; film.src = want + ".mp4"; if (on) go();
    };
    hear(small, fit); film.addEventListener("loadedmetadata", fit, { once: true });
    if (small.matches) film.poster = "media/arm-first-pass-stacked.jpg";
    play.addEventListener("click", () => { auto = film.paused; auto ? go() : film.pause(); });
    const sync = () => visible && auto ? go() : film.pause();
    hear(still, () => { if (still.matches) { auto = false; sync(); } });
    new IntersectionObserver(([x]) => { visible = x.isIntersecting; sync(); }).observe(film);
  }

  // Test layouts: the pictures sit in one 5 by 4 sheet of 384 x 288 px tiles.
  const zones = $(".zones");
  if (zones) {
    const show = (r) => {
      const i = r.value - 1, x = i % 5 * 384 + 4, y = Math.floor(i / 5) * 288 + 32, p = $("#peek");
      p.style.backgroundPosition = `${x / (1920 - 376) * 100}% ${y / (1152 - 252) * 100}%`;
      p.setAttribute("aria-label", `Overhead photo of layout ${r.value}, with the tools on the table`);
      $("#peek-a").textContent = `Layout ${r.value}: ${r.dataset.got} of 4 tools put away`;
      $("#peek-b").textContent = r.dataset.zone;
    };
    const picked = () => show($("[name=layout]:checked"));
    for (const t of $$(".tile")) { t.addEventListener("pointerenter", mouse(() => show($("input", t)))); t.addEventListener("change", picked); }
    zones.addEventListener("pointerleave", picked);
    picked();
  }

  // Phases: the robot shows what a phase adds.
  function stageOn(stage, n, text) {
    $$("picture", stage).forEach((p, i) => p.classList.toggle("on", i + 1 === +n));
    $(".cap", stage).textContent = text;
  }
  for (const list of $$(".list")) {
    const rows = $$(":scope > li", list), stage = $(".stage", list.closest("section"));
    const view = (li) => stageOn(stage, li.dataset.stage, `Phase ${$("i", li).textContent}: ${$(".name", li).textContent}`);
    const opened = () => rows.find((li) => $("[aria-expanded=true]", li)) || rows[0];
    const set = (li, on) => { const fold = $(".fold", li); $("button", li).setAttribute("aria-expanded", on); fold.classList.toggle("open", on); fold.inert = !on; };
    for (const li of rows) {
      const b = $("button, a", li);
      if (b.matches("button")) { set(li, li === rows[0]); b.addEventListener("click", () => { const was = b.getAttribute("aria-expanded") === "true"; for (const o of rows) set(o, o === li && !was); view(li); }); }
      b.addEventListener("pointerenter", mouse(() => view(li)));
      b.addEventListener("focus", () => view(li));
      b.addEventListener("pointerleave", () => view(opened()));
    }
    view(rows[0]);
  }

  // Tabs
  for (const list of $$("[role=tablist]")) {
    const tabs = $$("[role=tab]", list), show = (t) => { for (const o of tabs) { const on = o === t; o.setAttribute("aria-selected", on); o.tabIndex = on ? 0 : -1; document.getElementById(o.getAttribute("aria-controls")).hidden = !on; } };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(t));
      t.addEventListener("keydown", (e) => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const n = tabs[(to + tabs.length) % tabs.length]; show(n); n.focus(); });
    });
    show(tabs[0]);
  }

  // Filters
  const filter = (name, attr, sets) => {
    const picks = $$(`[name=${name}]`), run = () => {
      const want = picks.find((p) => p.checked).value;
      for (const el of $$(`main [data-${attr}]`)) el.hidden = want !== "all" && el.dataset[attr] !== want;
      for (const s of $$(sets)) s.hidden = !$$(`[data-${attr}]`, s).some((el) => !el.hidden);
      for (const a of marks) { const t = document.getElementById(a.hash.slice(1)); a.parentElement.hidden = Boolean(t && t.hidden); }
      soon();
    };
    if (picks.length) { for (const p of picks) p.addEventListener("change", run); run(); }
  };
  filter("depth", "depth", ".part-set");
  filter("project", "project", ".none");

  // A link to one finding opens it, and shows it if the filter had hidden it.
  const arrive = () => {
    let el; try { el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; }
    if (!el) return;
    if (el.hidden || el.closest("[hidden]")) { const all = $("[name=project][value=all]"); if (all) { all.checked = true; all.dispatchEvent(new Event("change")); } }
    if (el.matches("details")) { el.open = true; el.scrollIntoView(); }
  };
  addEventListener("hashchange", arrive); arrive();
  let wasOpen = [];
  addEventListener("beforeprint", () => { wasOpen = $$("details:not([open])"); for (const d of wasOpen) { d.dataset.name = d.getAttribute("name") || ""; d.removeAttribute("name"); d.open = true; } });
  addEventListener("afterprint", () => { for (const d of wasOpen) { d.open = false; if (d.dataset.name) d.setAttribute("name", d.dataset.name); } });
  // One open at a time, also where the browser doesn't do it from the name.
  for (const d of $$("details[name]")) d.addEventListener("toggle", () => { if (d.open && d.getAttribute("name")) for (const o of $$(`details[name="${d.getAttribute("name")}"]`)) if (o !== d) o.open = false; });

  // The slope
  for (const f of $$(".ramp-view")) for (const i of $$("input", f)) i.addEventListener("change", () => { f.dataset.pose = i.value; });

  // Before and after
  for (const c of $$(".compare")) $("input", c).addEventListener("input", (e) => c.style.setProperty("--at", e.target.value + "%"));

  // Photos open larger. Without this, the link opens the file.
  const photos = $$("[data-zoom]");
  if (photos.length && window.HTMLDialogElement) {
    const box = document.createElement("dialog"); box.innerHTML = `<img alt=""><p></p><button type="button">Close</button>`; box.setAttribute("aria-label", "Photo"); document.body.append(box);
    for (const a of photos) a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); const im = $("img", a), cap = $("figcaption", a.parentElement);
      $("img", box).src = a.href; $("img", box).alt = im.alt; $("p", box).textContent = cap ? cap.textContent : ""; box.showModal();
    });
    box.addEventListener("click", (e) => { if (e.target.localName !== "img") box.close(); });
  }

  addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon); addEventListener("load", soon); where();

  // Entrances: everything is visible by default, and plays its entrance once as it comes into view.
  if (!root.animate) return;
  const rise = (el, delay = 0) => el.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay, easing: ease, fill: "backwards" });
  const enter = (sel, run) => {
    const io = new IntersectionObserver((xs) => { for (const x of xs) if (x.isIntersecting) { io.unobserve(x.target); if (!still.matches) run(x.target); } });
    for (const el of $$(sel)) if (el.getBoundingClientRect().top > innerHeight) io.observe(el);
  };
  enter("main h2:not(.model h2), .head > p, .film, .job figure, .score, .tip-over > div, .compare, .figure, .opened, #size figure", (el) => rise(el));
  enter(".rail, .steps, .explore ul, .cards, .photos, .trio", (el) => Array.from(el.children).forEach((k, i) => rise(k, i * 90)));
  enter(".zones", (el) => $$(".on", el).forEach((k, i) => k.animate([{ transform: "scale(0)" }, { transform: "none" }], { duration: 450, delay: 150 + i * 22, easing: ease, fill: "backwards" })));
  enter(".tilt", (el) => el.animate([{ transform: "rotate(0)" }, { transform: getComputedStyle(el).transform }], { duration: 1300, delay: 350, easing: ease, fill: "backwards" }));
})();
