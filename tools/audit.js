// Audit capture: node tools/audit.js <baseUrl> <outDir> [page ...]
// Per page and width: console errors, failed requests, horizontal overflow, viewport screenshots down the page.
const fs = require('fs'), path = require('path');
const { chromium } = require('H:/Site-Clones/tools/node_modules/playwright-core');
const [base, out, ...only] = process.argv.slice(2);
const PAGES = only.length ? only : ['index', 'about', 'projects', 'montro-residence', 'elite-west', 'pavia', 'media', 'contact',
  'press-al-tameir', 'press-el-motawer', 'press-swiss-inn', '404', 'montro-tour/'];
const VPS = [{ n: 'd', w: 1440, h: 900, m: false }, { n: 'm', w: 390, h: 844, m: true }, { n: 't', w: 768, h: 1024, m: true }];
const url = p => p === 'index' ? base + '/' : p.endsWith('/') ? base + '/' + p : `${base}/${p}.html`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const report = {};
  for (const vp of VPS) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.m, hasTouch: vp.m, deviceScaleFactor: 1 });
    for (const pg of PAGES) {
      const key = `${pg.replace(/\//g, '_') || 'tour'}-${vp.n}`;
      const r = report[key] = { url: url(pg), console: [], pageErrors: [], failed: [], overflow: null, shots: [] };
      const p = await ctx.newPage();
      p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') r.console.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
      p.on('pageerror', e => r.pageErrors.push(String(e).slice(0, 300)));
      p.on('requestfailed', q => r.failed.push(`${q.failure()?.errorText} ${q.url()}`));
      p.on('response', s => { if (s.status() >= 400) r.failed.push(`${s.status()} ${s.url()}`); });
      const t0 = Date.now();
      await p.goto(r.url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => r.pageErrors.push('goto: ' + e.message));
      await p.waitForLoadState('load', { timeout: 20000 }).catch(() => r.pageErrors.push('load event > 20s')); r.loadMs = Date.now() - t0;
      await p.waitForTimeout(4500); // preloader
      const H = await p.evaluate(() => document.documentElement.scrollHeight);
      r.height = H;
      let y = 0, i = 0;
      const step = Math.round(vp.h * 0.9);
      while (i < 40) {
        await p.evaluate(y => { (window.lenis && window.lenis.scrollTo) ? window.lenis.scrollTo(y, { immediate: true }) : window.scrollTo(0, y); }, y);
        if (!vp.m) await p.mouse.wheel(0, 1); // nudge scroll listeners
        await p.waitForTimeout(1100);
        const f = `${key}-${String(i).padStart(2, '0')}.jpg`;
        await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 55, timeout: 20000 }).catch(e => r.pageErrors.push('shot: ' + e.message.slice(0, 80)));
        r.shots.push(f);
        const H2 = await p.evaluate(() => document.documentElement.scrollHeight);
        if (y + vp.h >= H2) break;
        y += step; i++;
      }
      r.overflow = await p.evaluate(() => {
        const W = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth, bad = [];
        for (const el of document.querySelectorAll('body *')) {
          const rc = el.getBoundingClientRect();
          if (rc.width && rc.right > W + 2 && getComputedStyle(el).position !== 'fixed') {
            let a = el.parentElement, clipped = false;
            while (a && a !== document.body) { const o = getComputedStyle(a); if (/(hidden|clip|auto|scroll)/.test(o.overflowX)) { clipped = true; break; } a = a.parentElement; }
            if (!clipped) bad.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} right=${Math.round(rc.right)}`);
          }
        }
        return { clientWidth: W, scrollWidth: sw, offenders: bad.slice(0, 12) };
      });
      r.smallTargets = await p.evaluate(() => [...document.querySelectorAll('a,button,[role=button],input,select,textarea')].filter(e => { const c = e.getBoundingClientRect(); return c.width > 0 && c.height > 0 && (c.width < 24 || c.height < 24) && getComputedStyle(e).visibility !== 'hidden'; }).slice(0, 15).map(e => `${e.tagName.toLowerCase()}.${(e.className || '').toString().split(' ')[0]} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
      console.log(key, 'shots', r.shots.length, 'err', r.console.length + r.pageErrors.length, 'fail', r.failed.length, 'ovf', r.overflow.scrollWidth > r.overflow.clientWidth);
      await p.close();
    }
    await ctx.close();
  }
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  await b.close();
})();
