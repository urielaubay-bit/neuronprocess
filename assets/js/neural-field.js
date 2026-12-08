/* Neural field over the home hero: drifting nodes that link when close and
   lean toward the pointer, plus count-up readouts. Pauses when the hero is
   off screen or the tab is hidden; does nothing under reduced motion. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Count-up readouts.
  function countUp(el) {
    var target = +el.getAttribute("data-count"), suffix = el.getAttribute("data-suffix") || "";
    if (reduce) { el.textContent = target + suffix; return; }
    var t0 = null, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(target * e) + suffix;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll(".ns-readout b[data-count]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); io.unobserve(e.target); } });
    }, { threshold: .6 });
    counters.forEach(function (c) { io.observe(c); });
  }

  var canvas = document.getElementById("ns-field");
  if (!canvas || reduce) return;
  var ctx = canvas.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, nodes = [], mouse = { x: -9999, y: -9999 }, running = true, visible = true;

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(110, Math.max(36, W * H / 15000)));
    nodes = [];
    for (var i = 0; i < n; i++) {
      nodes.push({ x: Math.random() * W, y: Math.random() * H,
                   vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
                   r: Math.random() * 1.6 + .6, hot: Math.random() < .08 });
    }
  }

  function frame() {
    if (!running || !visible) return;
    ctx.clearRect(0, 0, W, H);
    var link = Math.min(150, W / 7);
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      var dx = mouse.x - a.x, dy = mouse.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 < 220 * 220) { a.vx += dx * 0.000035; a.vy += dy * 0.000035; }
      a.vx *= .995; a.vy *= .995;
      a.x += a.vx; a.y += a.vy;
      if (a.x < -20) a.x = W + 20; if (a.x > W + 20) a.x = -20;
      if (a.y < -20) a.y = H + 20; if (a.y > H + 20) a.y = -20;
      for (var j = i + 1; j < nodes.length; j++) {
        var b = nodes[j], ex = a.x - b.x, ey = a.y - b.y, d = Math.sqrt(ex * ex + ey * ey);
        if (d < link) {
          ctx.strokeStyle = "rgba(133,206,209," + (0.22 * (1 - d / link)).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (var k = 0; k < nodes.length; k++) {
      var p = nodes[k];
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.hot ? "rgba(240,138,108,.9)" : "rgba(168,240,242,.75)";
      ctx.shadowColor = p.hot ? "rgba(240,138,108,.9)" : "rgba(133,206,209,.9)";
      ctx.shadowBlur = p.hot ? 12 : 6;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    requestAnimationFrame(frame);
  }

  var hero = canvas.parentElement;
  hero.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    running = !document.hidden; if (running) requestAnimationFrame(frame);
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting; if (visible) requestAnimationFrame(frame);
    }).observe(hero);
  }
  resize(); requestAnimationFrame(frame);
})();

/* Section clips: nothing downloads until a clip is near the viewport, and each
   pauses when it leaves. Under reduced motion only the poster shows. */
(function () {
  var clips = document.querySelectorAll("video.ns-clip");
  if (!clips.length || !("IntersectionObserver" in window)) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else v.pause();
    });
  }, { rootMargin: "200px 0px" });
  clips.forEach(function (v) { io.observe(v); });
})();
