/* =========================================================
   T DEVELOPMENTS: CONTACT
   01 the line: the hotline fills the first screen and dials itself in, digit by digit; point at it and it dials again.
      The dot beside the hours says whether the line is open right now, on Cairo time.
   02 the request: three plain steps in one card, every choice in sight; the project is picked by its picture.
      Once sent, the thank-you takes the form's place and repeats what was asked.
   03 the offices: the cards rise and the maps open. Careers: the application letter rises out of the T's two lines.
   Runs after site.js, which owns smooth scroll, the curtain (t:intro) and [data-split] / [data-rise].
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer:fine)').matches;
  const onIntro = fn => { let done = false; const go = () => { if (!done) { done = true; fn(); } }; document.addEventListener('t:intro', go, { once: true }); setTimeout(go, 12000); };

  /* ---------- 01 · the line ---------- */
  const cx = $('.cx');
  if (cx) {
    const num = $('.cx-num', cx), dg = $('.cx-dg', num), mid = $('.cx-mid', cx), side = $('.cx-side', cx);
    const digits = dg.textContent.trim().split('');
    // each digit becomes a reel of 0 to 9, three times over; it rests on its own digit in the last turn
    dg.setAttribute('aria-hidden', 'true');
    dg.innerHTML = digits.map(() => `<span class="cx-d"><span class="cx-reel">${Array.from({ length: 30 }, (_, k) => `<i>${k % 10}</i>`).join('')}</span></span>`).join('');
    const reels = $$('.cx-reel', dg);
    const at = (i, turn) => -((turn * 10 + +digits[i]) / 30) * 100;
    gsap.set(reels, { yPercent: i => at(i, 2) });

    // each window is as wide as the digit it rests on (the figures are not all one width, and a 1 should not stand in a 0's space);
    // the number is as wide as the page, or as tall as the room under the words allows (its box is cropped to the figures, .79em)
    const wins = $$('.cx-d', dg), probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:pre';
    const fit = () => {
      num.style.fontSize = '100px';
      num.appendChild(probe);
      wins.forEach((win, i) => { probe.textContent = digits[i]; win.style.width = (probe.getBoundingClientRect().width / 100).toFixed(3) + 'em'; });
      probe.remove();
      const w = dg.getBoundingClientRect().width;
      if (!w) return;
      const wide = window.innerWidth > 900;
      const roomH = wide ? mid.clientHeight - side.offsetHeight - parseFloat(getComputedStyle(mid).rowGap || 0) : Infinity;
      const size = Math.min(100 * mid.clientWidth / w * .985, roomH / .79) * (wide ? .86 : 1); // on wide screens a step back from the edges, so it never crowds the words
      num.style.fontSize = Math.max(48, size).toFixed(1) + 'px';
    };
    fit();
    if (document.fonts) document.fonts.ready.then(() => { fit(); ScrollTrigger.refresh(); });
    let ft; window.addEventListener('resize', () => { clearTimeout(ft); ft = setTimeout(fit, 120); });

    // the dial: every reel spins two full turns and lands on its digit, one after another
    const dial = (from, d) => gsap.fromTo(reels, { yPercent: i => at(i, from) }, { yPercent: i => at(i, 2), duration: i => d + i * .16, ease: 'expo.out', overwrite: true });
    if (!reduce) {
      const ways = $$('.cx-ways li', cx);
      gsap.set(dg, { autoAlpha: 0 });
      gsap.set(ways, { y: 24, autoAlpha: 0 });
      onIntro(() => {
        gsap.to(dg, { autoAlpha: 1, duration: .5, ease: 'none' });
        dial(0, 1.9);
        gsap.to(ways, { y: 0, autoAlpha: 1, duration: 1.1, stagger: .07, ease: 'expo.out', delay: .5 });
      });
      if (fine) num.addEventListener('mouseenter', () => dial(1, 1.1));
    }

    // is the line open right now? Saturday to Thursday, 10 am to 7 pm, Cairo time
    const live = $('.cx-live', cx), st = $('.cx-st', live);
    const status = () => {
      try {
        const p = {};
        new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
          .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
        const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), h = (+p.hour % 24) + (+p.minute) / 60;
        if (day < 0 || isNaN(h)) return;
        const workday = day !== 5, open = workday && h >= 10 && h < 19;
        live.classList.toggle('open', open);
        if (open) { st.textContent = 'The line is open now, until 7 pm'; return; }
        const when = workday && h < 10 ? 'today at 10 am' : (day + 1) % 7 === 5 ? 'Saturday at 10 am' : 'tomorrow at 10 am';
        st.textContent = `The line opens ${when}`;
      } catch (e) { /* keep the hours as written */ }
    };
    status();
    setInterval(status, 60000);
  }

  /* ---------- 02 · the request ---------- */
  const f = $('.rq-f');
  if (f) {
    const card = f.closest('.rq-card'), err = $('.rq-err', f);
    const nm = $('[name=fullname]', f), ph = $('[name=phone]', f), em = $('[name=email]', f);
    const val = n => { const x = $(`[name=${n}]:checked`, f); return x ? x.value : ''; };
    const clear = el => { el.closest('.rq-fld').classList.remove('err'); if (!$('.rq-fld.err', f)) err.textContent = ''; };
    [nm, ph, em].forEach(el => el.addEventListener('input', () => clear(el)));

    // arriving from a project page (?project=Pavia), that project is already chosen
    const want = new URLSearchParams(location.search).get('project');
    const pre = want && $$('[name=project]', f).find(x => x.value === want);
    if (pre) pre.checked = true;

    f.addEventListener('submit', e => {
      e.preventDefault();
      const name = nm.value.trim(), phone = ph.value.replace(/\D/g, ''), mail = em.value.trim();
      const b1 = name.length < 2, b2 = phone.length < 8, b3 = !!mail && !/^\S+@\S+\.\S+$/.test(mail);
      nm.closest('.rq-fld').classList.toggle('err', b1);
      ph.closest('.rq-fld').classList.toggle('err', b2);
      em.closest('.rq-fld').classList.toggle('err', b3);
      if (b3) $('.rq-more', f).open = true;
      if (b1 || b2 || b3) {
        err.textContent = b1 || b2 ? 'Add your name and a mobile number, so we can call you back.' : 'That email does not look right.';
        (b1 ? nm : b2 ? ph : em).focus();
        return;
      }
      err.textContent = '';
      const btn = $('button[type=submit]', f); btn.disabled = true;
      tLead.send(f, 'Contact request: ' + (val('project') || 'Not sure') + ' · ' + (val('meet') || 'A call')).then(() => {
      // the thank-you takes the form's place, with the project the request was about
      const pick = $('[name=project]:checked', f), meet = val('meet'), time = val('time');
      const im = $('.rq-ok-im', card), pic = pick && $('.rq-im', pick.closest('.rq-t'));
      im.innerHTML = pic ? pic.innerHTML : '';
      $('.rq-ok-n', card).textContent = name.split(' ')[0];
      const p = pick && pick.value !== 'Not sure' ? pick.value : '';
      const why = meet === 'A site visit' ? (p ? ` to set up your visit to ${p}` : ' to set up your site visit')
        : meet === 'A meeting at the office' ? ` to set up your meeting at the office${p ? ' about ' + p : ''}`
        : (p ? ` about ${p}` : '');
      $('.rq-ok-p', card).textContent = `A T advisor will call you on ${ph.value.trim()}${time ? ' in the ' + time : ''}${why}.`;
      const top = -parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr') || 88) - 24;
      gsap.to(f, { autoAlpha: 0, y: -16, duration: .45, ease: 'power2.in', onComplete: () => {
        card.classList.add('sent');
        gsap.set(f, { clearProps: 'all' });
        if (!reduce) gsap.fromTo([im, ...$('.rq-ok > div', card).children], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, stagger: .08, ease: 'expo.out' });
        ScrollTrigger.refresh();
        if (window.tLenis) window.tLenis.scrollTo(card, { offset: top, duration: 1.2 });
      } });
      }).catch(e2 => { btn.disabled = false; tLead.fail(err, e2); });
    });

    // on arrival the card rises, then its three steps one after another
    if (!reduce) {
      const st = { trigger: card, start: 'top 80%' };
      gsap.from(card, { y: 60, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: st });
      gsap.from($$('.rq-q, .rq-send', f), { y: 28, autoAlpha: 0, duration: 1.1, stagger: .1, delay: .25, ease: 'expo.out', scrollTrigger: st });
      gsap.from($$('.rq-t', f), { y: 24, autoAlpha: 0, duration: 1, stagger: .06, delay: .45, ease: 'expo.out', scrollTrigger: st });
    }
  }

  /* ---------- 03 · the offices ---------- */
  const cards = $$('.of-c');
  if (cards.length && !reduce) {
    const st = { trigger: '.of-g', start: 'top 80%' };
    // the maps are Google's own pages in a frame: they are never hidden while they load, and once shown they keep
    // no clip or shift, so the frame always draws them at its full size
    gsap.from(cards, { y: 60, opacity: 0, duration: 1.3, stagger: .12, ease: 'expo.out', scrollTrigger: st, clearProps: 'transform,opacity' });
    gsap.fromTo($$('.of-map'), { clipPath: 'inset(0% 0% 100% 0% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 6px)', duration: 1.5, stagger: .12, delay: .25, ease: 'expo.inOut', scrollTrigger: st, clearProps: 'clipPath' });
  }

  /* ---------- careers · the application letter ---------- */
  // the letter rises out of the T's two lines; the role you write becomes its subject line,
  // and the button opens your mail app with the letter addressed and titled. Sent, it drops back into the slot.
  const lt = $('.lt');
  if (lt) {
    const paper = $('.lt-p', lt), inp = $('input', lt), go = $('.lt-go', lt), note = $('.lt-note', lt);
    const hint = inp.placeholder;
    const href = () => {
      const role = inp.value.trim();
      go.href = 'mailto:info@tajdevelopments.net?subject=' + encodeURIComponent('Application: ' + (role || 'Open application'))
        + '&body=' + encodeURIComponent('Hello T Developments,\n\nPlease find my CV attached.\n\n');
    };
    inp.addEventListener('input', href);
    href();
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } });

    // the hint writes itself: a few roles, letter by letter, until you click in
    const roles = ['Site engineer', 'Sales advisor', 'Architect', 'Accountant', 'Project manager'];
    let r = 0, i = 0, hold = 0, back = false, tid = 0;
    const tick = () => {
      if (inp.value || document.activeElement === inp) return stop();
      const w = roles[r];
      if (!back) { if (i < w.length) i++; else if (++hold > 24) { back = true; hold = 0; } }
      else if (i > 0) i -= 1;
      else { back = false; r = (r + 1) % roles.length; }
      inp.placeholder = w.slice(0, i);
    };
    const play = () => { if (!tid && !reduce && !inp.value && document.activeElement !== inp) { i = 0; back = false; inp.placeholder = ''; tid = setInterval(tick, 70); } };
    const stop = () => { clearInterval(tid); tid = 0; inp.placeholder = hint; };
    inp.addEventListener('focus', stop);
    inp.addEventListener('blur', () => setTimeout(play, 600));

    let busy = false;
    go.addEventListener('click', () => {
      const msg = 'Your mail app opens with the letter addressed. Attach your CV and press send.';
      if (reduce || busy) { note.textContent = msg; return; }
      busy = true;
      gsap.timeline({ onComplete: () => { busy = false; } })
        .to(paper, { yPercent: 104, duration: .75, ease: 'power3.in' })
        .add(() => { note.textContent = msg; gsap.fromTo(note, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'expo.out' }); })
        .to(paper, { yPercent: 0, duration: 1.3, ease: 'expo.out' }, '+=2.6');
    });

    if (!reduce) {
      const st = { trigger: lt, start: 'top 82%' };
      gsap.set(paper, { yPercent: 104 });
      gsap.from($$('.of-cv-t > *'), { y: 28, autoAlpha: 0, duration: 1.1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.of-cv', start: 'top 80%' } });
      gsap.timeline({ scrollTrigger: { ...st, onEnter: play } })
        .fromTo(lt.querySelector('.lt-slot'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .9, ease: 'expo.inOut' })
        .to(paper, { yPercent: 0, duration: 1.5, ease: 'expo.out' }, '-=.25');
      // hovering, the letter lifts a little out of the slot
      if (fine) {
        lt.addEventListener('mouseenter', () => { if (!busy) gsap.to(paper, { y: -10, duration: .8, ease: 'expo.out' }); });
        lt.addEventListener('mouseleave', () => gsap.to(paper, { y: 0, duration: .8, ease: 'expo.out' }));
      }
    }
  }

  ScrollTrigger.refresh();
})();
