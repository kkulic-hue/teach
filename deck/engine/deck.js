/* =====================================================================
   You are the expert. Claude is the tool. - slide engine
   No network, no fetch: works over file://, http(s), USB, and SCORM.
   ===================================================================== */
(function () {
  "use strict";
  var DECK_TITLE = "You are the expert. Claude is the tool.";
  var W = 1920, H = 1080;

  var deck = document.getElementById("deck");
  var stage = deck && deck.querySelector(".stage");
  if (!stage) return;
  var slides = Array.prototype.slice.call(stage.querySelectorAll("section.slide"));
  var N = slides.length;
  if (!N) return;

  var cur = -1;          // current slide index
  var isSafari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent || "");
  /* SHORT mode (default) skips slides marked data-optional="1"; S toggles FULL mode. */
  var full = false;
  full = true; try { full = localStorage.getItem("dk-full-mode") !== "0"; } catch (e) {}
  slides.forEach(function (s) { var o = s.getAttribute("data-optional"); s._opt = o !== null && o !== "0" && o !== "false"; });
  function skipped(i) { return !full && slides[i]._opt; }
  function nextIdx(i, dir) { for (var k = i + dir; k >= 0 && k < N; k += dir) if (!skipped(k)) return k; return -1; }
  var startedAt = Date.now();

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function titleOf(s) { var t = s.querySelector(".title") || s.querySelector("h1,h2"); return t ? t.textContent.replace(/\s+/g, " ").trim() : (s.id || "Slide"); }
  function notesOf(s) { var n = s.querySelector("aside.notes,.notes"); return n ? n.innerHTML : ""; }

  /* ---------------- scaling ---------------- */
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var k = Math.min(vw / W, vh / H);
    var x = (vw - W * k) / 2, y = (vh - H * k) / 2;
    stage.style.transform = "translate(" + x + "px," + y + "px) scale(" + k + ")";
  }
  window.addEventListener("resize", fit);
  fit();

  /* ---------------- footer + progress ---------------- */
  slides.forEach(function (s, i) {
    var sec = s.getAttribute("data-section") || "";
    var f = el("div", "dk-foot");
    f.innerHTML = '<span class="dk-deck">' + esc(DECK_TITLE) + "</span>" +
      (sec ? '<span class="dk-sep"></span><span class="dk-sec">' + esc(sec) + "</span>" : "") +
      '<span class="dk-num">' + (i + 1) + " <i>/</i> " + N + "</span>";
    s.appendChild(f);
    s.appendChild(el("div", "dk-copy", "\u00a9 2026 Dr. Kevin R. Kulic, Ph.D. All rights reserved. \u00b7 kkulic@kkulic.com"));
    var p = el("div", "dk-prog", "<i></i>");
    p.firstChild.style.width = ((i + 1) / N * 100).toFixed(2) + "%";
    s.appendChild(p);
  });

  /* ---------------- fragments ---------------- */
  function buildSteps(s) {
    var frags = []; /* whole slide at once */
    var allNum = frags.length && frags.every(function (f) { var v = f.getAttribute("data-frag"); return v != null && v !== "" && !isNaN(+v); });
    var groups = [], map = {};
    frags.forEach(function (f, i) {
      var key = f.getAttribute("data-frag");
      key = (key == null || key === "") ? "__" + i : "g" + key;
      if (!map[key]) { map[key] = { key: key, n: allNum ? +f.getAttribute("data-frag") : groups.length, els: [] }; groups.push(map[key]); }
      map[key].els.push(f);
    });
    if (allNum) groups.sort(function (a, b) { return a.n - b.n; });
    return groups.map(function (g) { return g.els; });
  }
  slides.forEach(function (s) { s._steps = buildSteps(s); s._step = 0; });

  function setStep(s, k, animate) {
    s._step = Math.max(0, Math.min(k, s._steps.length));
    s._steps.forEach(function (els, i) {
      els.forEach(function (f) {
        var on = i < s._step;
        var was = f.classList.contains("shown");
        f.classList.toggle("shown", on);
        if (on && !was && animate) $$(".countup", f).concat(f.classList.contains("countup") ? [f] : []).forEach(runCount);
      });
    });
    sync();
  }

  /* ---------------- countup ---------------- */
  function countFormat(c, v) {
    var to = c.getAttribute("data-to") || "0";
    var dec = (to.split(".")[1] || "").length;
    var str = Number(v).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (c.getAttribute("data-sep") === "0") str = Number(v).toFixed(dec);
    return (c.getAttribute("data-prefix") || "") + str + (c.getAttribute("data-suffix") || "");
  }
  function runCount(c) {
    var to = parseFloat(c.getAttribute("data-to")) || 0;
    var dur = parseInt(c.getAttribute("data-dur"), 10) || 1600;
    var t0 = null, id = (c._cid = (c._cid || 0) + 1);
    c.textContent = countFormat(c, 0);
    function tick(t) {
      if (c._cid !== id) return;
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      var dec = ((c.getAttribute("data-to") || "").split(".")[1] || "").length;
      var v = to * e; v = dec ? v : Math.round(v);
      c.textContent = countFormat(c, p >= 1 ? to : v);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  $$(".countup", stage).forEach(function (c) { c.textContent = countFormat(c, parseFloat(c.getAttribute("data-to")) || 0); });
  function startCounts(s) { return;
    $$(".countup", s).forEach(function (c) {
      var f = c.closest(".frag");
      if (f && !f.classList.contains("shown")) { c.textContent = countFormat(c, 0); return; }
      runCount(c);
    });
  }

  /* ---------------- demos ---------------- */
  function demoTitle(d) { return d.getAttribute("data-title") || "Live demo"; }
  function makeIframe(src, title) {
    var f = document.createElement("iframe");
    f.setAttribute("allow", "autoplay; fullscreen; xr-spatial-tracking; accelerometer; gyroscope");
    f.setAttribute("allowfullscreen", "");
    f.setAttribute("title", title || "Demo");
    f.src = src;
    f.addEventListener("load", function () { hookFrame(f); });
    return f;
  }
  // Same-origin frames (http, SCORM): let Esc and clicker keys reach the deck.
  function hookFrame(f) {
    try {
      var w = f.contentWindow;
      if (!w || !w.document || w.__dkHelper) return;
      w.document.addEventListener("keydown", function (e) {
        if (NAV_KEYS[e.key] && !(e.key === " " && e.target && e.target.closest && e.target.closest("input,textarea,select,[contenteditable]"))) { e.preventDefault(); e.stopImmediatePropagation(); collapseAll(); }
      }, true);
    } catch (err) { /* cross-origin (file://): ignore */ }
  }
  function returnFocus() {
    var a = document.activeElement;
    if (a && a.tagName === "IFRAME") a.blur();
    try { window.focus(); } catch (e) {}
    if (document.activeElement && document.activeElement.tagName === "IFRAME") document.activeElement.blur();
  }

  function setupDemo(d) {
    if (d._ready) return; d._ready = true;
    var title = demoTitle(d), poster = d.getAttribute("data-poster"), live = d.getAttribute("data-live");
    var cap = d.getAttribute("data-caption") || title;
    d.innerHTML = "";
    var media = el("div", "demo-media");
    if (poster) { var im = el("img", "demo-poster"); im.alt = title; im.src = poster; im.decoding = "async"; im.loading = "lazy"; media.appendChild(im); }
    else media.appendChild(el("div", "demo-noposter", esc(title)));
    var cover = el("button", "demo-cover");
    cover.type = "button";
    cover.setAttribute("aria-label", "Play " + title);
    cover.innerHTML = '<span class="demo-play"><span class="demo-play-btn"></span><span class="demo-play-text">' +
      '<span class="demo-play-label">' + esc(d.getAttribute("data-label") || "Click to play") + '</span><span class="demo-play-title">' + esc(title) + "</span></span></span>";
    cover.addEventListener("click", function (e) { e.stopPropagation(); loadDemo(d); });
    media.appendChild(cover);
    var back = el("button", "demo-back", "\u2190 Back to slide");
    back.type = "button";
    back.addEventListener("click", function (e) { e.stopPropagation(); stopDemo(d); returnFocus(); });
    media.appendChild(back);
    d.appendChild(media);
    var bar = el("div", "demo-bar");
    bar.innerHTML = '<span class="demo-caption">' + esc(cap) + '</span><span class="demo-btns">' +
      '<button type="button" class="demo-btn demo-fs">⛶ Full screen</button>' +
      (live ? '<button type="button" class="demo-btn demo-live">↗ Open live</button>' : "") +
      "</span>";
    d.appendChild(bar);
    bar.querySelector(".demo-fs").addEventListener("click", function (e) { e.stopPropagation(); if (d.classList.contains("expanded") || fsEl() === d) { stopDemo(d); returnFocus(); } else expand(d); });
    var lb = bar.querySelector(".demo-live");
    if (lb) lb.addEventListener("click", function (e) { e.stopPropagation(); openLive(live); });
    // Leaving the demo with the mouse hands the keyboard back to the deck (clicker safety over file://).
    d.addEventListener("mouseleave", function () { var f = d.querySelector("iframe"); if (f && document.activeElement === f && !d.classList.contains("expanded")) returnFocus(); });
  }
  function loadDemo(d, opts) {
    opts = opts || {};
    if (d.classList.contains("playing")) return;
    var media = d.querySelector(".demo-media");
    d.classList.add("playing");
    if (needsFallback(d)) { showFallback(media, d); return; }
    var src = d.getAttribute("data-src");
    var f = makeIframe(opts.play ? withParam(src, "dkplay=1") : src, demoTitle(d));
    media.appendChild(f);
    media.appendChild(el("div", "demo-loading"));
    watchFrame(f, media, d);
    if (!opts.quiet) setTimeout(function () { try { f.focus(); } catch (e) {} }, 60);
  }
  /* ---- graceful fallback: poster + Open live, never a blank box ---- */
  var webglOK = null;
  function hasWebGL() {
    if (webglOK !== null) return webglOK;
    try { var c = document.createElement("canvas"); webglOK = !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl") || c.getContext("experimental-webgl"))); }
    catch (e) { webglOK = false; }
    return webglOK;
  }
  function needsFallback(node) { return node.getAttribute("data-webgl") === "1" && !hasWebGL(); }
  function withParam(src, p) {
    var h = src.indexOf("#"), base = h >= 0 ? src.slice(0, h) : src, hash = h >= 0 ? src.slice(h) : "";
    return base + (base.indexOf("?") >= 0 ? "&" : "?") + p + hash;
  }
  function watchFrame(f, box, info) {
    f._dkLoaded = false;
    f.addEventListener("load", function () { f._dkLoaded = true; var fb = box.querySelector(".demo-fallback"); if (fb && !fb._hard) fb.remove(); });
    f._dkT = setTimeout(function () { if (!f._dkLoaded && f.isConnected) showFallback(box, info, false); }, 3000);
  }
  function showFallback(box, info, hard) {
    if (box.querySelector(".demo-fallback")) return;
    var poster = info.getAttribute ? info.getAttribute("data-poster") : info.poster;
    var live = info.getAttribute ? info.getAttribute("data-live") : info.live;
    var src = info.getAttribute ? info.getAttribute("data-src") : info.src;
    var title = info.getAttribute ? demoTitle(info) : info.title;
    if (!poster && info.querySelector) { var im = info.querySelector("img"); if (im) poster = im.getAttribute("src"); }
    var fb = el("div", "demo-fallback");
    fb._hard = hard !== false;
    fb.innerHTML = (poster ? '<img alt="" src="' + esc(poster) + '">' : "") +
      '<div class="demo-fb-in"><span class="demo-play-label">' + esc(title || "Demo") + '</span>' +
      '<button type="button" class="demo-fb-btn">\u2197 ' + (live ? "Open live" : "Open in a new window") + "</button></div>";
    fb.querySelector(".demo-fb-btn").addEventListener("click", function (e) { e.stopPropagation(); openLive(live || new URL(src, location.href).href); });
    box.appendChild(fb);
  }
  function frameFor(win) {
    var all = $$("iframe", stage);
    for (var i = 0; i < all.length; i++) if (all[i].contentWindow === win) return all[i];
    return null;
  }
  // Messages from the helper injected into shipped demos (works across file:// origins).
  window.addEventListener("message", function (e) {
    var m = e.data;
    if (!m || typeof m !== "object" || !m.dk) return;
    var f = frameFor(e.source);
    if (!f) return;
    if (m.dk === "key") {
      returnFocus();
      if (NAV_KEYS[m.key]) { collapseAll(); return; }
      onKey({ key: m.key, target: document.body, preventDefault: function () {}, metaKey: false, ctrlKey: false, altKey: false }, true);
    } else if (m.dk === "fail") {
      var box = f.parentNode, d = box && box.closest(".demo");
      showFallback(box, d || { poster: null, live: f._dkLive, src: f.getAttribute("src"), title: f.title });
    } else if (m.dk === "started") {
      var dd = f.closest(".demo"); if (dd) dd.classList.add("started");
    } else if (m.dk === "ready") {
      f._dkLoaded = true;
    }
  });
  function stopDemo(d) {
    var film = d.getAttribute("data-film") === "1", s = d.closest(".slide");
    unloadDemo(d);
    if (film && s && s === slides[cur]) loadDemo(d, { quiet: true });   // fresh document = all sound stopped
  }
  function unloadDemo(d) {
    d.classList.remove("started");
    collapse(d);
    var media = d.querySelector(".demo-media");
    if (!media) return;
    $$("iframe,.demo-loading", media).forEach(function (x) { try { x.src = "about:blank"; } catch (e) {} x.remove(); });
    d.classList.remove("playing");
  }
  function expand(d) {
    if (!d.classList.contains("playing")) loadDemo(d);
    d.classList.add("expanded");
    peek(d.querySelector(".demo-bar"));
    var b = d.querySelector(".demo-fs"); if (b) b.textContent = "\u2190 Back to slide";
    demoFS(d);
  }
  function peek(bar) { if (!bar) return; bar.classList.add("peek"); clearTimeout(bar._pk); bar._pk = setTimeout(function () { bar.classList.remove("peek"); }, 2600); }
  function collapse(d) {
    if (!d.classList.contains("expanded")) return;
    d.classList.remove("expanded");
    var b = d.querySelector(".demo-fs"); if (b) b.textContent = "⛶ Full screen";
    releaseFS(d);
  }
  // Demos go full screen by putting the whole PAGE in full screen (so the nav buttons stay on top),
  // and only leave full screen again if they were the ones that entered it.
  var fsOwner = null;
  function demoFS(node) { if (!fsEl()) { fsOwner = node; reqFS(document.documentElement); } }
  function releaseFS(node) { if (fsOwner === node) { fsOwner = null; if (fsEl()) exitFS(); } }
  function reqFS(node) {
    try {
      var r = node.requestFullscreen || node.webkitRequestFullscreen;
      if (r) { var p = r.call(node); if (p && p.catch) p.catch(function () {}); }
    } catch (e) {}
  }
  function exitFS() {
    try { var x = document.exitFullscreen || document.webkitExitFullscreen; if (x) { var p = x.call(document); if (p && p.catch) p.catch(function () {}); } } catch (e) {}
  }
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function onFSChange() {
    // When the browser leaves element fullscreen (Esc), collapse the CSS state too.
    if (!fsEl() && fsOwner) {
      var n = fsOwner; fsOwner = null;
      if (n.classList.contains("dk-overlay")) closeOverlay(); else if (n.classList.contains("expanded")) { stopDemo(n); returnFocus(); }
    }
    setTimeout(fit, 50);
  }
  document.addEventListener("fullscreenchange", onFSChange);
  document.addEventListener("webkitfullscreenchange", onFSChange);

  function openLive(url) {
    if (!url) return;
    var w = null;
    try { w = window.open(url, "_blank", "noopener"); } catch (e) {}
    if (!w) { try { var a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {} }
  }

  /* tile -> stage overlay with its demo */
  function openOverlay(src, title, live, posterFor, webglFor) {
    closeOverlay();
    var s = slides[cur];
    var ov = el("div", "dk-overlay");
    var bar = el("div", "demo-bar");
    bar.innerHTML = '<span class="demo-caption">' + esc(title) + '</span><span class="demo-btns">' +
      (live ? '<button type="button" class="demo-btn demo-live">↗ Open live</button>' : "") +
      "</span>";
    var back = el("button", "demo-back", "\u2190 Back to slide"); back.type = "button";
    back.addEventListener("click", function (e) { e.stopPropagation(); closeOverlay(); });
    var info = { src: src, live: live, title: title, poster: posterFor };
    if (webglFor && !hasWebGL()) { showFallback(ov, info); }
    else {
      var fr = makeIframe(src, title); fr._dkLive = live;
      ov.appendChild(fr);
      ov.appendChild(el("div", "demo-loading"));
      watchFrame(fr, ov, info);
    }
    ov.appendChild(bar);
    ov.appendChild(back);
    var lb = bar.querySelector(".demo-live"); if (lb) lb.addEventListener("click", function (e) { e.stopPropagation(); openLive(live); });
    s.appendChild(ov);
    demoFS(ov);
    peek(bar);
    setTimeout(function () { try { ov.querySelector("iframe").focus(); } catch (e) {} }, 60);
  }
  function closeOverlay() {
    $$(".dk-overlay", stage).forEach(function (ov) {
      releaseFS(ov);
      var f = ov.querySelector("iframe"); if (f) f.src = "about:blank";
      ov.remove();
    });
    returnFocus();
  }
  // "Back to slide": stop every running demo (iframe unloaded, so all sound stops), keep slide + step.
  function collapseAll() {
    var any = false;
    $$(".demo.playing", stage).forEach(function (d) {
      if (d.getAttribute("data-film") === "1" && !d.classList.contains("started") && !d.classList.contains("expanded")) return;
      stopDemo(d); any = true;
    });
    if ($(".dk-overlay", stage)) { closeOverlay(); any = true; }
    returnFocus();
    sync();
    return any;
  }
  var NAV_KEYS = { Escape: 1, PageDown: 1, PageUp: 1, ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, " ": 1, Spacebar: 1 };

  function setupTile(t) {
    if (t._ready) return; t._ready = true;
    if (t.tagName !== "BUTTON" && !t.hasAttribute("tabindex")) t.setAttribute("tabindex", "0");
    t.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var src = t.getAttribute("data-src");
      var ti = t.querySelector("img");
      if (src) openOverlay(src, t.getAttribute("data-title") || t.textContent.trim(), t.getAttribute("data-live"), t.getAttribute("data-poster") || (ti && ti.getAttribute("src")), t.getAttribute("data-webgl") === "1");
      else if (t.getAttribute("data-live")) openLive(t.getAttribute("data-live"));
    });
  }

  $$(".demo", stage).forEach(setupDemo);
  $$(".tile", stage).forEach(setupTile);
  // live-btn: make sure it opens a new tab even inside an LMS frame
  $$("a.live-btn", stage).forEach(function (a) {
    a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener");
    a.addEventListener("click", function (e) { e.stopPropagation(); });
  });

  /* ---------------- timer ---------------- */
  var audioCtx = null;
  function chime() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var t = audioCtx.currentTime;
      [880, 1318.5, 1760].forEach(function (fq, i) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine"; o.frequency.value = fq;
        g.gain.setValueAtTime(0.0001, t + i * 0.22);
        g.gain.exponentialRampToValueAtTime(0.35, t + i * 0.22 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.22 + 1.4);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t + i * 0.22); o.stop(t + i * 0.22 + 1.5);
      });
    } catch (e) {}
  }
  function fmt(sec) { sec = Math.max(0, Math.ceil(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ":" + (s < 10 ? "0" : "") + s; }
  function setupTimer(t) {
    var total = Math.round((parseFloat(t.getAttribute("data-min")) || 5) * 60);
    t._total = total; t._left = total; t._run = false;
    t.innerHTML = '<span class="timer-num">' + fmt(total) + '</span><span class="timer-hint">Click to start · double-click to reset</span>';
    var num = t.querySelector(".timer-num"), hint = t.querySelector(".timer-hint");
    function paint() {
      num.textContent = fmt(t._left);
      t.classList.toggle("low", t._left <= 60 && t._left > 0);
      t.classList.toggle("running", t._run);
      hint.textContent = t._left <= 0 ? "Time · double-click to reset" : t._run ? "Running · click to pause" : (t._left < total ? "Paused · click to resume · double-click to reset" : "Click to start · double-click to reset");
    }
    function tick() {
      if (!t._run) return;
      var now = Date.now();
      t._left = Math.max(0, t._endAt - now) / 1000;
      if (t._left <= 0) {
        t._run = false; t.classList.add("done"); chime();
        var s = t.closest(".slide"); if (s) { s.classList.remove("dk-flash"); void s.offsetWidth; s.classList.add("dk-flash"); setTimeout(function () { s.classList.remove("dk-flash"); }, 3000); }
      }
      paint();
      if (t._run) t._raf = setTimeout(tick, 200);
    }
    t._toggle = function () {
      if (t._left <= 0) return;
      t._run = !t._run;
      if (t._run) { t._endAt = Date.now() + t._left * 1000; if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } tick(); }
      else clearTimeout(t._raf);
      paint();
    };
    t._reset = function () { clearTimeout(t._raf); t._run = false; t._left = total; t.classList.remove("done"); paint(); };
    t.addEventListener("click", function (e) { e.stopPropagation(); if (e.detail > 1) return; t._clk = setTimeout(t._toggle, 230); });
    t.addEventListener("dblclick", function (e) { e.stopPropagation(); clearTimeout(t._clk); t._reset(); });
    t.setAttribute("role", "button"); t.setAttribute("tabindex", "0");
    paint();
  }
  $$(".timer", stage).forEach(setupTimer);

  /* ---------------- navigation ---------------- */
  function replayAnimations(s) {
    // Restart CSS @keyframes animations (including ones from scoped <style> blocks) each time a slide is shown.
    if (!s.getAnimations) return;
    try {
      s.getAnimations({ subtree: true }).forEach(function (a) {
        if (typeof CSSTransition !== "undefined" && a instanceof CSSTransition) return;
        var t = a.effect && a.effect.target;
        if (t && t.closest && t.closest(".frag:not(.shown)")) return;
        a.cancel(); a.play();
      });
    } catch (e) {}
  }
  function enter(s) {
    replayAnimations(s);
    startCounts(s);
    $$(".demo", s).forEach(function (d) {
      var auto = d.hasAttribute("data-autoload") && d.getAttribute("data-autoload") !== "0";
      // Films load as soon as their slide appears and show their own Play screen, so the presenter's
      // first click lands inside the film itself: sound starts on that one click in every browser.
      var film = d.getAttribute("data-film") === "1";
      if (!auto && !film) return;
      setTimeout(function () { if (slides[cur] === s) loadDemo(d, { quiet: true }); }, 450);
    });
  }
  function leave(s) {
    $$(".demo", s).forEach(unloadDemo);
    $$(".dk-overlay", s).forEach(function () { closeOverlay(); });
    $$(".timer", s).forEach(function (t) { if (t._run) t._toggle(); });
  }

  function go(i, opts) {
    opts = opts || {};
    i = Math.max(0, Math.min(N - 1, i | 0));
    if (i === cur && !opts.force) return;
    var prev = cur;
    if (prev >= 0) leave(slides[prev]);
    slides.forEach(function (s, k) {
      s.classList.toggle("active", k === i);
      s.classList.toggle("past", k < i);
      s.setAttribute("aria-hidden", k === i ? "false" : "true");
    });
    cur = i;
    var s = slides[i];
    setStep(s, opts.atEnd ? s._steps.length : 0, false);
    enter(s);
    var h = "#/" + (i + 1);
    if (location.hash !== h) { try { history.replaceState(null, "", h); } catch (e) { location.hash = h; } }
    document.title = (i + 1) + "/" + N + " · " + titleOf(s);
    scorm.location(i, nextIdx(i, 1) < 0);
    sync();
  }
  function next() {
    var s = slides[cur];
    if (s._step < s._steps.length) { setStep(s, s._step + 1, true); return; }
    var k = nextIdx(cur, 1); if (k >= 0) go(k);
  }
  function prev() {
    var s = slides[cur];
    if (s._step > 0) { setStep(s, s._step - 1, false); return; }
    var k = nextIdx(cur, -1); if (k >= 0) go(k, { atEnd: true });
  }

  /* ---------------- fullscreen (deck) ---------------- */
  function toggleDeckFS() {
    if (fsEl()) exitFS(); else reqFS(document.documentElement);
  }

  /* ---------------- toast ---------------- */
  var toast = el("div"); toast.id = "dk-toast"; document.body.appendChild(toast);
  var toastT;
  function say(msg) { toast.textContent = msg; toast.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("on"); }, 1800); }

  function shortCount() { var c = 0; for (var i = 0; i < N; i++) if (!slides[i]._opt) c++; return c; }
  function toggleMode() {
    full = !full;
    try { localStorage.setItem("dk-full-mode", full ? "1" : "0"); } catch (e) {}
    var extras = N - shortCount();
    say(full ? "Full deck \u00B7 all " + N + " slides" : "Short deck \u00B7 " + shortCount() + " slides" + (extras ? " (" + extras + " extras skipped)" : ""));
    if (ovBuilt) markExtras();
    sync();
  }

  /* ---------------- overview ---------------- */
  var ov = el("div", "dk-layer"); ov.id = "dk-overview"; document.body.appendChild(ov);
  var ovBuilt = false;
  function buildOverview() {
    ov.innerHTML = '<h1>All slides</h1><div class="dk-ovhint">Click a slide to jump · O or Esc to close</div>';
    var grid = el("div", "dk-ovgrid");
    slides.forEach(function (s, i) {
      var item = el("button", "dk-ovitem"); item.type = "button";
      var th = el("div", "dk-ovthumb");
      var c = s.cloneNode(true);
      c.classList.add("active"); c.classList.remove("past", "dk-flash");
      // ids are kept on purpose: slides carry scoped <style> rules keyed to them (#s-xxx ...).
      $$("iframe,.dk-overlay,.demo-loading", c).forEach(function (x) { x.remove(); });
      $$(".demo", c).forEach(function (d) { d.classList.remove("playing", "expanded"); });
      $$("img", c).forEach(function (im) { im.loading = "eager"; });
      c.style.transform = "scale(var(--k))";
      th.appendChild(c);
      item.appendChild(th);
      item.appendChild(el("div", "dk-ovcap", "<b>" + (i + 1) + "</b><span>" + esc(titleOf(s)) + "</span>" + (s._opt ? '<em class="dk-extra">extra</em>' : "")));
      if (s._opt) item.classList.add("extra");
      item.addEventListener("click", function () { toggleOverview(false); go(i); });
      grid.appendChild(item);
    });
    ov.appendChild(grid);
    ovBuilt = true;
    markExtras();
  }
  function markExtras() {
    ov.classList.toggle("short", !full);
    var h = ov.querySelector(".dk-ovhint");
    if (h) h.textContent = "Click a slide to jump \u00B7 O or Esc to close \u00B7 " + (full ? "Full deck: extras included (S for short)" : "Short deck: dimmed extras are skipped (S for full)");
  }
  function sizeOverview() {
    var th = ov.querySelector(".dk-ovthumb");
    if (th) ov.style.setProperty("--k", th.clientWidth / W);
  }
  function toggleOverview(on) {
    if (on === undefined) on = !ov.classList.contains("on");
    if (on) {
      if (!ovBuilt) buildOverview();
      ov.classList.add("on");
      sizeOverview();
      $$(".dk-ovitem", ov).forEach(function (it, i) { it.classList.toggle("cur", i === cur); });
      var c = $$(".dk-ovitem", ov)[cur]; if (c) { c.scrollIntoView({ block: "center" }); c.focus({ preventScroll: true }); }
    } else ov.classList.remove("on");
  }
  window.addEventListener("resize", function () { if (ov.classList.contains("on")) sizeOverview(); });

  /* ---------------- help ---------------- */
  var help = el("div", "dk-layer"); help.id = "dk-help"; document.body.appendChild(help);
  help.innerHTML = '<div class="dk-helpbox"><h2>Keyboard</h2><table>' +
    [["<kbd>→</kbd><kbd>Space</kbd><kbd>PgDn</kbd>", "Next step or slide (clickers work)"],
     ["<kbd>←</kbd><kbd>PgUp</kbd>", "Back"],
     ["<kbd>Home</kbd><kbd>End</kbd>", "First / last slide"],
     ["<kbd>F</kbd>", "Full screen"],
     ["<kbd>O</kbd>", "Overview of all slides"],
     ["<kbd>P</kbd><kbd>N</kbd>", "Notes window: script, next slide, clock, section minutes"],
     ["<kbd>S</kbd>", "Short deck (skip extra slides) / full deck"],
     ["<kbd>B</kbd><kbd>.</kbd>", "Black screen"],
     ["<kbd>Esc</kbd>", "Close demo / overlay; return keys to the slides"],
     ["Click outside a demo", "Return the keyboard to the slides"],
     ["Swipe", "Next / back on touch screens"],
     ["<kbd>?</kbd>", "This help"]].map(function (r) { return "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td></tr>"; }).join("") +
    '</table><div class="dk-x">Press any key to close</div></div>';
  help.addEventListener("click", function () { help.classList.remove("on"); });
  var black = el("div", "dk-layer"); black.id = "dk-black"; document.body.appendChild(black);
  black.addEventListener("click", function () { black.classList.remove("on"); });

  /* ---------------- presenter window ---------------- */
  var pw = null;
  function openPresenter() {
    if (pw && !pw.closed) { pw.focus(); return; }
    pw = window.open("", "dk-presenter-" + Math.random().toString(36).slice(2, 7), "width=1280,height=800");
    if (!pw) { say("Allow pop-ups to open the presenter window"); return; }
    var css = new URL("engine/deck.css", location.href).href;
    var d = pw.document;
    d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>Presenter · ' + esc(DECK_TITLE) + '</title><link rel="stylesheet" href="' + esc(css) + '">' +
      '<style>html,body{overflow:auto;background:#0B0B0B;color:#F6F4EF;height:auto;min-height:100%}body{font-family:var(--bf);padding:28px 36px;display:grid;grid-template-columns:1fr 440px;gap:36px}' +
      '#pn-notes{font-size:34px;line-height:1.5;max-width:60ch}#pn-notes p{margin:0 0 .8em}' +
      '#pn-head{font:600 14px/1.3 var(--bf);letter-spacing:.14em;text-transform:uppercase;color:#E8452C;margin-bottom:10px}' +
      '#pn-title{font-family:var(--hf);font-size:44px;line-height:1.05;margin:0 0 22px;padding-bottom:18px;border-bottom:1px solid rgba(246,244,239,.25)}' +
      '.pn-side{position:sticky;top:28px;align-self:start}.pn-lab{font:600 13px/1.3 var(--bf);letter-spacing:.14em;text-transform:uppercase;color:rgba(246,244,239,.55);margin:0 0 8px}' +
      '.pn-thumb{position:relative;width:440px;height:247.5px;overflow:hidden;outline:1px solid rgba(246,244,239,.2);margin-bottom:22px;background:#F6F4EF}' +
      '.pn-thumb .slide{opacity:1;visibility:visible;transform:scale(.229166);transform-origin:0 0;transition:none;pointer-events:none}.pn-thumb .slide *{animation:none!important;transition:none!important}' +
      '#pn-next .frag{opacity:1!important;transform:none!important}' +
      '#pn-clock{font-family:var(--hf);font-size:72px;line-height:1}#pn-el{font-family:var(--hf);font-size:44px;color:#E8452C;cursor:pointer}' +
      '#pn-step{font:600 14px var(--bf);letter-spacing:.12em;text-transform:uppercase;color:rgba(246,244,239,.7);margin:8px 0 18px}' +
      '.pn-btns{display:flex;gap:10px;margin-top:16px}.pn-btns button{font:600 14px var(--bf);letter-spacing:.12em;text-transform:uppercase;background:none;color:#F6F4EF;border:1px solid rgba(246,244,239,.5);padding:10px 14px;cursor:pointer}' +
      '.pn-btns button:hover{filter:brightness(1.12)}.pn-btns button.r{background:#E8452C;border-color:#E8452C}.pn-btns button.y{background:#F5C518;border-color:#F5C518;color:#111}.pn-btns button.g{background:#2FA84F;border-color:#2FA84F}.pn-btns button{font-size:17px!important;padding:14px 18px!important}#pn-nexttitle{font-family:var(--hf);font-size:26px;line-height:1.15;margin:-12px 0 22px}' +
      '#pn-plan{font:500 15px/1.35 var(--bf);margin-bottom:20px}#pn-plan .r{display:flex;justify-content:space-between;gap:12px;padding:4px 0;border-bottom:1px solid rgba(246,244,239,.12);color:rgba(246,244,239,.55)}#pn-plan .r.cur{color:#F6F4EF;font-weight:700}#pn-plan .r.done{text-decoration:line-through;opacity:.6}#pn-plan .sum{margin-top:8px;font:600 15px var(--bf);color:#E8452C}</style></head><body>' +
      '<main><div id="pn-head"></div><h1 id="pn-title"></h1><div id="pn-notes"></div></main>' +
      '<aside class="pn-side"><div class="pn-lab">Now</div><div class="pn-thumb" id="pn-cur"></div>' +
      '<div class="pn-lab">Next</div><div class="pn-thumb" id="pn-next"></div><div id="pn-nexttitle"></div>' +
      '<div class="pn-lab">Clock · elapsed (click to reset)</div><div id="pn-clock"></div><div id="pn-el"></div><div id="pn-step"></div>' +
      '<div class="pn-btns"><button id="pn-prev" class="r">\u25C0 Back</button><button id="pn-slide" class="y">\u25CF Slide</button><button id="pn-nextb" class="g">Next \u25B6</button></div></aside></body></html>');
    d.close();
    d.addEventListener("keydown", function (e) { onKey(e, true); });
    d.getElementById("pn-prev").addEventListener("click", function () { navBack(); });
    d.getElementById("pn-slide").addEventListener("click", function () { navSlide(); });
    d.getElementById("pn-nextb").addEventListener("click", function () { navNext(); });
    d.getElementById("pn-el").addEventListener("click", function () { startedAt = Date.now(); presenterClock(); });
    sync();
  }
  function thumbInto(box, s, revealAll) {
    box.innerHTML = "";
    if (!s) { box.style.visibility = "hidden"; return; }
    box.style.visibility = "visible";
    var c = s.cloneNode(true);
    c.classList.add("active"); c.classList.remove("past", "dk-flash");
    $$("iframe,.dk-overlay,.demo-loading", c).forEach(function (x) { x.remove(); });
    $$(".demo", c).forEach(function (d) { d.classList.remove("playing", "expanded"); });
    if (revealAll) $$(".frag", c).forEach(function (f) { f.classList.add("shown"); });
    box.appendChild(box.ownerDocument.importNode(c, true));
  }
  // Planned minutes per section: any slide with data-minutes sets the plan for its data-section.
  var plan = [];
  (function () {
    var seen = {};
    slides.forEach(function (s, i) {
      var sec = s.getAttribute("data-section") || "";
      if (!(sec in seen)) { seen[sec] = plan.length; plan.push({ sec: sec, min: null, first: i, last: i }); }
      var p = plan[seen[sec]]; p.last = i;
      var m = parseFloat(s.getAttribute("data-minutes"));
      if (!isNaN(m)) p.min = m;
    });
  })();
  function planHTML() {
    if (!plan.some(function (p) { return p.min !== null; })) return "";
    var cs = slides[cur].getAttribute("data-section") || "", ci = -1;
    plan.forEach(function (p, k) { if (p.sec === cs) ci = k; });
    var html = "", left = 0, before = 0;
    plan.forEach(function (p, k) {
      if (p.min === null) return;
      if (k < ci) before += p.min;
      if (k >= ci) left += p.min;
      html += '<div class="r' + (k === ci ? " cur" : k < ci ? " done" : "") + '"><span>' + esc(p.sec || "\u2014") + "</span><span>" + p.min + " min</span></div>";
    });
    var el_ = (Date.now() - startedAt) / 60000, diff = Math.round(el_ - before);
    html += '<div class="sum">' + left + " planned min left incl. this section" + (ci >= 0 ? " \u00B7 " + (diff > 0 ? diff + " min behind" : diff < 0 ? (-diff) + " min ahead" : "on time") + " (at section start)" : "") + "</div>";
    html += '<div class="sum" style="color:rgba(246,244,239,.55)">' + (full ? "Full deck (S to skip extras)" : "Short deck: extras skipped (S for full)") + "</div>";
    return html;
  }
  function presenterClock() {
    if (!pw || pw.closed) return;
    var d = pw.document;
    var now = new Date();
    var c = d.getElementById("pn-clock"), e = d.getElementById("pn-el");
    if (!c) return;
    c.textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    var s = Math.floor((Date.now() - startedAt) / 1000);
    var pl = d.getElementById("pn-plan"); if (pl && cur >= 0) pl.innerHTML = planHTML();
    e.textContent = Math.floor(s / 3600) + ":" + ("0" + Math.floor(s / 60) % 60).slice(-2) + ":" + ("0" + s % 60).slice(-2) + " elapsed";
  }
  setInterval(presenterClock, 1000);
  var lastSyncSlide = -1;
  function sync() {
    if (!pw || pw.closed || cur < 0) return;
    var d = pw.document, s = slides[cur];
    if (!d.getElementById("pn-notes")) return;
    d.getElementById("pn-head").textContent = "Slide " + (cur + 1) + " / " + N + (s.getAttribute("data-section") ? " · " + s.getAttribute("data-section") : "");
    d.getElementById("pn-title").textContent = titleOf(s);
    var nt = notesOf(s).trim();
    d.getElementById("pn-notes").innerHTML = nt ? (/<p[\s>]/i.test(nt) ? nt : nt.split(/\n\s*\n/).map(function (p) { return "<p>" + p + "</p>"; }).join("")) : "<p><i>No notes.</i></p>";
    if (s._opt) d.getElementById("pn-head").textContent += " \u00B7 EXTRA slide";
    d.getElementById("pn-step").textContent = s._steps.length ? "Step " + s._step + " of " + s._steps.length + (s._step < s._steps.length ? " · more on this slide" : " · next click changes slide") : "No click-steps on this slide";
    thumbInto(d.getElementById("pn-cur"), s, false);
    if (true) {
      var ni = nextIdx(cur, 1), nx = ni >= 0 ? slides[ni] : null;
      thumbInto(d.getElementById("pn-next"), nx, true);
      d.getElementById("pn-nexttitle").textContent = nx ? titleOf(nx) : "End of deck";
      d.title = "Presenter · " + (cur + 1) + "/" + N;
      lastSyncSlide = cur;
    }
    presenterClock();
  }

  /* ---------------- keyboard ---------------- */
  function onKey(e, fromPresenter) {
    if (e.defaultPrevented && !fromPresenter && e.type !== "keydown") return;
    var t = e.target;
    if (t && t.closest && t.closest("input,textarea,select,[contenteditable]")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (help.classList.contains("on")) { help.classList.remove("on"); e.preventDefault(); return; }
    if (black.classList.contains("on")) { black.classList.remove("on"); e.preventDefault(); return; }
    if (ov.classList.contains("on")) {
      if (k === "Escape" || k === "o" || k === "O") { toggleOverview(false); e.preventDefault(); }
      return;
    }
    switch (k) {
      case "ArrowRight": case "ArrowDown": case "PageDown": case " ": case "Spacebar": case "Enter":
        if (k === "Enter" && t && t.closest && t.closest("button,a,.timer")) return;
        if (k === " " && t && t.closest && t.closest("button,.timer")) { if (t.closest(".timer")) { t.closest(".timer")._toggle(); e.preventDefault(); } return; }
        e.preventDefault(); next(); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp": case "Backspace":
        e.preventDefault(); prev(); break;
      case "Home": e.preventDefault(); go(skipped(0) ? Math.max(0, nextIdx(0, 1)) : 0); break;
      case "End": e.preventDefault(); go(skipped(N - 1) ? Math.max(0, nextIdx(N - 1, -1)) : N - 1); break;
      case "s": case "S": e.preventDefault(); toggleMode(); break;
      case "f": case "F": e.preventDefault(); toggleDeckFS(); break;
      case "o": case "O": e.preventDefault(); toggleOverview(); break;
      case "n": case "N": case "p": case "P": e.preventDefault(); openPresenter(); break;
      case "b": case "B": case ".": e.preventDefault(); black.classList.add("on"); break;
      case "?": case "h": case "H": e.preventDefault(); help.classList.add("on"); break;
      case "Escape":
        if (collapseAll()) e.preventDefault();
        returnFocus(); break;
    }
  }
  document.addEventListener("keydown", onKey);

  // Clicking anywhere on the deck (outside a demo frame) gives the keyboard back to the slides.
  document.addEventListener("pointerdown", function (e) {
    var a = document.activeElement;
    if (a && a.tagName === "IFRAME" && !(e.target.closest && e.target.closest(".demo-media,.dk-overlay"))) a.blur();
  }, true);

  /* ---------------- touch ---------------- */
  var tx = null, ty = null;
  stage.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
    if (e.target.closest && e.target.closest(".demo-media,.dk-overlay")) return;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { if (dx < 0) next(); else prev(); }
  }, { passive: true });

  /* ---------------- hash ---------------- */
  function fromHash() {
    var h = decodeURIComponent(location.hash || "");
    var m = h.match(/^#\/?(\d+)$/);
    if (m) return Math.max(0, Math.min(N - 1, +m[1] - 1));
    if (h.length > 1) { var id = h.replace(/^#\/?/, ""); for (var i = 0; i < N; i++) if (slides[i].id === id || slides[i].id === "s-" + id) return i; }
    return null;
  }
  window.addEventListener("hashchange", function () { var i = fromHash(); if (i !== null && i !== cur) go(i); });

  /* ---------------- SCORM 1.2 (silent no-op without an LMS) ---------------- */
  var scorm = (function () {
    var api = null, done = false, finished = false;
    function find(w) {
      var n = 0;
      try {
        while (w && !w.API && w.parent && w.parent !== w && n < 12) { w = w.parent; n++; }
        return w && w.API ? w.API : null;
      } catch (e) { return null; }
    }
    try {
      api = find(window);
      if (!api && window.opener) api = find(window.opener);
      if (!api && window.top && window.top.opener) api = find(window.top.opener);
    } catch (e) { api = null; }
    function call(fn) { try { return api ? api[fn].apply(api, Array.prototype.slice.call(arguments, 1)) : ""; } catch (e) { return ""; } }
    var ok = false;
    if (api) {
      ok = String(call("LMSInitialize", "")) === "true";
      if (ok) {
        var st = call("LMSGetValue", "cmi.core.lesson_status");
        done = st === "completed" || st === "passed";
        if (!st || st === "not attempted") call("LMSSetValue", "cmi.core.lesson_status", "incomplete");
        call("LMSCommit", "");
      }
    }
    function finish() {
      if (!ok || finished) return; finished = true;
      call("LMSCommit", ""); call("LMSFinish", "");
    }
    window.addEventListener("pagehide", finish);
    window.addEventListener("beforeunload", finish);
    return {
      active: function () { return ok; },
      resume: function () { if (!ok) return null; var v = parseInt(call("LMSGetValue", "cmi.core.lesson_location"), 10); return isNaN(v) ? null : v - 1; },
      location: function (i, isLast) {
        if (!ok) return;
        call("LMSSetValue", "cmi.core.lesson_location", String(i + 1));
        if ((isLast || i === N - 1) && !done) { call("LMSSetValue", "cmi.core.lesson_status", "completed"); done = true; }
        call("LMSCommit", "");
      }
    };
  })();

  /* ---------------- on-screen nav: Back / Slide / Next (above every demo) ---------------- */
  function navBack() { if (collapseAll()) return; prev(); }
  function navSlide() { collapseAll(); }
  function navNext() { if (collapseAll()) return; next(); }
  var nav = el("div"); nav.id = "dk-nav";
  nav.innerHTML = '<button type="button" class="dk-nb dk-red" aria-label="Back"><i>\u25C0</i><span>Back</span></button>' +
    '<button type="button" class="dk-nb dk-yellow" aria-label="Back to the slide"><i>\u25CF</i><span>Slide</span></button>' +
    '<button type="button" class="dk-nb dk-green" aria-label="Next"><i>\u25B6</i><span>Next</span></button>';
  stage.appendChild(nav);
  [navBack, navSlide, navNext].forEach(function (fn, k) {
    var b = nav.children[k];
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); fn(); b.blur(); });
    ["pointerdown", "touchstart", "touchend", "mousedown"].forEach(function (ev) { b.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
  });

  /* ---------------- start hint + corner controls (outside the stage) ---------------- */
  var hint = el("div"); hint.id = "dk-hint";
  hint.innerHTML = "Press <b>F</b> for full screen \u00B7 <b>P</b> for your notes window \u00B7 <b>?</b> for help";
  document.body.appendChild(hint);
  var hintOff = function () { hint.classList.add("off"); document.removeEventListener("keydown", hintOff, true); document.removeEventListener("pointerdown", hintOff, true); };
  setTimeout(function () { hint.classList.add("on"); }, 300);
  setTimeout(hintOff, 15000);
  document.addEventListener("keydown", hintOff, true);
  document.addEventListener("pointerdown", hintOff, true);
  var corner = el("div"); corner.id = "dk-corner";
  corner.innerHTML = '<button type="button" data-k="P">Notes window (P)</button><button type="button" data-k="O">All slides (O)</button><button type="button" data-k="F">Full screen (F)</button>';
  document.body.appendChild(corner);
  $$("button", corner).forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var k = b.getAttribute("data-k");
      if (k === "P") openPresenter(); else if (k === "O") toggleOverview(); else toggleDeckFS();
      b.blur();
    });
  });
  var cornerT;
  document.addEventListener("mousemove", function () { corner.classList.add("on"); clearTimeout(cornerT); cornerT = setTimeout(function () { corner.classList.remove("on"); }, 2200); });

  /* ---------------- start ---------------- */
  document.documentElement.classList.add("deck-noanim");
  var start = fromHash();
  if (start === null) { var r = scorm.resume(); start = r !== null && r >= 0 && r < N ? r : 0; }
  go(start, { force: true });
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.documentElement.classList.remove("deck-noanim"); }); });

  // Small API for QA scripts and the console.
  window.deck = {
    go: function (i) { go(i); }, next: next, prev: prev, count: N,
    index: function () { return cur; },
    steps: function () { var s = slides[cur]; return { step: s._step, total: s._steps.length }; },
    revealAll: function () { setStep(slides[cur], slides[cur]._steps.length, false); $$(".countup", slides[cur]).forEach(function (c) { c._cid = (c._cid || 0) + 1; c.textContent = countFormat(c, parseFloat(c.getAttribute("data-to")) || 0); }); },
    overview: toggleOverview, presenter: openPresenter, scorm: scorm,
    mode: function () { return full ? "full" : "short"; }, toggleMode: toggleMode
  };
})();
