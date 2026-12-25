// D6 crops: node tools/d6-crops.js  (before = untouched copy on :8081, after = working copy on :8080)
const { chromium } = require('H:/Site-Clones/tools/node_modules/playwright-core');
const SHOTS = [['montro', 'montro-residence.html', '.mr-tb dt'], ['elite', 'elite-west.html', '.ew-stops li'], ['pavia', 'pavia.html', '.pv-plans-h .pv-k'], ['footer', 'about.html', '.foot-bot .f-note']];
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
  for (const [name, page, sel] of SHOTS) for (const [tag, port] of [['before', 8081], ['after', 8080]]) {
    await p.goto(`http://localhost:${port}/t-developments-website/${page}`, { waitUntil: 'load' }); await p.waitForTimeout(3500);
    const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(2500);
    await p.evaluate(s => { document.querySelectorAll(s).forEach(e => { e.style.opacity = 1; e.style.visibility = 'visible'; e.style.transform = 'none'; }); }, sel);
    const box = await el.boundingBox(); if (!box) { console.log('no box', name, tag); continue; }
    const pad = 24; await p.screenshot({ path: `docs/d6/${name}-${tag}.png`, clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: Math.min(560, box.width + pad * 2), height: box.height + pad * 2 } });
    console.log(name, tag, await el.evaluate(e => getComputedStyle(e).color));
  }
  await b.close();
})();
