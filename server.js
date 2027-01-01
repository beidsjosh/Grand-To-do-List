// Josh's Grand Todo List - tiny server. No dependencies, just Node 18+.
// Serves index.html and stores the list in one JSON file.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'todo.json');
const AUTH_USER = process.env.AUTH_USER;   // optional basic auth
const AUTH_PASS = process.env.AUTH_PASS;

const STATIC = {
  '/favicon.svg': 'image/svg+xml',
  '/apple-touch-icon.png': 'image/png',
  '/icon-192.png': 'image/png',
  '/icon-512.png': 'image/png',
  '/manifest.webmanifest': 'application/manifest+json'
};

function readData() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch (e) { return { rev: 0, sections: null }; }
}
function writeData(obj) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));
  fs.renameSync(tmp, FILE);              // atomic replace, no half-written file
}
function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function authorised(req) {
  if (!AUTH_USER) return true;
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [u, p] = Buffer.from(h.slice(6), 'base64').toString().split(/:(.*)/s);
  return u === AUTH_USER && p === AUTH_PASS;
}

http.createServer((req, res) => {
  if (!authorised(req)) {
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Todo"' });
    return res.end('Login required');
  }
  const url = req.url.split('?')[0];

  if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
    return fs.readFile(path.join(__dirname, 'index.html'), (err, buf) =>
      err ? send(res, 500, 'index.html missing', 'text/plain') : send(res, 200, buf, 'text/html; charset=utf-8'));
  }
  if (req.method === 'GET' && STATIC[url]) {
    return fs.readFile(path.join(__dirname, url.slice(1)), (err, buf) =>
      err ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, buf, STATIC[url]));
  }
  if (url === '/api/data' && req.method === 'GET') {
    return send(res, 200, readData());
  }
  if (url === '/api/data' && req.method === 'PUT') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
    req.on('end', () => {
      let incoming;
      try { incoming = JSON.parse(body); } catch (e) { return send(res, 400, { error: 'bad json' }); }
      if (!incoming || !Array.isArray(incoming.sections)) return send(res, 400, { error: 'bad data' });
      const current = readData();
      if (incoming.rev !== current.rev) return send(res, 409, current);   // changed elsewhere
      const buy = Array.isArray(incoming.buy) ? incoming.buy : (current.buy || []);
      const groceries = Array.isArray(incoming.groceries) ? incoming.groceries : (current.groceries || []);
      const next = { rev: current.rev + 1, sections: incoming.sections, buy, groceries };
      writeData(next);
      send(res, 200, { rev: next.rev });
    });
    return;
  }
  send(res, 404, 'Not found', 'text/plain');
}).listen(PORT, () => console.log('Todo list on port ' + PORT + ', data in ' + FILE));
