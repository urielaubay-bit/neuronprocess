/* A live, Grafana-style operations board for the "expertise" section.
   Everything is drawn here as SVG from simulated data (the header says DEMO):
   it shows the kind of observability we build, not a client's figures.
   Pauses off screen; renders one still frame under reduced motion. */
(function () {
  var root = document.getElementById("np-dash");
  if (!root) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  var C = { aqua: "#85CED1", orchid: "#C98BBE", purple: "#944E87", coral: "#F08A6C", blue: "#8FB8F0" };

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function panel(cls, title, unit) {
    var p = document.createElement("div");
    p.className = "np-panel " + cls;
    p.innerHTML = '<div class="np-panel-h"><span>' + title + "</span><em>" + (unit || "") + "</em></div>";
    root.appendChild(p);
    return p;
  }
  function svg(p, w, h) {
    return el("svg", { viewBox: "0 0 " + w + " " + h, preserveAspectRatio: "none", "aria-hidden": "true" }, p);
  }
  function walk(prev, lo, hi, step) {
    var v = prev + (Math.random() - .5) * step;
    return Math.max(lo, Math.min(hi, v));
  }

  // Header
  var head = document.createElement("div");
  head.className = "np-dash-head";
  head.innerHTML = '<span class="ns-dot"></span><b>NP·OPS</b><span>agents / processes</span><i>DEMO</i><time></time>';
  root.appendChild(head);
  var clock = head.querySelector("time");

  // 1. Time series: tasks per minute, two series with gradient areas
  var N = 48, a = [], b = [];
  for (var i = 0; i < N; i++) { a.push(60 + Math.sin(i / 5) * 14 + Math.random() * 8); b.push(32 + Math.cos(i / 6) * 9 + Math.random() * 6); }
  var pTs = panel("np-ts", "tasks / min", "agents · bpm");
  var sTs = svg(pTs, 400, 140);
  var defs = el("defs", {}, sTs);
  [["gA", C.aqua], ["gB", C.orchid]].forEach(function (g) {
    var lg = el("linearGradient", { id: g[0], x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: "0", "stop-color": g[1], "stop-opacity": ".45" }, lg);
    el("stop", { offset: "1", "stop-color": g[1], "stop-opacity": "0" }, lg);
  });
  for (var gy = 1; gy < 4; gy++) el("line", { x1: 0, x2: 400, y1: gy * 35, y2: gy * 35, class: "np-grid" }, sTs);
  var areaA = el("path", { fill: "url(#gA)" }, sTs), lineA = el("path", { fill: "none", stroke: C.aqua, "stroke-width": 1.6 }, sTs);
  var areaB = el("path", { fill: "url(#gB)" }, sTs), lineB = el("path", { fill: "none", stroke: C.orchid, "stroke-width": 1.6 }, sTs);
  function pathOf(arr, max) {
    var d = "";
    for (var i = 0; i < arr.length; i++) d += (i ? "L" : "M") + (i * 400 / (arr.length - 1)).toFixed(1) + " " + (140 - arr[i] / max * 130).toFixed(1);
    return d;
  }
  function drawTs() {
    var la = pathOf(a, 100), lb = pathOf(b, 100);
    lineA.setAttribute("d", la); areaA.setAttribute("d", la + "L400 140L0 140Z");
    lineB.setAttribute("d", lb); areaB.setAttribute("d", lb + "L400 140L0 140Z");
  }

  // 2. Gauge: SLA
  var pG = panel("np-gauge", "sla · 30d", "%");
  var sG = svg(pG, 200, 120);
  sG.setAttribute("preserveAspectRatio", "xMidYMid meet");  // keep the dial round and its digits unstretched
  var gd = el("defs", {}, sG), gg = el("linearGradient", { id: "gG", x1: 0, y1: 0, x2: 1, y2: 0 }, gd);
  el("stop", { offset: "0", "stop-color": C.purple }, gg); el("stop", { offset: "1", "stop-color": C.aqua }, gg);
  var R = 78, CX = 100, CY = 104, LEN = Math.PI * R;
  el("path", { d: "M" + (CX - R) + " " + CY + " A" + R + " " + R + " 0 0 1 " + (CX + R) + " " + CY, fill: "none", stroke: "rgba(133,206,209,.12)", "stroke-width": 12, "stroke-linecap": "round" }, sG);
  var arc = el("path", { d: "M" + (CX - R) + " " + CY + " A" + R + " " + R + " 0 0 1 " + (CX + R) + " " + CY, fill: "none", stroke: "url(#gG)", "stroke-width": 12, "stroke-linecap": "round", "stroke-dasharray": LEN, "stroke-dashoffset": LEN }, sG);
  var gTxt = el("text", { x: CX, y: CY - 14, "text-anchor": "middle", class: "np-big" }, sG);
  var sla = 99.6;
  function drawGauge() {
    arc.setAttribute("stroke-dashoffset", (LEN * (1 - (sla - 95) / 5)).toFixed(1));
    gTxt.textContent = sla.toFixed(2);
  }

  // 3. Stats with sparklines
  function stat(title, unit, color, lo, hi, step, fmt) {
    var p = panel("np-stat", title, unit);
    var v = document.createElement("div"); v.className = "np-val"; v.style.color = color; p.appendChild(v);
    var s = svg(p, 200, 40), line = el("path", { fill: "none", stroke: color, "stroke-width": 1.4, opacity: .8 }, s);
    var hist = [], cur = (lo + hi) / 2;
    for (var i = 0; i < 30; i++) { cur = walk(cur, lo, hi, step); hist.push(cur); }
    return function tick() {
      cur = walk(cur, lo, hi, step); hist.push(cur); hist.shift();
      v.textContent = fmt(cur);
      var d = "";
      for (var i = 0; i < hist.length; i++) d += (i ? "L" : "M") + (i * 200 / 29).toFixed(1) + " " + (38 - (hist[i] - lo) / (hi - lo) * 34).toFixed(1);
      line.setAttribute("d", d);
    };
  }
  var s1 = stat("agents online", "", C.aqua, 18, 26, 1.2, function (v) { return Math.round(v); });
  var s2 = stat("latency p95", "ms", C.coral, 180, 420, 40, function (v) { return Math.round(v); });

  // 4. Bar gauges: workload by stack
  var pB = panel("np-bars", "workload by stack", "%");
  var rows = [["bpmn", 82, C.aqua], ["ipaas", 64, C.blue], ["dmn", 47, C.orchid], ["agents", 91, C.aqua], ["rpa", 35, C.coral]];
  var bars = rows.map(function (r) {
    var row = document.createElement("div"); row.className = "np-bar";
    row.innerHTML = "<span>" + r[0] + '</span><div><i style="background:' + r[2] + ";box-shadow:0 0 10px " + r[2] + '"></i></div><b></b>';
    pB.appendChild(row);
    return { i: row.querySelector("i"), b: row.querySelector("b"), v: r[1] };
  });
  function drawBars() {
    bars.forEach(function (x) { x.v = walk(x.v, 20, 98, 6); x.i.style.width = x.v.toFixed(0) + "%"; x.b.textContent = x.v.toFixed(0); });
  }

  // 5. Heatmap: events per hour, purple to aqua
  var pH = panel("np-heat", "events · 24h", "heatmap");
  var sH = svg(pH, 240, 70), cells = [], COLS = 24, ROWS = 5;
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
    cells.push({ r: el("rect", { x: x * 10 + .5, y: y * 14 + .5, width: 9, height: 13, rx: 1.5 }, sH), v: Math.random() });
  }
  function heatColor(v) {
    // purple (#944E87) -> aqua (#85CED1), dark at low values
    var r = Math.round(148 + (133 - 148) * v), g = Math.round(78 + (206 - 78) * v), bl = Math.round(135 + (209 - 135) * v);
    return "rgba(" + r + "," + g + "," + bl + "," + (0.15 + v * 0.85).toFixed(2) + ")";
  }
  function drawHeat() { cells.forEach(function (c) { c.v = walk(c.v, 0, 1, .25); c.r.setAttribute("fill", heatColor(c.v)); }); }

  function tick() {
    a.push(walk(a[a.length - 1], 35, 92, 12)); a.shift();
    b.push(walk(b[b.length - 1], 15, 60, 9)); b.shift();
    sla = walk(sla, 99.1, 99.98, .12);
    drawTs(); drawGauge(); drawBars(); drawHeat(); s1(); s2();
    clock.textContent = new Date().toTimeString().slice(0, 8);
  }
  tick();
  if (reduce) return;
  var timer = null;
  function start() { if (!timer) timer = setInterval(tick, 1100); }
  function stop() { clearInterval(timer); timer = null; }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(root);
  } else start();
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
})();
