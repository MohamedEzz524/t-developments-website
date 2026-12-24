// Motion audit: node tools/motion.js <baseUrl> <outDir> [page ...]
// Per page, desktop (wheel) and mobile (touch gestures), headed Chrome (real GPU):
//  - records a video (load intro, slow, normal and fast scroll down, fast scroll back up)
//  - dense frames of the first 3 s (flash-before-animation check)
//  - FPS from a requestAnimationFrame counter per phase, and frames over 50 ms
//  - GSAP targets whose CSS transition covers a property GSAP animates (fight = flicker)
//  - elements visible at the top on arrival that are hidden after the round trip (stuck hidden)
const fs = require('fs'), path = require('path');
const { chromium } = require('H:/Site-Clones/tools/node_modules/playwright-core');
const [base, out, ...only] = process.argv.slice(2);
const PAGES = only.length ? only : ['index', 'about', 'projects', 'montro-residence', 'elite-west', 'pavia', 'media', 'contact', 'press-al-tameir'];
const VPS = [{ n: 'd', w: 1440, h: 900, m: false, vw: 960, vh: 600 }, { n: 'm', w: 390, h: 844, m: true, vw: 390, vh: 844 }];
const url = p => p === 'index' ? base + '/' : `${base}/${p}.html`;

const INIT = () => {
  // frame counter
  window.__fps = { t: [], on: false };
  const loop = ts => { if (window.__fps.on) window.__fps.t.push(ts); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  // record what GSAP animates
  window.__gs = [];
  const SKIP = new Set(['duration', 'ease', 'delay', 'stagger', 'overwrite', 'onComplete', 'onUpdate', 'onStart', 'scrollTrigger', 'immediateRender', 'repeat', 'yoyo', 'paused', 'id', 'onReverseComplete', 'onRepeat', 'callbackScope', 'lazy', 'data', 'force3D', 'clearProps', 'transformOrigin', 'runBackwards', 'startAt', 'inherit', 'keyframes', 'attr', 'css']);
  const hook = g => {
    for (const fn of ['to', 'from', 'fromTo', 'set']) {
      const orig = g[fn].bind(g);
      g[fn] = (t, a, b, ...r) => {
        try {
          const vars = fn === 'fromTo' ? b : a;
          const props = Object.keys(vars || {}).filter(k => !SKIP.has(k));
          const els = g.utils.toArray(t).filter(e => e instanceof Element);
          if (fn !== 'set') els.forEach(e => window.__gs.push({ e, props, st: !!(vars && vars.scrollTrigger) }));
        } catch (e) { }
        return orig(t, a, b, ...r);
      };
    }
  };
  let _g;
  Object.defineProperty(window, 'gsap', { configurable: true, get: () => _g, set: v => { _g = v; try { hook(v); } catch (e) { } } });
};

const MAP = { x: 'transform', y: 'transform', xPercent: 'transform', yPercent: 'transform', scale: 'transform', scaleX: 'transform', scaleY: 'transform', rotate: 'transform', rotation: 'transform', autoAlpha: 'opacity', opacity: 'opacity', clipPath: 'clip-path', filter: 'filter', width: 'width', height: 'height', color: 'color', backgroundColor: 'background-color' };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--window-position=0,0'] });
  const report = {};
  for (const vp of VPS) {
    for (const pg of PAGES) {
      const key = `${pg}-${vp.n}`;
      const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.m, hasTouch: vp.m, deviceScaleFactor: vp.m ? 2 : 1, recordVideo: { dir: out, size: { width: vp.vw, height: vp.vh } } });
      await ctx.addInitScript(INIT);
      const p = await ctx.newPage();
      const cdp = await ctx.newCDPSession(p);
      const r = report[key] = { phases: {}, errors: [] };
      try {
      p.on('pageerror', e => r.errors.push(String(e).slice(0, 200)));
      const phase = async (name, fn) => {
        await p.waitForFunction(() => window.__fps, null, { timeout: 15000 }).catch(() => { });
        await p.evaluate(() => { window.__fps.t = []; window.__fps.on = true; });
        const t0 = Date.now(); await fn(); console.log('  ', key, name, Date.now() - t0, 'ms');
        r.phases[name] = await p.evaluate(() => {
          window.__fps.on = false; const t = window.__fps.t; if (t.length < 2) return null;
          const d = t.slice(1).map((x, i) => x - t[i]); const s = (t[t.length - 1] - t[0]) / 1000;
          return { fps: +(d.length / s).toFixed(1), worstMs: Math.round(Math.max(...d)), over50: d.filter(x => x > 50).length, frames: d.length };
        });
      };
      await p.goto(url(pg), { waitUntil: 'commit', timeout: 60000 }).catch(e => r.errors.push('goto ' + e.message));
      await p.waitForLoadState('domcontentloaded').catch(() => { });
      // intro: dense frames every 100 ms for 3 s
      const fdir = path.join(out, 'frames', key); fs.mkdirSync(fdir, { recursive: true });
      await phase('intro', async () => { const t0 = Date.now(); for (let i = 0; i < 30 && Date.now() - t0 < 5000; i++) { await p.screenshot({ path: path.join(fdir, `intro-${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 45 }).catch(() => { }); await p.waitForTimeout(40); } });
      await p.waitForTimeout(3500);
      // what is visible at the top on arrival
      const vis = () => p.evaluate(() => [...document.querySelectorAll('main *')].filter(e => { const c = e.getBoundingClientRect(); if (c.width < 20 || c.height < 10 || c.top > innerHeight || c.bottom < 0) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && +s.opacity > .2 && e.children.length === 0 && (e.textContent || '').trim().length > 2; }).map(e => { e.dataset.mv = e.dataset.mv || Math.random().toString(36).slice(2, 8); return e.dataset.mv; }));
      const top0 = await vis();
      const H = await p.evaluate(() => document.documentElement.scrollHeight);
      const scroll = async (dy, step, gap) => {
        if (vp.m) { // touch gesture, like a finger
          await cdp.send('Input.synthesizeScrollGesture', { x: vp.w / 2, y: vp.h * .6, yDistance: -dy, speed: Math.round(step / gap * 1000), gestureSourceType: 'touch', repeatCount: 1 }).catch(() => { });
        } else { const n = Math.min(160, Math.ceil(Math.abs(dy) / step)); for (let i = 0; i < n; i++) { await p.mouse.wheel(0, Math.sign(dy) * step); await p.waitForTimeout(gap); } }
      };
      const third = Math.round(H / 3);
      await phase('slow', () => scroll(third, 60, 50));
      await phase('normal', () => scroll(third, 140, 30));
      await phase('fast', () => scroll(H, 500, 25));
      await p.waitForTimeout(1500);
      await phase('backUp', () => scroll(-H * 1.2, 500, 25));
      await p.waitForTimeout(2500);
      const top1 = await vis();
      r.stuckHidden = await p.evaluate(ids => ids.filter(id => { const e = document.querySelector(`[data-mv="${id}"]`); if (!e) return false; const s = getComputedStyle(e); return s.visibility === 'hidden' || +s.opacity < .2; }).map(id => { const e = document.querySelector(`[data-mv="${id}"]`); return `${e.tagName.toLowerCase()}.${(e.className || '').toString().split(' ')[0]} "${e.textContent.trim().slice(0, 40)}"`; }), top0.filter(x => !top1.includes(x)));
      r.scrollYEnd = await p.evaluate(() => scrollY);
      // GSAP vs CSS transition fights
      r.fights = await p.evaluate(MAP => {
        const seen = new Set(), res = [];
        for (const { e, props } of window.__gs) {
          const tp = getComputedStyle(e).transitionProperty, td = getComputedStyle(e).transitionDuration;
          if (!tp || td.split(',').every(x => parseFloat(x) === 0)) continue;
          const list = tp.split(',').map(s => s.trim());
          const hit = props.map(k => MAP[k] || k).filter(css => list.includes('all') || list.includes(css) || (css === 'opacity' && list.includes('visibility')));
          if (!hit.length) continue;
          const id = `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${(e.className && e.className.baseVal === undefined ? e.className : '').toString().trim().split(/\s+/).slice(0, 2).join('.')}`;
          if (seen.has(id + hit)) continue; seen.add(id + hit);
          res.push(`${id} [${[...new Set(hit)].join(',')}] css:${tp}`);
        }
        return res.slice(0, 40);
      }, MAP);
      r.gsapTargets = await p.evaluate(() => window.__gs.length);
      r.triggers = await p.evaluate(() => window.ScrollTrigger ? ScrollTrigger.getAll().length : 0);
      } catch (e) { r.errors.push('run: ' + e.message.slice(0, 200)); r.stuckHidden = r.stuckHidden || []; r.fights = r.fights || []; }
      const v = p.video(); await p.close(); await ctx.close();
      const vpath = await v.path(); const dest = path.join(out, `${key}.webm`); fs.renameSync(vpath, dest);
      console.log(key, JSON.stringify(r.phases), 'stuck', r.stuckHidden.length, 'fights', r.fights.length, 'err', r.errors.length);
      fs.writeFileSync(path.join(out, 'motion.json'), JSON.stringify(report, null, 1));
    }
  }
  await b.close();
})();
