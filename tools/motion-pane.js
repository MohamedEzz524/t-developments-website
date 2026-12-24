/* Motion checks for the built-in browser pane (keep the pane on screen, or the browser throttles rAF).
   Load on any page:  eval(await (await fetch('/t-developments-website/tools/motion-pane.js')).text())
   __info()            tweens, triggers, pins, and GSAP targets whose CSS transition covers a property GSAP animates
   await __mt(px, dir) scrolls the page at px per frame (dir 1 down, -1 up): fps, p95, worst frame, frames > 50 ms, opacity flashes
   __play(segs)        rAF scroll script, segs = [[fromY, toY, ms], ...]; window.__playing is false when done */
window.__mt = async function (px, dir = 1) {
  const H = document.documentElement.scrollHeight - innerHeight, L = window.tLenis;
  const set = y => L ? L.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
  const g = window.gsap;
  const targets = g ? [...new Set(g.globalTimeline.getChildren(true, true, false).flatMap(t => t.targets()).filter(e => e instanceof Element))] : [];
  const hist = new Map(targets.map(e => [e, []])), dts = [];
  let last = performance.now(), y = dir > 0 ? 0 : H;
  set(y); await new Promise(r => setTimeout(r, 400));
  await new Promise(res => {
    function f(t) {
      dts.push(t - last); last = t; y += dir * px;
      const done = dir > 0 ? y >= H : y <= 0; y = Math.max(0, Math.min(H, y)); set(y);
      for (const e of targets) { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && r.width > 0) hist.get(e).push([t, +getComputedStyle(e).opacity]); }
      done ? res() : requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  });
  dts.shift(); const s = [...dts].sort((a, b) => a - b), flick = [];
  for (const [e, h] of hist) for (let i = 1; i < h.length - 1; i++) if (h[i - 1][1] > .8 && h[i][1] < .3) { const b = h.slice(i).find(x => x[1] > .8); if (b && b[0] - h[i][0] < 400) { flick.push(((e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className) || e.tagName) + ''); break; } }
  return { H, fps: Math.round(1000 / (dts.reduce((a, b) => a + b, 0) / dts.length)), p95: Math.round(s[Math.floor(s.length * .95)]), worst: Math.round(s[s.length - 1]), over50: dts.filter(d => d > 50).length, flicker: flick };
};
window.__info = function () {
  const g = window.gsap; if (!g) return { gsap: false };
  const tw = g.globalTimeline.getChildren(true, true, false), fights = [];
  const T = ['x', 'y', 'scale', 'rotation', 'xPercent', 'yPercent', 'scaleX', 'scaleY', 'rotate', 'skewX'];
  const skip = ['duration', 'ease', 'delay', 'scrollTrigger', 'stagger', 'onComplete', 'onUpdate', 'overwrite', 'immediateRender', 'repeat', 'yoyo', 'paused', 'onStart', 'clearProps', 'startAt', 'parent', 'data', 'id', 'transformOrigin', 'autoRound'];
  for (const t of tw) {
    const props = Object.keys(t.vars).filter(k => !skip.includes(k));
    for (const e of t.targets()) {
      if (!(e instanceof Element)) continue;
      const cs = getComputedStyle(e); if (!cs.transitionDuration.split(',').some(d => parseFloat(d) > 0)) continue;
      const tp = cs.transitionProperty;
      const hit = props.filter(p => tp.includes('all') || tp.split(',').map(x => x.trim()).includes(T.includes(p) ? 'transform' : p === 'autoAlpha' ? 'opacity' : p));
      if (hit.length) fights.push(((e.getAttribute('class') || e.tagName) + '').slice(0, 35) + ' [' + hit + '] vs ' + tp.slice(0, 40));
    }
  }
  const ST = window.ScrollTrigger;
  return { tweens: tw.length, triggers: ST ? ST.getAll().length : 0, pins: ST ? ST.getAll().filter(s => s.pin).length : 0, fights: [...new Set(fights)] };
};
window.__play = function (segs) {
  const L = window.tLenis, set = y => L ? L.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
  let i = 0, t0 = null; window.__playing = true;
  function f(t) {
    if (t0 === null) t0 = t;
    const s = segs[i], k = Math.min(1, (t - t0) / s[2]); set(s[0] + (s[1] - s[0]) * k);
    if (k >= 1) { i++; t0 = null; if (i >= segs.length) { window.__playing = false; return; } }
    requestAnimationFrame(f);
  }
  requestAnimationFrame(f);
};
