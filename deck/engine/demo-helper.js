/* Injected into every shipped demo by demos_bundle.py (never into source demos).
   - no alert/confirm/prompt dialogs
   - clicker/arrow/space/Esc go back to the deck (the deck closes the demo, same slide and step)
   - P/N/O/S/F/? reach the deck too
   - ?dkplay=1 presses the film's own Play button (single click with sound in Chromium)
   - reports WebGL failures so the deck can show the poster + Open live instead of a blank box */
(function () {
  if (window.__dkHelper) return; window.__dkHelper = 1;
  try { window.alert = function () {}; window.confirm = function () { return true; }; window.prompt = function (m, d) { return d == null ? "" : String(d); }; } catch (e) {}
  var inFrame = false; try { inFrame = window.parent && window.parent !== window; } catch (e) { inFrame = true; }
  function post(m) { if (!inFrame) return; try { window.parent.postMessage(m, "*"); } catch (e) {} }
  var NAV = { Escape: 1, PageDown: 1, PageUp: 1, ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, " ": 1, Spacebar: 1 };
  if (inFrame) {
    window.addEventListener("keydown", function (e) {
      var t = e.target || {}, typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || "");
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (NAV[e.key] && !(typing && e.key !== "Escape")) {
        e.preventDefault(); e.stopImmediatePropagation();
        post({ dk: "key", key: e.key });
        return;
      }
      if (!typing && /^[pPnNoOsS?]$/.test(e.key)) post({ dk: "key", key: e.key });
    }, true);
  }
  window.addEventListener("error", function (ev) {
    var m = String((ev && ev.message) || "");
    if (/webgl/i.test(m)) post({ dk: "fail", why: m.slice(0, 200) });
  });
  if (/[?&]dkplay=1\b/.test(location.search)) {
    var go = function () {
      setTimeout(function () {
        var b = document.getElementById("bigPlay");
        if (b && b.offsetParent !== null) { try { b.click(); } catch (e) {} }
      }, 350);
    };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go);
  }
  // In a small embedded frame the film's own Play button can sit below the fold: bring the player into view.
  function showPlayer() {
    var b = document.getElementById("bigPlay");
    if (!b || !b.getBoundingClientRect) return;
    var r = b.getBoundingClientRect();
    if (r.height && r.top >= 0 && r.bottom <= window.innerHeight) return;
    var el = b;
    while (el.parentElement && el.parentElement !== document.body && el.parentElement.getBoundingClientRect().height <= window.innerHeight) el = el.parentElement;
    try { el.scrollIntoView({ block: "center" }); } catch (e) { el.scrollIntoView(); }
    r = b.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 0) { try { b.scrollIntoView({ block: "center" }); } catch (e) { b.scrollIntoView(); } }
  }
  window.addEventListener("load", function () { post({ dk: "ready" }); showPlayer(); setTimeout(showPlayer, 600); });
  window.addEventListener("resize", function () { setTimeout(showPlayer, 100); });
  var started = false;
  function start() { if (!started) { started = true; post({ dk: "started" }); } }
  window.addEventListener("pointerdown", start, true);
  window.addEventListener("keydown", function (e) { if (!e.metaKey && !e.ctrlKey) start(); }, true);
})();
