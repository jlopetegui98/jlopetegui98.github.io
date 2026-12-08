/* ----------------------------------------------------------------------------
   project.js — clips on project pages.
   Every [data-sync] block holds one or more muted clips that play together:
   they start when the block scrolls into view, pause when it leaves, and
   restart together once all of them have ended. With "reduce motion" set,
   nothing plays by itself and the clips get their controls instead.
   -------------------------------------------------------------------------- */

(function () {
  "use strict";

  var groups = Array.prototype.slice.call(document.querySelectorAll("[data-sync]"));
  if (!groups.length) return;

  function vids(g) { return Array.prototype.slice.call(g.querySelectorAll("video")); }

  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm) {
    groups.forEach(function (g) { vids(g).forEach(function (v) { v.controls = true; }); });
    return;
  }

  function start(g) {
    vids(g).forEach(function (v) {
      try {
        v.currentTime = 0;
        var p = v.play();
        if (p && p.catch) p.catch(function () { /* autoplay refused: the poster stays */ });
      } catch (e) { /* not ready yet */ }
    });
  }

  groups.forEach(function (g) {
    vids(g).forEach(function (v) {
      v.muted = true;
      v.addEventListener("ended", function () {
        var all = vids(g).every(function (x) { return x.ended; });
        if (all) setTimeout(function () { if (g.dataset.on === "1") start(g); }, 300);
      });
      v.addEventListener("click", function () { start(g); });   // a click replays the block
    });
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var g = e.target;
        if (e.isIntersecting) {
          if (g.dataset.on !== "1") { g.dataset.on = "1"; start(g); }
        } else {
          g.dataset.on = "0";
          vids(g).forEach(function (v) { v.pause(); });
        }
      });
    }, { threshold: 0.25 });
    groups.forEach(function (g) { io.observe(g); });
  } else {
    groups.forEach(function (g) { g.dataset.on = "1"; start(g); });
  }
})();
