/* =========================================================
   T DEVELOPMENTS: INNER PAGES
   The behaviour of the home page for every inner page (smooth scroll, the menu, the cursor, the curtain,
   words that rise, the footer's light), and the parts each page uses: the plan desk, the master plan key,
   the rings and the route, the sideways gallery, the held chapters, the spec sheet, the films.
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const fine = window.matchMedia('(pointer:fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = () => window.innerWidth > 900;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  // every page adds its own pinned chapters after these shared effects; measured in creation order, the effects below a pin
  // would fire a whole hold early (the jumps). So, once every script has run, they are put in page order and measured again.
  const settle = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', settle); else setTimeout(settle, 0);
  // pictures are fetched and decoded a screen ahead, so none is decoded in the middle of a scroll (the hitches).
  // Only ahead in the scroll direction (not sideways: a gallery strip would load whole), and three at a time (G4)
  if ('IntersectionObserver' in window) {
    const queue = [], live = new Set();
    const pump = () => {
      while (live.size < 3 && queue.length) {
        const i = queue.shift(); if (i.complete && i.naturalWidth) continue;
        live.add(i); i.loading = 'eager';
        const done = () => { live.delete(i); pump(); };
        (i.decode ? i.decode() : Promise.resolve()).then(done, done);
      }
    };
    const warm = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      warm.unobserve(e.target); queue.push(e.target); pump();
    }), { rootMargin: '100% 0px' });
    const watch = () => $$('img[loading="lazy"]').forEach(i => warm.observe(i));
    // sideways strips (the reels) hold their prints as data-src: all of a strip loads once the strip is a screen away
    const strips = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; strips.unobserve(e.target);
      $$('img[data-src]', e.target).forEach(i => { if (i.dataset.srcset) i.srcset = i.dataset.srcset; i.loading = 'eager'; i.src = i.dataset.src; i.removeAttribute('data-src'); });
    }), { rootMargin: '100% 0px' });
    const watchStrips = () => $$('[data-lb]').filter(el => $('img[data-src]', el)).forEach(el => strips.observe(el));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { watch(); watchStrips(); }); else { watch(); watchStrips(); }
  }

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .95 });
    lenis.on('scroll', ScrollTrigger.update);
    window.tLenis = lenis; // a page's own motion (projects.js) can bring the scroll to rest through it
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = target => {
    const el = typeof target === 'string' ? $(target) : target; if (!el) return;
    const y = el === document.body ? 0 : el.getBoundingClientRect().top + window.scrollY;
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : window.scrollTo({ top: y, behavior: 'smooth' });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const h = a.getAttribute('href');
    e.preventDefault(); if (root.classList.contains('menu-open')) setMenu(false);
    scrollTo(h === '#top' || h === '#' ? document.body : h);
  }));
  const hold = on => lenis && (on ? lenis.stop() : lenis.start());

  /* ---------- menu ---------- */
  const menu = $('.menu'), burger = $('.burger');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    menu.setAttribute('aria-hidden', String(!open)); menu.inert = !open;
    burger.setAttribute('aria-expanded', String(open));
    hold(open);
  }
  if (menu) {
    menu.inert = true;
    burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) setMenu(false); });
  }

  /* ---------- the curtain: it lifts as a page arrives, and falls before the next one ---------- */
  const curtain = $('.curtain');
  const lift = () => {
    root.classList.remove('is-loading');
    if (!curtain) { intro(); return; }
    gsap.fromTo(curtain, { yPercent: 0 }, { yPercent: -100, duration: reduce ? 0 : 1.1, ease: 'expo.inOut', delay: .15, onStart: intro });
  };
  $$('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (!h || h.startsWith('#') || /^(tel|mailto|https?):/.test(h) || a.target === '_blank') return;
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || !curtain) return;
      e.preventDefault(); if (root.classList.contains('menu-open')) setMenu(false);
      gsap.fromTo(curtain, { yPercent: 100 }, { yPercent: 0, duration: reduce ? 0 : .8, ease: 'expo.inOut', onComplete: () => { window.location.href = h; } });
    });
  });
  window.addEventListener('pageshow', e => { if (e.persisted && curtain) gsap.set(curtain, { yPercent: -100 }); });

  /* ---------- text splitting ---------- */
  function splitWords(el) {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.className = 'wi'; i.textContent = p;
          w.appendChild(i); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('w')) walk(n);
    });
    walk(el); return $$('.wi', el);
  }
  function splitChars(el) {
    const txt = el.textContent; el.textContent = '';
    return [...txt].map(c => { const s = document.createElement('span'); s.className = 'ch'; s.innerHTML = c === ' ' ? '&nbsp;' : c; el.appendChild(s); return s; });
  }

  /* ---------- the opening: the name rises, then what comes with it ---------- */
  const heroWords = $('.ph-title') ? splitWords($('.ph-title')) : [];
  const introBits = $$('[data-intro]');
  if (heroWords.length) gsap.set(heroWords, { yPercent: 140 });
  if (introBits.length) gsap.set(introBits, { autoAlpha: 0 });
  function intro() {
    document.dispatchEvent(new Event('t:intro')); // a page's own opening (about.js) starts with the shared one
    const tl = gsap.timeline({ delay: .35 });
    if (heroWords.length) tl.to(heroWords, { yPercent: 0, duration: 1.4, stagger: .07, ease: 'expo.out' }, 0);
    if (introBits.length) tl.fromTo(introBits, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: .12, ease: 'expo.out' }, .3);
  }
  if ($('.ph')) {
    gsap.fromTo('.ph-bg', { yPercent: 0 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.ph', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.fromTo('.ph-bg img', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out', delay: .3 });
  }

  /* ---------- mastheads: a name set to fill its line exactly, whatever its length ---------- */
  const fits = $$('[data-fit]');
  if (fits.length) {
    const fit = () => fits.forEach(el => {
      el.style.fontSize = '100px';
      const r = document.createRange(); r.selectNodeContents(el);
      const w = r.getBoundingClientRect().width, room = el.clientWidth;
      if (w && room) el.style.fontSize = (100 * room / w * .985).toFixed(2) + 'px';
    });
    fit();
    if (document.fonts) document.fonts.ready.then(() => { fit(); ScrollTrigger.refresh(); });
    let ft; window.addEventListener('resize', () => { clearTimeout(ft); ft = setTimeout(fit, 120); });
  }

  /* ---------- reveals ---------- */
  $$('[data-split]').forEach(el => gsap.fromTo(splitWords(el), { yPercent: 140 }, { yPercent: 0, duration: 1.2, stagger: .05, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
  $$('[data-rise]').forEach(el => gsap.fromTo(el, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
  $$('[data-stagger]').forEach(el => gsap.fromTo(el.children, { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
  $$('[data-light]').forEach(el => gsap.fromTo(splitWords(el), { opacity: .14 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: .3 } }));
  // photographs settle into their frames
  $$('.intro-fig img, .tri img').forEach(img => gsap.fromTo(img, { scale: 1.1 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom 40%', scrub: true } }));
  $$('.cta-card').forEach(c => gsap.fromTo(c, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 92%' } }));
  // the title block: its rule draws, its cells follow
  $$('.tb').forEach(tb => gsap.fromTo(tb.children, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: tb, start: 'top 88%' } }));

  /* ---------- the picture viewer: any [data-full] opens; its group is the nearest [data-lb] ---------- */
  const lb = $('.lb');
  let lbAt = 0, lbItems = [], lbFrom = null;
  const lbImg = lb && $('.lb-stage img');
  const lbShow = i => {
    lbAt = (i + lbItems.length) % lbItems.length; const it = lbItems[lbAt];
    gsap.fromTo(lbImg, { autoAlpha: 0, scale: .98 }, { autoAlpha: 1, scale: 1, duration: .6, ease: 'expo.out' });
    lbImg.src = it.dataset.full;
    const cap = it.dataset.cap || ($('img', it) || {}).alt || '';
    lbImg.alt = cap; $('.lb-cap').textContent = cap;
    $('.lb-n').textContent = `${String(lbAt + 1).padStart(2, '0')} / ${String(lbItems.length).padStart(2, '0')}`;
  };
  const lbOpen = el => {
    const group = el.closest('[data-lb]') || el;
    lbItems = $$('[data-full]', group).filter(x => x.offsetParent !== null || x === el);
    if (!lbItems.includes(el)) lbItems = [el];
    lb.classList.toggle('single', lbItems.length < 2);
    lbFrom = el; lbShow(lbItems.indexOf(el));
    lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); hold(true); $('.lb-x').focus();
  };
  const lbClose = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); hold(false); lbFrom && lbFrom.focus && lbFrom.focus({ preventScroll: true }); };
  if (lb) {
    document.addEventListener('click', e => { const el = e.target.closest('[data-full]'); if (el) { e.preventDefault(); lbOpen(el); } });
    $('.lb-x').addEventListener('click', lbClose);
    $('.lb .prev').addEventListener('click', () => lbShow(lbAt - 1));
    $('.lb .next-i').addEventListener('click', () => lbShow(lbAt + 1));
    window.addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') lbClose(); if (e.key === 'ArrowRight') lbShow(lbAt + 1); if (e.key === 'ArrowLeft') lbShow(lbAt - 1);
    });
  }

  /* ---------- films: played from the company's Drive, over the page ---------- */
  const film = $('.film');
  if (film) {
    const frame = $('iframe', film);
    const closeFilm = () => { film.classList.remove('open'); film.setAttribute('aria-hidden', 'true'); frame.src = 'about:blank'; hold(false); };
    // on a phone a film opens in Drive's own player, full screen and sure to play, instead of in a frame over the page
    const phoneFilm = matchMedia('(max-width: 900px)');
    $$('[data-video]').forEach(b => b.addEventListener('click', e => {
      e.preventDefault();
      if (phoneFilm.matches) { window.open(`https://drive.google.com/file/d/${b.dataset.video}/view`, '_blank', 'noopener'); return; }
      frame.src = `https://drive.google.com/file/d/${b.dataset.video}/preview`;
      $('.film-cap', film).textContent = b.dataset.cap || '';
      film.classList.add('open'); film.setAttribute('aria-hidden', 'false'); hold(true); $('.film-x').focus();
    }));
    $('.film-x').addEventListener('click', closeFilm);
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && film.classList.contains('open')) closeFilm(); });
  }

  /* ---------- the plan desk: choosing a home swaps the drawing beside it ---------- */
  $$('.desk').forEach(desk => {
    const units = $$('.unit', desk), pic = $('.desk-pic', desk), img = $('img', pic), code = $('.desk-code', desk), info = $('.desk-info', desk);
    const pick = u => {
      units.forEach(x => x.classList.toggle('on', x === u));
      if (img.getAttribute('src') === u.dataset.plan) return;
      img.classList.add('out');
      const next = new Image(); next.src = u.dataset.plan;
      const swap = () => { img.src = u.dataset.plan; img.alt = `Floor plan, unit ${u.dataset.code}`; img.classList.remove('out'); };
      next.decode ? next.decode().then(swap, swap) : (next.onload = swap);
      pic.dataset.full = u.dataset.plan; pic.dataset.cap = `Unit ${u.dataset.code} · ${u.dataset.info}`;
      code.textContent = u.dataset.code; info.textContent = u.dataset.info;
    };
    units.forEach(u => u.addEventListener('click', () => pick(u)));
  });

  /* ---------- keys that light their drawing: hover a line, its marks light, and the other way round ---------- */
  $$('[data-link]').forEach(scope => {
    const all = $$('[data-k]', scope);
    const set = k => all.forEach(x => x.classList.toggle('hi', !!k && x.dataset.k === k));
    all.forEach(el => {
      el.addEventListener('mouseenter', () => set(el.dataset.k));
      el.addEventListener('mouseleave', () => set(null));
      el.addEventListener('focus', () => set(el.dataset.k));
      el.addEventListener('blur', () => set(null));
    });
  });

  /* ---------- the rings: they draw outward, then the places arrive ---------- */
  $$('.rings').forEach(r => {
    const rings = $$('.r', r), dots = $$('.dot', r);
    rings.forEach(c => { const L = 2 * Math.PI * c.r.baseVal.value; c.style.strokeDasharray = L; c.style.strokeDashoffset = L; });
    gsap.timeline({ scrollTrigger: { trigger: r, start: 'top 75%', once: true } })
      .to(rings, { strokeDashoffset: 0, duration: 1.6, stagger: .25, ease: 'power2.inOut' }, 0)
      .fromTo(dots, { autoAlpha: 0, scale: 0, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: .8, stagger: .1, ease: 'back.out(2)' }, .6);
  });

  /* ---------- the route: the line runs out, the stops arrive in order ---------- */
  $$('.route').forEach(r => {
    const line = $('.route-line', r), stops = $$('.stop', r);
    gsap.timeline({ scrollTrigger: { trigger: r, start: 'top 80%', once: true } })
      .fromTo(line, { '--p': 0 }, { '--p': 1, duration: 2, ease: 'power2.inOut' }, 0)
      .fromTo(stops, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .9, stagger: .15, ease: 'expo.out' }, .2);
  });

  /* ---------- the sideways gallery: held in place while its track slides past ---------- */
  $$('.hs').forEach(hs => {
    const track = $('.hs-track', hs);
    ScrollTrigger.matchMedia({ '(min-width: 901px)': () => {
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      // a hairline along the foot shows how far through the gallery you are, so the long hold never feels endless
      const bar = document.createElement('i'); bar.className = 'hs-bar'; bar.setAttribute('aria-hidden', 'true'); hs.appendChild(bar);
      gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: hs, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .3, invalidateOnRefresh: true,
        onUpdate: st => { bar.style.transform = `scaleX(${st.progress.toFixed(4)})`; } } });
      return () => bar.remove();
    } });
  });

  /* ---------- held chapters: the picture stays, each passage brings its own ---------- */
  $$('.stk').forEach(stk => {
    const imgs = $$('.stk-media img', stk), bars = $$('.stk-n i', stk);
    $$('.stk-step', stk).forEach((step, i) => ScrollTrigger.create({ trigger: step, start: 'top 55%', end: 'bottom 55%',
      onToggle: s => { if (!s.isActive) return; imgs.forEach((im, k) => im.classList.toggle('on', k === i)); bars.forEach((b, k) => b.classList.toggle('on', k === i)); } }));
  });

  /* ---------- tabs: one panel at a time; any [data-tab] in the same scope can switch it ---------- */
  $$('[data-tabs]').forEach(scope => {
    const btns = $$('[data-tab]', scope), panels = $$('.panel', scope);
    const go = id => {
      btns.forEach(b => { const on = b.dataset.tab === id; b.classList.toggle('on', on); if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', String(on)); });
      panels.forEach(p => p.classList.toggle('on', p.id === id));
      ScrollTrigger.refresh();
    };
    btns.forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
  });

  /* ---------- the spec sheet: filter by building or by kind, the drawing follows the cursor ---------- */
  $$('.spec-box').forEach(box => {
    const rows = $$('tbody tr', box), btns = $$('.chips button', box), count = $('.spec-n', box), peek = $('.peek'), pimg = peek && $('img', peek);
    btns.forEach(b => {
      const f = b.dataset.f, n = f === 'all' ? rows.length : rows.filter(r => r.dataset.f.split(' ').includes(f)).length;
      b.insertAdjacentHTML('beforeend', `<sup>${String(n).padStart(2, '0')}</sup>`);
      b.addEventListener('click', () => {
        btns.forEach(x => x.classList.toggle('on', x === b));
        const show = rows.filter(r => f === 'all' || r.dataset.f.split(' ').includes(f));
        rows.forEach(r => r.classList.toggle('hide', !show.includes(r)));
        if (count) count.textContent = `${String(show.length).padStart(2, '0')} of ${String(rows.length).padStart(2, '0')} homes`;
        gsap.fromTo(show, { autoAlpha: 0 }, { autoAlpha: 1, duration: .6, stagger: .03, ease: 'power1.out' });
        ScrollTrigger.refresh();
      });
    });
    if (peek && fine) {
      const xP = gsap.quickTo(peek, 'x', { duration: .5, ease: 'power3' }), yP = gsap.quickTo(peek, 'y', { duration: .5, ease: 'power3' });
      rows.forEach(r => {
        r.addEventListener('mouseenter', () => { pimg.src = r.dataset.full; peek.classList.add('on'); });
        r.addEventListener('mouseleave', () => peek.classList.remove('on'));
      });
      box.addEventListener('pointermove', e => { const w = peek.offsetWidth, h = peek.offsetHeight; xP(Math.min(e.clientX + 28, window.innerWidth - w - 16)); yP(Math.min(Math.max(16, e.clientY - h / 2), window.innerHeight - h - 16)); });
    }
  });

  /* ---------- the index of projects: the photograph follows the cursor down the names ---------- */
  $$('.idx').forEach(idx => {
    const peek = $('.idx-peek'); if (!peek || !fine) return;
    const imgs = $$('img', peek);
    const xP = gsap.quickTo(peek, 'x', { duration: .7, ease: 'power3' }), yP = gsap.quickTo(peek, 'y', { duration: .7, ease: 'power3' });
    $$('a', idx).forEach((a, i) => {
      a.addEventListener('mouseenter', () => { imgs.forEach((im, k) => im.classList.toggle('on', k === i)); peek.classList.add('on'); });
      a.addEventListener('mouseleave', () => peek.classList.remove('on'));
    });
    idx.addEventListener('pointermove', e => { xP(e.clientX - peek.offsetWidth * .5); yP(e.clientY - peek.offsetHeight * .5); });
  });

  /* ---------- request forms: the same rules as the home page ---------- */
  const want = new URLSearchParams(location.search).get('project');
  $$('.slip').forEach(form => {
    const card = form.closest('.cta-card'), nm = $('[name=fullname]', form), ph = $('[name=phone]', form), em = $('[name=email]', form);
    if (want) { const r = $$('input[name=project]', form).find(x => x.value === want); if (r) r.checked = true; }
    [nm, ph, em].filter(Boolean).forEach(inp => inp.addEventListener('input', () => inp.closest('.row').classList.remove('err')));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = nm.value.trim(), phone = ph.value.replace(/\D/g, ''), b1 = name.length < 2, b2 = phone.length < 8,
        b3 = !!(em && em.value.trim() && !/^\S+@\S+\.\S+$/.test(em.value.trim()));
      nm.closest('.row').classList.toggle('err', b1); ph.closest('.row').classList.toggle('err', b2); if (em) em.closest('.row').classList.toggle('err', b3);
      if (b1 || b2 || b3) { (b1 ? nm : b2 ? ph : em).focus(); return; }
      const time = (form.querySelector('input[name=time]:checked') || {}).value;
      const btn = $('.send', form), note = $('.send-note', form); btn.disabled = true;
      tLead.send(form, 'Call request: ' + ((form.querySelector('input[name=project]:checked, input[name=project][type=hidden]') || {}).value || 'the website')).then(() => {
      $('.ok-n', card).textContent = name.split(' ')[0];
      $('.ok-p', card).textContent = time ? `A T advisor will call you in the ${time}.` : 'A T advisor will call you shortly.';
      gsap.to(form, { autoAlpha: 0, y: -20, duration: .5, ease: 'power2.in', onComplete: () => {
        card.classList.add('sent'); form.style.display = 'none';
        gsap.fromTo($$('.ok > *', card), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1, stagger: .1, ease: 'expo.out' });
      } });
      }).catch(err => { btn.disabled = false; tLead.fail(note, err); });
    });
  });

  /* ---------- footer: the running line, the newsletter, the light on the name ---------- */
  (() => {
    const mq = $('.mq-in'); if (!mq) return;
    const base = [...mq.children].slice(0, 5).map(s => s.cloneNode(true));
    const fill = () => {
      mq.innerHTML = '';
      do base.forEach(s => mq.appendChild(s.cloneNode(true))); while (mq.getBoundingClientRect().width < window.innerWidth + 200);
      [...mq.children].forEach(s => mq.appendChild(s.cloneNode(true)));
      mq.style.animationDuration = (mq.getBoundingClientRect().width / 2 / 40).toFixed(1) + 's';
    };
    fill();
    let w = window.innerWidth; window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - w) > 40) { w = window.innerWidth; fill(); } });
  })();
  (() => {
    const f = $('.news'); if (!f) return; const inp = $('input', f);
    inp.addEventListener('input', () => f.classList.remove('err'));
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!/^\S+@\S+\.\S+$/.test(inp.value.trim())) { f.classList.add('err'); inp.focus(); return; }
      tLead.send(f, 'Newsletter sign-up').then(() => gsap.to(f, { autoAlpha: 0, y: -10, duration: .4, ease: 'power2.in', onComplete: () => gsap.fromTo('.news-ok', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'expo.out' }) }))
        .catch(err => { f.classList.add('err'); inp.value = ''; inp.placeholder = err.message === 'off' ? 'Sign-up opens soon. Call 16702' : 'Not sent. Please try again'; });
    });
  })();
  const measure = (text, font, ls) => { const m = document.createElement('span'); m.style.cssText = `position:absolute;left:-9999px;top:0;white-space:nowrap;font:${font};letter-spacing:${ls}`; m.textContent = text; document.body.appendChild(m); const w = m.getBoundingClientRect().width; m.remove(); return w; };
  const mark = $('.fmark'), chars = mark ? splitChars($('.fm-base')) : [];
  function layoutFoot() {
    if (!mark) return;
    mark.style.fontSize = '100px';
    const w = chars.length ? chars[chars.length - 1].getBoundingClientRect().right - chars[0].getBoundingClientRect().left : measure('FOLLOW THE T.', '700 100px Satoshi,system-ui,sans-serif', '-.055em');
    mark.style.fontSize = (100 * mark.clientWidth / w * .985) + 'px';
    document.body.classList.toggle('foot-reveal', window.innerWidth > 900 && $('.footer').offsetHeight < window.innerHeight - 40);
  }
  if (mark) {
    const foot = $('.footer');
    gsap.set(chars, { yPercent: 100 });
    gsap.fromTo('.footer > .wrap, .marquee', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: 'main', start: 'bottom bottom', end: () => 'bottom ' + Math.max(0, window.innerHeight - foot.offsetHeight) + 'px', scrub: true, invalidateOnRefresh: true } });
    const beam = { x: .12, y: .55 }, auto = { x: .12, y: .55 }, hand = { x: .5, y: .5, on: false }, lifts = chars.map(() => 0);
    gsap.to(auto, { x: .88, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    let live = false, risen = false;
    const paint = () => {
      const t = hand.on ? hand : auto;
      beam.x += (t.x - beam.x) * .08; beam.y += (t.y - beam.y) * .08;
      const mr = mark.getBoundingClientRect(), bx = mr.left + beam.x * mr.width, by = mr.top + beam.y * mr.height, R = Math.max(150, mr.width * .17);
      chars.forEach((c, k) => {
        const r = c.getBoundingClientRect();
        c.style.backgroundImage = `radial-gradient(circle ${R | 0}px at ${(bx - r.left) | 0}px ${(by - r.top) | 0}px, #F4F5F7 0, rgba(214,219,226,.8) 22%, rgba(120,126,136,.32) 48%, rgba(35,38,44,0) 72%)`;
        if (!risen) return;
        const dx = (r.left + r.width / 2 - bx) / R, target = hand.on ? -10 * Math.exp(-dx * dx * 2.2) : 0;
        lifts[k] += (target - lifts[k]) * .12;
        gsap.set(c, { yPercent: lifts[k] });
      });
    };
    gsap.timeline({ scrollTrigger: { trigger: 'main', start: 'bottom 55%' } })
      .to(chars, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: .035, onComplete: () => { risen = true; } });
    ScrollTrigger.create({ trigger: 'main', start: 'bottom bottom', onEnter: () => { if (!live) { live = true; gsap.ticker.add(paint); } }, onLeaveBack: () => { live = false; gsap.ticker.remove(paint); } });
    if (fine) {
      mark.addEventListener('pointerenter', () => { hand.on = true; });
      mark.addEventListener('pointerleave', () => { hand.on = false; });
      mark.addEventListener('pointermove', e => { const r = mark.getBoundingClientRect(); hand.x = (e.clientX - r.left) / r.width; hand.y = (e.clientY - r.top) / r.height; });
    }
  }

  /* ---------- cursor ---------- */
  if (fine) {
    const cur = $('.cur'), ring = $('.cur-ring');
    root.classList.add('has-cur', 'cur-out');
    document.addEventListener('mouseleave', () => root.classList.add('cur-out'));
    document.addEventListener('mouseenter', () => root.classList.remove('cur-out'));
    window.addEventListener('pointermove', () => root.classList.remove('cur-out'), { passive: true });
    const xC = gsap.quickTo(cur, 'x', { duration: .12 }), yC = gsap.quickTo(cur, 'y', { duration: .12 });
    const xR = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), yR = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
    window.addEventListener('pointermove', e => { xC(e.clientX); yC(e.clientY); xR(e.clientX); yR(e.clientY); });
    document.addEventListener('mouseover', e => ring.classList.toggle('big', !!e.target.closest('a, button, label, input, textarea, tr[data-full], [data-k]')));
  }

  /* ---------- the nav: this page's pill is lit; the hairline shows how far you've read ---------- */
  const ind = $('.nav-ind'), onA = $('.nav a.on');
  const placeInd = () => { if (onA && ind) gsap.set(ind, { x: onA.offsetLeft, width: onA.offsetWidth, opacity: 1 }); };
  placeInd();
  const navProg = $('.nav-prog i'), dock = $('.dock'), wa = $('.wa'), hero = $('.ph, .pv-hero, .pt, .ab-open, .cx, .md'), contact = $('#contact');
  // the WhatsApp button also steps aside while a form's send button passes under it (P2)
  const sends = $$('.send');
  const underWa = () => { if (!wa || !sends.length) return false; const l = wa.offsetLeft - 8, t = wa.offsetTop - 8, r = l + wa.offsetWidth + 16, b = t + wa.offsetHeight + 16;
    return sends.some(el => { const q = el.getBoundingClientRect(); return q.right > l && q.left < r && q.bottom > t && q.top < b; }); };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => {
    if (navProg) navProg.style.transform = `scaleX(${self.progress.toFixed(4)})`;
    // WhatsApp and the phone dock arrive once the opening has passed (a held opening counts its whole hold), and step aside for the enquiry
    const heroH = hero && (hero.parentElement.classList.contains('pin-spacer') ? hero.parentElement : hero).offsetHeight;
    const past = !hero || self.scroll() > heroH * .7;
    const clear = !contact || contact.getBoundingClientRect().top > window.innerHeight * .7 || contact.getBoundingClientRect().bottom < 0;
    if (wa) wa.classList.toggle('on', past && !underWa());
    if (dock) dock.classList.toggle('on', past && clear);
  } });

  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layoutFoot(); placeInd(); settle(); }, 150); });
  layoutFoot();
  // the curtain lifts when the page has loaded, or after a moment and a half at most: a slow picture never holds the page closed
  let lifted = false;
  const liftOnce = () => { if (!lifted) { lifted = true; lift(); } };
  if (document.readyState === 'complete') liftOnce(); else { window.addEventListener('load', liftOnce); setTimeout(liftOnce, 1500); }
  window.addEventListener('load', () => { layoutFoot(); placeInd(); settle(); });
  /* D5: the header steps aside on the way down and comes back on the way up; never with the menu open or near the top */
  (() => {
    const root = document.documentElement; let lastY = window.scrollY, acc = 0;
    const show = () => { root.classList.remove('hdr-up'); acc = 0; };
    window.addEventListener('scroll', () => {
      const y = window.scrollY, d = y - lastY; lastY = y;
      if (root.classList.contains('menu-open') || y < 120) return show();
      acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
      if (acc > 24) root.classList.add('hdr-up'); else if (acc < -24) root.classList.remove('hdr-up');
    }, { passive: true });
    document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('.hdr, .nav')) show(); });
  })();
  if (document.fonts) document.fonts.ready.then(() => { layoutFoot(); placeInd(); settle(); });
})();
