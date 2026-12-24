// Local preview: node serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname, port = +process.argv[2] || 8896;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
http.createServer((q, r) => {
  let f; try { f = path.join(root, decodeURIComponent(q.url.split('?')[0])); } catch { r.writeHead(400).end(); return; }
  if (f.endsWith(path.sep)) f += 'index.html';
  if (!f.startsWith(root + path.sep) || !types[path.extname(f)]) { r.writeHead(404).end(); return; }
  fs.readFile(f, (e, d) => { if (e) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': types[path.extname(f)], 'Cache-Control': 'no-store' }).end(d); });
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
