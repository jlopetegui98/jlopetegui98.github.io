/* Player of the animated figures (svg.vanim). Same file as on the PACE-GRPO project page
   (zeeshank95.github.io/pacegrpo/resources/anims.js); the figures loop while they are on screen. */
/* Vector animations of the method section.
   The figures are inline <svg class="vanim"> elements, drawn in the final state of their animation (so they are
   complete without JavaScript). Elements carry
     data-an="phase kind start duration [arguments]; ..."      (seconds from the moment the phase appears)
   and a phase is a <g data-ph="k">. Kinds: fade, draw, pop, show, move, count, flash, attr.
   Same format and drawing code as the talk's anim_engine.js; only the player differs: on this page a figure plays
   all its phases in a loop while it is on screen, with a pause between phases, and has a Pause / Play button. */
(function () {
  'use strict';
  var HOLD = 1.4;          /* seconds between two phases */
  var END = 3.2;           /* seconds on the complete figure before the next round */
  var FADE = 0.25;
  var PROP = { fade: 'o', draw: 'dash', pop: 'tf', move: 'tf', show: 'vis', count: 'txt', flash: 'fill' };
  function out(p) { return 1 - (1 - p) * (1 - p); }
  function back(p) { var c = 1.7, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; }

  function parse(svg) {
    var fig = { svg: svg, list: [], dur: {}, phases: 1, raf: 0, played: false };
    svg.querySelectorAll('[data-ph]').forEach(function (g) { fig.phases = Math.max(fig.phases, +g.getAttribute('data-ph')); });
    svg.querySelectorAll('[data-an]').forEach(function (el) {
      var an = [];
      el.getAttribute('data-an').split(';').forEach(function (s) {
        var w = s.trim().split(/\s+/); if (w.length < 4) return;
        var a = { ph: +w[0], kind: w[1], t: +w[2], d: +w[3], arg: w.slice(4) };
        a.key = a.kind === 'attr' ? 'attr:' + a.arg[0] : PROP[a.kind]; if (!a.key) return;
        if (a.kind === 'move') {
          a.mode = a.arg[0]; a.ref = [+a.arg[1], +a.arg[2]];
          a.pts = a.arg.slice(3).map(function (q) { var c = q.split(','); return [+c[0], +c[1]]; });
          a.len = [0];
          for (var i = 1; i < a.pts.length; i++) a.len.push(a.len[i - 1] + Math.hypot(a.pts[i][0] - a.pts[i - 1][0], a.pts[i][1] - a.pts[i - 1][1]));
        }
        fig.phases = Math.max(fig.phases, a.ph);
        fig.dur[a.ph] = Math.max(fig.dur[a.ph] || 0, a.t + a.d);
        an.push(a);
      });
      if (an.length) fig.list.push({ el: el, an: an });
    });
    return fig;
  }

  function along(a, p) {
    var P = a.pts, n = P.length - 1, i, u;
    if (a.mode === 'X') {
      var x = P[0][0] + p * (P[n][0] - P[0][0]);
      for (i = 1; i < n && P[i][0] < x; i++) { /* find the segment */ }
      u = (x - P[i - 1][0]) / ((P[i][0] - P[i - 1][0]) || 1);
    } else {
      var s = p * a.len[n];
      for (i = 1; i < n && a.len[i] < s; i++) { /* find the segment */ }
      u = (s - a.len[i - 1]) / ((a.len[i] - a.len[i - 1]) || 1);
    }
    u = Math.max(0, Math.min(1, u));
    return [P[i - 1][0] + u * (P[i][0] - P[i - 1][0]), P[i - 1][1] + u * (P[i][1] - P[i - 1][1])];
  }

  var SET = {
    fade: function (el, a, p) { var f = a.arg.length ? +a.arg[0] : 0, t = a.arg.length > 1 ? +a.arg[1] : 1; el.style.opacity = String(Math.round((f + (t - f) * out(p)) * 1000) / 1000); },
    draw: function (el, a, p) {
      if (p >= 1) { el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; el.style.visibility = ''; }
      else { el.style.strokeDasharray = '1 1'; el.style.strokeDashoffset = String(1 - p); el.style.visibility = p > 0 ? '' : 'hidden'; }
    },
    pop: function (el, a, p) {
      if (!(p > 0)) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = '';
      if (p >= 1) { el.removeAttribute('transform'); return; }
      var x = +a.arg[0], y = +a.arg[1];
      el.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + back(p).toFixed(4) + ') translate(' + (-x) + ' ' + (-y) + ')');
    },
    move: function (el, a, p) {
      var q = along(a, p), dx = q[0] - a.ref[0], dy = q[1] - a.ref[1];
      if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) el.removeAttribute('transform');
      else el.setAttribute('transform', 'translate(' + dx.toFixed(3) + ' ' + dy.toFixed(3) + ')');
    },
    show: function (el, a, p) { el.style.visibility = p > 0 ? '' : 'hidden'; },
    count: function (el, a, p) {
      var f = +a.arg[0], t = +a.arg[1], st = +(a.arg[2] || 1), v = p >= 1 ? t : Math.round((f + (t - f) * p) / st) * st, s = String(v);
      if (el.textContent !== s) el.textContent = s;
    },
    flash: function (el, a, p) { el.style.fill = (p > 0 && p < 1) ? a.arg[0] : ''; },
    attr: function (el, a, p) { var f = +a.arg[1], t = +a.arg[2]; el.setAttribute(a.arg[0], String(Math.round((f + (t - f) * p) * 1000) / 1000)); }
  };

  function prog(a, k, t) {
    if (a.ph < k) return 1;
    if (a.ph > k) return 0;
    if (!(a.d > 0)) return t >= a.t ? 1 : 0;
    return Math.max(0, Math.min(1, (t - a.t) / a.d));
  }

  /* state (phase k, time t): earlier phases are finished, phase k is at time t, later phases have not started.
     Several animations of one element on the same property: the last one that has started wins. */
  function frame(fig, k, t) {
    fig.svg.querySelectorAll('[data-ph]').forEach(function (g) {
      var ph = +g.getAttribute('data-ph');
      g.style.visibility = ph > k ? 'hidden' : '';
      g.style.opacity = (ph === k && ph > 1 && t < 0.3) ? String(Math.max(0, t / 0.3)) : '';
    });
    fig.list.forEach(function (it) {
      var S = {}, key;
      it.an.forEach(function (a) { var p = prog(a, k, t); if (!(p > 0) && S[a.key]) return; S[a.key] = { a: a, p: p }; });
      for (key in S) SET[S[key].a.kind](it.el, S[key].a, S[key].p);
    });
  }

  function stop(fig) { if (fig.raf) { cancelAnimationFrame(fig.raf); fig.raf = 0; } }

  /* the loop: phase 1 .. phase n with a pause between phases, a longer pause on the complete figure, then again */
  function run(fig) {
    stop(fig);
    var t0 = null, base = fig.t;
    function step(now) {
      if (t0 === null) t0 = now;
      var t = base + (now - t0) / 1000, D = fig.dur[fig.k] || 0, last = fig.k >= fig.phases;
      if (t >= D + (last ? END : HOLD)) { fig.k = last ? 1 : fig.k + 1; t0 = now; base = 0; t = 0; D = fig.dur[fig.k] || 0; last = fig.k >= fig.phases; }
      fig.t = t;
      frame(fig, fig.k, t);
      var o = 1;                                   /* soft cut between two rounds */
      if (last && t > D + END - FADE) o = Math.max(0, (D + END - t) / FADE);
      else if (fig.k === 1 && t < FADE) o = t / FADE;
      fig.svg.style.opacity = o < 1 ? o.toFixed(3) : '';
      fig.raf = requestAnimationFrame(step);
    }
    fig.raf = requestAnimationFrame(step);
  }

  var ICON = {
    pause: '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3.2" y="2.5" width="3.3" height="11" rx="1" fill="currentColor"/><rect x="9.5" y="2.5" width="3.3" height="11" rx="1" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4.2 2.6v10.8a.6.6 0 0 0 .92.5l8.3-5.4a.6.6 0 0 0 0-1L5.12 2.1a.6.6 0 0 0-.92.5z" fill="currentColor"/></svg>'
  };
  function label(fig) {
    if (!fig.btn) return;
    fig.btn.innerHTML = fig.paused ? ICON.play + 'Play' : ICON.pause + 'Pause';
    fig.btn.setAttribute('aria-label', fig.paused ? 'Play the animation' : 'Pause the animation');
  }
  /* a figure runs while it is on screen and not paused; off screen it waits in its first frame */
  function sync(fig) {
    var on = fig.inView && !fig.paused;
    if (on && !fig.raf) {
      if (!isFinite(fig.t)) { fig.k = 1; fig.t = 0; }
      run(fig);
    } else if (!on && fig.raf) {
      stop(fig); fig.svg.style.opacity = '';
      if (!fig.inView) { fig.k = 1; fig.t = 0; frame(fig, 1, 0); }
    }
    if (fig.box) fig.box.classList.toggle('is-playing', !!fig.raf);
  }

  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var figs = [].map.call(document.querySelectorAll('svg.vanim'), function (svg) {
    var fig = parse(svg);
    fig.box = svg.closest('.anim');
    fig.btn = fig.box && fig.box.querySelector('.anim-toggle');
    fig.inView = false;
    fig.paused = still;                            /* reduced motion: the complete figure, until Play is pressed */
    fig.k = still ? fig.phases : 1;
    fig.t = still ? Infinity : 0;
    if (fig.btn) fig.btn.addEventListener('click', function () { fig.paused = !fig.paused; label(fig); sync(fig); });
    label(fig);
    return fig;
  });
  document.documentElement.classList.add('has-anims');

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        figs.forEach(function (fig) { if (fig.svg === e.target) { fig.inView = e.isIntersecting; sync(fig); } });
      });
    }, { threshold: 0.3 });
    figs.forEach(function (fig) { if (!still) frame(fig, 1, 0); io.observe(fig.svg); });
  }

  /* for tests: the state of a figure at (phase, time), and how long each phase lasts */
  window.paceAnims = {
    count: figs.length,
    info: function (i) { return { phases: figs[i].phases, dur: figs[i].dur, k: figs[i].k, t: figs[i].t, running: !!figs[i].raf, paused: figs[i].paused }; },
    frame: function (i, k, t) { figs[i].paused = true; label(figs[i]); stop(figs[i]); figs[i].svg.style.opacity = ''; frame(figs[i], k, t); }
  };
})();
