/* Montro Residence — virtual tour
   One scene at a time (the aerial master plan or a 360° view); everything else opens over it. */
(function () {
  "use strict";

  /* ---------- Settings ---------- */
  var HOTLINE = "16702";
  var EMBED = false; try { EMBED = !!(window.frameElement && window.frameElement.classList.contains("mr-frame")); } catch (e) {} // only inside the Montro page
  if (EMBED) document.documentElement.classList.add("is-embed");
  // Where the enquiry form posts (JSON). Leave empty until a CRM or form service is chosen.
  var FORM_ENDPOINT = "";

  var DATA = window.MONTRO_UNITS || { buildings: {}, units: [] };
  var T = window.MONTRO_TOUR;
  var UNITS = DATA.units;
  var EDIT = /[?&]edit\b/.test(location.search);

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SVGNS = "http://www.w3.org/2000/svg";
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var R = Math.PI / 180;

  var TYPES = ["Studio", "1 Bedroom", "2 Bedrooms", "3 Bedrooms"];
  var TYPE_COLOR = { "Studio": "#d08a2c", "1 Bedroom": "#b0141e", "2 Bedrooms": "#2f7a73", "3 Bedrooms": "#5b3a86" };
  var FLOOR = { 0: { short: "Ground", name: "Ground floor" }, 1: { short: "First", name: "First floor" } };
  var ICON = {
    pool: '<path d="M2 17c2 0 2-1.5 4-1.5S8 17 10 17s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M7 14V6a2 2 0 0 1 4 0M13 14V6a2 2 0 0 1 4 0M7 9h6"/>',
    lounge: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 17v2M18 17v2"/>',
    work: '<rect x="3" y="5" width="18" height="11" rx="1"/><path d="M8 20h8M12 16v4"/>',
    yoga: '<circle cx="12" cy="5" r="2"/><path d="M12 8v6M5 11l7 2 7-2M8 20l4-6 4 6"/>',
    bell: '<path d="M4 17h16M6 17a6 6 0 0 1 12 0M12 8V6M10 6h4"/>',
    kids: '<circle cx="12" cy="6" r="2.5"/><path d="M12 9v6M8 12h8M9 21l3-6 3 6"/>',
    ev: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    gym: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
    arrow: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    p360: '<path d="M3 12a9 4 0 1 0 18 0 9 4 0 1 0-18 0"/><path d="M15 9l3 3-3 3"/>'
  };
  var GALLERY = [
    ["renders/aerial-full", "The master plan"], ["renders/hotel-dusk", "Swiss Inn at dusk"], ["renders/courtyard-evening", "Courtyard evenings"],
    ["renders/pool-day", "The lagoon pool"], ["renders/swiss-inn", "Hotel entrance"], ["renders/garden-pool", "Garden pool"],
    ["renders/interior-living", "Inside a residence"], ["renders/courtyard-water", "Water courtyard"], ["renders/boulevard", "The boulevard"],
    ["renders/pool-terrace", "Pool terrace"], ["renders/promenade", "The promenade"], ["renders/pool-lounger", "Poolside"],
    ["plans/masterplan-2d", "Site plan"]
  ];

  /* ---------- Helpers ---------- */
  function unitsOf(b, f) { return UNITS.filter(function (u) { return u.building === b && (f == null || u.floor === f); }); }
  function unitById(id) { for (var i = 0; i < UNITS.length; i++) if (UNITS[i].id === id) return UNITS[i]; return null; }
  function planOf(u) { return u.plan.replace("/units/", "/units-plan/"); }
  function dims(s) { return String(s).replace(/\s*[x×X\uFFFD*]\s*/g, " × ") + " m"; }
  function svgEl(tag, attrs) { var n = document.createElementNS(SVGNS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function polyPath(p) { return "M" + p.map(function (q) { return q[0] + " " + q[1]; }).join("L") + "Z"; }
  function bInfo(id) { for (var i = 0; i < T.aerial.buildings.length; i++) if (T.aerial.buildings[i].id === id) return T.aerial.buildings[i]; return null; }
  function bTitle(b) { return b.kind === "res" ? "Building " + b.id : b.label; }
  function bSub(b) {
    if (b.kind !== "res") return b.sub;
    var l = unitsOf(b.id);
    return l.length + " homes · from " + Math.min.apply(null, l.map(function (u) { return u.gross; })) + " m²";
  }
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[name] + "</svg>"; }
  function img(path, sm) { return "assets/img/" + path + (sm ? "-sm" : "") + ".webp"; }
  function panoName(id) { return T.panos[id].name; }
  // A 360° view that shows a building or an amenity, for "See it in 360°" buttons.
  function panoFor(kind, id) {
    if (kind === "a" && T.amenities[id] && T.amenities[id].pano) return T.amenities[id].pano;
    for (var i = 0; i < T.order.length; i++) {
      var p = T.panos[T.order[i]];
      for (var j = 0; j < p.spots.length; j++) if (p.spots[j][kind] === id) return T.order[i];
    }
    return null;
  }
  function spotOf(pid, kind, id) {
    var s = T.panos[pid].spots;
    for (var i = 0; i < s.length; i++) if (s[i][kind] === id) return s[i];
    return null;
  }

  var tour = $("#tour");
  var spotsEl = $("#spots");
  var W = window.innerWidth, H = window.innerHeight;

  /* ---------- State & URL ---------- */
  var S = { scene: "plan", panel: null };
  function writeHash() {
    var h = "#/" + S.scene + (S.panel ? "/" + S.panel.map(encodeURIComponent).join("/") : "");
    if (location.hash !== h) history.replaceState(null, "", h);
  }
  function readHash() {
    var parts = (location.hash || "").replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    return { scene: parts[0] && (parts[0] === "plan" || T.panos[parts[0]]) ? parts[0] : "plan", panel: parts.slice(1) };
  }

  /* =================================================================
     AERIAL MASTER PLAN
     ================================================================= */
  var A = T.aerial, O = window.MONTRO_ORBIT;
  A.w = O.w; A.h = O.h;
  var aer = { el: $("#aerial"), inner: $("#aerialInner"), img: $("#aerialImg"), svg: $("#aerialSvg"), s: 1, x: 0, y: 0, base: 1, sel: null };
  aer.inner.style.width = A.w + "px";
  aer.inner.style.height = A.h + "px";
  aer.svg.setAttribute("viewBox", "0 0 " + A.w + " " + A.h);
  var aerSpots = [];
  var FLOOR_NAMES = ["Ground floor", "First floor", "Second floor", "Third floor", "Fourth floor"];
  var FL = (O.frames[0] || {}).fl || {};

  function addSpot(list, el, data) {
    var wrap = document.createElement("div");
    wrap.className = "spot";
    wrap.appendChild(el);
    spotsEl.appendChild(wrap);
    data.wrap = wrap; data.el = el;
    list.push(data);
    return data;
  }
  function buildingTag(b) {
    var el = document.createElement("button");
    el.className = "s-build" + (b.kind === "hotel" ? " s-build--hotel" : b.kind === "soon" ? " s-build--soon" : "");
    el.setAttribute("data-b", b.id);
    el.setAttribute("aria-label", bTitle(b) + ", " + bSub(b));
    var code = b.kind === "res" ? b.id : b.kind === "hotel" ? "★" : "+";
    el.innerHTML = '<span class="s-build__tag"><span class="s-build__code">' + code + '</span><span class="s-build__txt"><b>' + esc(bTitle(b)) + "</b><small>" + esc(bSub(b)) + '</small></span></span><span class="s-build__stem"></span><span class="s-build__dot"></span>';
    el.addEventListener("click", function () { openBuilding(b, 0); });
    el.addEventListener("mouseenter", function () { hotBuilding(b.id, true); });
    el.addEventListener("mouseleave", function () { hotBuilding(b.id, false); });
    return el;
  }
  function amenitySpot(id) {
    var a = T.amenities[id];
    var el = document.createElement("button");
    el.className = "s-amenity";
    el.setAttribute("aria-label", a.name);
    el.innerHTML = icon(a.icon) + '<span class="s-label">' + esc(a.name) + "</span>";
    el.addEventListener("click", function () { openPanel(["amenity", id]); });
    return el;
  }

  var tip = $("#tip");
  function showTip(html, e) { tip.innerHTML = html; tip.hidden = false; tip.style.left = e.clientX + "px"; tip.style.top = e.clientY + "px"; }
  function hideTip() { tip.hidden = true; }
  function hasPlan(id, f) { return !!(DATA.buildings[id] && DATA.buildings[id].floors[String(f)]); }
  function openBuilding(b, f) {
    hideTip();
    if (b.kind === "res") openPanel(["bld", b.id]);
    else openPanel(["building", b.id]);
  }
  // Each building is picked as a whole here (floors are chosen on its close view). On hover it shows its
  // wireframe: roof outline, walls and floor lines, built from the calibrated aerial camera (wire.data.js).
  var WIRE = window.MONTRO_WIRE || {};
  function hullPath(h) { return h.map(function (poly) { return polyPath(poly); }).join(" "); }
  A.buildings.forEach(function (b) {
    var w = WIRE[b.id];
    var p = svgEl("path", { d: w ? hullPath(w.hull) : polyPath(b.poly), "class": "bshape", "data-b": b.id });
    p.addEventListener("mouseenter", function () { hotBuilding(b.id, true); });
    p.addEventListener("mouseleave", function () { hotBuilding(b.id, false); hideTip(); });
    p.addEventListener("mousemove", function (e) { showTip("<b>" + esc(bTitle(b)) + "</b><span>" + esc(bSub(b)) + (b.kind === "res" ? " · click to explore" : "") + "</span>", e); });
    p.addEventListener("click", function () { if (!dragMoved) { hideTip(); openBuilding(b, 0); } });
    aer.svg.appendChild(p);
    if (w) {
      var g = svgEl("g", { "class": "bwire", "data-b": b.id });
      g.appendChild(svgEl("path", { d: w.hid, "class": "bw-hid" }));
      g.appendChild(svgEl("path", { d: w.fl, "class": "bw-fl", pathLength: 1 }));
      g.appendChild(svgEl("path", { d: w.vis, "class": "bw-vis", pathLength: 1 }));
      aer.svg.appendChild(g);
    }
    addSpot(aerSpots, buildingTag(b), { pt: b.mark, b: b.id });
  });
  // a standing viewer inside a turning ring: "step in here and look all around"
  var PANO_ICON = '<svg class="s-pano__ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.6" r="2.1"/><path d="M9.6 14.6v-3.1a2.4 2.4 0 0 1 4.8 0v3.1"/><path d="M7.2 12.9C4.6 13.5 3 14.5 3 15.7c0 2.1 4 3.8 9 3.8s9-1.7 9-3.8c0-1.2-1.6-2.2-4.2-2.8"/><path d="M10.2 17.6l2 1.9-2 1.9"/></svg>';
  A.panos.forEach(function (pid) {
    var el = document.createElement("button");
    el.className = "s-pano";
    el.setAttribute("aria-label", "Enter the 360° view: " + panoName(pid));
    el.innerHTML = PANO_ICON + "<span class=\"s-label\"><small>360° view</small>" + esc(panoName(pid)) + "</span>";
    el.addEventListener("click", function () { goPano(pid); });
    addSpot(aerSpots, el, { pt: T.panos[pid].at });
  });

  // the screen space the views frame into, clear of the overlay UI (top bar, floor list, docks)
  function mobile() { return W <= 760; }
  function insets(kind) {
    if (mobile()) return kind === "bv" ? { t: 64, r: 0, b: 132, l: 0 } : { t: 64, r: 0, b: 76, l: 0 };
    return kind === "bv" ? { t: 70, r: 340, b: 70, l: 70 } : { t: 76, r: 0, b: 84, l: 0 };
  }

  /* =================================================================
     FLOOR VIEW: full-screen plan, units by type, a small card per unit
     ================================================================= */
  var fv = { el: $("#floorView"), stage: $("#fvStage"), inner: $("#fvInner"), img: $("#fvImg"), plate: $("#fvPlate"), under: $("#fvUnder"), svg: $("#fvSvg"), card: $("#fvCard"),
    id: null, f: 0, uid: null, s: 1, x: 0, y: 0, w: 1, h: 1, types: TYPES.slice() };
  function fvBox() { var w = fv.el.offsetWidth, h = fv.el.offsetHeight; if (!w) { var r = tour.getBoundingClientRect(); w = r.width; h = r.height; } return { w: w, h: h }; }
  function fvClamp() {
    var bx = fvBox(), w = fv.w * fv.s, h = fv.h * fv.s;
    fv.x = w <= bx.w ? (bx.w - w) / 2 : clamp(fv.x, bx.w - w, 0);
    fv.y = h <= bx.h ? (bx.h - h) / 2 : clamp(fv.y, bx.h - h, 0);
  }
  function fvApply() { fvClamp(); fv.inner.style.transform = "translate(" + fv.x + "px," + fv.y + "px) scale(" + fv.s + ")"; }
  // Unit outlines live in plan-sheet px; fl.m places that sheet on the top-down site render.
  function fvMat(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function fvSiteBox(el) {
    var b = el.getBBox(), m = fv.m, xs = [], ys = [];
    [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].forEach(function (c) { var q = fvMat(m, c[0], c[1]); xs.push(q[0]); ys.push(q[1]); });
    var x0 = Math.min.apply(0, xs), y0 = Math.min.apply(0, ys);
    return { x: x0, y: y0, width: Math.max.apply(0, xs) - x0, height: Math.max.apply(0, ys) - y0 };
  }
  // Frame the homes of this floor, with some of the surroundings around them.
  function fvFit(animate) { var t = fvFitTarget(); fvFly(t.s, t.x, t.y, animate); }
  function fvFitTarget() {
    var bx = fvBox(), r = { x: 0, y: 0, w: fv.w, h: fv.h };
    var paths = fv.svg.querySelectorAll(".fvu");
    if (paths.length) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      paths.forEach(function (p) { var b = fvSiteBox(p); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); });
      var pad = Math.max(x1 - x0, y1 - y0) * (mobile() ? 0.12 : 0.3);
      r = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
    }
    var ins = insets("fv"), aw = bx.w - ins.l - ins.r, ah = bx.h - ins.t - ins.b;
    var s = Math.min(aw / r.w, ah / r.h, 1.15);
    fv.ctr = [r.x + r.w / 2, r.y + r.h / 2];
    return { s: s, x: ins.l + (aw - r.w * s) / 2 - r.x * s, y: ins.t + (ah - r.h * s) / 2 - r.y * s };
  }
  var fvFlyId = 0;
  function fvFly(s, x, y, animate, ms) {
    var id = ++fvFlyId;
    if (!animate) { fv.s = s; fv.x = x; fv.y = y; return fvApply(); }
    var a = { s: fv.s, x: fv.x, y: fv.y }, t0 = performance.now();
    (function step(t) {
      if (id !== fvFlyId) return;
      var k = Math.min(1, (t - t0) / (ms || 850)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      fv.s = a.s + (s - a.s) * e; fv.x = a.x + (x - a.x) * e; fv.y = a.y + (y - a.y) * e; fvApply();
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  function fvFocusUnit(u) {
    var path = fv.svg.querySelector('[data-u="' + u.id + '"]'); if (!path) return;
    var bb = fvSiteBox(path), bx = fvBox();
    // the home sits in the space left beside the card (desktop) or above the sheet (phone)
    var m = mobile(), top = m ? 60 : 76, availW = bx.w - (m ? 0 : 380), availH = (m ? bx.h * 0.42 : bx.h - 84) - top;
    var s = Math.min(availW / (bb.width * 3.4), availH / (bb.height * 3.4), 1.6);
    fvFly(s, availW / 2 - (bb.x + bb.width / 2) * s, top + availH / 2 - (bb.y + bb.height / 2) * s, true);
  }
  function renderFloor() {
    var id = fv.id, f = fv.f, fl = DATA.buildings[id].floors[String(f)];
    var site = DATA.site, R3 = fl.render;
    fv.w = site.w; fv.h = site.h; fv.m = fl.m;
    fv.inner.style.width = site.w + "px"; fv.inner.style.height = site.h + "px";
    if (fv.img.getAttribute("src") !== site.src) fv.img.src = site.src;
    var G0 = f > 0 && DATA.buildings[id].floors["0"] && DATA.buildings[id].floors["0"].render;
    fv.under.hidden = !G0; if (G0) { fv.under.src = G0.src; fv.under.style.transform = "matrix(" + G0.m.join(",") + ")"; }
    fv.plate.src = R3.src;
    fv.plate.style.transform = "matrix(" + R3.m.join(",") + ")";
    fv.svg.setAttribute("viewBox", "0 0 " + site.w + " " + site.h);
    fv.svg.innerHTML = "";
    var g = svgEl("g", { transform: "matrix(" + fl.m.join(",") + ")" }); fv.svg.appendChild(g);
    var fs = Math.round(fl.w / 48);
    unitsOf(id, f).forEach(function (u) {
      var on = fv.types.indexOf(u.type) > -1;
      var p = svgEl("path", { d: u.shape, "class": "fvu" + (on ? "" : " is-off") + (u.id === fv.uid ? " is-sel" : ""), "data-u": u.id, style: "--c:" + TYPE_COLOR[u.type] });
      p.addEventListener("mousemove", function (e) { showTip("<b>" + u.id + "</b><span>" + u.type + " · " + u.gross + " m²" + (u.garden ? " · garden " + u.garden + " m²" : "") + "</span>", e); });
      p.addEventListener("mouseleave", hideTip);
      p.addEventListener("click", function () { if (fvDrag.moved) return; hideTip(); selectUnit(u.id); });
      g.appendChild(p);
      var lp = fvMat(fl.m, u.label[0], u.label[1]);
      var t = svgEl("text", { x: lp[0], y: lp[1], "class": "fvl" + (on ? "" : " is-off"), "font-size": 24 });
      t.textContent = u.code; fv.svg.appendChild(t);
    });
    // header, floor bar, building switch, legend
    $("#whereKicker").textContent = "Building " + id;
    $("#whereTitle").textContent = FLOOR_NAMES[f] + " · " + unitsOf(id, f).length + " homes";
    $("#fvFloors").innerHTML = '<span class="fvbar__lab">Floor</span>' + [0, 1, 2, 3, 4].map(function (k) {
      var ok = hasPlan(id, k);
      return '<button data-fl="' + k + '"' + (k === f ? ' aria-current="true"' : "") + (ok ? "" : ' disabled title="Plans on request"') + ">" + (k ? k : "G") + "</button>";
    }).join("");
    $("#fvBuild").innerHTML = '<span class="fvbar__lab">Building</span>' + Object.keys(DATA.buildings).sort().map(function (k) {
      return '<button data-bd="' + k + '"' + (k === id ? ' aria-current="true"' : "") + ">" + k + "</button>";
    }).join("");
    $$("[data-fl]", fv.el).forEach(function (n) { n.onclick = function () { openPanel(["floor", id, n.getAttribute("data-fl")]); }; });
    $$("[data-bd]", fv.el).forEach(function (n) { n.onclick = function () { openPanel(["floor", n.getAttribute("data-bd"), "0"]); }; });
    renderControls();
  }
  function toggleType(t) {
    var i = fv.types.indexOf(t);
    if (i > -1) fv.types.splice(i, 1); else fv.types.push(t);
    if (!fv.types.length) fv.types = TYPES.slice();
    var keep = { s: fv.s, x: fv.x, y: fv.y }; renderFloor(); fv.s = keep.s; fv.x = keep.x; fv.y = keep.y; fvApply();
  }
  function openFloor(id, f, uid) {
    if (!DATA.buildings[id]) return false;
    f = hasPlan(id, f) ? +f : 0;
    var vis = !fv.el.hidden && fv.id, same = vis && fv.id === id && fv.f === f;
    var oldId = fv.id, oldF = fv.f, fromBld = !bv.el.hidden && bv.id;
    fv.id = id; fv.f = f; fv.uid = uid || null;
    if (S.scene !== "plan") setScene("plan");
    fv.el.hidden = false; tour.classList.add("is-floor");
    $("#backBtn").hidden = false; $("#where").classList.add("has-back");
    if (same) {
      $$(".fvu", fv.svg).forEach(function (n) { n.classList.toggle("is-sel", n.getAttribute("data-u") === fv.uid); });
      renderCard();
      if (fv.uid) { var su = unitById(fv.uid); if (su) fvFocusUnit(su); } else fvFit(true);
      return true;
    }
    if (fromBld) mvBldToFloor(f);
    else if (vis && oldId === id) mvFloorToFloor(oldF, f);
    else if (vis) mvAcrossSite();
    else { resetMotion(); renderFloor(); fvFit(false); mvIntoFloor(null, 0); }
    renderCard();
    if (fv.uid) { var u = unitById(fv.uid); if (u) fvFocusUnit(u); }
    return true;
  }
  function closeFloor() {
    if (fv.el.hidden) return;
    resetMotion();
    if (bv.el.hidden) applyAerial();
    fv.el.hidden = true; fv.card.hidden = true; fv.id = null;
    tour.classList.remove("is-floor");
    hideTip();
    setScene("plan");
  }
  /* ---------- BUILDING VIEW: a close view of one building, floors to pick ---------- */
  // Close views made from the real aerial at the same camera, so floor bands keep aerial coordinates.
  var VIEWS = { B1: { src: "assets/views/B1.webp", box: [1060, 620, 720, 540] }, C5: { src: "assets/views/C5.webp", box: [716, 123, 656, 492] }, C6: { src: "assets/views/C6.webp", box: [618, 326, 670, 502] }, D4: { src: "assets/views/D4.webp", box: [1266, 48, 560, 420] } };
  /* =================================================================
     MOTION: every change of view has its own move, built from the two
     pictures it joins (where the building sits, which floor was picked)
     ================================================================= */
  var REDUCE = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function bez(x1, y1, x2, y2) {
    function at(t, a, b) { return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t; }
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (at(t, x1, x2) < x) lo = t; else hi = t; }
      return at(t, y1, y2);
    };
  }
  var CURVES = {
    glide: [.55, 0, .15, 1],   // push-in: unhurried start, long glide onto the building
    rise: [.4, 0, .12, 1],     // pull-out: lifts off gently, then a long drift up and away
    out: [.2, .7, .15, 1],     // arrivals: quick, then settles
    in: [.55, 0, .85, .3],     // departures: leaves gathering speed
    inout: [.65, 0, .35, 1],
    pop: [.34, 1.56, .64, 1]   // markers landing back on the map
  };
  var E = {}, EF = {};
  Object.keys(CURVES).forEach(function (k) { E[k] = "cubic-bezier(" + CURVES[k].join(",") + ")"; EF[k] = bez.apply(null, CURVES[k]); });
  var mt = 0, runs = [], ghosts = [];
  var NOOP = { finished: Promise.resolve(), cancel: function () {} };
  // reveal: from the given state to whatever the element normally is
  function wIn(el, from, ms, ease, delay) {
    if (REDUCE || !el || !el.animate) return NOOP;
    var a = el.animate([Object.assign({ offset: 0 }, from)], { duration: ms, delay: delay || 0, easing: ease, fill: "backwards" }); runs.push(a); return a;
  }
  // exit: from the current state to the given one, and stay there
  function wOut(el, to, ms, ease, delay) {
    if (REDUCE || !el || !el.animate) return NOOP;
    var a = el.animate([Object.assign({ offset: 1 }, to)], { duration: ms, delay: delay || 0, easing: ease, fill: "forwards" }); runs.push(a); return a;
  }
  function tween(ms, fn, delay) {
    var my = mt;
    return new Promise(function (res) {
      if (REDUCE) { fn(1); return res(true); }
      var t0 = performance.now() + (delay || 0);
      fn(0);
      (function step(t) {
        if (my !== mt) return res(false);
        var k = Math.max(0, Math.min(1, (t - t0) / ms));
        fn(k);
        if (k < 1) requestAnimationFrame(step); else res(true);
      })(performance.now());
    });
  }
  function wait(ms) { var my = mt; return new Promise(function (r) { setTimeout(function () { r(my === mt); }, REDUCE ? 0 : ms); }); }
  function resetMotion() {
    mt++; fvFlyId++;
    runs.forEach(function (a) { a.cancel(); }); runs = [];
    ghosts.forEach(function (g) { g.remove(); }); ghosts = [];
    [bv.stage, aer.el, fv.stage, fv.svg].forEach(function (e) { e.style.transformOrigin = ""; });
    [bv.el, fv.el, $("#bvFloors"), $(".bv__hint", bv.el)].forEach(function (e) { e.style.opacity = ""; e.style.pointerEvents = ""; });
    tour.classList.remove("is-flying");
    fv.el.classList.remove("is-reveal");
  }
  function tf(x, y, s) { return "translate(" + x + "px," + y + "px) scale(" + s + ")"; }
  function aerT(st) { aer.inner.style.transform = tf(st.x, st.y, st.s); }
  // camera between two aerial framings: zoom changes evenly (log scale), the building moves in a straight line on screen
  function camLerp(a, b, P, e) {
    var s = a.s * Math.pow(b.s / a.s, e);
    var x0 = a.x + P[0] * a.s, y0 = a.y + P[1] * a.s, x1 = b.x + P[0] * b.s, y1 = b.y + P[1] * b.s;
    return { s: s, x: x0 + (x1 - x0) * e - P[0] * s, y: y0 + (y1 - y0) * e - P[1] * s };
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* ---------- BUILDING VIEW geometry ---------- */
  var bv = { el: $("#bldView"), stage: $("#bvStage"), inner: $("#bvInner"), img: $("#bvImg"), svg: $("#bvSvg"), id: null };
  function bvBoxOf(id) {
    if (VIEWS[id]) return VIEWS[id].box;
    var b = bInfo(id), xs = b.poly.map(function (q) { return q[0]; }), ys = b.poly.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    var w = (x1 - x0) * 1.35, h = (y1 - y0) * 1.35; if (w / h > 4 / 3) h = w * 3 / 4; else w = h * 4 / 3;
    return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
  }
  // the whole building in frame, clear of the floor list; the aerial behind is locked to it
  function bvGeo(id) {
    // layout sizes, not painted ones: a stage caught mid-move must not change the framing
    var t = tour.getBoundingClientRect(), r = { left: t.left, top: t.top, width: bv.el.offsetWidth || t.width, height: bv.el.offsetHeight || t.height };
    var bx = bvBoxOf(id), ins = insets("bv"), aw = r.width - ins.l - ins.r, ah = r.height - ins.t - ins.b;
    var s = Math.min(aw / bx[2], ah / bx[3]) * (mobile() ? 1.12 : 1.08);
    s = Math.max(s, r.width / A.w, r.height / A.h);
    var c = { x: ins.l + (aw - bx[2] * s) / 2, y: ins.t + (ah - bx[3] * s) / 2, s: s, r: r, bx: bx };
    // phones: frame the building itself (its wireframe outline), not the whole close-up picture
    if (mobile() && WIRE[id]) {
      var hx = [], hy = [];
      WIRE[id].hull.forEach(function (poly) { poly.forEach(function (q) { hx.push(q[0]); hy.push(q[1]); }); });
      var x0 = Math.min.apply(0, hx), x1 = Math.max.apply(0, hx), y0 = Math.min.apply(0, hy), y1 = Math.max.apply(0, hy);
      s = Math.max(Math.min(aw / ((x1 - x0) * 1.18), ah / ((y1 - y0) * 1.25)), r.width / A.w, r.height / A.h);
      c = { x: ins.l + aw / 2 - ((x0 + x1) / 2 - bx[0]) * s, y: ins.t + ah / 2 - ((y0 + y1) / 2 - bx[1]) * s, s: s, r: r, bx: bx };
    }
    // slide the frame so the aerial around the close view always covers the screen
    var ax = c.x - bx[0] * s, ay = c.y - bx[1] * s;
    c.x += clamp(ax, r.width - A.w * s, 0) - ax; c.y += clamp(ay, r.height - A.h * s, 0) - ay;
    var ox = 0, oy = 0;
    return { c: c, ox: ox, oy: oy, P: [bx[0] + bx[2] / 2, bx[1] + bx[3] / 2], a1: { s: s, x: c.x + ox - bx[0] * s, y: c.y + oy - bx[1] * s } };
  }
  function bvLock(g, st) { bv.inner.style.transform = tf(st.x - g.ox + g.c.bx[0] * st.s, st.y - g.oy + g.c.bx[1] * st.s, st.s); }
  function bvFit() { var g = bvGeo(bv.id); bv.inner.style.transform = tf(g.c.x, g.c.y, g.c.s); aerT(g.a1); return g; }
  // centre of one floor's band on the close view, in stage px
  function bandPt(g, id, f) {
    var pts = [];
    if (FL[id] && FL[id][f]) FL[id][f].forEach(function (poly) { poly.forEach(function (q) { pts.push(q); }); });
    if (!pts.length) return [g.c.x + g.c.bx[2] * g.c.s / 2, g.c.y + g.c.bx[3] * g.c.s / 2];
    var x = 0, y = 0; pts.forEach(function (q) { x += q[0]; y += q[1]; });
    return [g.c.x + (x / pts.length - g.c.bx[0]) * g.c.s, g.c.y + (y / pts.length - g.c.bx[1]) * g.c.s];
  }
  function originAt(el, scrX, scrY) { var r = tour.getBoundingClientRect(); el.style.transformOrigin = (scrX - r.left) + "px " + (scrY - r.top) + "px"; }
  function bvHot(f, on) {
    $$(".bvf", bv.svg).forEach(function (n) { n.classList.toggle("is-hot", on && +n.getAttribute("data-f") === f); });
    $$("button", $("#bvFloors")).forEach(function (n) { n.classList.toggle("is-hot", on && +n.getAttribute("data-f") === f); });
  }
  var LEAN = "perspective(1600px) rotateX(16deg) scale(1.9)";       // close view, camera leaning in over a floor
  function FLAT(dx, dy) { return "translate(" + dx + "px," + dy + "px) perspective(1600px) rotateX(40deg) scale(.8)"; }
  function revealAt(T) { fv.el.classList.add("is-reveal"); fv.stage.style.setProperty("--mx", T[0] + "px"); fv.stage.style.setProperty("--my", T[1] + "px"); }
  function revealEnd() { fv.el.classList.remove("is-reveal"); } // plan still seen at the building's angle

  /* ---------- the moves ---------- */
  // 1. Aerial -> building: one push-in. The aerial and the close view move as one; the close view
  //    takes over only in the last stretch, when both pictures line up.
  function mvAerialToBld(id) {
    resetMotion();
    var g = bvGeo(id), a0 = { x: aer.x, y: aer.y, s: aer.s };
    var ms = Math.max(1000, Math.min(1750, 900 + 450 * Math.log2(Math.max(1.2, g.a1.s / a0.s))));
    $("#bvFloors").style.opacity = 0; $(".bv__hint", bv.el).style.opacity = 0;
    tour.classList.add("is-flying"); hotBuilding(id, true);
    bv.el.style.opacity = 0;
    tween(ms, function (k) {
      var st = camLerp(a0, g.a1, g.P, EF.glide(k)); aerT(st); bvLock(g, st);
      bv.el.style.opacity = EF.inout(clamp01((k - .58) / .38));
      if (k > .45) hotBuilding(id, false);
    }).then(function (ok) { if (ok) { bv.el.style.opacity = ""; bvArrive(null); } });
  }
  // the floor list arrives after the camera: title, then floors from the ground up; the bands
  // light from the ground up once, so you see where each floor is on the building
  function bvArrive(glowF) {
    var nav = $("#bvFloors"), hint = $(".bv__hint", bv.el), my = mt;
    tour.classList.remove("is-flying");
    nav.style.opacity = ""; hint.style.opacity = "";
    var items = [$(".bv__ttl", nav)].concat($$("button", nav).reverse());
    wIn(nav, { opacity: 0, translate: "24px 0" }, 420, E.out);
    items.forEach(function (n, i) { wIn(n, { opacity: 0, translate: "22px 0" }, 420, E.out, 80 + i * 65); });
    wIn(hint, { opacity: 0, translate: "0 10px" }, 420, E.out, 520);
    if (REDUCE) return;
    if (glowF == null) {
      [0, 1, 2, 3, 4].forEach(function (f) { setTimeout(function () { if (my === mt) bvHot(f, true); }, 160 + f * 95); });
      setTimeout(function () { if (my === mt) bvHot(-1, false); }, 160 + 5 * 95 + 120);
    } else {
      bvHot(glowF, true);
      setTimeout(function () { if (my === mt) bvHot(-1, false); }, 1200);
    }
  }
  // 2. Building -> aerial: the list steps aside, the close view hands back to the aerial while the
  //    camera is still close (so the two never smear), then the camera rises and drifts back out.
  //    The markers land back on the map from the building outwards.
  function mvBldToAerial(id) {
    resetMotion();
    var g = bvGeo(id), a0 = { x: aer.x, y: aer.y, s: aer.s };
    var ms = Math.max(1250, Math.min(1900, 1100 + 420 * Math.log2(Math.max(1.2, g.a1.s / a0.s))));
    tour.classList.add("is-flying");
    bv.el.style.pointerEvents = "none";
    wOut($("#bvFloors"), { opacity: 0, translate: "40px 0" }, 320, E.in);
    wOut($(".bv__hint", bv.el), { opacity: 0, translate: "0 10px" }, 240, E.in);
    tween(ms, function (k) {
      var st = camLerp(g.a1, a0, g.P, EF.rise(k)); aerT(st); bvLock(g, st);
      bv.el.style.opacity = 1 - EF.inout(clamp01((k - .03) / .2));
    }).then(function (ok) {
      if (!ok) return;
      bv.el.hidden = true; bv.el.style.opacity = ""; bv.el.style.pointerEvents = "";
      applyAerial(); tour.classList.remove("is-flying");
      var cx = aer.x + g.P[0] * aer.s, cy = aer.y + g.P[1] * aer.s;
      aerSpots.forEach(function (d) {
        if (d.wrap.hidden) return;
        var dist = Math.hypot(aer.x + d.pt[0] * aer.s - cx, aer.y + d.pt[1] * aer.s - cy);
        wIn(d.el, { opacity: 0, scale: ".4" }, 460, E.pop, Math.min(650, dist * .55));
      });
      hotBuilding(id, true); setTimeout(function () { hotBuilding(id, false); }, 1300);
    });
  }
  // 3. Building -> floor: the picked band lights, the camera leans in over that floor and the view
  //    melts; the plan arrives from the band's spot, still at the building's angle, and lies flat.
  //    Then the floor plate, the homes and the controls come in, in that order.
  function mvBldToFloor(f) {
    resetMotion();
    var id = bv.id, g = bvGeo(id), q = bandPt(g, id, f), sr = g.c.r;
    var qs = [q[0] + sr.left, q[1] + sr.top];
    bvHot(f, true);
    bv.el.style.pointerEvents = "none";
    wOut($("#bvFloors"), { opacity: 0, translate: "36px 0" }, 300, E.in);
    wOut($(".bv__hint", bv.el), { opacity: 0 }, 200, E.in);
    originAt(bv.stage, qs[0], qs[1]); originAt(aer.el, qs[0], qs[1]);
    [bv.stage, aer.el].forEach(function (el) { wOut(el, { transform: LEAN, filter: "blur(5px)" }, 950, E.in, 180); });
    renderFloor(); fvFit(false);
    mvIntoFloor(qs, 330);
    wait(1300).then(function (ok) { if (ok) { bv.el.hidden = true; bv.el.style.pointerEvents = ""; } });
  }
  function mvIntoFloor(qs, delay) {
    var sr = tour.getBoundingClientRect();
    var T = [fv.x + fv.ctr[0] * fv.s, fv.y + fv.ctr[1] * fv.s];
    var q = qs ? [qs[0] - sr.left, qs[1] - sr.top] : [T[0], T[1] + sr.height * .1];
    fv.stage.style.transformOrigin = T[0] + "px " + T[1] + "px";
    wIn(fv.stage, { transform: FLAT(q[0] - T[0], q[1] - T[1]) }, 1350, E.out, delay);
    revealAt(T);
    wIn(fv.el, { opacity: 0 }, 900, E.inout, delay);
    wIn(fv.inner, { filter: "blur(6px)" }, 1000, E.out, delay);
    wait(delay + 1500).then(function (ok) { if (ok) revealEnd(); }); // after the tilt (delay + 1350) has landed
    wIn(fv.under, { opacity: 0 }, 520, E.inout, delay + 600);
    wIn(fv.plate, { opacity: 0 }, 560, E.inout, delay + 650);
    revealUnits(delay + 880);
    wIn($(".fvbar", fv.el), { opacity: 0, translate: "0 18px" }, 460, E.out, delay + 1120);
  }
  // homes appear one after another across the plate, left to right
  function revealUnits(delay) {
    var ps = $$(".fvu", fv.svg), ls = $$(".fvl", fv.svg);
    var order = ls.map(function (l, i) { return [+l.getAttribute("x"), i]; }).sort(function (a, b) { return a[0] - b[0]; });
    order.forEach(function (o, n) {
      wIn(ps[o[1]], { opacity: 0 }, 380, E.out, delay + n * 38);
      wIn(ls[o[1]], { opacity: 0 }, 380, E.out, delay + 120 + n * 38);
    });
  }
  // 4. Floor -> building: the plan tilts back to the building's angle and sinks into the floor it
  //    belongs to; the camera eases back out over the building, and that floor's band glows.
  function mvFloorToBld(id) {
    resetMotion();
    var lf = fv.f, g = bvFit(), q = bandPt(g, id, lf), sr = g.c.r, qs = [q[0] + sr.left, q[1] + sr.top];
    var fr = tour.getBoundingClientRect(), T = [fv.x + (fv.ctr || [0, 0])[0] * fv.s, fv.y + (fv.ctr || [0, 0])[1] * fv.s];
    fv.el.style.pointerEvents = "none"; fv.card.hidden = true; hideTip();
    fv.stage.style.transformOrigin = T[0] + "px " + T[1] + "px";
    wOut(fv.svg, { opacity: 0 }, 220, E.in);
    wOut($(".fvbar", fv.el), { opacity: 0, translate: "0 18px" }, 260, E.in);
    revealAt(T);
    wOut(fv.stage, { transform: FLAT(qs[0] - fr.left - T[0], qs[1] - fr.top - T[1]) }, 900, E.in, 60);
    wOut(fv.inner, { filter: "blur(6px)" }, 800, E.in, 120);
    wOut(fv.el, { opacity: 0 }, 760, E.inout, 160);
    $("#bvFloors").style.opacity = 0; $(".bv__hint", bv.el).style.opacity = 0;
    originAt(bv.stage, qs[0], qs[1]); originAt(aer.el, qs[0], qs[1]);
    [bv.stage, aer.el].forEach(function (el) { wIn(el, { transform: LEAN, filter: "blur(5px)" }, 1150, E.out, 330); });
    wait(950).then(function (ok) { if (ok) { fv.el.hidden = true; fv.el.style.pointerEvents = ""; fv.id = null; } });
    wait(1300).then(function (ok) { if (ok) bvArrive(lf); });
  }
  // copies of the current plate and homes, to fade out while the new ones come in
  function ghostLayers() {
    var g = {};
    [["plate", fv.plate], ["under", fv.under], ["svg", fv.svg]].forEach(function (p) {
      if (p[1].hidden) return;
      var c = p[1].cloneNode(true); c.removeAttribute("id"); c.style.pointerEvents = "none";
      p[1].parentNode.insertBefore(c, p[1].nextSibling); ghosts.push(c); g[p[0]] = c;
    });
    return g;
  }
  function scaleAbout(m, k, c) { return "matrix(" + [m[0] * k, m[1] * k, m[2] * k, m[3] * k, (m[4] - c[0]) * k + c[0], (m[5] - c[1]) * k + c[1]].join(",") + ")"; }
  // 5. Floor -> floor of the same building: a lift. Going up, the old floor drops away beneath you
  //    and the new one comes down to meet you; going down, the reverse.
  function mvFloorToFloor(oldF, f) {
    resetMotion();
    var up = f > oldF, m = mobile(), c = fv.ctr, oldM = DATA.buildings[fv.id].floors[String(oldF)].render.m;
    var k1 = m ? (up ? .96 : 1.04) : (up ? .9 : 1.12), k2 = m ? (up ? 1.05 : .96) : (up ? 1.14 : .9);
    var hadUnder = !fv.under.hidden, gh = ghostLayers();
    var from = { s: fv.s, x: fv.x, y: fv.y };
    renderFloor();
    var newM = DATA.buildings[fv.id].floors[String(f)].render.m;
    // the camera settles on the new floor's own framing while the lift runs (floors differ in size)
    var to = fvFitTarget();
    fv.s = from.s; fv.x = from.x; fv.y = from.y; fvApply();
    tween(760, function (k) {
      var e = EF.inout(k);
      fv.s = from.s * Math.pow(to.s / from.s, e); fv.x = from.x + (to.x - from.x) * e; fv.y = from.y + (to.y - from.y) * e; fvApply();
    });
    // the old labels clear out quickly, so the two floors' numbers never sit on top of each other
    if (gh.svg) { gh.svg.style.transformOrigin = c[0] + "px " + c[1] + "px"; wOut(gh.svg, { opacity: 0, transform: "scale(" + k1 + ")" }, 220, E.in); }
    if (gh.plate) wOut(gh.plate, { opacity: 0, transform: scaleAbout(oldM, k1, c) }, 520, E.in);
    if (gh.under && fv.under.hidden) wOut(gh.under, { opacity: 0 }, 420, E.in);
    if (!fv.under.hidden && !hadUnder) wIn(fv.under, { opacity: 0 }, 520, E.inout, 120);
    wIn(fv.plate, { opacity: 0, transform: scaleAbout(newM, k2, c) }, 720, E.out, 170);
    fv.svg.style.transformOrigin = c[0] + "px " + c[1] + "px";
    wIn(fv.svg, { opacity: 0 }, 1, "linear", 0);
    revealUnits(480);
    wait(950).then(function (ok) { if (ok) { ghosts.forEach(function (x) { x.remove(); }); ghosts = []; } });
  }
  // 6. Floor -> another building: all plans share one site, so the camera glides across it,
  //    lifting a little on the way (more for a longer trip) and coming down on the new building.
  function mvAcrossSite() {
    resetMotion();
    var bx = fvBox(), from = { s: fv.s, x: fv.x, y: fv.y };
    var c0 = [(bx.w / 2 - from.x) / from.s, (bx.h / 2 - from.y) / from.s];
    var gh = ghostLayers();
    renderFloor();
    var to = fvFitTarget(), c1 = [(bx.w / 2 - to.x) / to.s, (bx.h / 2 - to.y) / to.s];
    var d = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) * Math.min(from.s, to.s) / bx.w;
    var ms = Math.max(1150, Math.min(1900, 1100 + 520 * d)), hop = Math.max(.15, Math.min(.42, .15 + .22 * d));
    fv.s = from.s; fv.x = from.x; fv.y = from.y; fvApply();
    Object.keys(gh).forEach(function (k) { wOut(gh[k], { opacity: 0 }, ms * .35, E.inout); });
    wIn(fv.under, { opacity: 0 }, ms * .4, E.inout, ms * .5);
    wIn(fv.plate, { opacity: 0 }, ms * .4, E.inout, ms * .55);
    revealUnits(ms * .78);
    tween(ms, function (k) {
      var e = EF.inout(k), sc = from.s * Math.pow(to.s / from.s, e) * (1 - hop * Math.sin(Math.PI * e));
      var cx = c0[0] + (c1[0] - c0[0]) * e, cy = c0[1] + (c1[1] - c0[1]) * e;
      fv.s = sc; fv.x = bx.w / 2 - cx * sc; fv.y = bx.h / 2 - cy * sc; fvApply();
    }).then(function (ok) { if (ok) { ghosts.forEach(function (x) { x.remove(); }); ghosts = []; } });
  }

  function openBldView(id) {
    var b = bInfo(id); if (!b) return false;
    var from = !fv.el.hidden && fv.id ? "floor" : bv.el.hidden ? "aerial" : "same";
    bv.id = id;
    var bx = bvBoxOf(id), V = VIEWS[id];
    bv.inner.style.width = bx[2] + "px"; bv.inner.style.height = bx[3] + "px";
    bv.img.src = V ? V.src : O.src;
    bv.img.style.cssText = V ? "left:0;top:0;width:100%;height:100%" : "left:" + -bx[0] + "px;top:" + -bx[1] + "px;width:" + A.w + "px;height:" + A.h + "px";
    bv.svg.setAttribute("viewBox", bx.join(" "));
    bv.svg.innerHTML = "";
    var nav = "";
    for (var f = 4; f >= 0; f--) (function (f) {
      var ok = hasPlan(id, f), n = ok ? unitsOf(id, f).length : 0;
      if (FL[id]) {
        var p = svgEl("path", { d: FL[id][f].map(polyPath).join(" "), "class": "bvf" + (ok ? "" : " is-na"), "data-f": f });
        p.addEventListener("mouseenter", function () { bvHot(f, true); });
        p.addEventListener("mouseleave", function () { bvHot(f, false); hideTip(); });
        p.addEventListener("mousemove", function (e) { showTip("<b>" + FLOOR_NAMES[f] + "</b><span>" + (ok ? n + " homes · click to see them" : "Plans on request") + "</span>", e); });
        p.addEventListener("click", function () { hideTip(); if (ok) openPanel(["floor", id, String(f)]); else toast(FLOOR_NAMES[f] + ": plans on request"); });
        bv.svg.appendChild(p);
      }
      nav += '<button data-f="' + f + '"' + (ok ? "" : " disabled") + "><b>" + (f ? f : "G") + "</b><span>" + FLOOR_NAMES[f] + "</span><small>" + (ok ? n + " homes" : "On request") + "</small></button>";
    })(f);
    $("#bvFloors").innerHTML = '<p class="bv__ttl">Building ' + esc(id) + "<small>" + esc(bSub(b)) + "</small></p>" + nav;
    $$("button", $("#bvFloors")).forEach(function (n) {
      var f = +n.getAttribute("data-f");
      n.onmouseenter = function () { bvHot(f, true); }; n.onmouseleave = function () { bvHot(f, false); };
      n.onclick = function () { openPanel(["floor", id, String(f)]); };
    });
    if (S.scene !== "plan") setScene("plan");
    bv.el.hidden = false; tour.classList.add("is-floor");
    $("#backBtn").hidden = false; $("#where").classList.add("has-back");
    $("#whereKicker").textContent = "Master plan"; $("#whereTitle").textContent = "Building " + id;
    if (from === "aerial") mvAerialToBld(id);
    else if (from === "floor") mvFloorToBld(id);
    else { resetMotion(); bvFit(); }
    return true;
  }
  function closeBldView(fly) {
    if (bv.el.hidden) return;
    hideTip();
    var id = bv.id;
    if (fly && fv.el.hidden && !REDUCE && id) {
      tour.classList.remove("is-floor"); setScene("plan");
      mvBldToAerial(id); bv.id = null;
      return;
    }
    resetMotion();
    bv.el.hidden = true; bv.id = null;
    if (fv.el.hidden) { applyAerial(); tour.classList.remove("is-floor"); setScene("plan"); }
  }
  window.addEventListener("resize", function () { if (!bv.el.hidden) bvFit(); });

  function selectUnit(uid) { openPanel(["floor", fv.id, String(fv.f), uid]); }
  function renderCard() {
    var u = fv.uid && unitById(fv.uid);
    if (!u) { fv.card.hidden = true; return; }
    var sib = unitsOf(u.building, u.floor), i = sib.indexOf(u);
    var prev = sib[(i - 1 + sib.length) % sib.length], next = sib[(i + 1) % sib.length];
    var on = isSaved(u.id);
    fv.card.hidden = false;
    fv.card.innerHTML =
      '<div class="uc__head"><div><p class="uc__k">Unit <span class="uc__chip" style="--c:' + TYPE_COLOR[u.type] + '">' + u.type + '</span></p><h3 class="uid">' + u.id + "</h3></div>" +
      '<button class="uc__ic uc__star' + (on ? " is-on" : "") + '" aria-pressed="' + on + '" aria-label="Save this home"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg></button>' +
      '<button class="uc__ic fvc__x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="uc__tiles"><div><svg viewBox="0 0 24 24"><path d="M4 4h16v16H4zM4 9h5V4M15 20v-6h5"/></svg><b>' + u.gross + '</b><small>m² area</small></div>' +
      '<div><svg viewBox="0 0 24 24"><path d="M3 18v-6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6M3 15h18M6 9V6h5v3M13 9V6h5v3"/></svg><b>' + (u.beds ? u.beds + " bed" : "Studio") + '</b><small>' + (u.garden ? "garden " + u.garden + " m²" : "home type") + "</small></div></div>" +
      '<div class="uc__row"><span>Building <b>' + u.building + '</b></span><span>Floor <b>' + (u.floor ? u.floor : "G") + '</b></span><span>Baths <b>' + u.baths + "</b></span></div>" +
      '<button class="fvc__plan" data-zoomu="1"><img src="' + planOf(u) + '" alt="Plan of unit ' + u.id + '"><span>Enlarge plan</span></button>' +
      '<details class="fvc__rooms"><summary>Room sizes</summary><ul>' + u.rooms.map(function (r) { return "<li><span>" + esc(r.name) + "</span><span>" + dims(r.dims) + "</span></li>"; }).join("") + "</ul></details>" +
      '<a class="uc__btn" href="assets/montro-brochure.pdf#page=' + u.page + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7zM14 3v5h5M10 14l3 3 3-3M13 11v6"/></svg>Brochure page</a>' +
      '<button class="uc__btn uc__btn--go" data-enq="1"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>Request a callback</button>' +
      '<div class="fvc__nav"><button data-go="' + prev.id + '">‹ ' + prev.id + '</button><span>' + (i + 1) + " / " + sib.length + '</span><button data-go="' + next.id + '">' + next.id + " ›</button></div>";
    $(".fvc__x", fv.card).onclick = function () { openPanel(["floor", fv.id, String(fv.f)]); };
    $(".uc__star", fv.card).onclick = function () { toggleSaved(u.id); renderCard(); };
    $("[data-zoomu]", fv.card).onclick = function () { openZoom([[planOf(u), "Unit " + u.id + " · " + u.gross + " m²"]], 0); };
    $("[data-enq]", fv.card).onclick = function () { openContact("Unit " + u.id); };
    $$("[data-go]", fv.card).forEach(function (n) { n.onclick = function () { selectUnit(n.getAttribute("data-go")); }; });
  }
  // pan and zoom on the plan
  var fvDrag = { on: false, moved: false, x: 0, y: 0 };
  fv.stage.addEventListener("pointerdown", function (e) { fvDrag = { on: true, moved: false, x: e.clientX, y: e.clientY }; fvFlyId++; });
  window.addEventListener("pointermove", function (e) {
    if (!fvDrag.on) return;
    var dx = e.clientX - fvDrag.x, dy = e.clientY - fvDrag.y;
    if (!fvDrag.moved && Math.hypot(dx, dy) < 5) return;
    fvDrag.moved = true; fv.x += dx; fv.y += dy; fvDrag.x = e.clientX; fvDrag.y = e.clientY; fvApply();
  });
  window.addEventListener("pointerup", function () { fvDrag.on = false; setTimeout(function () { fvDrag.moved = false; }, 0); });
  fv.stage.addEventListener("wheel", function (e) {
    e.preventDefault();
    var r = fv.stage.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
    var k = Math.exp(-e.deltaY * 0.0015), bx = fvBox(), min = Math.max(bx.w / fv.w, bx.h / fv.h), ns = clamp(fv.s * k, min, min * 22);
    fv.x = cx - (cx - fv.x) * ns / fv.s; fv.y = cy - (cy - fv.y) * ns / fv.s; fv.s = ns; fvFlyId++; fvApply();
  }, { passive: false });
  $("#fvFit").addEventListener("click", function () { fvFit(true); });

  function hotBuilding(id, on) {
    $$('[data-b="' + id + '"]').forEach(function (n) { n.classList.toggle("is-hot", on); });
  }
  function selBuilding(id) {
    aer.sel = id;
    $$("[data-b]").forEach(function (n) { n.classList.toggle("is-sel", n.getAttribute("data-b") === id); });
  }

  // the desktop aerial render carries a dark band along its top edge (about 20 px of the frame): the view never shows it
  var AER_TOP = /aerial_full/.test(O.src) ? 26 : 0;
  function aerBounds() { var m = Math.max(W / A.w, H / (A.h - AER_TOP)); return { min: m, max: m * 3.2 }; }
  function fitAerial(focus) {
    var b = aerBounds();
    aer.base = b.min;
    aer.s = b.min * (W < H ? 1.05 : W < 760 ? 1.3 : 1.12);
    var c = focus || [1450, 640];
    aer.x = W / 2 - c[0] * aer.s;
    aer.y = H / 2 - c[1] * aer.s;
    applyAerial();
  }
  function applyAerial() {
    var b = aerBounds();
    aer.s = clamp(aer.s, b.min, b.max);
    aer.x = clamp(aer.x, W - A.w * aer.s, 0);
    aer.y = clamp(aer.y, H - (aer.padB || 0) - A.h * aer.s, -AER_TOP * aer.s); // padB: room hidden under a phone sheet
    aer.inner.style.transform = "translate(" + aer.x + "px," + aer.y + "px) scale(" + aer.s + ")";
    if (S.scene === "plan") placeAerialSpots();
  }
  function placeAerialSpots() {
    aerSpots.forEach(function (d) {
      var x = aer.x + d.pt[0] * aer.s, y = aer.y + d.pt[1] * aer.s;
      d.wrap.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    });
  }
  function zoomAerial(f, cx, cy) {
    var b = aerBounds(), ns = clamp(aer.s * f, b.min, b.max);
    aer.x = cx - (cx - aer.x) * (ns / aer.s);
    aer.y = cy - (cy - aer.y) * (ns / aer.s);
    aer.s = ns;
    applyAerial();
  }
  var flyId = 0;
  function flyAerial(pt, scale, at) {
    var id = ++flyId;
    var from = { s: aer.s, x: aer.x, y: aer.y };
    var s1 = clamp(scale || aer.s, aerBounds().min, aerBounds().max);
    // keep the target clear of the panel
    var cx = at ? at[0] : W > 760 && S.panel ? (W - 480) / 2 + 40 : W / 2;
    var cy = at ? at[1] : W > 760 ? H / 2 + 20 : H * 0.3;
    var to = { s: s1, x: cx - pt[0] * s1, y: cy - pt[1] * s1 };
    var t0 = performance.now();
    (function step(t) {
      if (id !== flyId) return;
      var k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3);
      aer.s = from.s + (to.s - from.s) * e; aer.x = from.x + (to.x - from.x) * e; aer.y = from.y + (to.y - from.y) * e;
      applyAerial();
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* =================================================================
     360° VIEWER (CSS 3D cube)
     ================================================================= */
  var FACES = ["f", "r", "b", "l", "u", "d"];
  var FACE_T = { f: "", r: "rotateY(-90deg)", b: "rotateY(180deg)", l: "rotateY(90deg)", u: "rotateX(-90deg)", d: "rotateX(90deg)" };
  var CUBE = 2048;
  var pv = { el: $("#pano"), view: $("#panoView"), cube: $("#panoCube"), id: null, yaw: 0, pitch: 0, hfov: 100, f: 500, vy: 0, vp: 0, faces: {}, spots: [], loading: 0 };
  FACES.forEach(function (k) {
    var im = document.createElement("img");
    im.alt = "";
    im.draggable = false;
    im.style.width = im.style.height = CUBE + "px";
    // the 1px nudge closes the hairline seams between faces
    im.style.transform = "translate(-50%,-50%) " + FACE_T[k] + " translateZ(" + (-CUBE / 2 + 1) + "px)";
    pv.cube.appendChild(im);
    pv.faces[k] = im;
  });

  function hfovLimits() { return W < H ? [40, 95] : [35, 110]; }
  function applyPano() {
    var lim = hfovLimits();
    pv.hfov = clamp(pv.hfov, lim[0], lim[1]);
    pv.pitch = clamp(pv.pitch, -82, 82);
    pv.yaw = ((pv.yaw + 540) % 360) - 180;
    pv.f = (W / 2) / Math.tan(pv.hfov / 2 * R);
    var scale = pv.f / (CUBE / 2);
    pv.view.style.perspective = pv.f + "px";
    pv.cube.style.transform = "translateZ(" + pv.f + "px) rotateX(" + pv.pitch + "deg) rotateY(" + pv.yaw + "deg) scale3d(" + scale + "," + scale + "," + scale + ")";
    if (S.scene !== "plan") placePanoSpots();
  }
  // world direction -> screen point
  function project(yaw, pitch) {
    var y = yaw * R, p = pitch * R, cy = pv.yaw * R, cp = pv.pitch * R;
    var x0 = Math.cos(p) * Math.sin(y), y0 = Math.sin(p), z0 = Math.cos(p) * Math.cos(y);
    var x1 = x0 * Math.cos(cy) - z0 * Math.sin(cy), z1 = x0 * Math.sin(cy) + z0 * Math.cos(cy);
    var y2 = y0 * Math.cos(cp) - z1 * Math.sin(cp), z2 = y0 * Math.sin(cp) + z1 * Math.cos(cp);
    if (z2 < 0.08) return null;
    return [W / 2 + pv.f * x1 / z2, H / 2 - pv.f * y2 / z2];
  }
  // screen point -> world direction
  function unproject(sx, sy) {
    var x = (sx - W / 2) / pv.f, y = -(sy - H / 2) / pv.f, z = 1;
    var cp = pv.pitch * R, cy = pv.yaw * R;
    var y1 = y * Math.cos(cp) + z * Math.sin(cp), z1 = -y * Math.sin(cp) + z * Math.cos(cp);
    var x2 = x * Math.cos(cy) + z1 * Math.sin(cy), z2 = -x * Math.sin(cy) + z1 * Math.cos(cy);
    return [Math.atan2(x2, z2) / R, Math.atan2(y1, Math.sqrt(x2 * x2 + z2 * z2)) / R];
  }
  function placePanoSpots() {
    pv.spots.forEach(function (d) {
      var p = project(d.yaw, d.pitch);
      if (!p || p[0] < -200 || p[0] > W + 200 || p[1] < -200 || p[1] > H + 200) { d.wrap.classList.add("is-out"); return; }
      d.wrap.classList.remove("is-out");
      d.wrap.style.transform = "translate(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px)";
    });
  }

  function faceSrc(id, k, hi) { return "assets/tour/" + id + "/" + k + (hi ? "_hi" : "") + ".webp"; }
  function loadImg(src) {
    return new Promise(function (res) { var i = new Image(); i.onload = i.onerror = function () { res(src); }; i.src = src; });
  }
  function loadPanoFaces(id) { return Promise.all(FACES.map(function (k) { return loadImg(faceSrc(id, k)); })); }
  // D7: phones and data-saver keep the 1536 px faces; the 3072 px set is for large screens only
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var touch = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  function upgradeFaces(id, token) {
    if (saveData || touch || Math.max(W, H) * (window.devicePixelRatio || 1) < 1400) return;
    FACES.forEach(function (k) {
      loadImg(faceSrc(id, k, true)).then(function (src) { if (pv.loading === token && pv.id === id) pv.faces[k].src = src; });
    });
  }

  function buildPanoSpots(id) {
    pv.spots.forEach(function (d) { d.wrap.remove(); });
    pv.spots = [];
    var p = T.panos[id];
    p.links.forEach(function (l) {
      var el = document.createElement("button");
      el.className = "s-walk";
      el.setAttribute("aria-label", "Walk to " + panoName(l.to));
      el.innerHTML = '<span class="s-walk__ring">' + icon("arrow") + '</span><span class="s-label">' + esc(panoName(l.to)) + "</span>";
      el.addEventListener("click", function () { goPano(l.to, id); });
      addSpot(pv.spots, el, { yaw: l.yaw, pitch: l.pitch });
    });
    p.spots.forEach(function (s) {
      if (s.b) addSpot(pv.spots, buildingTag(bInfo(s.b)), { yaw: s.yaw, pitch: s.pitch, b: s.b });
      else if (s.a) addSpot(pv.spots, amenitySpot(s.a), { yaw: s.yaw, pitch: s.pitch });
    });
    selBuilding(aer.sel);
  }

  /* ---------- Scene switching ---------- */
  var flash = $("#flash");
  function setScene(scene) {
    S.scene = scene;
    var plan = scene === "plan";
    tour.classList.toggle("is-plan", plan);
    aerSpots.forEach(function (d) { d.wrap.hidden = !plan; });
    pv.spots.forEach(function (d) { d.wrap.hidden = plan; });
    $("#backBtn").hidden = plan;
    $("#where").classList.toggle("has-back", !plan);
    $("#whereKicker").textContent = plan ? "Master plan" : "360° view";
    $("#whereTitle").textContent = plan ? "Montro Residence" : panoName(scene);
    $("#hintText").textContent = plan ? (mobile() ? "Drag to move · tap a building to explore it" : "Point at a building to see it · click to explore its floors") : "Drag to look around · follow the arrows to walk";
    $("#minimap").hidden = plan;
    renderMini();
    railState();
    writeHash();
  }

  var busy = false;
  function goPano(id, from, face) {
    if (busy || !T.panos[id]) return;
    if (id === S.scene) { if (face) turnTo(face[0], face[1]); return; }
    busy = true;
    stopRotate(false);
    var p = T.panos[id];
    var token = ++pv.loading;
    var fromPlan = S.scene === "plan";
    var yaw = p.yaw, pitch = p.pitch, hfov = W < H ? 80 : 100;
    if (from) {
      // keep facing the way you were walking
      for (var i = 0; i < p.links.length; i++) if (p.links[i].to === from) { yaw = p.links[i].yaw + 180; pitch = 0; }
      hfov = clamp(pv.hfov, 70, 110);
    }
    if (face) { yaw = face[0]; pitch = face[1]; }
    if (fromPlan) aer.el.classList.add("is-leaving");
    flash.classList.add("is-on");
    if (!fromPlan) {
      var t0 = performance.now(), h0 = pv.hfov;
      (function zoom(t) {
        var k = Math.min(1, (t - t0) / 380);
        pv.hfov = h0 * (1 - 0.28 * k); applyPano();
        if (k < 1 && pv.loading === token && busy) requestAnimationFrame(zoom);
      })(t0);
    }
    Promise.all([loadPanoFaces(id), new Promise(function (r) { setTimeout(r, 420); })]).then(function () {
      if (token !== pv.loading) { busy = false; return; }
      pv.id = id;
      FACES.forEach(function (k) { pv.faces[k].src = faceSrc(id, k); });
      pv.yaw = yaw; pv.pitch = pitch; pv.hfov = hfov * 1.12;
      buildPanoSpots(id);
      pv.el.classList.add("is-on");
      aer.el.classList.remove("is-on");
      setScene(id);
      applyPano();
      busy = false;
      requestAnimationFrame(function () {
        flash.classList.remove("is-on");
        aer.el.classList.remove("is-leaving");
        var t1 = performance.now(), hs = pv.hfov;
        (function settle(t) {
          var k = Math.min(1, (t - t1) / 700), e = 1 - Math.pow(1 - k, 3);
          pv.hfov = hs + (hfov - hs) * e; applyPano();
          if (k < 1 && pv.loading === token) requestAnimationFrame(settle);
        })(t1);
        if (rotateOn) startRotate();
      });
      upgradeFaces(id, token);
      // D7: warm only the view straight ahead (the link nearest to where the visitor faces), and none on data-saver
      if (!saveData && p.links.length) setTimeout(function () {
        if (token !== pv.loading) return;
        var d = function (l) { var a = Math.abs(((l.yaw - pv.yaw) % 360 + 540) % 360 - 180); return a; };
        var next = p.links.slice().sort(function (a, b) { return d(a) - d(b); })[0];
        FACES.forEach(function (k) { loadImg(faceSrc(next.to, k)); });
      }, 1500);
    });
  }
  function goPlan(focus) {
    if (S.scene === "plan") { if (focus) flyAerial(focus); return; }
    pv.loading++;
    busy = false;
    stopRotate(false);
    flash.classList.add("is-on");
    setTimeout(function () {
      pv.el.classList.remove("is-on");
      aer.el.classList.add("is-on");
      setScene("plan");
      applyAerial();
      if (focus) flyAerial(focus, aerBounds().min * 1.6);
      flash.classList.remove("is-on");
      if (rotateOn) startRotate();
    }, 380);
  }

  /* ---------- Pointer: drag, wheel, pinch ---------- */
  var ptrs = {}, dragMoved = false, last = null, downAt = [0, 0], pinch0 = null, lastMoveT = 0;
  function layerOf() { return S.scene === "plan" ? aer.el : pv.el; }
  function onDown(e) {
    if (e.button && e.button !== 0) return;
    ptrs[e.pointerId] = [e.clientX, e.clientY];
    downAt = [e.clientX, e.clientY];
    last = [e.clientX, e.clientY];
    dragMoved = false;
    pv.vy = pv.vp = 0;
    flyId++;
    stopRotate(true);
    hideHint();
    var ks = Object.keys(ptrs);
    if (ks.length === 2) {
      var a = ptrs[ks[0]], b = ptrs[ks[1]];
      pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s: aer.s, h: pv.hfov };
    }
  }
  function onMove(e) {
    if (!ptrs[e.pointerId]) return;
    ptrs[e.pointerId] = [e.clientX, e.clientY];
    var ks = Object.keys(ptrs);
    if (ks.length === 2 && pinch0) {
      var a = ptrs[ks[0]], b = ptrs[ks[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      dragMoved = true;
      if (S.scene === "plan") zoomAerial(pinch0.s * d / pinch0.d / aer.s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      else { pv.hfov = pinch0.h * pinch0.d / d; applyPano(); }
      return;
    }
    if (!dragMoved) {
      if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6) return;
      dragMoved = true;
      layerOf().classList.add("is-drag");
    }
    var dx = e.clientX - last[0], dy = e.clientY - last[1];
    last = [e.clientX, e.clientY];
    if (S.scene === "plan") {
      aer.x += dx; aer.y += dy; applyAerial();
    }
    else {
      var k = pv.hfov / W;
      pv.yaw -= dx * k; pv.pitch += dy * k;
      pv.vy = clamp(-dx * k, -2.5, 2.5); pv.vp = clamp(dy * k, -2, 2); lastMoveT = performance.now();
      applyPano();
    }
  }
  function onUp(e) {
    if (!ptrs[e.pointerId]) return;
    delete ptrs[e.pointerId];
    if (Object.keys(ptrs).length < 2) pinch0 = null;
    layerOf().classList.remove("is-drag");
    if (S.scene !== "plan" && dragMoved && performance.now() - lastMoveT < 60) glide();
    if (EDIT && !dragMoved && S.scene !== "plan" && e.target.closest && e.target.closest(".layer")) {
      var yp = unproject(e.clientX, e.clientY);
      var txt = "{ yaw: " + yp[0].toFixed(1) + ", pitch: " + yp[1].toFixed(1) + " }";
      toast(S.scene + " · " + txt + " (copied)");
      if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {});
    }
    setTimeout(function () { dragMoved = false; }, 0);
  }
  [aer.el, pv.el].forEach(function (el) { el.addEventListener("pointerdown", onDown); });
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  // Swallow the click that ends a drag, so dragging across a building doesn't open it.
  tour.addEventListener("click", function (e) { if (dragMoved) { e.stopPropagation(); e.preventDefault(); } }, true);

  function glide() {
    (function step() {
      if (Math.abs(pv.vy) + Math.abs(pv.vp) < 0.01 || Object.keys(ptrs).length) return;
      pv.yaw += pv.vy; pv.pitch += pv.vp; pv.vy *= 0.92; pv.vp *= 0.92;
      applyPano();
      requestAnimationFrame(step);
    })();
  }

  tour.addEventListener("wheel", function (e) {
    if (e.target.closest(".panel, .strip, .rail, .top, .minimap")) return;
    e.preventDefault();
    hideHint();
    flyId++;
    var f = Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018));
    if (S.scene === "plan") zoomAerial(f, e.clientX, e.clientY);
    else { pv.hfov /= f; applyPano(); }
  }, { passive: false });

  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("input, select, textarea")) return;
    if (e.key === "Escape") {
      if (!$("#zoom").hidden) return closeZoom();
      if (!$("#contact").hidden) return closeContact();
      if (S.panel) return closePanel();
      if (S.scene !== "plan") return goPlan();
      if (EMBED) parent.postMessage({ montro: "leave" }, "*"); // nothing left to close: hand the page back
    }
    if (S.scene === "plan" || !$("#zoom").hidden) return;
    var step = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
    if (step && !(e.target.closest && e.target.closest(".panel"))) { pv.yaw += step[0]; pv.pitch += step[1]; applyPano(); e.preventDefault(); }
    if (e.key === "+" || e.key === "=") { pv.hfov /= 1.15; applyPano(); }
    if (e.key === "-") { pv.hfov *= 1.15; applyPano(); }
  });

  /* ---------- Auto-rotate ---------- */
  var rotateOn = false, rotRAF = 0, rotIdle = 0;
  var rotBtn = $("#rotateBtn");
  function startRotate() {
    cancelAnimationFrame(rotRAF);
    var t0 = performance.now();
    (function step(t) {
      var dt = Math.min(50, t - t0); t0 = t;
      if (S.scene !== "plan") { pv.yaw += dt * 0.006; applyPano(); }
      rotRAF = requestAnimationFrame(step);
    })(t0);
  }
  function stopRotate(resumeLater) {
    cancelAnimationFrame(rotRAF);
    clearTimeout(rotIdle);
    if (resumeLater && rotateOn) rotIdle = setTimeout(startRotate, 5000);
  }
  rotBtn.addEventListener("click", function () {
    rotateOn = !rotateOn;
    rotBtn.setAttribute("aria-pressed", String(rotateOn));
    if (rotateOn) startRotate(); else stopRotate(false);
  });

  /* ---------- Labels toggle, fullscreen ---------- */
  var layersBtn = $("#layersBtn");
  tour.classList.add("labels");
  layersBtn.addEventListener("click", function () {
    var on = !tour.classList.contains("labels");
    tour.classList.toggle("labels", on);
    layersBtn.setAttribute("aria-pressed", String(on));
    renderControls();
  });
  var fsBtn = $("#fsBtn");
  if (!document.fullscreenEnabled) fsBtn.hidden = true;
  fsBtn.addEventListener("click", function () {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {});
  });

  /* ---------- Hint & toast ---------- */
  var hint = $("#hint"), hintT = 0;
  function hideHint() { hint.classList.add("is-gone"); clearTimeout(hintT); }
  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "hint hint--toast is-gone"; tour.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.remove("is-gone");
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.add("is-gone"); }, 5000);
  }

  /* ---------- Minimap ---------- */
  var mini = $("#minimap");
  $("#miniImg").src = A.small;
  (function () {
    var html = "";
    T.order.forEach(function (id) {
      var at = T.panos[id].at;
      if (at) html += '<i data-p="' + id + '" style="left:' + (at[0] / A.w * 100) + "%;top:" + (at[1] / A.h * 100) + '%"></i>';
    });
    $("#miniDots").innerHTML = html;
    mini.insertAdjacentHTML("beforeend", '<span class="minimap__cap">Back to master plan</span>');
    mini.setAttribute("role", "button");
    mini.setAttribute("tabindex", "0");
    mini.setAttribute("aria-label", "Back to the master plan");
    mini.addEventListener("click", function () { goPlan(); });
    mini.addEventListener("keydown", function (e) { if (e.key === "Enter") goPlan(); });
  })();
  function renderMini() {
    $$("#miniDots i").forEach(function (i) { i.classList.toggle("is-on", i.getAttribute("data-p") === S.scene); });
  }

  /* =================================================================
     PANEL (opens over the live scene)
     ================================================================= */
  var panel = $("#panel"), body = $("#panelBody");
  function crumbs(list) {
    return '<nav class="p-crumbs" aria-label="Breadcrumbs">' + list.map(function (c, i) {
      return i < list.length - 1 ? '<button data-nav="' + c[1] + '">' + esc(c[0]) + "</button><span>›</span>" : "<span>" + esc(c[0]) + "</span>";
    }).join("") + "</nav>";
  }
  function openPanel(p) {
    // homes are browsed on the full-screen floor view
    if (p[0] === "building") { var bb = bInfo(p[1]); if (bb && bb.kind === "res") p = p[2] != null ? ["floor", p[1], p[2]] : ["bld", p[1]]; }
    if (p[0] === "bld") {
      if (!openBldView(p[1])) return;
      S.panel = p; panel.hidden = true; tour.classList.remove("has-panel"); railState(); writeHash(); return;
    }
    if (p[0] === "unit") { var uu = unitById(p[1]); if (uu) p = ["floor", uu.building, String(uu.floor), uu.id]; }
    if (p[0] === "floor") {
      if (!openFloor(p[1], p[2], p[3])) return;
      S.panel = p.filter(function (x) { return x != null; });
      panel.hidden = true; tour.classList.remove("has-panel");
      railState(); writeHash();
      return;
    }
    if (!fv.el.hidden) closeFloor();
    closeBldView();
    var fn = PANELS[p[0]];
    if (!fn) return closePanel();
    S.panel = p;
    panel.classList.remove("is-wide"); panel.classList.toggle("is-short", p[0] === "building");
    panel.hidden = false;
    tour.classList.add("has-panel");
    if (fn.apply(null, p.slice(1)) === false) return closePanel();
    body.scrollTop = 0;
    $$("[data-nav]", body).forEach(function (b) {
      b.addEventListener("click", function () {
        var n = b.getAttribute("data-nav");
        if (n === "plan") { closePanel(); goPlan(); } else openPanel(n.split("/"));
      });
    });
    $$("[data-pano]", body).forEach(function (b) {
      b.addEventListener("click", function () { lookAt(b.getAttribute("data-pano"), b.getAttribute("data-kind"), b.getAttribute("data-id")); });
    });
    $$("[data-enquire]", body).forEach(function (b) { b.addEventListener("click", function () { openContact(b.getAttribute("data-enquire")); }); });
    railState();
    writeHash();
  }
  function closePanel() {
    if (!fv.el.hidden) closeFloor();
    closeBldView();
    S.panel = null;
    panel.hidden = true;
    if (aer.padB) { // ease the picture back down to fill the screen as the sheet goes
      var p0 = aer.padB, t0 = performance.now();
      (function step(t) { var k = Math.min(1, (t - t0) / 600); aer.padB = p0 * Math.pow(1 - k, 3); applyAerial(); if (k < 1) requestAnimationFrame(step); else aer.padB = 0; })(t0);
    }
    tour.classList.remove("has-panel");
    selBuilding(null);
    railState();
    writeHash();
  }
  $("#panelClose").addEventListener("click", closePanel);

  // go to a 360° view and turn to face a building or amenity
  function lookAt(pid, kind, id) {
    var s = kind && id ? spotOf(pid, kind, id) : null;
    if (W < 760) closePanel();
    var face = s ? [s.yaw + (W > 760 && S.panel ? 16 : 0), Math.max(0, s.pitch * 0.5)] : null;
    goPano(pid, null, face);
  }
  function turnTo(yaw, pitch) {
    var y0 = pv.yaw, p0 = pv.pitch, dy = ((yaw - y0 + 540) % 360) - 180, t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3);
      pv.yaw = y0 + dy * e; pv.pitch = p0 + (pitch - p0) * e; applyPano();
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  // the part of the screen not covered by the top bar, the panel / sheet and the dock
  function freeArea() {
    var m = mobile(), t = m ? 60 : 76, l = 0, r = W, bt = H - (m ? 64 : 84);
    if (!panel.hidden) { var pr = panel.getBoundingClientRect(); if (m) bt = Math.min(bt, pr.top - 8); else r = pr.left - 16; }
    return { cx: (l + r) / 2, cy: (t + bt) / 2, w: r - l, h: bt - t, b: bt };
  }
  function focusBuilding(id) {
    selBuilding(id);
    var b = bInfo(id);
    if (S.scene !== "plan" || !b) return;
    setTimeout(function () { // once the panel / sheet is open, so its real size is known
      var v = freeArea(), w = WIRE[id], c = b.mark, bw = 260, bh = 260;
      if (w) {
        var xs = [], ys = []; w.hull.forEach(function (poly) { poly.forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); });
        var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
        c = [(x0 + x1) / 2, (y0 + y1) / 2]; bw = x1 - x0; bh = y1 - y0;
      }
      var s = Math.min(v.w / (bw * 1.7), v.h / (bh * 1.5));
      // on a phone the sheet is opaque, so the picture only has to fill the strip above it
      aer.padB = mobile() && !panel.hidden ? Math.max(0, H - v.b - 24) : 0;
      // zoom in just enough that the aerial can put the building there without showing past its edges
      s = Math.max(s, v.cx / c[0], (W - v.cx) / (A.w - c[0]), v.cy / c[1], (H - aer.padB - v.cy) / (A.h - c[1]));
      s = clamp(s * 1.001, aerBounds().min, aerBounds().max);
      flyAerial(c, s, [v.cx, v.cy]);
    }, 40);
  }

  var bState = { types: TYPES.slice() };
  var PANELS = {
    building: function (id, floor) {
      var b = bInfo(id);
      if (!b) return false;
      focusBuilding(id);
      var p360 = panoFor("b", id);
      var seeBtn = p360 ? '<button class="btn" data-pano="' + p360 + '" data-kind="b" data-id="' + id + '">' + icon("p360") + "See it in 360°</button>" : "";
      if (b.kind === "hotel") {
        body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Swiss Inn"]]) +
          '<p class="kicker">Hosted by</p><h2>Swiss Inn</h2><p>An international 4-star hotel at the heart of Montro. Its team runs the services every resident enjoys.</p></div>' +
          '<button class="mhero" data-zoom="' + img("renders/hotel-dusk") + '" data-cap="Swiss Inn at dusk"><img src="' + img("renders/hotel-dusk", true) + '" alt="Swiss Inn hotel at dusk"></button>' +
          '<ul class="facil">' + ["24/7 front desk & reception", "Concierge", "Daily or weekly housekeeping", "Laundry & dry cleaning", "Optional room service", "Maintenance support", "Smart gates & security cameras", "Underground parking"].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" +
          '<div class="p-actions">' + seeBtn + '<button class="btn" data-nav="amenities">Amenities</button><button class="btn btn--solid" data-enquire="Hotel-serviced residence">Enquire</button></div>';
        bindZoom();
        return;
      }
      if (b.kind === "soon") {
        body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Residences"]]) +
          '<p class="kicker">Montro Residence</p><h2>Residences</h2><p>Hotel-serviced homes around the central gardens. Floor plans for this building are shared on request.</p></div>' +
          '<button class="mhero" data-zoom="' + img("renders/promenade") + '" data-cap="The promenade"><img src="' + img("renders/promenade", true) + '" alt="Residences framing the central gardens"></button>' +
          '<div class="p-actions">' + seeBtn + '<button class="btn btn--solid" data-enquire="Central residences">Request the plans</button></div>';
        bindZoom();
        return;
      }
      var f = floor != null && floor !== "" ? +floor : 0;
      if (!DATA.buildings[id].floors[f]) f = 0;
      S.panel = ["building", id, String(f)];
      var all = unitsOf(id), list = unitsOf(id, f);
      var fl = DATA.buildings[id].floors[f];
      var counts = {};
      all.forEach(function (u) { counts[u.type] = (counts[u.type] || 0) + 1; });
      var mix = TYPES.filter(function (t) { return counts[t]; }).map(function (t) {
        var n = counts[t];
        return n + " " + { "Studio": n > 1 ? "studios" : "studio", "1 Bedroom": "one-bed", "2 Bedrooms": "two-bed", "3 Bedrooms": "three-bed" }[t];
      }).join(" · ");
      body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Building " + id]]) +
        '<p class="kicker">' + all.length + " homes · " + mix + "</p>" +
        '<h2 class="uid">Building ' + id + "</h2><p>" + list.length + " homes on the " + FLOOR[f].name.toLowerCase() + (f === 0 ? ", most with a private garden." : ".") + "</p></div>" +
        '<div class="p-tabs"><div class="seg" role="tablist">' + [0, 1].map(function (k) {
          return '<button role="tab" data-floor="' + k + '" aria-selected="' + (k === f) + '"' + (DATA.buildings[id].floors[k] ? "" : " disabled") + ">" + FLOOR[k].name + "</button>";
        }).join("") + "</div>" +
        TYPES.filter(function (t) { return counts[t]; }).map(function (t) { return '<button class="chip" style="--c:' + TYPE_COLOR[t] + '" data-type="' + t + '" aria-pressed="' + (bState.types.indexOf(t) > -1) + '">' + t + "</button>"; }).join("") + "</div>" +
        '<div class="plate" id="plate"><img src="' + fl.image + '" alt="' + FLOOR[f].name + " plan of building " + id + '"></div>' +
        '<p class="p-hint">Select a home on the plan or in the list.</p>' +
        '<ul class="ulist" id="ulist"></ul>' +
        '<div class="p-actions">' + seeBtn + '<button class="btn" data-nav="residences">All residences</button><button class="btn btn--solid" data-enquire="Building ' + id + '">Enquire</button></div>';
      var svg = svgEl("svg", { viewBox: "0 0 " + fl.w + " " + fl.h, preserveAspectRatio: "none", role: "group", "aria-label": "Homes on this floor" });
      var fs = Math.round(fl.w / 42);
      var ul = $("#ulist", body);
      list.forEach(function (u) {
        var on = bState.types.indexOf(u.type) > -1;
        var path = svgEl("path", { d: u.shape, "class": "ushape" + (on ? "" : " is-off"), "data-u": u.id, style: "--c:" + TYPE_COLOR[u.type], tabindex: on ? "0" : "-1", role: "button", "aria-label": u.id + ", " + u.type + ", " + u.gross + " m²" });
        svg.appendChild(path);
        var t = svgEl("text", { x: u.label[0], y: u.label[1], "class": "ulabel" + (on ? "" : " is-off"), "font-size": fs });
        t.textContent = u.code;
        svg.appendChild(t);
        if (!on) return;
        var li = document.createElement("li");
        li.innerHTML = '<button data-u="' + u.id + '" style="--c:' + TYPE_COLOR[u.type] + '"><span><span class="ulist__id">' + u.id + '</span><span class="ulist__t">' + u.type + (u.garden ? " · garden " + u.garden + " m²" : "") + '</span></span><span class="ulist__a">' + u.gross + " m²<small>" + u.baths + " bath" + (u.baths > 1 ? "s" : "") + "</small></span></button>";
        ul.appendChild(li);
      });
      $("#plate", body).appendChild(svg);
      $$("[data-u]", body).forEach(function (n) {
        var uid = n.getAttribute("data-u");
        n.addEventListener("mouseenter", function () { $$('[data-u="' + uid + '"]', body).forEach(function (m) { m.classList.add("is-hot"); }); });
        n.addEventListener("mouseleave", function () { $$('[data-u="' + uid + '"]', body).forEach(function (m) { m.classList.remove("is-hot"); }); });
        n.addEventListener("click", function () { openPanel(["unit", uid]); });
        n.addEventListener("keydown", function (e) { if (e.key === "Enter") openPanel(["unit", uid]); });
      });
      $$("[data-floor]", body).forEach(function (n) { n.addEventListener("click", function () { openPanel(["building", id, n.getAttribute("data-floor")]); }); });
      $$("[data-type]", body).forEach(function (n) {
        n.addEventListener("click", function () {
          var t = n.getAttribute("data-type"), i = bState.types.indexOf(t);
          if (i > -1) bState.types.splice(i, 1); else bState.types.push(t);
          var keep = body.scrollTop;
          openPanel(["building", id, String(f)]);
          body.scrollTop = keep;
        });
      });
    },

    unit: function (id) {
      var u = unitById(id);
      if (!u) return false;
      focusBuilding(u.building);
      var sib = unitsOf(u.building, u.floor), i = sib.indexOf(u);
      var prev = sib[(i - 1 + sib.length) % sib.length], next = sib[(i + 1) % sib.length];
      var p360 = panoFor("b", u.building);
      body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Building " + u.building, "building/" + u.building + "/" + u.floor], [u.id]]) +
        '<p class="kicker" style="color:' + TYPE_COLOR[u.type] + '">' + u.type + " · " + FLOOR[u.floor].name + "</p>" +
        '<h2 class="uid">Unit ' + u.id + "</h2><p>Building " + u.building + " · layout " + esc(u.layout) + (u.garden ? " · private garden " + u.garden + " m²" : "") + "</p></div>" +
        '<button class="uplan" data-zoom="' + planOf(u) + '" data-cap="Unit ' + u.id + " · " + u.gross + ' m²"><img src="' + planOf(u) + '" alt="Floor plan of unit ' + u.id + '"><span>Tap to enlarge</span></button>' +
        '<dl class="ufacts"><div><dt>Gross area</dt><dd>' + u.gross + " m²</dd></div><div><dt>Bedrooms</dt><dd>" + (u.beds || "Studio") + "</dd></div><div><dt>Bathrooms</dt><dd>" + u.baths + "</dd></div></dl>" +
        '<table class="urooms"><caption>Room sizes</caption><tbody>' + u.rooms.map(function (r) { return "<tr><td>" + esc(r.name) + "</td><td>" + esc(dims(r.dims)) + "</td></tr>"; }).join("") + "</tbody></table>" +
        '<div class="p-actions"><button class="btn btn--solid btn--wide" data-enquire="' + u.id + '">Enquire about ' + u.id + "</button></div>" +
        '<div class="unav"><button class="btn" data-nav="unit/' + prev.id + '">‹ ' + prev.id + '</button><button class="btn" data-nav="unit/' + next.id + '">' + next.id + " ›</button>" +
        (p360 ? '<button class="btn" data-pano="' + p360 + '" data-kind="b" data-id="' + u.building + '" style="grid-column:span 2">' + icon("p360") + "See building " + u.building + " in 360°</button>" : "") + "</div>";
      bindZoom();
    },

    residences: function () {
      panel.classList.add("is-wide");
      selBuilding(null);
      body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Residences"]]) +
        '<p class="kicker">' + UNITS.length + ' homes</p><h2>All residences</h2><p>Studios to three-bedroom homes across four buildings. Select a home to see its plan.</p></div>' +
        '<div class="rfilters"><select id="fB" aria-label="Building"><option value="">All buildings</option>' + ["B1", "C5", "C6", "D4"].map(function (x) { return "<option>" + x + "</option>"; }).join("") + "</select>" +
        '<select id="fT" aria-label="Type"><option value="">All types</option>' + TYPES.map(function (t) { return "<option>" + t + "</option>"; }).join("") + "</select>" +
        '<select id="fF" aria-label="Floor"><option value="">All floors</option><option value="0">Ground floor</option><option value="1">First floor</option></select><span class="rcount" id="rCount"></span></div>' +
        '<table class="rtable"><thead><tr><th data-k="id">Unit</th><th data-k="building">Building</th><th data-k="floor">Floor</th><th data-k="type">Type</th><th data-k="gross" class="num">Area</th><th data-k="garden" class="num">Garden</th></tr></thead><tbody id="rBody"></tbody></table>';
      var sort = { k: "id", d: 1 };
      function draw() {
        var fb = $("#fB", body).value, ft = $("#fT", body).value, ff = $("#fF", body).value;
        var rows = UNITS.filter(function (u) { return (!fb || u.building === fb) && (!ft || u.type === ft) && (ff === "" || u.floor === +ff); });
        rows.sort(function (a, b) { var x = a[sort.k], y = b[sort.k]; return (x > y ? 1 : x < y ? -1 : 0) * sort.d; });
        $("#rCount", body).textContent = rows.length + " of " + UNITS.length + " homes";
        $("#rBody", body).innerHTML = rows.map(function (u) {
          return '<tr data-u="' + u.id + '" tabindex="0"><td><b class="uid">' + u.id + "</b></td><td>" + u.building + "</td><td>" + FLOOR[u.floor].short + '</td><td><span class="dot" style="--c:' + TYPE_COLOR[u.type] + '"></span>' + u.type + '</td><td class="num">' + u.gross + ' m²</td><td class="num">' + (u.garden ? u.garden + " m²" : "None") + "</td></tr>";
        }).join("");
        $$("#rBody tr", body).forEach(function (tr) {
          var go = function () { openPanel(["unit", tr.getAttribute("data-u")]); };
          tr.addEventListener("click", go);
          tr.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
        });
      }
      ["#fB", "#fT", "#fF"].forEach(function (s) { $(s, body).addEventListener("change", draw); });
      $$("th[data-k]", body).forEach(function (th) {
        th.addEventListener("click", function () { var k = th.getAttribute("data-k"); sort = { k: k, d: sort.k === k ? -sort.d : 1 }; draw(); });
      });
      draw();
    },

    amenities: function () {
      selBuilding(null);
      body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Amenities"]]) +
        '<p class="kicker">Hotel living</p><h2>Amenities</h2><p>Everything a resort offers, run by Swiss Inn. Look for these icons as you move through the tour.</p></div>' +
        '<div class="mgrid">' + Object.keys(T.amenities).map(function (k, i) {
          var a = T.amenities[k];
          return '<button class="mcard' + (i === 0 ? " mcard--wide" : "") + '" data-nav="amenity/' + k + '"><img src="' + img(a.img, true) + '" alt="" loading="lazy"><span><small>' + (a.pano ? "In the 360° tour" : "Amenity") + "</small>" + esc(a.name) + "</span></button>";
        }).join("") + "</div>";
    },

    amenity: function (id) {
      var a = T.amenities[id];
      if (!a) return false;
      selBuilding(null);
      var p360 = panoFor("a", id);
      body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Amenities", "amenities"], [a.name]]) +
        '<p class="kicker">Amenity</p><h2>' + esc(a.name) + "</h2><p>" + esc(a.text) + "</p></div>" +
        '<button class="mhero" data-zoom="' + img(a.img) + '" data-cap="' + esc(a.name) + '"><img src="' + img(a.img) + '" alt="' + esc(a.name) + '"></button>' +
        '<div class="p-actions">' + (p360 ? '<button class="btn btn--solid" data-pano="' + p360 + '" data-kind="a" data-id="' + id + '">' + icon("p360") + (p360 === S.scene ? "Look at it" : "See it in 360°") + "</button>" : "") +
        '<button class="btn" data-nav="amenities">All amenities</button></div>';
      bindZoom();
    },

    gallery: function () {
      panel.classList.add("is-wide");
      selBuilding(null);
      body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Gallery"]]) + '<p class="kicker">Renders</p><h2>Gallery</h2></div>' +
        '<div class="mgrid">' + GALLERY.map(function (g, i) {
          return '<button class="mcard' + (i === 0 ? " mcard--wide" : "") + '" data-gal="' + i + '"><img src="' + img(g[0], true) + '" alt="" loading="lazy"><span>' + esc(g[1]) + "</span></button>";
        }).join("") + "</div>";
      $$("[data-gal]", body).forEach(function (b) { b.addEventListener("click", function () { openZoom(GALLERY.map(function (g) { return [img(g[0]), g[1]]; }), +b.getAttribute("data-gal")); }); });
    },

    location: function () {
      selBuilding(null);
      body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Location"]]) +
        '<p class="kicker">West Cairo</p><h2>Location</h2><p>Tharwa El Khadra Street 11, with direct exposure to the Cairo-Alex Desert Road.</p></div>' +
        '<button class="p-map" data-zoom="' + img("location/map") + '" data-cap="Montro on the map"><img src="' + img("location/map", true) + '" alt="Map of Montro and the surrounding area"></button>' +
        '<ul class="dist">' + [[2, "Al Ahly Club"], [5, "Dandy Mall, Hyper One and Zed Towers"], [10, "Sphinx International Airport"], [15, "Grand Egyptian Museum and the Pyramids"]].map(function (d) {
          return "<li><b>" + d[0] + "</b><i>min</i><span>" + d[1] + "</span></li>";
        }).join("") + "</ul>";
      bindZoom();
    },

    about: function () {
      selBuilding(null);
      body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["About"]]) +
        '<p class="kicker">T Developments × Swiss Inn</p><h2>Hosted by Swiss Inn, owned by you</h2></div>' +
        '<ul class="astats"><li><b>4</b>acres</li><li><b>~250</b>keys</li><li><b>G+4</b>floors</li><li><b>22%</b>footprint</li></ul>' +
        '<p class="p-text">Montro is a hospitality-inspired development where every home comes with the services of an international 4-star hotel. Low-rise buildings sit around landscaped courtyards, pools and gardens, with most of the land left open.</p>' +
        '<ul class="facil">' + ["International 4-star hotel", "Smart gates & security cameras", "Underground parking", "24/7 front desk & concierge", "Housekeeping & laundry", "Maintenance support"].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" +
        '<div class="partners"><div><small>Developer</small>T Developments<small>Since 1995</small></div><div><small>Operator</small>Swiss Inn</div></div>' +
        '<div class="p-actions"><a class="btn" href="assets/montro-brochure.pdf" target="_blank" rel="noopener">Download the brochure</a><button class="btn btn--solid" data-enquire="">Book a viewing</button></div>';
    }
  };

  /* ---------- Overlay UI: menu, dock, controls, saved homes, corner ---------- */
  var BICON = { res: function (b) { return b.id; }, hotel: function () { return "★"; }, soon: function () { return "+"; } };
  function view() { return !fv.el.hidden && fv.id ? "floor" : !bv.el.hidden && bv.id ? "bld" : S.scene === "plan" ? "plan" : "pano"; }
  function railState() { menuState(); renderDock(); renderControls(); }

  // menu
  var menu = $("#menu"), menuBtn = $("#menuBtn");
  (function () {
    var h = '<button data-view="plan"><svg viewBox="0 0 24 24"><path d="M3 20l5-14 4 9 3-5 6 10z"/></svg>Master plan</button>';
    A.buildings.forEach(function (b) {
      h += '<button data-view="b:' + b.id + '"><i class="menu__code' + (b.kind !== "res" ? " menu__code--" + b.kind : "") + '">' + BICON[b.kind](b) + "</i>" + esc(bTitle(b)) + "<small>" + esc(bSub(b)) + "</small></button>";
    });
    h += '<p class="menu__h menu__h--sub">360° viewpoints</p><div class="menu__panos">' + T.order.map(function (id) {
      return '<button data-view="p:' + id + '"><img src="assets/tour/' + id + '/f_s.jpg" alt="" loading="lazy"><span>' + esc(panoName(id)) + "</span></button>";
    }).join("") + "</div>";
    $("#menuViews").innerHTML = h;
  })();
  function setMenu(open) {
    menu.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open));
    tour.classList.toggle("menu-open", open);
  }
  menuBtn.addEventListener("click", function (e) { e.stopPropagation(); setMenu(menu.hidden); });
  document.addEventListener("click", function (e) { if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); setCtl(false); } });
  $$("[data-view]", menu).forEach(function (n) {
    n.addEventListener("click", function () {
      var v = n.getAttribute("data-view"); setMenu(false);
      if (v === "plan") { closePanel(); goPlan(); return; }
      if (v.indexOf("b:") === 0) { closePanel(); var b = bInfo(v.slice(2)); var go = function () { openBuilding(b, 0); }; if (S.scene !== "plan") { goPlan(); setTimeout(go, 500); } else go(); return; }
      closePanel(); goPano(v.slice(2));
    });
  });
  $$("[data-open]", menu).forEach(function (n) {
    n.addEventListener("click", function () { setMenu(false); openPanel([n.getAttribute("data-open")]); });
  });
  function menuState() {
    var v = view(), cur = v === "plan" ? "plan" : v === "pano" ? "p:" + S.scene : "b:" + (fv.id || bv.id);
    $$("[data-view]", menu).forEach(function (n) { n.classList.toggle("is-on", n.getAttribute("data-view") === cur); });
    var pc = S.panel ? ({ unit: "residences", amenity: "amenities" }[S.panel[0]] || S.panel[0]) : "";
    $$("[data-open]", menu).forEach(function (n) { n.classList.toggle("is-on", n.getAttribute("data-open") === pc); });
  }

  // dock: the buildings on the map, the viewpoints in 360°
  var dock = $("#dock");
  function renderDock() {
    var v = view();
    dock.hidden = !(v === "plan" || v === "pano");
    if (dock.hidden) return;
    if (v === "plan") {
      dock.innerHTML = '<span class="dock__lab">Buildings</span>' + A.buildings.slice().sort(function (a, b) { return (a.kind === "res" ? 0 : 1) - (b.kind === "res" ? 0 : 1) || (a.id > b.id ? 1 : -1); }).map(function (b) {
        return '<button data-b="' + b.id + '" class="dock__b' + (b.kind !== "res" ? " dock__b--" + b.kind : "") + '" title="' + esc(bTitle(b)) + '">' + (b.kind === "res" ? b.id : b.kind === "hotel" ? "Hotel" : "More") + "</button>";
      }).join("");
      $$("[data-b]", dock).forEach(function (n) {
        var b = bInfo(n.getAttribute("data-b"));
        n.onclick = function () { openBuilding(b, 0); };
        n.onmouseenter = function () { hotBuilding(b.id, true); };
        n.onmouseleave = function () { hotBuilding(b.id, false); };
      });
      return;
    }
    var i = T.order.indexOf(S.scene), n = T.order.length;
    var prev = T.order[(i - 1 + n) % n], next = T.order[(i + 1) % n];
    dock.innerHTML = '<button class="dock__arrow" data-p="' + prev + '" aria-label="Previous viewpoint: ' + esc(panoName(prev)) + '"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<span class="dock__now"><small>360° · ' + (i + 1) + " of " + n + "</small><b>" + esc(panoName(S.scene)) + "</b></span>" +
      '<button class="dock__arrow" data-p="' + next + '" aria-label="Next viewpoint: ' + esc(panoName(next)) + '"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>';
    $$("[data-p]", dock).forEach(function (b) { b.onclick = function () { goPano(b.getAttribute("data-p")); }; });
  }

  // controls: switches for what the current view shows
  var ctl = $("#ctl"), ctlBody = $("#ctlBody");
  function setCtl(open) { ctl.classList.toggle("is-closed", !open); $("#ctlTab").setAttribute("aria-expanded", String(open)); }
  $("#ctlTab").addEventListener("click", function () { setCtl(ctl.classList.contains("is-closed")); });
  function sw(key, label, on, color, count) {
    return '<button class="sw" data-sw="' + key + '" aria-pressed="' + on + '"' + (color ? ' style="--c:' + color + '"' : "") + '><i></i><span>' + label + (count != null ? " <small>" + count + "</small>" : "") + "</span><em></em></button>";
  }
  function renderControls() {
    var v = view(), h = "";
    if (v === "floor") {
      var counts = {}; unitsOf(fv.id, fv.f).forEach(function (u) { counts[u.type] = (counts[u.type] || 0) + 1; });
      h = '<p class="ctl__h">Home types</p>' + TYPES.filter(function (t) { return counts[t]; }).map(function (t) { return sw("t:" + t, t, fv.types.indexOf(t) > -1, TYPE_COLOR[t], counts[t]); }).join("");
    } else if (v === "bld") {
      h = '<p class="ctl__h">Building</p>' + sw("bands", "Floor outlines", !tour.classList.contains("no-bands"));
    } else {
      h = '<p class="ctl__h">' + (v === "plan" ? "On the map" : "In this view") + "</p>" +
        sw("labels", v === "plan" ? "Building names" : "Labels", tour.classList.contains("labels")) +
        sw("panos", v === "plan" ? "360° viewpoints" : "Walking arrows", !tour.classList.contains("no-pano")) +
        sw("amen", "Amenities", !tour.classList.contains("no-amen"));
    }
    ctlBody.innerHTML = h;
    $$("[data-sw]", ctlBody).forEach(function (n) {
      n.onclick = function () {
        var k = n.getAttribute("data-sw");
        if (k.indexOf("t:") === 0) toggleType(k.slice(2));
        else if (k === "labels") { var on = !tour.classList.contains("labels"); tour.classList.toggle("labels", on); $("#layersBtn").setAttribute("aria-pressed", String(on)); }
        else tour.classList.toggle({ panos: "no-pano", amen: "no-amen", bands: "no-bands" }[k]);
        renderControls();
      };
    });
  }

  // saved homes (kept on this device)
  var SAVED_KEY = "montro.saved", saved = [];
  try { saved = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]").filter(unitById); } catch (e) { saved = []; }
  function isSaved(id) { return saved.indexOf(id) > -1; }
  function toggleSaved(id) {
    var i = saved.indexOf(id); if (i > -1) saved.splice(i, 1); else saved.push(id);
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); } catch (e) {}
    savedCount();
    toast(i > -1 ? "Removed " + id + " from your saved homes" : "Saved " + id + " · find it under Saved");
  }
  function savedCount() { $("#savedN").textContent = saved.length; $("#savedBtn").classList.toggle("has-items", saved.length > 0); }
  savedCount();
  $("#savedBtn").addEventListener("click", function () { if (S.panel && S.panel[0] === "saved") closePanel(); else openPanel(["saved"]); });
  PANELS.saved = function () {
    selBuilding(null);
    var list = saved.map(unitById).filter(Boolean);
    body.innerHTML = '<div class="p-head">' + crumbs([["Master plan", "plan"], ["Saved homes"]]) +
      '<p class="kicker">On this device</p><h2>Saved homes</h2><p>' + (list.length ? "Compare the homes you starred, open one on its floor, or ask about all of them at once." : "Star a home on its card to keep it here.") + "</p></div>" +
      (list.length ? '<ul class="ulist">' + list.map(function (u) {
        return '<li><button data-nav="unit/' + u.id + '" style="--c:' + TYPE_COLOR[u.type] + '"><span><span class="ulist__id">' + u.id + '</span><span class="ulist__t">' + u.type + " · Building " + u.building + " · " + FLOOR_NAMES[u.floor] + '</span></span><span class="ulist__a">' + u.gross + " m²<small>" + (u.garden ? "garden " + u.garden + " m²" : u.baths + " bath" + (u.baths > 1 ? "s" : "")) + "</small></span></button></li>";
      }).join("") + "</ul>" +
      '<div class="p-actions"><button class="btn" data-clear="1">Clear the list</button><button class="btn btn--solid" data-enquire="' + list.map(function (u) { return u.id; }).join(", ") + '">Ask about these ' + list.length + "</button></div>"
      : '<div class="p-actions"><button class="btn btn--solid" data-nav="residences">Browse all residences</button></div>');
    var c = $("[data-clear]", body);
    if (c) c.onclick = function () { saved = []; try { localStorage.setItem(SAVED_KEY, "[]"); } catch (e) {} savedCount(); openPanel(["saved"]); };
  };

  // corner: hide the interface, contact
  $("#uiBtn").addEventListener("click", function () {
    var off = tour.classList.toggle("ui-off");
    this.setAttribute("aria-pressed", String(off));
    this.setAttribute("aria-label", off ? "Show the interface" : "Hide the interface");
    setMenu(false); setCtl(false);
  });
  // inside the Montro page: the tour waits, its controls out of sight, until the page hands it over
  if (EMBED) {
    tour.classList.add("is-idle");
    window.addEventListener("message", function (e) {
      if (e.source !== parent || !e.data || !e.data.montro) return;
      var idle = e.data.montro === "idle";
      tour.classList.toggle("is-idle", idle);
      if (idle) { setMenu(false); setCtl(false); hideTip(); }
    });
  }
  $("#callBtn").addEventListener("click", function () { openContact(fv.uid ? "Unit " + fv.uid : null); });

  // the T Developments mark and the page link leave the way the site's pages do: the curtain comes down, then the page changes
  document.querySelectorAll("a[data-leave]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (EMBED || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var c = document.getElementById("curtain"); if (!c) return;
      e.preventDefault();
      c.classList.add("is-down"); c.classList.remove("is-up"); void c.offsetWidth;
      c.classList.remove("is-down");
      setTimeout(function () { window.top.location.href = a.href; }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 820);
    });
  });
  $("#backBtn").addEventListener("click", function () {
    if (!fv.el.hidden && fv.id) { openPanel(["bld", fv.id]); return; }
    if (!bv.el.hidden) { closeBldView(true); S.panel = null; railState(); writeHash(); return; }
    goPlan();
  });

  /* ---------- Zoom viewer ---------- */
  var zoom = $("#zoom"), zImg = $("#zoomImg"), zCap = $("#zoomCap"), zList = [], zI = 0, zFrom = null;
  function openZoom(list, i) {
    zList = list; zI = i || 0; zFrom = document.activeElement;
    zoom.hidden = false;
    $("#zoomPrev").hidden = $("#zoomNext").hidden = list.length < 2;
    showZoom();
    $(".zoom__x", zoom).focus();
  }
  function showZoom() { zImg.src = zList[zI][0]; zImg.alt = zList[zI][1]; zCap.textContent = zList[zI][1]; }
  function closeZoom() { zoom.hidden = true; zImg.removeAttribute("src"); if (zFrom) zFrom.focus(); }
  $("#zoomPrev").addEventListener("click", function () { zI = (zI - 1 + zList.length) % zList.length; showZoom(); });
  $("#zoomNext").addEventListener("click", function () { zI = (zI + 1) % zList.length; showZoom(); });
  zoom.addEventListener("click", function (e) { if (e.target === zoom || e.target.hasAttribute("data-close")) closeZoom(); });
  document.addEventListener("keydown", function (e) {
    if (zoom.hidden) return;
    if (e.key === "ArrowLeft") $("#zoomPrev").click();
    if (e.key === "ArrowRight") $("#zoomNext").click();
  });
  function bindZoom() {
    $$("[data-zoom]", body).forEach(function (b) {
      b.addEventListener("click", function () { openZoom([[b.getAttribute("data-zoom"), b.getAttribute("data-cap") || ""]], 0); });
    });
  }

  /* ---------- Contact ---------- */
  var contact = $("#contact"), form = $("#enquiryForm"), fStatus = $("#formStatus"), cFrom = null;
  function openContact(unit) {
    cFrom = document.activeElement;
    contact.hidden = false;
    fStatus.textContent = "";
    if (unit != null) $("#fUnit").value = unit;
    $("input", form).focus();
  }
  function closeContact() { contact.hidden = true; if (cFrom) cFrom.focus(); }
  $("#ctaBtn").addEventListener("click", function () { openContact(S.panel && S.panel[0] === "unit" ? S.panel[1] : null); });
  $$("[data-close]", contact).forEach(function (b) { b.addEventListener("click", closeContact); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $$("input[required]", form).forEach(function (i) { var bad = !i.value.trim(); i.classList.toggle("is-invalid", bad); if (bad) ok = false; });
    var email = form.elements.email;
    if (email.value && !/^\S+@\S+\.\S+$/.test(email.value)) { email.classList.add("is-invalid"); ok = false; } else email.classList.remove("is-invalid");
    if (!ok) { fStatus.textContent = "Please add your name, phone number and a valid email if you give one."; return; }
    var data = { name: form.elements.name.value.trim(), phone: form.elements.phone.value.trim(), email: email.value.trim(), unit: form.elements.unit.value.trim(), page: location.href };
    if (!FORM_ENDPOINT) {
      fStatus.innerHTML = 'Online requests are not switched on yet. Please call our sales team on <a href="tel:' + HOTLINE + '">' + HOTLINE + "</a>.";
      return;
    }
    fStatus.textContent = "Sending…";
    fetch(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); fStatus.textContent = "Thank you, " + data.name + ". Our sales team will call you shortly."; form.reset(); })
      .catch(function () { fStatus.innerHTML = 'That didn\'t go through. Please call <a href="tel:' + HOTLINE + '">' + HOTLINE + "</a>."; });
  });

  /* ---------- Resize ---------- */
  var rT;
  window.addEventListener("resize", function () {
    clearTimeout(rT);
    rT = setTimeout(function () {
      var cx = (W / 2 - aer.x) / aer.s, cy = (H / 2 - aer.y) / aer.s;
      W = window.innerWidth; H = window.innerHeight;
      aer.x = W / 2 - cx * aer.s; aer.y = H / 2 - cy * aer.s;
      applyAerial(); applyPano();
    }, 60);
  });

  /* ---------- Start: open straight into the tour ---------- */
  var start = readHash();
  // the curtain the last page came down with lifts once the aerial has arrived (or after 2.5 s at worst)
  (function () {
    var c = document.getElementById("curtain"); if (!c) return;
    var up = function () { if (c.classList.contains("is-up")) return; requestAnimationFrame(function () { c.classList.add("is-up"); }); };
    if (EMBED) return up();
    aer.img.addEventListener("load", function () { (aer.img.decode ? aer.img.decode() : Promise.resolve()).catch(function () {}).then(function () { setTimeout(up, 150); }); }, { once: true });
    setTimeout(up, 2500);
    // back from the next page (bfcache): the curtain is already up
    window.addEventListener("pageshow", function (e) { if (e.persisted) c.classList.add("is-up"); });
  })();
  aer.img.src = O.src;
  fitAerial();

  setScene("plan");
  hintT = setTimeout(hideHint, 9000);
  if (start.scene !== "plan") goPano(start.scene);
  if (start.panel.length) openPanel(start.panel);
  // A link to a home pasted into an open tab (only the #… part changes) opens it too.
  window.addEventListener("hashchange", function () {
    var st = readHash();
    if (st.scene !== S.scene) { if (st.scene === "plan") goPlan(); else goPano(st.scene); }
    if (st.panel.length) openPanel(st.panel); else closePanel();
  });
  window.MontroTour = { view: pv, apply: applyPano, goPano: goPano, goPlan: goPlan, openPanel: openPanel };
  if (EDIT) toast("Edit mode: click in a 360° view to read its yaw and pitch");
})();
