// Median summary of Lighthouse runs: node docs/lighthouse/summ.js <dir>
const fs = require('fs'), path = require('path'); const dir = process.argv[2];
const g = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f))); if (j.runtimeError || !j.categories.performance.score) continue;
  const k = f.replace(/-\d\.json$/, '').replace('.json', ''); const a = j.audits, c = j.categories;
  (g[k] = g[k] || []).push({ perf: c.performance.score * 100, a11y: c.accessibility ? c.accessibility.score * 100 : null, fcp: a['first-contentful-paint'].numericValue / 1000, lcp: a['largest-contentful-paint'].numericValue / 1000, tbt: a['total-blocking-time'].numericValue, cls: a['cumulative-layout-shift'].numericValue, si: a['speed-index'].numericValue / 1000, kb: a['total-byte-weight'].numericValue / 1024 });
}
const med = (xs, k) => { const v = xs.map(x => x[k]).filter(x => x !== null).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
console.log('| page | runs | perf | a11y | FCP s | LCP s | TBT ms | CLS | SI s | weight KB |'); console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const k of Object.keys(g).sort()) { const x = g[k]; console.log(`| ${k} | ${x.length} | ${Math.round(med(x, 'perf'))} | ${med(x, 'a11y') === null ? '-' : Math.round(med(x, 'a11y'))} | ${med(x, 'fcp').toFixed(1)} | ${med(x, 'lcp').toFixed(1)} | ${Math.round(med(x, 'tbt'))} | ${med(x, 'cls').toFixed(3)} | ${med(x, 'si').toFixed(1)} | ${Math.round(med(x, 'kb'))} |`); }
