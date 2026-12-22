/* =========================================================
   T DEVELOPMENTS: PROJECTS
   01 three names, each photograph living inside its letters; the one you point at takes the screen
   02 the three on one held stage: each rests, then the next slides over it; the scroll stops on each
   03 find your size: the drawing of the nearest real home, the reading beside it, one line beneath
   Runs after site.js, which owns smooth scroll, the curtain, the picture viewer and the shared reveals.
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer:fine)').matches;

  /* ---------- 01 · the names ---------- */
  const open = $('.pj-open');
  if (open) {
    const links = $$('.pj-names a', open), nms = $$('.pj-nm', open);
    const pick = k => { open.dataset.on = k; open.classList.add('hov'); links.forEach((b, i) => b.classList.toggle('on', i === k)); };
    const off = () => { open.classList.remove('hov'); delete open.dataset.on; links.forEach(b => b.classList.remove('on')); };
    links.forEach((a, i) => {
      if (fine) { a.addEventListener('mouseenter', () => pick(i)); a.addEventListener('mouseleave', off); }
      a.addEventListener('focus', () => pick(i)); a.addEventListener('blur', off);
    });
    // touch screens have no pointer to point with: the three photographs take turns while the names are on screen
    if (!fine) {
      let k = -1, seen = false;
      ScrollTrigger.create({ trigger: open, start: 'top bottom', end: 'bottom top', onToggle: s => { seen = s.isActive; if (!seen) off(); } });
      setInterval(() => { if (seen && !document.hidden && open.dataset.ready) pick(k = (k + 1) % links.length); }, 2800);
    }
    if (reduce) open.dataset.ready = 1;
    else {
      gsap.set(nms, { yPercent: 112 });
      let shown = false;
      const rise = () => { if (shown) return; shown = true; gsap.to(nms, { yPercent: 0, duration: 1.5, stagger: .12, ease: 'expo.out', delay: .2, onComplete: () => { open.dataset.ready = 1; } }); };
      document.addEventListener('t:intro', rise, { once: true });
      setTimeout(rise, 12000); // never leave the names hidden
      // as the page moves on, the three names part ways
      links.forEach((a, i) => gsap.to($('.pj-line', a), { xPercent: i % 2 ? 7 : -7, ease: 'none',
        scrollTrigger: { trigger: open, start: 'top top', end: 'bottom top', scrub: .5 } }));
    }
  }

  /* ---------- 02 · the three ----------
     one stage held on screen; each project rests, then the next slides up over it while it sinks back.
     the scroll comes to rest on each project, so a quick flick never skips one */
  const pcWrap = $('.pc'), pcs = $$('.pc-it');
  // the three cards stand at one height: the tallest sets it, so no project looks bigger than another
  const evenCards = () => { const cs = pcs.map(it => $('.pc-card', it)).filter(Boolean); if (!cs.length) return;
    cs.forEach(c => c.style.minHeight = ''); const h = Math.max(...cs.map(c => c.offsetHeight)); cs.forEach(c => c.style.minHeight = h + 'px'); };
  evenCards(); (document.fonts ? document.fonts.ready : Promise.resolve()).then(evenCards);
  $$('.pc-nm img').forEach(im => im.complete || im.addEventListener('load', evenCards, { once: true }));
  let ecT; addEventListener('resize', () => { clearTimeout(ecT); ecT = setTimeout(evenCards, 150); });
  if (pcWrap && pcs.length && !reduce) {
    pcWrap.classList.add('stack');
    const inner = it => [$('.pc-card', it), $('.pc-nm', it), $('.pc-what', it), ...$$('.pc-facts > div', it), $('.pc-go', it)];
    pcs.forEach((it, i) => { if (i) { gsap.set(it, { yPercent: 100 }); gsap.set(inner(it), { y: 70, autoAlpha: 0 }); } });
    // the first project: its picture settles as the stage arrives, then its words rise
    gsap.fromTo($('.pc-bg img', pcs[0]), { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: pcWrap, start: 'top bottom', end: 'top top', scrub: true } });
    gsap.from(inner(pcs[0]), { y: 70, autoAlpha: 0, duration: 1.3, stagger: .07, ease: 'expo.out', scrollTrigger: { trigger: pcWrap, start: 'top 45%' } });
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: pcWrap, start: 'top top', end: () => '+=' + innerHeight * (pcs.length - 1) * 1.8,
      pin: true, scrub: .6, invalidateOnRefresh: true } });
    tl.addLabel('p0');
    pcs.slice(1).forEach((it, k) => {
      const prev = pcs[k];
      tl.to({}, { duration: .5 })
        .to(it, { yPercent: 0, duration: 1, ease: 'power2.inOut' })
        .fromTo($('.pc-bg img', it), { scale: 1.25 }, { scale: 1, duration: 1.1, ease: 'power2.out' }, '<')
        .to(prev, { scale: .9, '--dk': .85, borderRadius: 18, duration: 1, ease: 'power2.inOut' }, '<')
        .to(inner(it), { y: 0, autoAlpha: 1, duration: .5, stagger: .05, ease: 'power3.out' }, '-=.3')
        .addLabel('p' + (k + 1));
    });
    tl.to({}, { duration: .5 });

    // the scroll comes to rest on a project: once the wheel or the finger stops inside the stage,
    // it glides on to the next project in the direction it was going, or back to the one it left
    const lenis = window.tLenis, st = tl.scrollTrigger;
    if (lenis) {
      const stops = Object.values(tl.labels).sort((a, b) => a - b);
      const yOf = time => st.start + (st.end - st.start) * (time / tl.duration());
      let idle, gliding = false, dir = 1, lastY = lenis.scroll;
      lenis.on('scroll', () => {
        const y = lenis.scroll; if (y !== lastY) dir = y > lastY ? 1 : -1; lastY = y;
        if (gliding) return;
        clearTimeout(idle);
        idle = setTimeout(() => {
          if (y <= st.start + 2 || y >= st.end - 2) return;
          const now = (y - st.start) / (st.end - st.start) * tl.duration();
          const ahead = dir > 0 ? stops.filter(s => s >= now - .02) : stops.filter(s => s <= now + .02).reverse();
          if (!ahead.length) return; // past the last project: let the page carry on
          const to = yOf(ahead[0]);
          if (Math.abs(to - y) < 3) return;
          gliding = true;
          lenis.scrollTo(to, { duration: 1.1, easing: x => 1 - Math.pow(1 - x, 3), onComplete: () => { gliding = false; } });
          setTimeout(() => { gliding = false; }, 1400);
        }, 140);
      });
    }
  }
  /* ---------- 03 · find your size ---------- */
  const fs = $('.fs');
  if (fs) {
    // every home in the three brochures, as the project pages list them: project, code, kind, m², outside, drawing
    const U = [
      ['m','B1-006','Studio',36,'Garden 10 m²','montro/plans/036.webp'],
      ['m','B1-003','Studio',40,'Garden 40 m²','montro/plans/040.webp'],
      ['m','D4-006','Studio',43,'Garden 5 m²','montro/plans/043.webp'],
      ['m','C5-004','One bedroom',58,'Garden 21 m²','montro/plans/058.webp'],
      ['m','C6-003','One bedroom',61,'Garden 21 m²','montro/plans/061.webp'],
      ['m','D4-003','One bedroom',65,'Garden 12 m²','montro/plans/065.webp'],
      ['m','C5-003','Two bedrooms',84,'Garden 54 m²','montro/plans/084.webp'],
      ['m','C6-002','Two bedrooms',92,'Garden 39 m²','montro/plans/092.webp'],
      ['m','C5-009','Three bedrooms',122,'Garden 46 m²','montro/plans/122.webp'],
      ['p','P1-2-G1','Garden home',168,'Garden 21 m²','pavia/plans/P1-2-G1.webp'],
      ['p','P1-2-G2','Garden home',163,'Garden 59.5 m²','pavia/plans/P1-2-G2.webp'],
      ['p','P1-1-B1','Apartment',186,'','pavia/plans/P1-1-B1.webp'],
      ['p','P1-1-C1','Apartment',183,'','pavia/plans/P1-1-C1.webp'],
      ['p','P1-2-A1','Apartment',186,'','pavia/plans/P1-2-A1.webp'],
      ['p','P1-3-A1','Apartment',179,'','pavia/plans/P1-3-A1.webp'],
      ['p','P1-3-B1','Apartment',177,'','pavia/plans/P1-3-B1.webp'],
      ['p','P1-1-A5','Penthouse',216,'Roof 113 m²','pavia/plans/P1-1-A5.webp'],
      ['p','P1-2-A5','Penthouse',231,'Roof 108 m²','pavia/plans/P1-2-A5.webp'],
      ['p','P1-2-B5','Penthouse',225,'Roof 103 m²','pavia/plans/P1-2-B5.webp'],
      ['p','P1-3-A5','Penthouse',225,'Roof 101 m²','pavia/plans/P1-3-A5.webp'],
      ['p','P1-3-B5','Penthouse',219,'Roof 102 m²','pavia/plans/P1-3-B5.webp'],
      ['p','P2-3-G1','Garden home',143,'Garden 49.8 m²','pavia/plans/P2-3-G1.webp'],
      ['p','P2-3-G2','Garden home',134,'Garden 34.8 m²','pavia/plans/P2-3-G2.webp'],
      ['p','P2-4-G1','Garden home',140,'Garden 112.5 m²','pavia/plans/P2-4-G1.webp'],
      ['p','P2-4-G2','Garden home',139,'Garden 36.7 m²','pavia/plans/P2-4-G2.webp'],
      ['p','P2-1-A','Apartment',159,'','pavia/plans/P2-1-A.webp'],
      ['p','P2-1-B','Apartment',158,'','pavia/plans/P2-1-B.webp'],
      ['p','P2-2-A','Apartment',159,'','pavia/plans/P2-2-A.webp'],
      ['p','P2-2-B','Apartment',158,'','pavia/plans/P2-2-B.webp'],
      ['p','P2-3-A','Apartment',157,'','pavia/plans/P2-3-A.webp'],
      ['p','P2-3-B','Apartment',148,'','pavia/plans/P2-3-B.webp'],
      ['p','P2-4-A','Apartment',147,'','pavia/plans/P2-4-A.webp'],
      ['p','P2-4-B','Apartment',156,'','pavia/plans/P2-4-B.webp'],
      ['p','P3-1-C2','Apartment, two bedrooms',150,'','pavia/plans/P3-1-C2.webp'],
      ['p','P3-2-A5','Penthouse',215,'Roof 102 m²','pavia/plans/P3-2-A5.webp'],
      ['e','B01-A001','Apartment',166,'Ground floor, garden 40 m²','elite-west/plans/B01-A001.webp'],
      ['e','B01-A002','Apartment',172,'Ground floor, garden 40 m²','elite-west/plans/B01-A002.webp'],
      ['e','B01-A101','Apartment',207,'Typical floor','elite-west/plans/B01-A101.webp'],
      ['e','B01-A102','Apartment',180,'Typical floor','elite-west/plans/B01-A102.webp'],
      ['e','B01-C102','Apartment',206,'Typical floor','elite-west/plans/B01-C102.webp'],
      ['e','B01-C103','Apartment',195,'Typical floor','elite-west/plans/B01-C103.webp'],
      ['e','B02-E001','Apartment',170,'Ground floor, garden 50 m²','elite-west/plans/B02-E001.webp'],
      ['e','B02-E003','Apartment',164,'Ground floor, garden 35 m²','elite-west/plans/B02-E003.webp'],
      ['e','B02-M002','Apartment',159,'Ground floor, garden 60 m²','elite-west/plans/B02-M002.webp'],
      ['e','B02-E101','Apartment',180,'Typical floor','elite-west/plans/B02-E101.webp'],
      ['e','B02-E102','Apartment',171,'Typical floor','elite-west/plans/B02-E102.webp'],
      ['e','B02-E103','Apartment',199,'Typical floor','elite-west/plans/B02-E103.webp'],
      ['e','B02-M101','Apartment',203,'Typical floor','elite-west/plans/B02-M101.webp'],
      ['e','B03-J101','Apartment',134,'Typical floor','elite-west/plans/B03-J101.webp'],
      ['e','B03-J102','Apartment',138,'Typical floor','elite-west/plans/B03-J102.webp'],
      ['e','B03-J103','Apartment, two bedrooms',121,'Typical floor','elite-west/plans/B03-J103.webp'],
      ['e','B03-H101','Apartment',125,'Typical floor','elite-west/plans/B03-H101.webp'],
      ['e','B03-H102','Apartment',147,'Typical floor','elite-west/plans/B03-H102.webp'],
      ['e','B03-H103','Apartment',154,'Typical floor','elite-west/plans/B03-H103.webp']
    ].map(([p, c, t, s, x, f]) => ({ p, c, t, s, x, f }));
    const P = { m: { n: 'Montro', h: 'montro-residence.html' }, p: { n: 'Pavia', h: 'pavia.html' }, e: { n: 'Elite West', h: 'elite-west.html' } };
    const MIN = 30, MAX = 240, pct = s => ((s - MIN) / (MAX - MIN) * 100).toFixed(3) + '%';
    const input = $('.fs-in', fs), rail = $('.fs-rail', fs), num = $('.fs-n', fs);

    // a fine mark on the line for every size there is a home in
    const ticks = [...new Set(U.map(u => u.s))].map(s => {
      const t = document.createElement('i'); t.className = 'fs-tick'; t.style.setProperty('--x', pct(s)); rail.appendChild(t); return { s, t };
    });

    const o = { p: $('.fs-p', fs), code: $('.fs-code', fs), area: $('.fs-area', fs), pj: $('.fs-pj', fs), xr: $('.fs-x', fs), xk: $('.fs-xk', fs), xv: $('.fs-xv', fs),
      go: $('.fs-go', fs), goT: $('.fs-go span', fs), plan: $('.fs-plan', fs), img: $('.fs-plan img', fs), open: $('.fs-open', fs) };
    o.open.addEventListener('click', () => o.plan.click());
    // what lies outside the home, as the brochure gives it: a garden, a roof terrace, or the floor it sits on
    const outside = x => { let m;
      if ((m = x.match(/garden\s+([\d.]+\s*m²)/i))) return ['Garden', m[1]];
      if ((m = x.match(/roof\s+([\d.]+\s*m²)/i))) return ['Roof terrace', m[1]];
      if (/typical floor/i.test(x)) return ['Floor', 'Typical'];
      return null; };
    let sel = null;
    const show = u => {
      if (u === sel) return;
      const first = !sel; sel = u;
      const name = P[u.p].n, page = 'assets/img/p/' + u.f, src = page.replace('/plans/', '/plans/d/');
      o.p.textContent = `${name} · ${u.t}`; o.code.textContent = u.c; o.area.textContent = u.s; o.pj.textContent = name;
      const x = outside(u.x); o.xr.hidden = !x; if (x) { o.xk.textContent = x[0]; o.xv.textContent = x[1]; }
      o.go.href = P[u.p].h; o.goT.textContent = 'See ' + name;
      o.plan.dataset.full = page; o.plan.dataset.cap = `${name} · ${u.c} · ${u.t.toLowerCase()} · ${u.s} m²`;
      if (first) return;
      gsap.killTweensOf(o.img);
      gsap.to(o.img, { autoAlpha: 0, x: -14, duration: .14, ease: 'power2.in', onComplete: () => {
        o.img.onload = () => { tint(); gsap.fromTo(o.img, { x: 18 }, { autoAlpha: 1, x: 0, duration: .45, ease: 'expo.out' }); };
        o.img.alt = `Plan of the home ${u.c} at ${name}`;
        o.img.src = src;
      } });
    };    // the number is a field too: as wide as its digits, so m² stays tucked against it
    const meter = document.createElement('i'); meter.className = 'fs-n fs-meter'; meter.setAttribute('aria-hidden', 'true'); num.after(meter);
    const fitNum = () => { meter.textContent = num.value || '00'; num.style.width = Math.ceil(meter.getBoundingClientRect().width) + 6 + 'px'; };
    document.fonts && document.fonts.ready.then(fitNum);
    // the frame takes the paper colour of the drawing inside it, so a wider sheet never shows bands
    const cv = document.createElement('canvas'); cv.width = cv.height = 1;
    const tint = () => { try { const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(o.img, 3, 3, 8, 8, 0, 0, 1, 1); const [r, gr, b] = g.getImageData(0, 0, 1, 1).data; o.plan.style.setProperty('--pbg', `rgb(${r},${gr},${b})`); } catch (e) {} };
    if (o.img.complete) tint(); else o.img.addEventListener('load', tint, { once: true });
    const nearest = v => U.reduce((b, u) => (Math.abs(u.s - v) < Math.abs(b.s - v) ? u : b), U[0]);
    const st = { v: +input.value };
    const set = v => {
      st.v = v = Math.max(MIN, Math.min(MAX, v));
      rail.style.setProperty('--x', pct(v));
      if (document.activeElement !== num) { num.value = Math.round(v); fitNum(); }
      ticks.forEach(k => k.t.classList.toggle('near', Math.abs(k.s - v) <= 10));
      show(nearest(v));
    };
    // let go, and the reading settles on the home it found
    const settle = () => { const to = nearest(st.v).s; gsap.to(st, { v: to, duration: reduce ? 0 : .5, ease: 'power3.out', onUpdate: () => set(st.v), onComplete: () => { input.value = to; } }); };
    input.addEventListener('input', () => { gsap.killTweensOf(st); set(+input.value); });
    input.addEventListener('change', settle);
    // typing a size: the line follows as soon as the figure is in range, and settles when you press Enter or leave the field
    num.addEventListener('focus', () => { gsap.killTweensOf(st); num.select(); });
    num.addEventListener('input', () => {
      num.value = num.value.replace(/\D/g, '').slice(0, 3); fitNum();
      const v = +num.value;
      if (v >= MIN && v <= MAX) { input.value = v; set(v); }
    });
    const typed = () => {
      const v = Math.max(MIN, Math.min(MAX, +num.value || st.v));
      num.value = Math.round(v); fitNum(); input.value = v; set(v); settle();
    };
    num.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); typed(); num.blur(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); num.value = Math.round(st.v) + (e.key === 'ArrowUp' ? 1 : -1); typed(); }
    });
    num.addEventListener('blur', typed);
    num.addEventListener('change', typed);
    set(st.v);

    if (!reduce) {
      // on arrival the reading runs up the line from the smallest studio and stops on a home
      ScrollTrigger.create({ trigger: $('.fs-track', fs), start: 'top 85%', once: true, onEnter: () => {
        gsap.fromTo(st, { v: MIN }, { v: 157, duration: 2.2, delay: .2, ease: 'power3.inOut', onUpdate: () => { input.value = Math.round(st.v); set(st.v); } });
      } });
      gsap.from(o.plan, { y: 80, autoAlpha: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: o.plan, start: 'top 88%' } });
    }
  }

  /* ---------- 04 · ask: choosing a project on the card turns the whole scene behind it to that project ---------- */
  const cta = $('.cta');
  if (cta) {
    const wins = $$('.cta-bg img', cta);
    const turn = v => wins.forEach(img => img.classList.toggle('on', img.dataset.k === v));
    $$('input[name=project]', cta).forEach(r => r.addEventListener('change', () => turn(r.value)));
    const picked = $('input[name=project]:checked', cta); if (picked) turn(picked.value);
    if (!reduce) {
      gsap.fromTo($('.cta-bg', cta), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: cta, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo($('.cta-card', cta), { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: $('.cta-card', cta), start: 'top 92%' } });
      gsap.fromTo($$('.slip > *', cta), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: .07, ease: 'expo.out', scrollTrigger: { trigger: $('.slip', cta), start: 'top 88%' } });
    }
  }

  ScrollTrigger.refresh();
})();