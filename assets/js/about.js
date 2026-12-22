/* =========================================================
   T DEVELOPMENTS: ABOUT
   The page is drawn the way the T is drawn, in two lines:
   01 the T is drafted on a blueprint and opens like a window · 02 TAJ keeps one letter, dimensioned like an elevation
   03 a site plan of Cairo: the line crosses from east to west · 04 one dark stage, a spotlight on each generation
   05 vision and mission: the title holds still, each statement is ruled in with the T's two lines as it is read
   Runs after site.js, which owns smooth scroll, the curtain, the film modal and the shared reveals.
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer:fine)').matches;
  const d = v => (reduce ? 0 : v);

  /* ---------- 01 · the opening: drafted, then opened ---------- */
  const open = $('.ab-open');
  if (open) {
    const win = $('.ab-win', open), lines = $$('.ab-l', open), plug = $('.ab-plug', open), hall = $('.ab-hall', open);
    const cls = $$('.ab-cl', open), dims = $('.ab-dimg', open), bp = $('.ab-bp', open);
    // the T's stem is the point the window grows from: 60 of its 104 units down
    gsap.set(win, { xPercent: -50, yPercent: -57.7, transformOrigin: '50% 57.7%' });
    gsap.set(hall, { scale: 1.3 });
    const draw = () => gsap.timeline()
      .to(cls, { strokeDashoffset: 0, autoRound: false, duration: d(1.1), stagger: d(.06), ease: 'power2.inOut' }, 0)
      .to(dims, { opacity: 1, duration: d(.6) }, d(.7))
      .to(lines[0], { strokeDashoffset: 0, autoRound: false, duration: d(1.4), ease: 'power2.inOut' }, d(.55))
      .to(lines[1], { strokeDashoffset: 0, autoRound: false, duration: d(1.4), ease: 'power2.inOut' }, d(1.25))
      .to(plug, { opacity: 0, duration: d(1.4), ease: 'power2.out' }, d(2))
      .to(cls, { opacity: .45, duration: d(1) }, d(2))
      .to($$('.ab-call circle', open), { opacity: 1, duration: d(.3), stagger: d(.4) }, d(2.1))
      .to($$('.ab-call path', open), { strokeDashoffset: 0, autoRound: false, duration: d(.9), stagger: d(.4), ease: 'power2.inOut' }, d(2.15))
      .to($$('.ab-call text', open), { opacity: 1, duration: d(.6), stagger: d(.14) }, d(2.7));
    document.addEventListener('t:intro', draw, { once: true });

    // a drafting crosshair: where the pointer is, measured from the T's own centre in its units
    const xh = $('.ab-xh', open);
    if (xh && fine && !reduce) {
      const v = $('.ab-xh-v', xh), h = $('.ab-xh-h', xh), c = $('.ab-xh-c', xh), q = { duration: .3, ease: 'power3' };
      const vx = gsap.quickTo(v, 'x', q), hy = gsap.quickTo(h, 'y', q), cx = gsap.quickTo(c, 'x', q), cy = gsap.quickTo(c, 'y', q);
      const f = n => (n < 0 ? '-' : '+') + Math.abs(n).toFixed(1).padStart(5, '0');
      open.addEventListener('pointermove', e => {
        const o = open.getBoundingClientRect(), r = win.getBoundingClientRect(), u = r.width / 200;
        const x = e.clientX - o.left, y = e.clientY - o.top;
        vx(x); hy(y); cx(x + 16); cy(y + 16);
        c.textContent = `X ${f((e.clientX - r.left) / u - 100)}  Y ${f(60 - (e.clientY - r.top) / u)}`;
        open.classList.add('xh');
      });
      open.addEventListener('pointerleave', () => open.classList.remove('xh'));
    }

    if (!reduce) {
      // how far the window must grow for the stem alone to cover the screen
      const reach = () => {
        const u = parseFloat(getComputedStyle(win).width) / 200, vw = window.innerWidth, vh = open.offsetHeight;
        return Math.max(vw / (34 * u), (vh * .58) / (38 * u), (vh * .46) / (60 * u)) * 1.15;
      };
      gsap.timeline({ scrollTrigger: { trigger: open, start: 'top top', end: '+=170%', pin: true, scrub: .5, invalidateOnRefresh: true, refreshPriority: 3,
          onUpdate: s => open.classList.toggle('zoom', s.progress > .02) } })
        .to('.ab-bot, .ab-top', { autoAlpha: 0, y: -50, duration: .22, ease: 'none' }, 0)
        .to(bp, { opacity: 0, duration: .1, ease: 'none' }, 0)
        .to(lines, { opacity: 0, duration: .12, ease: 'none' }, .04)
        .to(win, { scale: reach, duration: 1, ease: 'power3.in' }, .04)
        .to(hall, { scale: 1, duration: 1.04, ease: 'power1.out' }, 0)
        .fromTo('.ab-veil', { autoAlpha: 0 }, { autoAlpha: 1, duration: .2, ease: 'none' }, .76)
        .fromTo('.ab-after', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: .26, ease: 'power2.out' }, .82)
        .set(win, { autoAlpha: 0 }, 1.04)
        .to({}, { duration: .2 });
    } else gsap.set(hall, { scale: 1 });
  }

  /* ---------- 02 · the name: TAJ keeps the letter that holds the crown up ---------- */
  const nm = $('.ab-name');
  if (nm) {
    const word = $('.ab-word', nm), t = $('.ab-t', nm), a = $('.ab-a', nm), j = $('.ab-j', nm);
    const fall = [$('.ab-s', a), $('.ab-s', j)], ghosts = $$('.ab-gh', nm);
    const txt = $('.ab-t-txt', nm), box = $('.ab-t-box', nm), caps = $$('.ab-cap', nm);
    const dimH = $('.ab-dim-h', nm), dimV = $('.ab-dim-v', nm);
    const toMiddle = () => word.offsetWidth / 2 - (t.offsetLeft + t.offsetWidth / 2);
    if (reduce) {
      gsap.set([a, j, txt, caps[0], caps[1]], { autoAlpha: 0 });
      gsap.set(box, { autoAlpha: 1 });
      gsap.set(t, { x: toMiddle });
    } else {
      gsap.set(box, { autoAlpha: 0, scale: .72 });
      gsap.set($$('.ab-dim em', nm), { autoAlpha: 0 });
      gsap.set($('i', dimH), { scaleX: 0 });
      gsap.set($('i', dimV), { scaleY: 0 });
      gsap.set([caps[1], caps[2]], { autoAlpha: 0, y: 30 });
      // the letters rise into place as the section arrives
      gsap.fromTo([t, a, j], { yPercent: 40 }, { yPercent: 0, ease: 'none', stagger: .04, scrollTrigger: { trigger: nm, start: 'top bottom', end: 'top top', scrub: .5 } });
      gsap.timeline({ scrollTrigger: { trigger: nm, start: 'top top', end: '+=240%', pin: true, scrub: .6, invalidateOnRefresh: true, refreshPriority: 2 } })
        .to({}, { duration: .12 })
        .to(caps[0], { autoAlpha: 0, y: -30, duration: .14 }, .2)
        // the two letters fall away and leave their outline behind, like a rubbed-out line on a drawing
        .to(ghosts, { opacity: 1, duration: .1 }, .2)
        .to(fall[1], { yPercent: 130, rotate: 16, autoAlpha: 0, duration: .34, ease: 'power2.in' }, .2)
        .to(fall[0], { yPercent: 130, rotate: -11, autoAlpha: 0, duration: .34, ease: 'power2.in' }, .28)
        .to(caps[1], { autoAlpha: 1, y: 0, duration: .14 }, .38)
        .to(ghosts, { opacity: 0, duration: .16 }, .58)
        .to(t, { x: toMiddle, duration: .4, ease: 'power2.inOut' }, .6)
        .to(txt, { autoAlpha: 0, scale: .9, duration: .2 }, .84)
        .to(box, { autoAlpha: 1, scale: 1, duration: .26, ease: 'power2.out' }, .84)
        .to(caps[1], { autoAlpha: 0, y: -30, duration: .14 }, 1.08)
        // then it is dimensioned like an elevation: the crossbar is the land, the stem the building
        .to($('i', dimH), { scaleX: 1, duration: .22, ease: 'power2.inOut' }, 1.1)
        .to($('em', dimH), { autoAlpha: 1, duration: .1 }, 1.24)
        .to($('i', dimV), { scaleY: 1, duration: .22, ease: 'power2.inOut' }, 1.22)
        .to($('em', dimV), { autoAlpha: 1, duration: .1 }, 1.36)
        .to(caps[2], { autoAlpha: 1, y: 0, duration: .2 }, 1.3)
        .to({}, { duration: .3 });
    }
  }

  /* ---------- 03 · the move: a map sheet of Cairo; the plan tilts up, the east lights, a line crosses the Nile ---------- */
  const map = $('.ab-map');
  if (map) {
    const svg = $('.ab-map-fig svg', map), east = $$('.ab-east .ab-pt', map), west = $$('.ab-west .ab-pt', map);
    const move = $('.ab-move', map), runner = $('.ab-runner', map), steps = $$('.ab-step', map), num = $('[data-count]', map);
    const topo = $('.ab-topo', map), grat = $('.ab-grat', map), neat = $('.ab-neat', map), text = $('.ab-map-t', map), sb = $('.ab-sb', map);
    const NS = 'http://www.w3.org/2000/svg';
    const path = (g, d) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); g.appendChild(p); };
    // contour lines of the desert either side of the valley, drawn once
    const ring = (cx, cy, r, s) => {
      let d = '';
      for (let i = 0; i <= 90; i++) {
        const a = i / 90 * Math.PI * 2, k = 1 + .09 * Math.sin(3 * a + s) + .05 * Math.sin(5 * a + s * 1.7) + .025 * Math.sin(9 * a + s * .6);
        d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r * k * 1.3).toFixed(1) + ' ' + (cy + Math.sin(a) * r * k * .78).toFixed(1);
      }
      return d + 'Z';
    };
    [[190, 360, 11, .4], [740, 120, 8, 2.1], [-250, 150, 10, 1.2], [1060, 420, 9, 3.1], [560, 660, 7, .8], [990, -150, 7, 2.6], [-120, 620, 7, 1.9]]
      .forEach(([cx, cy, n, s]) => { for (let k = 1; k <= n; k++) path(topo, ring(cx, cy, k * 32, s + k * .32)); });
    // the plan is drawn close to scale: a unit is a thousandth of a degree east and 0.00074 of a degree north
    const lonU = v => 130 + (v - 30.98) * 1000, latU = v => 312 - (v - 30.03) / .00074, ticks = [];
    const tick = (k, label, u) => { const el = document.createElement('span'); el.className = 'ab-co ab-co-' + k; el.textContent = label; neat.appendChild(el); ticks.push({ el, k, u }); };
    for (let i = 0; i <= 15; i++) { const v = 30.5 + i / 10, u = lonU(v); path(grat, `M${u} -2000V2000`); tick('lon', v.toFixed(1) + '° E', u); }
    for (let i = 0; i <= 9; i++) { const v = 29.7 + i / 10, u = latU(v); path(grat, `M-2000 ${u.toFixed(1)}H2000`); tick('lat', v.toFixed(1) + '° N', u); }
    // fit the plan into the room the text leaves: beside it on a wide screen, above it on a phone
    const C = { x: 10, y: -12, w: 830, h: 494 };
    const fit = () => {
      const mr = map.getBoundingClientRect(), tr = text.getBoundingClientRect(), nr = neat.getBoundingClientRect();
      const W = mr.width, H = mr.height, nl = nr.left - mr.left, nt = nr.top - mr.top, mob = window.innerWidth <= 900;
      const L = mob ? nl + 6 : tr.right - mr.left + 40, R = nl + nr.width - (mob ? 6 : 24);
      const T = nt + (mob ? 24 : 32), B = mob ? tr.top - mr.top - 16 : nt + nr.height - 60;
      const s = Math.max(.2, Math.min((R - L) / C.w, (B - T) / C.h, 1.45));
      const ox = L + (R - L - C.w * s) / 2, oy = T + (B - T - C.h * s) / 2;
      svg.setAttribute('viewBox', [C.x - ox / s, C.y - oy / s, W / s, H / s].map(n => n.toFixed(2)).join(' '));
      ticks.forEach(t => {
        const lon = t.k === 'lon', p = lon ? ox + (t.u - C.x) * s - nl : oy + (t.u - C.y) * s - nt, max = lon ? nr.width : nr.height;
        t.el.style.setProperty('--p', p.toFixed(1) + 'px');
        t.el.style.visibility = p > 44 && p < max - (lon ? 44 : 70) ? 'visible' : 'hidden';
      });
      if (sb) sb.style.setProperty('--w', (104 * s).toFixed(1) + 'px');
    };
    fit();
    ScrollTrigger.addEventListener('refreshInit', fit);
    window.addEventListener('resize', fit);
    if (document.fonts) document.fonts.ready.then(fit);    const L = move.getTotalLength();
    const travel = p => {
      move.style.strokeDashoffset = 1 - p;
      const pt = move.getPointAtLength(p * L);
      runner.setAttribute('cx', pt.x); runner.setAttribute('cy', pt.y);
      runner.style.opacity = p > .002 && p < .995 ? 1 : 0;
    };
    if (reduce) {
      travel(1);
      gsap.set(steps[0], { autoAlpha: 0 }); gsap.set(steps[1], { autoAlpha: 1 });
    } else {
      [...east, ...west].forEach(g => gsap.set(g, { transformOrigin: '50% 50%', scale: 0, autoAlpha: 0 }));
      gsap.set(steps[1], { autoAlpha: 0, y: 40 });
      // the plan lies flat on the table, then stands up to face you
      gsap.fromTo(svg, { rotateX: 42, y: 70, autoAlpha: .25 }, { rotateX: 0, y: 0, autoAlpha: 1, ease: 'none', scrollTrigger: { trigger: map, start: 'top bottom', end: 'top top', scrub: .6 } });
      const halos = west.map(g => $('.ab-halo', g));
      const pulse = gsap.fromTo(halos, { scale: 1, opacity: 1, transformOrigin: '50% 50%' }, { scale: 2.3, opacity: 0, duration: 1.8, ease: 'power1.out', repeat: -1, stagger: .45, paused: true });
      const pr = { p: 0 };
      let counted = false;
      gsap.timeline({ scrollTrigger: { trigger: map, start: 'top top', end: '+=200%', pin: true, scrub: .6, invalidateOnRefresh: true, refreshPriority: 1,
          onUpdate: s => { s.progress > .62 ? pulse.play() : pulse.pause(0); } } })
        .to(east, { scale: 1, autoAlpha: 1, stagger: .06, duration: .16, ease: 'back.out(2)', onStart: () => {
          if (counted || !num) return; counted = true;
          const o = { v: 0 }; gsap.to(o, { v: +num.dataset.count, duration: 1.8, ease: 'power3.out', onUpdate: () => { num.textContent = Math.round(o.v); } });
        } }, .05)
        .to({}, { duration: .2 })
        .to(pr, { p: 1, duration: .5, ease: 'power2.inOut', onUpdate: () => travel(pr.p) }, .5)
        .to(east, { autoAlpha: .35, duration: .2 }, .7)
        .to(steps[0], { autoAlpha: 0, y: -40, duration: .16 }, .72)
        .to(steps[1], { autoAlpha: 1, y: 0, duration: .18 }, .84)
        .to(west, { scale: 1, autoAlpha: 1, stagger: .08, duration: .18, ease: 'back.out(2)' }, .9)
        .to({}, { duration: .3 });
    }
  }

  /* ---------- 04 · the family: the title stands alone on the dark stage and steps aside; a spotlight finds the founder, then the son who runs the company today, then both ---------- */
  const fam = $('.ab-fam');
  if (fam) {
    const sits = $$('.ab-sit', fam), imgs = $$('.ab-sit img', fam), whos = $$('.ab-who', fam), rules = $$('.ab-who .ab-rule', fam);
    const head = $('.ab-fam-head', fam), famK = $('.ab-fam-k', fam);
    if (reduce) gsap.set(sits, { '--r': 100 });
    else {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 901px)', () => {
        gsap.set(whos, { autoAlpha: 0, y: 40 });
        gsap.set(imgs, { scale: 1.06 });
        gsap.set(famK, { autoAlpha: 0, y: 14 });
        gsap.timeline({ scrollTrigger: { trigger: fam, start: 'top top', end: '+=260%', pin: true, scrub: .6 } })
          // the title has the stage to itself, then makes room and stays on as a small line at the top
          .to(head, { autoAlpha: 0, y: -60, scale: .96, duration: .45, ease: 'power2.in' }, .2)
          .to(famK, { autoAlpha: 1, y: 0, duration: .3, ease: 'power2.out' }, .55)
          .to(sits[0], { '--r': 100, duration: 1, ease: 'power2.out' }, .6)
          .to(imgs[0], { scale: 1, duration: 1.1, ease: 'power2.out' }, .6)
          .to(whos[0], { autoAlpha: 1, y: 0, duration: .5, ease: 'power2.out' }, 1)
          .fromTo(rules[0], { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .5, ease: 'power2.inOut' }, 1.2)
          // the light moves on: the founder steps back into the dark, the chief executive is found
          .to([imgs[0], whos[0]], { opacity: .22, duration: .5, ease: 'none' }, 2)
          .to(sits[1], { '--r': 100, duration: 1, ease: 'power2.out' }, 2)
          .to(imgs[1], { scale: 1, duration: 1.1, ease: 'power2.out' }, 2)
          .to(whos[1], { autoAlpha: 1, y: 0, duration: .5, ease: 'power2.out' }, 2.4)
          .fromTo(rules[1], { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .5, ease: 'power2.inOut' }, 2.6)
          // then both, at one table
          .to([imgs[0], whos[0]], { opacity: 1, duration: .5, ease: 'none' }, 3.4)
          .to({}, { duration: .45 });
      });
      mm.add('(max-width: 900px)', () => {
        sits.forEach((s, i) => {
          gsap.fromTo(s, { '--r': 0 }, { '--r': 100, ease: 'none', scrollTrigger: { trigger: s, start: 'top 85%', end: 'top 25%', scrub: .6 } });
          gsap.from(whos[i], { y: 40, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: whos[i], start: 'top 92%' } });
        });
      });
    }
  }

  /* ---------- 05 · vision and mission: each statement is ruled in with the T's two lines and comes to full strength as it is read;
     the index under the still title marks the one being read ---------- */
  const how = $('.ab-how');
  if (how) {
    const items = $$('.ab-how-list > li', how), idx = $$('.ab-how-idx li', how);
    const mark = k => {
      items.forEach((li, j) => li.classList.toggle('dim', k > -1 && j !== k));
      idx.forEach((li, j) => li.classList.toggle('on', j === k));
    };
    items.forEach((li, i) => {
      ScrollTrigger.create({ trigger: li, start: 'top 58%', end: 'bottom 58%', onEnter: () => mark(i), onEnterBack: () => mark(i), onLeaveBack: () => mark(i - 1) });
      if (reduce) return;
      gsap.fromTo(li, { '--ln': 0 }, { '--ln': 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 92%', end: 'top 55%', scrub: .6 } });
      gsap.fromTo(li.children, { autoAlpha: .12, y: 36 }, { autoAlpha: 1, y: 0, stagger: .06, ease: 'none', scrollTrigger: { trigger: li, start: 'top 82%', end: 'top 50%', scrub: .6 } });
    });
  }

  // the pinned sections come first on the page: measure everything in page order
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
})();
