/* =========================================================
   MONTRO RESIDENCE: the swan cover and the place behind it
   01 the cover: the brochure's swan cover is lifted off the page with the scroll, in one piece;
      the MR mark rises away ahead of it and Montro itself is beneath, the 360° tour, ready to be taken in hand
   02 the tour: "Start the tour" hands it the mouse (the page's own chrome steps away, the scroll rests);
      "Back to the page" or Esc hands it back. On a phone the tour opens on its own full screen.
   05 the homes: each layout's "Find it in the tour" opens the tour on that home's floor, the home chosen
   The header turns crimson over the cream pages, as the brochure prints on them.
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  if (!$('.mr-open')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = () => innerWidth <= 760 || matchMedia('(pointer: coarse)').matches && innerWidth <= 1024;
  const hdr = () => parseFloat(getComputedStyle(root).getPropertyValue('--hdr')) || 88;
  // the scroll scrubs the veil and the text card, so their CSS fades are held off and used only as the tour opens or closes
  let fadeT;
  const tourFade = on => { clearTimeout(fadeT); const els = $$('.mr-veil, .mr-tcard');
    if (on) { els.forEach(e => { e.style.transition = ''; }); fadeT = setTimeout(() => tourFade(false), 900); } else els.forEach(e => { e.style.transition = 'none'; }); };
  tourFade(false);

  /* ---------- the header takes the brochure's crimson over its cream pages ---------- */
  const inks = $$('[data-ink]');
  const ink = () => {
    const y = hdr() / 2;
    root.classList.toggle('mr-ink', inks.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom >= y; }));
  };
  addEventListener('scroll', ink, { passive: true }); ink();

  /* ---------- the tour: loaded once the page itself has arrived, so the cover is never kept waiting ---------- */
  const open = $('.mr-open'), tour = $('.mr-tour'), frame = $('.mr-frame');
  const tourWin = () => { try { return frame.contentWindow; } catch (e) { return null; } };
  const say = msg => { const w = tourWin(); if (w) w.postMessage({ montro: msg }, location.origin === 'null' ? '*' : location.origin); };
  let loaded = false;
  const load = () => {
    if (loaded) return; loaded = true;
    frame.addEventListener('load', () => { frame.classList.add('is-in'); say(live ? 'live' : 'idle'); }, { once: true });
    frame.src = frame.dataset.src;
  };
  // M2: the poster (the aerial still) stands in until the visitor first moves; the tour's 700 KB waits for that
  const wake = () => { ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'].forEach(t => removeEventListener(t, wake)); load(); };
  ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'].forEach(t => addEventListener(t, wake, { passive: true }));
  if (location.hash === '#tour') wake();

  /* ---------- 01 · the doors ---------- */
  let st = null;
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const l = $('.mr-l'), r = $('.mr-r'), cover = $('.mr-cover'), logo = $('.mr-logo'), card = $('.mr-tcard'), veil = $('.mr-veil');
    gsap.set(card, { autoAlpha: 0, y: 40 });
    if (reduce) {
      st = ScrollTrigger.create({ trigger: open, start: 'top top', end: '+=60%', pin: true,
        onUpdate: s => { const k = s.progress; gsap.set([$('.mr-doors'), cover], { autoAlpha: 1 - Math.min(1, k * 2) }); gsap.set(card, { autoAlpha: Math.max(0, k * 2 - 1), y: 0 }); } });
    } else {
      // the cover is lifted away like a sheet: the swan rises off the page in one piece, the mark goes up ahead of it,
      // and the tour beneath, a little behind and below, settles into place as it is uncovered
      const doors = $('.mr-doors'), tl = gsap.timeline({ defaults: { ease: 'none' } });
      tl.to(logo, { yPercent: -60, autoAlpha: 0, duration: .5, ease: 'power1.in' }, 0)
        .to($$('.mr-cap, .mr-tag, .mr-foot', cover), { autoAlpha: 0, y: -24, duration: .3 }, 0)
        .to([doors, cover], { yPercent: -100, duration: 1, ease: 'power2.inOut' }, .12)
        .fromTo(tour, { scale: 1.08, yPercent: 8 }, { scale: 1, yPercent: 0, duration: 1.05, ease: 'power2.inOut' }, .12)
        .fromTo(veil, { autoAlpha: .2 }, { autoAlpha: 1, duration: .4 }, .75)
        .to(card, { autoAlpha: 1, y: 0, duration: .35, ease: 'power2.out' }, .9);
      st = ScrollTrigger.create({ trigger: open, start: 'top top', end: () => '+=' + Math.round(innerHeight * 1.15), pin: true, scrub: .3, animation: tl,
        onUpdate: s => { if (s.progress > .02) load(); } });
    }
  }

  /* ---------- 02 · the tour in your hands ---------- */
  let live = false;
  const lenis = () => window.tLenis;
  // full screen: the house's curtain comes down, the tour arrives under it and lifts it (montro-tour/js/app.js)
  const fullTour = hash => {
    const url = 'montro-tour/index.html' + (hash || '#/plan'), c = document.querySelector('.curtain');
    if (!c || !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) { location.href = url; return; }
    gsap.fromTo(c, { yPercent: 100 }, { yPercent: 0, duration: .8, ease: 'expo.inOut', onComplete: () => { location.href = url; } });
  };
  function goLive(hash) {
    if (phone()) return fullTour(hash);
    load();
    if (hash) { const w = tourWin(); if (w && w.location) w.location.hash = hash; else frame.dataset.src = 'montro-tour/index.html' + hash; }
    const y = st ? st.end : open.getBoundingClientRect().top + scrollY;
    const arrive = () => {
      live = true; tourFade(true); tour.classList.add('is-live'); root.classList.add('mr-live');
      if (lenis()) lenis().stop();
      frame.setAttribute('tabindex', '0'); frame.focus({ preventScroll: true }); say('live');
    };
    if (Math.abs(scrollY - y) < 4) return arrive();
    if (lenis()) lenis().scrollTo(y, { duration: 1.2, onComplete: arrive, force: true });
    else { scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); setTimeout(arrive, reduce ? 0 : 900); }
  }
  function leave() {
    if (!live) return;
    live = false; tourFade(true); tour.classList.remove('is-live'); root.classList.remove('mr-live');
    if (lenis()) lenis().start();
    frame.setAttribute('tabindex', '-1'); say('idle');
    $('[data-tour-start]').focus({ preventScroll: true });
  }
  $('[data-tour-start]').addEventListener('click', () => goLive());
  $('[data-tour-leave]').addEventListener('click', leave);
  addEventListener('keydown', e => { if (e.key === 'Escape' && live) leave(); });
  // the tour tells us when its own Esc had nothing left to close
  addEventListener('message', e => { if (e.source === tourWin() && e.data && e.data.montro === 'leave') leave(); });
  // scrolling the page away (a keyboard, a scrollbar) hands it back too
  addEventListener('scroll', () => { if (live && st && Math.abs(scrollY - st.end) > innerHeight * .25) leave(); }, { passive: true });

  /* ---------- 05 · each home, found again in the tour ---------- */
  const find = $('.mr-find'), findC = $('.mr-find-c');
  const hashFor = code => '#/plan/floor/' + code.slice(0, 2) + '/' + code.charAt(3) + '/' + code;
  $$('.mr-homes .unit').forEach(u => u.addEventListener('click', () => {
    const c = u.dataset.code, h = hashFor(c);
    findC.textContent = c; find.dataset.tourTo = h; find.href = 'montro-tour/index.html' + h;
  }));
  // caught before the house's page curtain (bound to each link at load, with the link's first address)
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-tour-to]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    if (phone()) fullTour(a.dataset.tourTo); else goLive(a.dataset.tourTo);
  }, true);
})();
