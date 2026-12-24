// Static server with gzip (like GitHub Pages) for local Lighthouse runs: node tools/serve.js <root> <port> [prefix]
// Serves <root> under /<prefix>/ so paths match https://<user>.github.io/t-developments-website/.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const [root, port = 8080, prefix = 't-developments-website'] = process.argv.slice(2);
const T = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf', mp4: 'video/mp4', woff2: 'font/woff2', xml: 'application/xml', txt: 'text/plain', webmanifest: 'application/manifest+json' };
http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]);
  if (!u.startsWith('/' + prefix)) { r.writeHead(302, { Location: '/' + prefix + '/' }); return r.end(); }
  u = u.slice(prefix.length + 1) || '/';
  let f = path.join(root, u); if (u.endsWith('/')) f = path.join(f, 'index.html');
  fs.stat(f, (e, s) => {
    if (e || !s.isFile()) { r.writeHead(404, { 'Content-Type': T.html }); return fs.createReadStream(path.join(root, '404.html')).pipe(r); }
    const ext = path.extname(f).slice(1), type = T[ext] || 'application/octet-stream';
    const h = { 'Content-Type': type, 'Cache-Control': 'max-age=600', 'Access-Control-Allow-Origin': '*' };
    if (/text|javascript|json|svg|xml|manifest/.test(type) && /gzip/.test(q.headers['accept-encoding'] || '')) { h['Content-Encoding'] = 'gzip'; r.writeHead(200, h); fs.createReadStream(f).pipe(zlib.createGzip()).pipe(r); }
    else if (q.headers.range && ext === 'mp4') { const [a, b] = q.headers.range.replace('bytes=', '').split('-'); const st = +a, en = b ? +b : s.size - 1; r.writeHead(206, { ...h, 'Content-Range': `bytes ${st}-${en}/${s.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': en - st + 1 }); fs.createReadStream(f, { start: st, end: en }).pipe(r); }
    else { h['Content-Length'] = s.size; r.writeHead(200, h); fs.createReadStream(f).pipe(r); }
  });
}).listen(port, () => console.log(`serving ${root} at http://localhost:${port}/${prefix}/`));
