/* =========================================================
   ELITE WEST: the key and the frame
   01 the cover: the key turns on its shaft; the gold frame's window opens until the compound fills the screen,
      the frame flying past the eye as it goes
   02 the compound: a bud of five petals opens with the scroll, one petal at a time, and each brings out a number;
      the views inside the petals stay upright as the petals swing
   03 location: the dial's hand sweeps fifteen minutes; each place lights as the hand reaches its drive time
   04 life inside: the red card turns over like a page from one place to the next
   05 the homes: nineteen layouts on one measure; choosing one brings its drawing up on the sheet
   06 in pictures: each picture opens out of the last through a growing oval with a gold rim, as the cover did
   07 enquire: the frame rises and the gold key drops in on its cord, swinging, and the scroll sets it swaying
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  if (!window.gsap || !$('.ew-hero')) return;
  gsap.registerPlugin(ScrollTrigger);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = () => innerWidth <= 900;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);
  const hdr = () => parseFloat(getComputedStyle(root).getPropertyValue('--hdr')) || 88;

  /* ---------- the header takes the brochure's red-brown over its paper ---------- */
  const inks = $$('[data-ink]');
  let heroInk = true;
  const ink = () => {
    const y = hdr() / 2;
    root.classList.toggle('ew-ink', heroInk || inks.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom >= y; }));
  };

  /* =========================================================
     01 · THE COVER
     The picture is clipped to the frame's own oval (measured off the cover: 34.5% and 33.0% of the frame's box).
     Opening, the oval grows by one factor and the frame grows with it about the same centre, so the window
     and its gilt never part; the centre drifts to the middle of the screen as it grows, and the frame fades
     only once it has passed beyond the edges
     ========================================================= */
  const hero = $('.ew-hero'), stage = $('.ew-stage'), pic = $('.ew-pic'), picImg = $('img', pic), frame = $('.ew-frame');
  const key = $('.ew-key'), cover = $('.ew-cover'), open = $('.ew-open'), openT = $('.ew-open-t');
  const HOLE = { rx: .34545, ry: .32957 };
  let G = null, hp = 0;
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight, fw = frame.offsetWidth, fh = frame.offsetHeight;
    const cx = frame.offsetLeft + fw / 2, cy = frame.offsetTop + fh / 2, rx = fw * HOLE.rx, ry = fh * HOLE.ry;
    G = { W, H, cx, cy, rx, ry, S: Math.hypot(W / 2 / rx, H / 2 / ry) * 1.03 };
  };
  const paint = () => {
    if (!G) return;
    const p = hp, k = clamp((p - .17) / .55, 0, 1), e = smooth(k);
    const s = Math.pow(G.S, e), m = (s - 1) / (G.S - 1);   // the centre travels as the size does
    const x = G.cx + (G.W / 2 - G.cx) * m, y = G.cy + (G.H / 2 - G.cy) * m;
    pic.style.clipPath = `ellipse(${(G.rx * s).toFixed(1)}px ${(G.ry * s).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
    frame.style.transform = `translate(${(x - G.cx).toFixed(1)}px,${(y - G.cy).toFixed(1)}px) scale(${s.toFixed(4)})`;
    frame.style.opacity = clamp(1 - (k - .62) / .3, 0, 1);
    picImg.style.transform = `scale(${(1.16 - .16 * e).toFixed(4)})`;
    gsap.set(key, { rotationY: -180 * smooth(clamp(p / .13, 0, 1)), transformPerspective: 900 });
    cover.style.opacity = clamp(1 - (p - .13) / .12, 0, 1);
    const o = clamp((p - .72) / .14, 0, 1);
    open.style.opacity = o; openT.style.transform = `translateY(${(30 * (1 - o)).toFixed(1)}px)`;
    stage.classList.toggle('is-open', k > .85);
    const r = hero.getBoundingClientRect();
    heroInk = r.top <= hdr() / 2 && r.bottom >= hdr() / 2 && k < .45;
  };
  measure(); paint();
  addEventListener('resize', () => { measure(); paint(); });
  if (!reduce) {
    gsap.to({}, { scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: .3, onUpdate: st => { hp = st.progress; paint(); ink(); } } });
    // the opening of the page: the frame settles in, the key is drawn from its bow down, the name rises
    gsap.set([frame, pic], { autoAlpha: 0 }); gsap.set(key, { autoAlpha: 0, y: 40 }); gsap.set('.ew-logo img', { autoAlpha: 0, y: 30 });
    let started = false;
    const intro = () => {
      if (started) return; started = true;
      const tl = gsap.timeline({ delay: .25 });
      tl.to([frame, pic], { autoAlpha: 1, duration: 1.6, ease: 'power2.out' }, 0)
        .fromTo(picImg, { scale: 1.3 }, { scale: 1.16, duration: 2.6, ease: 'expo.out', clearProps: 'scale', onComplete: paint }, 0)
        .to('.ew-logo img', { autoAlpha: 1, y: 0, duration: 1.4, ease: 'expo.out' }, .3)
        .to(key, { autoAlpha: 1, y: 0, duration: 1.6, ease: 'expo.out' }, .5);
    };
    document.addEventListener('t:intro', intro);
    setTimeout(intro, 1800);
  } else { hp = 0; paint(); }

  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: ink, onRefresh: ink });
  ScrollTrigger.addEventListener('refresh', () => { measure(); paint(); });

  /* =========================================================
     02 · THE COMPOUND: the bloom. The middle petal stands; the four behind it swing out in turn
     (the inner pair, then the outer), each turning up its number at the left. The picture in each
     petal turns against it, so the buildings stay upright
     ========================================================= */
  const about = $('.ew-about');
  if (about) {
    const petals = $$('.ew-petal'), wrap = $('.ew-petals'), facts = $$('.ew-facts li'), factBox = $('.ew-fact'), rays = $$('.ew-rays path');
    const ang = el => +el.style.getPropertyValue('--a');
    const order = [-24, 24, -48, 48].map(a => petals.find(el => ang(el) === a));
    let cur = -2;
    const showFact = i => {
      if (i === cur) return;
      const prev = cur; cur = i;
      factBox.classList.toggle('is-none', i < 0);
      if (reduce) return;
      if (prev >= 0) gsap.to(facts[prev].children, { autoAlpha: 0, y: -22, duration: .45, stagger: .04, ease: 'power2.in', overwrite: true });
      if (i >= 0) gsap.fromTo(facts[i].children, { autoAlpha: 0, y: 44 }, { autoAlpha: 1, y: 0, duration: 1, stagger: .08, ease: 'expo.out', delay: prev >= 0 ? .22 : 0, overwrite: true });
    };
    const set = p => {
      const rise = smooth(clamp(p / .05, 0, 1));
      wrap.style.transform = `translateY(${(70 * (1 - rise)).toFixed(1)}px) scale(${(.86 + .14 * rise).toFixed(4)})`;
      let last = -1;
      order.forEach((el, i) => {
        const t = smooth(clamp((p - [.06, .28, .5, .5][i]) / .2, 0, 1)), a = ang(el) * t;
        el.style.transform = `rotate(${a.toFixed(2)}deg) scale(${(.9 + .1 * t).toFixed(4)})`;
        $('img', el).style.transform = `translate(-50%,-50%) rotate(${(-a).toFixed(2)}deg)`;
        if (t > .5) last = i;
      });
      showFact(Math.min(last + 1, facts.length - 1));   // the first number stands from the start; each turn brings the next
      const d = 1 - smooth(clamp((p - .04) / .6, 0, 1));
      rays.forEach((r, i) => { r.style.strokeDashoffset = clamp(d * 1.2 - i * .1, 0, 1); });
    };
    if (reduce) { order.forEach(el => { el.style.transform = `rotate(${ang(el)}deg)`; $('img', el).style.transform = `translate(-50%,-50%) rotate(${-ang(el)}deg)`; }); showFact(0); }
    else { set(0); ScrollTrigger.create({ trigger: about, start: 'top top', end: 'bottom bottom', scrub: .3, onUpdate: st => set(st.progress) }); }
  }
  /* =========================================================
     03 · LOCATION: a dial of fifteen minutes, its places at the brochure's drive times
     ========================================================= */
  const dial = $('.ew-dial');
  if (dial) {
    const NS = 'http://www.w3.org/2000/svg', C = 300;
    const PLACES = [{ m: 1, n: 'Village West' }, { m: 2, n: 'Hyper One · Cairo Gate', say: 'Hyper One and Cairo Gate' }, { m: 10, n: 'Dandy Mega Mall' }, { m: 13, n: 'Al Ahly Club' }, { m: 14, n: 'Sphinx Airport' }];
    const ang = m => m / 15 * Math.PI * 2 - Math.PI / 2;
    const ticks = $('.ew-d-ticks'), nums = $('.ew-d-nums'), labs = $('.ew-d-labels');
    for (let i = 0; i < 75; i++) {
      const a = ang(i / 5), mj = i % 5 === 0, r2 = mj ? 226 : 240, l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', C + Math.cos(a) * 252); l.setAttribute('y1', C + Math.sin(a) * 252);
      l.setAttribute('x2', C + Math.cos(a) * r2); l.setAttribute('y2', C + Math.sin(a) * r2);
      if (mj) l.setAttribute('class', PLACES.some(p => p.m === i / 5) ? 'mj lm' : 'mj');
      ticks.appendChild(l);
    }
    for (let m = 0; m < 15; m++) {
      const a = ang(m), t = document.createElementNS(NS, 'text');
      t.setAttribute('x', (C + Math.cos(a) * 200).toFixed(1)); t.setAttribute('y', (C + Math.sin(a) * 200).toFixed(1)); t.textContent = m;
      nums.appendChild(t);
    }
    const labEls = PLACES.map(p => {
      const el = document.createElement('span'), a = ang(p.m);
      el.className = 'ew-d-lab' + (Math.cos(a) < -.05 ? ' l' : ''); el.innerHTML = `<i></i>${p.n}`; el.dataset.a = a;
      labs.appendChild(el); return el;
    });
    const placeLabs = () => {
      // the labels stand just outside the gold ring, wherever the dial's drawing sits in its box
      const box = dial.getBoundingClientRect(), sv = $('.ew-dial-svg').getBoundingClientRect(), R = sv.width * 288 / 600;
      labEls.forEach(el => {
        const a = +el.dataset.a;
        el.style.left = (sv.left - box.left + sv.width / 2 + Math.cos(a) * R) + 'px';
        el.style.top = (sv.top - box.top + sv.height / 2 + Math.sin(a) * R) + 'px';
      });
    };
    placeLabs(); addEventListener('resize', placeLabs);
    const hand = $('.ew-d-hand'), sweep = $('.ew-d-sweep'), num = $('.ew-d-n'), at = $('.ew-d-at'), stops = $$('.ew-stops li');
    let shown = -1;
    const setMin = mins => {
      const a = ang(mins), large = mins > 7.5 ? 1 : 0;
      hand.style.transform = `rotate(${(mins / 15 * 360).toFixed(2)}deg)`;
      sweep.setAttribute('d', mins < .01 ? '' : `M${C} ${C}L${C} ${C - 262}A262 262 0 ${large} 1 ${(C + Math.cos(a) * 262).toFixed(1)} ${(C + Math.sin(a) * 262).toFixed(1)}Z`);
      let last = -1;
      PLACES.forEach((p, i) => { const on = mins >= p.m - .02; labEls[i].classList.toggle('on', on); if (on) last = i; });
      stops.forEach(li => li.classList.toggle('on', mins >= +li.dataset.m - .02));
      if (last !== shown) {
        shown = last;
        num.textContent = last < 0 ? '0' : PLACES[last].m;
        at.textContent = last < 0 ? 'Elite West' : (PLACES[last].say || PLACES[last].n);
        if (!reduce) gsap.fromTo([num, at], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'expo.out', overwrite: true });
      }
    };
    setMin(0);
    if (reduce) setMin(14);
    else {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 901px)', () => { const t = ScrollTrigger.create({ trigger: '.ew-loc', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: st => setMin(14 * clamp((st.progress - .06) / .8, 0, 1)) }); return () => t.kill(); });
      // on a phone the whole chapter holds the screen too, its words over the dial, while the hand sweeps the fourteen minutes
      mm.add('(max-width: 900px)', () => { const t = ScrollTrigger.create({ trigger: '.ew-loc', start: 'top top', end: 'bottom bottom', scrub: .3, onUpdate: st => setMin(14 * clamp((st.progress - .08) / .78, 0, 1)) }); return () => t.kill(); });
    }
  }

  /* =========================================================
     04 · LIFE INSIDE: each card swings open on its left edge like a page, the next place beneath it
     ========================================================= */
  const life = $('.ew-life');
  if (life) {
    const cards = $$('.ew-card'), pics = $$('.ew-life-pics button'), caps = $$('.ew-life-cap span');
    cards.forEach((c, i) => { c.style.zIndex = cards.length - i; });
    // a page turned edge on reads as a sliver of mirrored text on a narrow screen, so on a phone the card is dealt off to the left instead
    const phone = matchMedia('(max-width: 900px)');
    const move = turn => phone.matches
      ? `translateX(${(-118 * smooth(turn)).toFixed(2)}%) rotate(${(-7 * smooth(turn)).toFixed(2)}deg)`
      : `rotateY(${(-118 * smooth(turn)).toFixed(2)}deg)`;
    const set = p => {
      const t = [clamp((p - .24) / .18, 0, 1), clamp((p - .58) / .18, 0, 1)];
      const w = [1 - t[0], t[0] * (1 - t[1]), t[1]];
      cards.forEach((c, i) => {
        const turn = i < 2 ? t[i] : 0, before = i === 0 ? 1 : t[i - 1];
        const vis = before > 0 && turn < 1;
        c.classList.toggle('on', vis);
        c.style.transform = move(turn);
        c.style.opacity = phone.matches ? 1 : clamp(1 - (turn - .55) / .4, 0, 1);
      });
      pics.forEach((b, i) => {
        b.style.opacity = w[i]; b.classList.toggle('on', w[i] > .01);
        $('img', b).style.transform = `scale(${(1.1 - .1 * clamp(p * 1.5 - i * .5, 0, 1)).toFixed(4)})`;
      });
      const top = w.indexOf(Math.max(...w));
      caps.forEach((c, i) => c.classList.toggle('on', i === top));
    };
    set(0);
    if (!reduce) ScrollTrigger.create({ trigger: life, start: 'top top', end: 'bottom bottom', scrub: .3, onUpdate: st => set(st.progress) });
  }

  /* =========================================================
     05 · THE HOMES: the nineteen layouts of the brochure, by building, floor, size and garden
     ========================================================= */
  const HOMES = [
    ['B01-A001', 166, 40, 0], ['B01-A002', 172, 40, 0], ['B01-A101', 207, 0, 1], ['B01-A102', 180, 0, 1], ['B01-C102', 206, 0, 1], ['B01-C103', 195, 0, 1],
    ['B02-E001', 170, 50, 0], ['B02-E003', 164, 35, 0], ['B02-M002', 159, 60, 0], ['B02-E101', 180, 0, 1], ['B02-E102', 171, 0, 1], ['B02-E103', 199, 0, 1], ['B02-M101', 203, 0, 1],
    ['B03-J101', 134, 0, 1], ['B03-J102', 138, 0, 1], ['B03-J103', 121, 0, 1], ['B03-H101', 125, 0, 1], ['B03-H102', 147, 0, 1], ['B03-H103', 154, 0, 1]
  ].map(([c, a, g, t]) => ({ c, a, g, b: c.slice(0, 3), f: t ? 'Typical floors' : 'Ground floor', bd: c === 'B03-J103' ? 2 : 3 }));
  const homes = $('.ew-homes');
  if (homes) {
    const LO = 115, HI = 212, ruler = $('.ew-ruler'), marks = $('.ew-marks'), measureEl = $('.ew-measure');
    const xp = a => (a - LO) / (HI - LO) * 100;
    for (let v = 120; v <= 210; v += 5) {
      const i = document.createElement('i'); i.style.left = xp(v) + '%';
      if (v % 10 === 0) { i.className = 'mj'; i.innerHTML = `<span>${v}${v === 210 ? ' m²' : ''}</span>`; }
      ruler.appendChild(i);
    }
    const els = HOMES.map(h => {
      const b = document.createElement('button');
      b.className = `ew-mk ${h.b}${h.g ? ' g' : ''}`; b.type = 'button'; b.setAttribute('role', 'option');
      b.setAttribute('aria-label', `${h.c}, ${h.a} m²${h.g ? `, garden ${h.g} m²` : ''}`);
      b.innerHTML = `<span class="ew-stalk"></span><em>${h.c} · ${h.a} m²</em>`;
      b.style.setProperty('--x', xp(h.a) + '%'); b._h = h; marks.appendChild(b); return b;
    });
    // homes close in size stack up, so none hides another
    const stack = () => {
      const W = marks.clientWidth, rows = [];
      [...els].sort((p, q) => p._h.a - q._h.a).forEach(el => {
        const px = xp(el._h.a) / 100 * W; let r = 0;
        while (rows[r] !== undefined && px - rows[r] < 26) r++;
        rows[r] = px; const b = 12 + r * 30;
        el.style.setProperty('--b', b + 'px'); el.style.setProperty('--s', (b + 11) + 'px');
      });
      measureEl.style.setProperty('--mh', (12 + rows.length * 30 + 44 + 46) + 'px');
    };
    stack(); addEventListener('resize', stack);

    const code = $('.ew-sh-code'), area = $('.ew-sh-area'), gar = $('.ew-sh-gar'), bld = $('.ew-sh-bld'), flr = $('.ew-sh-flr'), bed = $('.ew-sh-bed');
    const img = $('.ew-sh-img'), cap = $('.ew-sh-cap'), openBtn = $('.ew-sh-open');
    $('.ew-paper').addEventListener('click', () => openBtn.click());   // the drawing itself opens the brochure page too
    let cur = null;
    const live = () => els.filter(x => !x.classList.contains('off')).sort((p, q) => p._h.a - q._h.a || p._h.c.localeCompare(q._h.c));
    // the phone's arrows under the tape: they say where the chosen home stands, smallest to largest, among those shown
    const stepEl = $('.ew-step'), stepBtns = stepEl ? $$('button', stepEl) : [];
    const step = () => {
      if (!stepEl) return;
      const l = live(), i = l.indexOf(cur);
      $('.ew-step-n', stepEl).innerHTML = `<b>${i + 1}</b> of ${l.length}, smallest to largest`;
      stepBtns[0].disabled = i <= 0; stepBtns[1].disabled = i >= l.length - 1;
    };
    const pick = (el, quiet) => {
      if (!el || el === cur) return;
      const h = el._h, from = cur ? cur._h.a : h.a; cur = el;
      els.forEach(x => { x.classList.toggle('on', x === el); x.setAttribute('aria-selected', x === el); x.tabIndex = x === el ? 0 : -1; });
      step();
      code.textContent = h.c; gar.textContent = h.g ? `${h.g} m²` : 'None'; bld.textContent = h.b; flr.textContent = h.f; bed.textContent = h.bd;
      openBtn.dataset.full = `assets/img/p/elite-west/plans/${h.c}.webp`;
      openBtn.dataset.cap = `${h.c} · ${h.a} m²${h.g ? ` · garden ${h.g} m²` : ''}`;
      cap.textContent = `${h.c}, ${h.f.toLowerCase()} of ${h.b}`;
      const n = { v: from };
      if (quiet || reduce) area.textContent = h.a;
      else gsap.to(n, { v: h.a, duration: .9, ease: 'expo.out', onUpdate: () => { area.textContent = Math.round(n.v); } });
      if (measureEl.scrollWidth > measureEl.clientWidth + 4) measureEl.scrollTo({ left: el.offsetLeft + marks.offsetLeft - measureEl.clientWidth / 2, behavior: quiet ? 'auto' : 'smooth' });
      const src = `assets/img/p/elite-west/plans/d/${h.c}.webp`;
      if (quiet) return;
      const next = new Image(); next.src = src;
      (next.decode ? next.decode() : Promise.resolve()).catch(() => {}).then(() => {
        if (cur !== el) return;
        img.src = src; img.alt = `Plan of ${h.c}: ${h.a} m² built up${h.g ? `, with a garden of ${h.g} m²` : ''}`;
        if (!reduce) gsap.fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)', y: 24 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1, ease: 'expo.out' });
        gsap.fromTo(code, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .7, ease: 'expo.out' });
      });
    };
    els.forEach(el => el.addEventListener('click', () => pick(el)));
    marks.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault();
      const l = live(), i = l.indexOf(cur), nx = l[(i + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length];
      pick(nx); nx.focus();
    });
    stepBtns.forEach(b => b.addEventListener('click', () => { const l = live(), nx = l[l.indexOf(cur) + +b.dataset.d]; if (nx) pick(nx); }));
    // on a phone a finger run along the tape picks the home nearest to it, and a tap between lines does the same
    const narrowMQ = matchMedia('(max-width: 900px)');
    const near = clientX => {
      const r = marks.getBoundingClientRect(), x = clientX - r.left; let best = null, d = Infinity;
      live().forEach(el => { const dd = Math.abs(xp(el._h.a) / 100 * r.width - x); if (dd < d) { d = dd; best = el; } });
      return best;
    };
    let dragging = false;
    marks.addEventListener('pointerdown', e => { if (narrowMQ.matches && e.pointerType !== 'mouse') dragging = true; });
    marks.addEventListener('pointermove', e => { if (dragging) pick(near(e.clientX)); });
    ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { dragging = false; }));
    marks.addEventListener('click', e => { if (narrowMQ.matches && !e.target.closest('.ew-mk')) pick(near(e.clientX)); });
    $$('.ew-chips button').forEach(c => c.addEventListener('click', () => {
      $$('.ew-chips button').forEach(x => x.classList.toggle('on', x === c));
      const f = c.dataset.f;
      els.forEach(x => x.classList.toggle('off', !(f === 'all' || (f === 'g' ? x._h.g > 0 : x._h.b === f))));
      if (cur.classList.contains('off')) pick(els.find(x => !x.classList.contains('off'))); else step();
    }));
    pick(els[0], true);
    if (!reduce) {
      gsap.fromTo($$('i', ruler), { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: .8, stagger: .025, ease: 'expo.out', scrollTrigger: { trigger: measureEl, start: 'top 85%' } });
      els.forEach(x => { x.style.transition = 'none'; });   // the filter fade waits until the markers have dropped in
      gsap.fromTo([...els].sort((p, q) => p._h.a - q._h.a), { y: -36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, stagger: .045, ease: 'back.out(2)', delay: .3, scrollTrigger: { trigger: measureEl, start: 'top 85%' }, clearProps: 'opacity,visibility,transform', onComplete: () => els.forEach(x => { x.style.transition = ''; }) });
      gsap.fromTo('.ew-sheet > *', { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '.ew-sheet', start: 'top 85%' } });
    }
  }

  /* =========================================================
     06 · IN PICTURES: two endless strips of framed prints drift past each other on their own, a gallery
     wall sliding by. Scrolling hurries them, a resting pointer slows one, and a drag takes it by hand and
     throws it. Each strip is its prints plus one silent copy, so the loop never shows a seam
     ========================================================= */
  const reels = $$('.ew-reel');
  if (reels.length) {
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const R = reels.map((el, i) => {
      const own = $$('.ew-mi', el);
      own.forEach((fig, k) => {   // the copy is for the eye only: no viewer entries, no tab stops; a click goes to its original
        const c = fig.cloneNode(true), btn = $('button', c);
        c.setAttribute('aria-hidden', 'true'); c.classList.add('is-copy');
        btn.removeAttribute('data-full'); btn.removeAttribute('data-video'); btn.tabIndex = -1; btn.dataset.copy = k;
        el.appendChild(c);
      });
      return { el, own, dir: i % 2 ? 1 : -1, pos: 0, w: 0, v: 0, held: false, slow: 1 };
    });
    const measure = () => R.forEach(r => { const l = r.own[r.own.length - 1]; r.w = l.offsetLeft + l.offsetWidth + parseFloat(getComputedStyle(r.el).columnGap || 0) - r.own[0].offsetLeft; });
    const put = r => gsap.set(r.el, { x: gsap.utils.wrap(-r.w, 0, r.pos) });
    measure();
    R[0].pos = $('.ew-salon-h h2').getBoundingClientRect().left || 0; if (R[1]) R[1].pos = -R[1].w * .35;
    R.forEach(put);
    addEventListener('resize', () => { measure(); R.forEach(put); });

    const SPEED = narrow() ? 22 : 30;
    let boost = 0, live = false;
    ScrollTrigger.create({ trigger: '.ew-reels', start: 'top bottom', end: 'bottom top', onToggle: s => { live = s.isActive; },
      onUpdate: s => { boost = clamp(s.getVelocity(), -900, 900) * .5; } });
    gsap.ticker.add((time, dt) => {
      if (!live) return; const s = Math.min(dt, 50) / 1000;
      boost *= .92;
      R.forEach(r => {
        if (r.held) return;
        r.v *= .95;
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
        setTimeout(() => { el.classList.remove('drag'); moved = false; }, 0);
        if (!reduce) r.v = clamp(v, -3000, 3000);
      };
      addEventListener('pointerup', end); addEventListener('pointercancel', end);
      el.addEventListener('click', e => {
        if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; return; }
        const b = e.target.closest('button[data-copy]');
        if (b) { e.stopPropagation(); e.preventDefault(); $('button', r.own[+b.dataset.copy]).click(); }
      }, true);
      el.addEventListener('dragstart', e => e.preventDefault());
    });
    if (!reduce) gsap.fromTo(reels, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 1.4, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '.ew-reels', start: 'top 85%' } });
  }

  /* =========================================================
     07 · ENQUIRE: the card rises into place; the gold key drops in on its cord and swings to rest,
     then sways a little for as long as you stay. A quick scroll sets it swinging again
     ========================================================= */
  const keep = $('.ew-keep');
  if (keep && !reduce) {
    const hang = $('.ew-hang'), kk = $('.ew-keep-key');
    gsap.from('.ew-ticket', { y: 70, autoAlpha: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: keep, start: 'top 85%' } });
    gsap.set(hang, { transformOrigin: '50% 0%' }); gsap.set(kk, { transformOrigin: '50% 0%' });
    gsap.timeline({ scrollTrigger: { trigger: keep, start: 'top 72%' } })
      .from(hang, { y: -240, autoAlpha: 0, duration: 1.2, ease: 'power3.out' }, .35)
      .fromTo(hang, { rotation: 18 }, { rotation: 0, duration: 3.4, ease: 'elastic.out(1,0.22)' }, .35)
      .add(() => gsap.fromTo(hang, { rotation: 0 }, { rotation: 2.2, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    let busy = false;
    ScrollTrigger.create({ trigger: '.ew-back', start: 'top bottom', end: 'bottom top', onUpdate: x => {
      const v = clamp(x.getVelocity() / 140, -12, 12);
      if (Math.abs(v) < 2 || busy) return; busy = true;
      gsap.to(kk, { rotation: -v, duration: .35, ease: 'power2.out', overwrite: true, onComplete: () => { busy = false; gsap.to(kk, { rotation: 0, duration: 2.6, ease: 'elastic.out(1,0.2)' }); } });
    } });
  }
  addEventListener('load', () => ScrollTrigger.refresh());
})();
