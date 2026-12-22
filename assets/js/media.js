/* =========================================================
   T DEVELOPMENTS: MEDIA
   01 the screening room: the first screen is the screen. The programme of eight films runs down its left edge;
      the film you point at (or, on a phone, scroll past the middle) wipes across the whole screen.
      Press a title, or the screen itself, to play it over the page.
   02 front pages: one sheet per piece in the house style, each opening its own article page (press-*.html);
      the T's two lines head every sheet and draw in as the sheets rise.
   Runs after site.js, which owns smooth scroll, the curtain, [data-fit] and the film player ([data-video]).
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer:fine)').matches;
  const pad = n => String(n).padStart(2, '0');

  /* ---------- 01 · the screening room ---------- */
  const md = $('.md');
  if (md) {
    const rows = $$('.md-row', md), lis = $$('.md-list li', md), scr = $('.md-screen', md), imgs = $('.md-imgs', scr);
    const cnt = $('.md-cnt', scr), tag = $('.md-tag', scr), tagT = $('.md-tag span', scr);
    const cap = $('.md-cap', scr), pj = $('.md-pj', scr), tt = $('.md-tt', scr);

    // one still per film, stacked on the screen; the chosen one wipes in over the rest
    const pics = rows.map((r, i) => {
      let im = i === 0 ? $('img', imgs) : null;
      if (!im) { im = document.createElement('img'); im.src = r.dataset.img; im.alt = ''; im.decoding = 'async'; gsap.set(im, { clipPath: 'inset(0% 0% 0% 100%)' }); imgs.appendChild(im); }
      return im;
    });
    let cur = -1, z = 1;
    const show = (i, instant) => {
      if (i === cur) return;
      cur = i; const r = rows[i];
      rows.forEach((x, k) => x.classList.toggle('on', k === i));
      scr.dataset.video = r.dataset.video; scr.dataset.cap = r.dataset.cap;
      scr.setAttribute('aria-label', 'Play ' + r.dataset.title);
      cnt.textContent = `Film ${pad(i + 1)} / ${pad(rows.length)}`;
      tagT.textContent = r.dataset.type; tag.classList.toggle('rec', r.dataset.type === 'Real footage');
      pj.textContent = r.dataset.pj; tt.textContent = r.dataset.title;
      const im = pics[i]; im.style.zIndex = ++z;
      if (reduce || instant) { gsap.set(im, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }); return; }
      gsap.fromTo(im, { clipPath: 'inset(0% 0% 0% 100%)', scale: 1.1 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.1, ease: 'expo.out', overwrite: true });
      gsap.fromTo([pj, tt], { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .8, stagger: .06, ease: 'expo.out', overwrite: true });
    };
    show(0, true);

    rows.forEach((r, i) => {
      if (fine) r.addEventListener('mouseenter', () => show(i));
      r.addEventListener('focus', () => show(i));
    });

    // on a phone the screen holds at the top; the film crossing the middle of what is left takes it
    gsap.matchMedia().add('(max-width: 900px)', () => {
      rows.forEach((r, i) => ScrollTrigger.create({ trigger: r, start: 'top 62%', end: 'bottom 62%', onToggle: s => { if (s.isActive) show(i); } }));
    });

    // the opening: the picture settles, the now-showing line and the programme rise into place
    if (!reduce) {
      const over = [$('.md-top', scr), $('.md-now', scr)];
      gsap.set(pics[0], { scale: 1.18, autoAlpha: 0 });
      gsap.set([...over, ...lis], { y: 28, autoAlpha: 0 });
      let done = false;
      const open = () => {
        if (done) return; done = true;
        gsap.to(pics[0], { scale: 1, autoAlpha: 1, duration: 2.2, ease: 'expo.out' });
        gsap.to(lis, { y: 0, autoAlpha: 1, duration: 1.1, stagger: .05, ease: 'expo.out', delay: .35 });
        gsap.to(over, { y: 0, autoAlpha: 1, duration: 1.2, stagger: .1, ease: 'expo.out', delay: .7 });
      };
      document.addEventListener('t:intro', open, { once: true });
      setTimeout(open, 12000); // never leave the screen dark
    }
  }

  /* ---------- 02 · front pages ---------- */
  const fp = $$('.fp-pg');
  if (fp.length && !reduce) {
    gsap.set(fp, { transition: 'none' }); // the hover transition would fight the tween
    gsap.from(fp, { y: 70, autoAlpha: 0, duration: 1.4, stagger: .14, ease: 'expo.out', clearProps: 'transform,opacity,visibility,transition',
      scrollTrigger: { trigger: '.fp-table', start: 'top 82%' } });
    gsap.fromTo($$('.fp-rule'), { '--ln': 0 }, { '--ln': 1, duration: 1.6, stagger: .14, delay: .35, ease: 'expo.inOut',
      scrollTrigger: { trigger: '.fp-table', start: 'top 82%' } });
  }

  ScrollTrigger.refresh();
})();
