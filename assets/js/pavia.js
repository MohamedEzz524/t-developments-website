/* =========================================================
   PAVIA: from the brochure into the garden
   01 the brochure: 84 frames rendered in Blender (assets/img/p/pavia/seq), played by the scroll on a 2D canvas.
      The cover swings open, the camera dives into the first page, and the page hands over to the photograph itself
   02 the map: the landmarks map engraved in line on the brochure's orange; the roads draw, a gold pin drops on Pavia
   03 the lift: a ride up the building, each floor's view coming down from above as you rise
   04 the plans: the index, by pointer or by scroll, brings a sheet up on the table; a loupe reads it closer
   05 the tour: the camera flies down to each place on the masterplan
   06 in pictures: two strips of renders and films that slide past each other, and move by hand too
   07 the tag: the brochure's hang tag swings in with the request on it
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  if (!window.gsap || !$('.pv-hero')) return;
  gsap.registerPlugin(ScrollTrigger);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const narrow = () => innerWidth <= 900;
  const scrollToY = y => window.tLenis ? window.tLenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
  const mm = gsap.matchMedia();

  /* ---------- the header turns brown over the plan sheets ---------- */
  const inks = $$('[data-ink]');
  const ink = () => { const y = (parseFloat(getComputedStyle(root).getPropertyValue('--hdr')) || 80) / 2; root.classList.toggle('pv-ink', inks.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom >= y; })); };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: ink, onRefresh: ink });

  /* =========================================================
     01 · THE BROCHURE: the frames, loaded coarse to fine, drawn to cover the stage like the still they replace
     ========================================================= */
  const hero = $('.pv-hero'), stage = $('.pv-stage'), cv = $('.pv-cv'), ctx = cv.getContext('2d');
  const SEQ = {
    d: { dir: 'assets/img/p/pavia/seq/d/', n: 84, w: 1920, h: 1080, fit: 'w', f: .9 },   // the last frame shows 90% of the photograph's width
    m: { dir: 'assets/img/p/pavia/seq/m/', n: 84, w: 810, h: 1440, fit: 'h', f: .922 }   // on a phone, 92.2% of its height
  };
  const portrait = () => matchMedia('(max-aspect-ratio: 1/1)').matches;
  let set = null, frames = [], shown = -1, want = 0;
  const pad3 = i => String(i).padStart(3, '0');
  const order = n => { const o = [], seen = new Set(); [8, 4, 2, 1].forEach(s => { for (let i = 0; i < n; i += s) if (!seen.has(i)) { seen.add(i); o.push(i); } }); if (!seen.has(n - 1)) o.push(n - 1); return o; };
  const useSet = () => {
    const s = portrait() ? SEQ.m : SEQ.d; if (s === set) return; set = s; frames = new Array(s.n); shown = -1;
    let k = 0; const q = order(s.n), coarse = q.filter(i => i % 4 === 0).length;
    const next = () => {   // four at a time, in order, so the coarse pass is there early; the fine frames wait for the first scroll (P1)
      if (k >= q.length || set !== s || (k >= coarse && !fineGo)) return;
      const i = q[k++], im = new Image(); im.decoding = 'async';
      if ('fetchPriority' in im) im.fetchPriority = i ? 'low' : 'high';
      im.onload = () => { if (set !== s) return; frames[i] = im; if (Math.abs(i - want) < Math.abs(shown - want) || shown < 0) draw(want); next(); };
      im.onerror = next;
      im.src = s.dir + pad3(i) + '.webp';
    };
    for (let j = 0; j < 4; j++) next();
    kick = () => { for (let j = 0; j < 4; j++) next(); };
  };
  let fineGo = false, kick = () => {};
  const goFine = () => { if (fineGo) return; fineGo = true; ['wheel', 'touchstart', 'keydown', 'scroll'].forEach(t => removeEventListener(t, goFine)); kick(); };
  ['wheel', 'touchstart', 'keydown', 'scroll'].forEach(t => addEventListener(t, goFine, { passive: true }));
  const sizeCanvas = () => {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(stage.clientWidth * d), h = Math.round(stage.clientHeight * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; shown = -1; }
  };
  function draw(i) {
    want = i;
    let f = -1;
    for (let r = 0; r < set.n; r++) { if (frames[i - r]) { f = i - r; break; } if (frames[i + r]) { f = i + r; break; } }
    if (f < 0 || f === shown) return;
    const im = frames[f], W = cv.width, H = cv.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
    shown = f;
    if (f > 0) cv.classList.add('on');
  }
  useSet(); sizeCanvas();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    root.classList.add('pv-motion');
    const open = $('.pv-open'), pic = $('.pv-open-pic img'), dim = $('.pv-open-dim'), cap = $('.pv-open-cap');
    const txt = $$('.pv-open-t > *'), ui = $$('.pv-hero-ui > :not(h1)');
    const AR = 2200 / 1133, st = { f: 0 };
    let match = 1;
    const layPic = () => {   // the photograph, sized to sit exactly where the last frame shows it
      const vw = stage.clientWidth, vh = stage.clientHeight, cw = Math.max(vw, vh * AR), ch = cw / AR;
      gsap.set(pic, { width: cw, height: ch, left: (vw - cw) / 2, top: (vh - ch) / 2 });
      const s = Math.max(vw / set.w, vh / set.h);
      const pw = set.fit === 'w' ? s * set.w / set.f : s * set.h / set.f * AR;
      match = pw / cw;
    };
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: hero, start: 'top top', end: () => '+=' + Math.round(innerHeight * (narrow() ? 2.4 : 2.8)), pin: true, scrub: .3, invalidateOnRefresh: true,
      onRefreshInit: () => { useSet(); sizeCanvas(); layPic(); },
      onRefresh: () => draw(Math.round(st.f)) } });
    layPic();
    tl.to(ui, { autoAlpha: 0, y: -14, duration: .05, stagger: .008 }, .012)
      .to(st, { f: () => set.n - 1, duration: .76, onUpdate: () => draw(Math.round(st.f)) }, 0)
      .fromTo(open, { autoAlpha: 0 }, { autoAlpha: 1, duration: .04 }, .755)
      // the photograph takes over exactly where the last frame left it and carries on moving in, never back out
      .fromTo(pic, { scale: () => match }, { scale: () => match * 1.06, duration: .26, ease: 'none' }, .76)
      .fromTo(dim, { opacity: 0 }, { opacity: 1, duration: .1 }, .84)
      .fromTo(txt, { autoAlpha: 0, y: 44 }, { autoAlpha: 1, y: 0, duration: .07, stagger: .018, ease: 'power2.out' }, .87)
      .fromTo(cap, { autoAlpha: 0 }, { autoAlpha: 1, duration: .04 }, .92)
      .to({}, { duration: .06 }, 1);
    // a mouse leans the scene a little, as if the table were in front of you; the lean is gone before the last frame meets the photograph
    let onLean = null;
    if (fine) {
      const lean = { x: 0, y: 0 }, put = () => { stage.style.setProperty('--lx', lean.x.toFixed(2) + 'px'); stage.style.setProperty('--ly', lean.y.toFixed(2) + 'px'); };
      const qx = gsap.quickTo(lean, 'x', { duration: 1.2, ease: 'power3', onUpdate: put }), qy = gsap.quickTo(lean, 'y', { duration: 1.2, ease: 'power3', onUpdate: put });
      onLean = e => { qx((e.clientX / innerWidth - .5) * -18); qy((e.clientY / innerHeight - .5) * -12); };
      stage.addEventListener('pointermove', onLean);
      tl.fromTo(stage, { '--lk': 1 }, { '--lk': 0, duration: .3 }, 0);
    }
    return () => { root.classList.remove('pv-motion'); if (onLean) stage.removeEventListener('pointermove', onLean); gsap.set([open, pic, dim, cap, stage, ...txt, ...ui], { clearProps: 'all' }); cv.classList.remove('on'); };
  });
  let rz = 0, lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rz); rz = setTimeout(() => { useSet(); sizeCanvas(); draw(want); }, 150); });

  /* =========================================================
     02 · THE MAP: the brochure's landmarks map engraved in cream line on its own orange paper. The plate holds while you scroll:
     the grid and hatching rise, the rings open round the plot, the roads draw in and start to carry light, the plot is traced in gold,
     a gold pin drops onto it and the landmarks follow, nearest first. A phone sees the same plate, cropped closer
     ========================================================= */
  const mapSec = $('.pv-map'), art = $('.pv-map-art'), msvg = $('.pv-msvg'), pin = $('.pv-pin');
  const lms = $$('.pv-lm'), parcels = $$('.pv-m-parcels path');
  if (msvg) {
    const vbD = msvg.getAttribute('viewBox'), vbM = msvg.dataset.vbM, PX = 523, PY = 428.5;
    // the pin is HTML (its layers turn in 3D), so it is set on the plot's centre wherever the plate lands
    const placePin = () => {
      msvg.setAttribute('viewBox', narrow() ? vbM : vbD);
      const m = msvg.getScreenCTM(); if (!m) return;
      const p = msvg.createSVGPoint(); p.x = PX; p.y = PY; const q = p.matrixTransform(m), r = art.getBoundingClientRect();
      pin.style.left = (q.x - r.left - (gsap.getProperty(msvg, 'x') || 0)) + 'px'; pin.style.top = (q.y - r.top - (gsap.getProperty(msvg, 'y') || 0)) + 'px';
    };
    placePin(); addEventListener('resize', placePin); ScrollTrigger.addEventListener('refresh', placePin);
    const draws = $$('.pv-rd-c, .pv-rd-e'), plot = $('.pv-plot');
    gsap.set([...draws, plot], { strokeDashoffset: 0 });
    if (!reduce) {
      const keys = $$('.pv-map-key li'), head = $$('.pv-map-ui > :not(ol)');
      // a wide screen holds the plate while the scroll draws it, the way the other sections stop; a phone plays it once
      const held = innerWidth > 900;
      const tl = gsap.timeline(held
        ? { defaults: { ease: 'none' }, scrollTrigger: { trigger: mapSec, start: 'top top', end: 'bottom bottom', scrub: .3 } }
        : { scrollTrigger: { trigger: art, start: 'top 70%' } });
      tl.fromTo('.pv-m-grid, .pv-m-hatch', { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'power1.out' }, 0)
        .fromTo('.pv-m-rings circle', { scale: .55, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 1.6, stagger: .12, ease: 'expo.out' }, .15)
        .fromTo(draws, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, stagger: .1, ease: 'power2.inOut', autoRound: false }, .25)
        .fromTo(parcels, { opacity: 0 }, { opacity: 1, duration: .8, stagger: .06 }, .7)
        .fromTo('.pv-rd-l, .pv-rd-t', { opacity: 0 }, { opacity: 1, duration: .8, stagger: .05 }, 1.2)
        .fromTo('.pv-rd-p', { opacity: 0 }, { opacity: 1, duration: .6 }, 1.5)
        .fromTo('.pv-m-glow', { scale: .3, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 1.6, ease: 'expo.out' }, 1.3)
        .fromTo(plot, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', autoRound: false }, 1.3)
        .fromTo('.pv-plot-f, .pv-plot-h, .pv-plot-t', { opacity: 0 }, { opacity: 1, duration: .8, stagger: .1 }, 1.8)
        .fromTo('.pv-pin-3d', { y: -240, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'bounce.out' }, 1.9)
        .fromTo('.pv-pin-sh', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.1, ease: 'power2.in' }, 1.9)
        .fromTo('.pv-pin-base', { opacity: 0 }, { opacity: 1, duration: .4 }, 2.7)
        .fromTo(lms, { opacity: 0, scale: .4, transformOrigin: '0 0' }, { opacity: 1, scale: 1, duration: .7, stagger: .09, ease: 'back.out(2)' }, 2.3)
        .fromTo(keys, { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: .8, stagger: held ? .5 : .08, ease: 'expo.out' }, .9);
      if (held) tl.to({}, { duration: .5 });   // a breath at the end, with everything drawn, before the page moves on
      gsap.fromTo(head, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: held ? mapSec : '.pv-map-ui', start: held ? 'top 60%' : 'top 70%' } });
      // a mouse leans the plate a little, the pin a little more, as if it stood above the paper
      if (fine) {
        const qx = gsap.quickTo(msvg, 'x', { duration: 1.4, ease: 'power3' }), qy = gsap.quickTo(msvg, 'y', { duration: 1.4, ease: 'power3' });
        const px = gsap.quickTo(pin, 'x', { duration: 1.4, ease: 'power3' }), py = gsap.quickTo(pin, 'y', { duration: 1.4, ease: 'power3' });
        mapSec.addEventListener('pointermove', e => { const dx = e.clientX / innerWidth - .5, dy = e.clientY / innerHeight - .5; qx(dx * -14); qy(dy * -10); px(dx * -26); py(dy * -18); });
      }
    }
  }
  // pointing at a line of the key keeps its places and roads, and lets the others fall back
  // (the fade is on only while the key is in use, so the scroll-drawn reveal above never chases a CSS transition)
  let keyT;
  const keying = on => { clearTimeout(keyT); if (on) mapSec.classList.add('keying'); else keyT = setTimeout(() => mapSec.classList.remove('keying'), 600); };
  $$('.pv-map-key li[data-sites]').forEach(li => {
    const ids = li.dataset.sites.split(' ');
    const hits = [...lms.filter(g => ids.includes(g.dataset.site)), ...parcels.filter(g => ids.includes(g.dataset.site)), ...$$('.pv-rd').filter(g => ids.includes(g.dataset.road))];
    li.addEventListener('mouseenter', () => { keying(true); mapSec.classList.add('pick'); hits.forEach(g => g.classList.add('hl')); li.classList.add('on'); });
    li.addEventListener('mouseleave', () => { keying(false); mapSec.classList.remove('pick'); hits.forEach(g => g.classList.remove('hl')); li.classList.remove('on'); });
  });
  /* =========================================================
     03 · THE LIFT: rising, the next floor's view comes down from above and pushes the last one out below, as the view
     outside a glass lift does; a lit floor edge runs between them, and the band on the elevation climbs with you
     ========================================================= */
  // a phone rides the same lift: the CSS stands the view full screen with the floor's name at its foot
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const pics = $$('.pv-lp'), imgs = pics.map(p => $('img', p)), fls = $$('.pv-fl'), band = $('.pv-band');
    const names = $$('.pv-shaft-l li'), steps = $$('.pv-lift-steps li');
    const BANDS = [{ y: 272, height: 62 }, { y: 154, height: 118 }, { y: 70, height: 84 }];   // ground, the typical floors, the penthouse under the pediment
    let at = 0;
    gsap.set(pics.slice(1), { yPercent: -100 });
    gsap.set(fls.slice(1), { autoAlpha: 0 });
    gsap.set(band, { attr: BANDS[0] });
    names.forEach((n, k) => n.classList.toggle('on', k === 2));
    const floor = i => {
      if (i === at) return; const up = i > at, prev = fls[at]; at = i;
      gsap.to(prev, { autoAlpha: 0, y: up ? 30 : -30, duration: .4, ease: 'power2.in', overwrite: true });
      gsap.fromTo(fls[i], { autoAlpha: 0, y: up ? -40 : 40 }, { autoAlpha: 1, y: 0, duration: .7, delay: .1, ease: 'expo.out', overwrite: true });
      steps.forEach((s, k) => s.classList.toggle('on', k === i));
      names.forEach((n, k) => n.classList.toggle('on', k === 2 - i));
    };
    const T = 3, tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: '.pv-lift', start: 'top top', end: '+=180%', pin: true, scrub: .3,
      onUpdate: s => { const t = s.progress * T; floor(t < .85 ? 0 : t < 2.15 ? 1 : 2); } } });
    [[1, .55], [2, 1.85]].forEach(([i, t0]) => {
      tl.fromTo(pics[i], { yPercent: -100 }, { yPercent: 0, duration: .6 }, t0)
        .fromTo(pics[i - 1], { yPercent: 0 }, { yPercent: 100, duration: .6 }, t0)
        .fromTo(imgs[i], { yPercent: 9, scale: 1.08 }, { yPercent: 0, scale: 1, duration: .6 }, t0)
        .fromTo(imgs[i - 1], { yPercent: 0 }, { yPercent: -9, duration: .6 }, t0)
        .fromTo(pics[i], { '--seam': 0 }, { '--seam': 1, duration: .08 }, t0)
        .to(pics[i], { '--seam': 0, duration: .12 }, t0 + .48)
        .to(band, { attr: BANDS[i], duration: .6 }, t0);
    });
    tl.to({}, { duration: .55 }, 2.45);
    return () => gsap.set([...pics, ...imgs, ...fls, band], { clearProps: 'all' });
  });

  /* =========================================================
     04 · THE PLANS: the homes set out as the buildings stand; pointing at one brings its drawing up on the table with its
     sizes written beside it, and the loupe reads the drawing at two and a half times
     ========================================================= */
  (() => {
    const units = $$('.pv-u'), pic = $('.pv-sheet-pic'); if (!pic || !units.length) return;
    const img = $('img', pic), code = $('.pv-sheet-code'), loupe = $('.pv-loupe');
    const kEl = $('.pv-sh-k'), areaEl = $('.pv-sh-area'), bldEl = $('.pv-sh-bld'), xRow = $('.pv-sh-x'), xK = $('.pv-sh-xk'), xV = $('.pv-sh-xv'), open = $('.pv-sh-open');
    const Z = 2.5;
    // the homes keep their brochure page in data-page, so a click on one only chooses it; the drawing and the link open the page
    units.forEach(u => { u.dataset.page = u.dataset.full; delete u.dataset.full; });
    const drawing = u => u.dataset.page.replace('/plans/', '/plans/d/');
    let cur = null, tok = 0;
    const fillIn = u => {
      const d = u.dataset, extra = (d.x || '').match(/^(garden|roof)\s+(.+)$/);
      code.textContent = $('b', u).textContent; kEl.textContent = d.type; bldEl.textContent = d.bld; areaEl.textContent = d.area;
      xRow.hidden = !extra; if (extra) { xK.textContent = extra[1] === 'roof' ? 'Roof terrace' : 'Garden'; xV.textContent = extra[2]; }
      open.dataset.full = d.page; open.dataset.cap = d.cap;
    };
    const show = (u, first) => {
      if (!u || u === cur) return; cur = u; const my = ++tok;
      units.forEach(o => { o.classList.toggle('on', o === u); o.setAttribute('aria-pressed', o === u); });
      fillIn(u);
      if (first) { loupe.style.backgroundImage = `url("${drawing(u)}")`; return; }
      if (!reduce) gsap.fromTo([kEl, code, areaEl], { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .55, stagger: .05, ease: 'expo.out', overwrite: true });
      const src = drawing(u), pre = new Image(); pre.src = src;
      const swap = () => {
        if (my !== tok) return;
        gsap.timeline().to(img, { autoAlpha: 0, x: -14, duration: .16, ease: 'power2.in' })
          .add(() => { img.src = src; img.alt = `Plan of ${$('b', u).textContent}, ${u.dataset.type.toLowerCase()} in ${u.dataset.bld}`; loupe.style.backgroundImage = `url("${src}")`; })
          .fromTo(img, { x: 18 }, { autoAlpha: 1, x: 0, duration: .5, ease: 'expo.out' });
      };
      (pre.decode ? pre.decode() : Promise.resolve()).then(swap, swap);
    };
    units.forEach(u => {
      // the drawing sits under the buildings: a click brings the table up into view when it is out of sight
      u.addEventListener('click', () => {
        show(u);
        const r = $('.pv-sheet').getBoundingClientRect();
        if (r.top > innerHeight * .55 || r.bottom < 0) {
          const y = r.top + scrollY - (innerWidth > 900 ? (innerHeight - r.height) / 2 : 90);
          window.tLenis ? tLenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: 'smooth' });
        }
      });
      u.addEventListener('focus', () => show(u));
    });
    show(units.find(u => $('b', u).textContent === 'P1-2-G1') || units[0], true);
    pic.addEventListener('click', () => open.click());
    if (fine) {
      delete pic.dataset.cur;
      const L = () => loupe.offsetWidth;
      pic.addEventListener('pointermove', e => {
        // the drawing sits inside the paper's margin, scaled to fit: find where it lands
        const b = pic.getBoundingClientRect(), ib = img.getBoundingClientRect(), nw = img.naturalWidth || 1200, nh = img.naturalHeight || 900;
        const s = Math.min(ib.width / nw, ib.height / nh), iw = nw * s, ih = nh * s, ox = ib.left - b.left + (ib.width - iw) / 2, oy = ib.top - b.top + (ib.height - ih) / 2;
        const x = e.clientX - b.left, y = e.clientY - b.top, l = L();
        loupe.style.left = (x - l / 2) + 'px'; loupe.style.top = (y - l / 2) + 'px';
        loupe.style.backgroundSize = `${iw * Z}px ${ih * Z}px`;
        loupe.style.backgroundPosition = `${-((x - ox) * Z - l / 2)}px ${-((y - oy) * Z - l / 2)}px`;
        pic.classList.add('lens'); root.classList.add('pv-lens');
      });
      pic.addEventListener('pointerleave', () => { pic.classList.remove('lens'); root.classList.remove('pv-lens'); });
    }
  })();

  /* =========================================================
     05 · THE TOUR: the camera flies down to each place on the masterplan
     ========================================================= */
  // a phone flies the same tour: the plan fills the tall screen, so the camera comes in less close and aims above the words at the foot
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const view = $('.pv-tour-view'), cam = $('.pv-tour-cam'), AR = 1928 / 870, Z = narrow() ? 1.3 : 1.75, AX = narrow() ? .5 : .64, AY = narrow() ? .36 : .52;
    const spots = [null, { x: .495, y: .253 }, { x: .328, y: .434 }, { x: .76, y: .264 }];
    let box = {};
    const lay = () => {
      // the plan's last rows are a pale kerb: it is always drawn a little taller than the view, so that kerb never meets the dark chapter below
      const vw = view.clientWidth, vh = view.clientHeight, w = Math.max(vw, vh * 1.04 * AR), h = w / AR;
      box = { w, h, l: (vw - w) / 2, t: (vh - h) / 2, vw, vh };
      gsap.set(cam, { width: w, height: h, left: box.l, top: box.t });
    };
    lay();
    const shot = (i, a) => {
      const sp = spots[i];
      const X = clamp(box.vw * AX - box.l - Z * sp.x * box.w, box.vw - box.l - Z * box.w, -box.l);
      const Y = clamp(box.vh * AY - box.t - Z * sp.y * box.h, box.vh - box.t - Z * box.h * .985, -box.t);
      return a === 'x' ? X : Y;
    };
    const stops = $$('.pv-stop'), steps = $$('.pv-tour-steps li'), spotEls = $$('.pv-spot');
    let stopAt = 0;
    gsap.set(stops.slice(1), { autoAlpha: 0 });
    const setStop = i => {
      if (i === stopAt) return; const prev = stops[stopAt]; stopAt = i;
      gsap.to(prev, { autoAlpha: 0, y: -24, duration: .4, ease: 'power2.in', overwrite: true });
      gsap.fromTo(stops[i], { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: .7, delay: .1, ease: 'expo.out', overwrite: true });
      steps.forEach((s, k) => s.classList.toggle('on', k === i));
      spotEls.forEach(s => s.classList.toggle('on', +s.dataset.spot === i));
      view.classList.toggle('near', i > 0);
    };
    const T = 5.5, marks = [0, 1.9, 3.5, 5.1];
    const tt = gsap.timeline({ defaults: { ease: 'power2.inOut' },
      onUpdate: () => cam.style.setProperty('--s', gsap.getProperty(cam, 'scale')),
      scrollTrigger: { trigger: '.pv-tour', start: 'top top', end: '+=320%', pin: true, scrub: .3, invalidateOnRefresh: true, onRefreshInit: lay,
        onUpdate: s => { const t = s.progress * T; setStop(t < 1.1 ? 0 : t < 2.7 ? 1 : t < 4.3 ? 2 : 3); } } });
    tt.set(cam, { x: 0, y: 0, scale: 1, transformOrigin: '0 0' }, 0)
      .to(cam, { x: () => shot(1, 'x'), y: () => shot(1, 'y'), scale: Z, duration: 1 }, .6)
      .to(cam, { x: () => shot(2, 'x'), y: () => shot(2, 'y'), duration: 1 }, 2.2)
      .to(cam, { x: () => shot(3, 'x'), y: () => shot(3, 'y'), duration: 1 }, 3.8)
      .to({}, { duration: .7 }, 4.8);
    const onSpot = e => { const st = tt.scrollTrigger; scrollToY(st.start + (st.end - st.start) * marks[+e.currentTarget.dataset.spot] / T); };
    spotEls.forEach(s => s.addEventListener('click', onSpot));
    return () => {
      spotEls.forEach(s => s.removeEventListener('click', onSpot));
      view.classList.remove('near'); cam.style.removeProperty('--s');
      gsap.set([cam, ...stops], { clearProps: 'all' });
    };
  });
  // with reduced motion the masterplan sits above its three places, and a spot takes you down to its place;
  // on a phone it also pans sideways under a finger, starting at its middle
  mm.add('(prefers-reduced-motion: reduce)', () => {
    const pan = $('.pv-tour-pan'), stops = $$('.pv-stop'), spotEls = $$('.pv-spot');
    if (!pan) return;
    const centre = () => { pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) * .52; };
    centre(); const img = $('img', pan); if (img && !img.complete) img.addEventListener('load', centre, { once: true });
    const onSpot = e => { const el = stops[+e.currentTarget.dataset.spot]; if (el) scrollToY(el.getBoundingClientRect().top + scrollY - 90); };
    spotEls.forEach(s => s.addEventListener('click', onSpot));
    return () => spotEls.forEach(s => s.removeEventListener('click', onSpot));
  });

  /* =========================================================
     06 · IN PICTURES: two endless strips of prints drift past each other on their own, like a contact sheet slid
     across a light table. Scrolling hurries them along, a pointer resting on one slows it, and a drag takes it by
     hand and throws it. Each strip is its prints plus one silent copy, so the loop never shows a seam
     ========================================================= */
  const reels = $$('.pv-reel');
  if (reels.length) {
    const R = reels.map((el, i) => {
      const own = $$('.pv-mi', el);
      own.forEach((fig, k) => {   // the copy is for the eye only: no viewer entries, no tab stops; a click goes to its original
        const c = fig.cloneNode(true), btn = $('button', c);
        c.setAttribute('aria-hidden', 'true'); c.classList.add('is-copy');
        btn.removeAttribute('data-full'); btn.removeAttribute('data-video'); btn.tabIndex = -1; btn.dataset.copy = k;
        el.appendChild(c);
      });
      return { el, own, dir: i % 2 ? 1 : -1, pos: 0, w: 0, v: 0, held: false, slow: 1 };
    });
    const measure = () => R.forEach(r => { r.w = r.own[r.own.length - 1].offsetLeft + r.own[r.own.length - 1].offsetWidth + parseFloat(getComputedStyle(r.el).columnGap || 0) - r.own[0].offsetLeft; });
    const put = r => gsap.set(r.el, { x: gsap.utils.wrap(-r.w, 0, r.pos) });
    measure();
    const lead = () => parseFloat(getComputedStyle(root).getPropertyValue('--pv-left')) || 0;
    R[0].pos = $('.pv-media-h h2').getBoundingClientRect().left || lead(); if (R[1]) R[1].pos = -R[1].w * .35;
    R.forEach(put);
    addEventListener('resize', () => { measure(); R.forEach(put); });

    // the drift: a slow steady pace, hurried by the scroll's speed, eased down under a resting pointer
    const SPEED = narrow() ? 22 : 30;
    let boost = 0, live = false;
    ScrollTrigger.create({ trigger: '.pv-reels', start: 'top bottom', end: 'bottom top', onToggle: s => { live = s.isActive; },
      onUpdate: s => { boost = gsap.utils.clamp(-900, 900, s.getVelocity()) * .5; } });
    gsap.ticker.add((time, dt) => {
      if (!live) return; const s = Math.min(dt, 50) / 1000;
      boost *= .92;
      R.forEach(r => {
        if (r.held) return;
        r.v *= .95;   // what is left of a throw
        const pace = reduce ? 0 : (SPEED + Math.abs(boost)) * r.slow;
        r.pos += r.dir * pace * s + r.v * s;
        put(r);
      });
    });

    R.forEach(r => {
      const el = r.el; let id = null, x0 = 0, p0 = 0, moved = false, lx = 0, lt = 0, v = 0;
      if (fine) {
        el.addEventListener('pointerenter', () => gsap.to(r, { slow: .22, duration: .8, ease: 'power2.out', overwrite: true }));
        el.addEventListener('pointerleave', () => gsap.to(r, { slow: 1, duration: 1.2, ease: 'power2.inOut', overwrite: true }));
      }
      el.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        id = e.pointerId; x0 = lx = e.clientX; p0 = r.pos; lt = performance.now(); v = 0; moved = false; r.v = 0;
      });
      addEventListener('pointermove', e => {
        if (e.pointerId !== id) return; const dx = e.clientX - x0;
        if (!moved && Math.abs(dx) > 6) { moved = true; r.held = true; el.classList.add('drag'); }
        if (!moved) return;
        const now = performance.now(); v = (e.clientX - lx) / Math.max(1, now - lt) * 1000; lx = e.clientX; lt = now;
        r.pos = p0 + dx; put(r);
      });
      const end = e => {
        if (e.pointerId !== id) return; id = null; r.held = false;
        if (!moved) return;
        // a click the drag ends in lands before this runs; a drag that ends off its print fires none, so the flag clears here
        setTimeout(() => { el.classList.remove('drag'); moved = false; }, 0);
        if (!reduce) r.v = gsap.utils.clamp(-3000, 3000, v);
      };
      addEventListener('pointerup', end); addEventListener('pointercancel', end);
      el.addEventListener('click', e => {
        if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; return; }
        const b = e.target.closest('button[data-copy]');
        if (b) { e.stopPropagation(); e.preventDefault(); $('button', r.own[+b.dataset.copy]).click(); }
      }, true);
      el.addEventListener('dragstart', e => e.preventDefault());
    });
  }  if (!reduce) {
    gsap.fromTo($$('.pv-reel'), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 1.4, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '.pv-reels', start: 'top 85%' } });
    gsap.fromTo($$('.pv-media-h > *'), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.pv-media-h', start: 'top 75%' } });
    /* 07 · the tag swings in on its string and settles */
    gsap.fromTo('.pv-label', { rotation: 9 }, { rotation: 0, duration: 3, ease: 'elastic.out(1, .22)', scrollTrigger: { trigger: '.pv-tag', start: 'top 55%' } });
  }

  /* ---------- the cursor says what a click will do ---------- */
  if (fine) {
    const c = $('.pv-cur'), t = $('span', c);
    const qx = gsap.quickTo(c, 'x', { duration: .16, ease: 'power3' }), qy = gsap.quickTo(c, 'y', { duration: .16, ease: 'power3' });
    gsap.set(c, { scale: 0, xPercent: -50, yPercent: -50 });
    addEventListener('pointermove', e => { qx(e.clientX); qy(e.clientY); }, { passive: true });
    let on = null;
    document.addEventListener('mouseover', e => {
      const el = e.target.closest('[data-cur]'), w = el ? el.dataset.cur : null;
      if (w === on) return; on = w;
      if (w) { t.textContent = w; gsap.to(c, { scale: 1, duration: .5, ease: 'expo.out', overwrite: true }); root.classList.add('pv-cur-on'); }
      else { gsap.to(c, { scale: 0, duration: .3, ease: 'power2.in', overwrite: true }); root.classList.remove('pv-cur-on'); }
    });
  }
})();
