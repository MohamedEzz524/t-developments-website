/* =========================================================
   T DEVELOPMENTS: PRESS ARTICLE (press-*.html)
   The clipping: two thin lines across the top fill as you read (the second a beat behind, the T's two lines);
   the picture opens out of the paper and drifts; the numbers count up as they arrive.
   site.js already handles the intro, the masthead fit ([data-fit]) and the quote lighting up ([data-light]).
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ar = $('.ar');
  if (!ar) return;

  // reading progress, measured over the piece itself
  const body = $('.ar-body') || ar;
  $$('.ar-prog b').forEach((b, i) => gsap.to(b, { scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: body, start: 'top 70%', end: 'bottom bottom', scrub: i ? 1.4 : true } }));

  if (!reduce) {
    // the picture opens out of the page, then drifts behind its frame
    const fig = $('.ar-fig-in'), img = fig && $('img', fig);
    if (fig) {
      gsap.fromTo(fig, { clipPath: 'inset(10% 7% 0% 7% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 6px)', ease: 'none',
        scrollTrigger: { trigger: fig, start: 'top 92%', end: 'top 30%', scrub: .6 } });
      gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
    }

    // the numbers beside the piece: each row rises, its figure counts up
    const rows = $$('.ar-facts dl > div');
    if (rows.length) gsap.from(rows, { y: 26, autoAlpha: 0, duration: 1.1, stagger: .08, ease: 'expo.out', clearProps: 'transform,opacity,visibility',
      scrollTrigger: { trigger: '.ar-facts', start: 'top 85%' } });
    $$('[data-count]').forEach(el => {
      const end = +el.dataset.count, o = { v: 0 };
      el.textContent = '0';
      gsap.to(o, { v: end, duration: 1.6, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v); },
        scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

    // the other pieces at the foot of the page
    const cards = $$('.ar-card');
    if (cards.length) gsap.from(cards, { y: 50, autoAlpha: 0, duration: 1.3, stagger: .12, ease: 'expo.out', clearProps: 'transform,opacity,visibility',
      scrollTrigger: { trigger: '.ar-more-g', start: 'top 85%' } });
  }

  ScrollTrigger.refresh();
})();
