const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const db = require('./db.js');

const PORT = process.env.PORT || 3000;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jsx': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

function getAuthToken(req) {
  const auth = req.headers['authorization'] || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  // Auth Routes
  if (pathname === '/api/login' && req.method === 'POST') {
    try {
      const { username, password } = await readBody(req);
      if (db.verifyUser(username, password)) {
        const token = db.createSession(username);
        return sendJson(res, 200, { ok: true, token, username });
      }
      return sendJson(res, 401, { error: 'Username atau password salah' });
    } catch (e) {
      return sendJson(res, 400, { error: 'Invalid request' });
    }
  }

  if (pathname === '/api/logout' && req.method === 'POST') {
    const token = getAuthToken(req);
    if (token) db.destroySession(token);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const token = getAuthToken(req);
    if (token && db.validateSession(token)) {
      return sendJson(res, 200, { ok: true, authenticated: true });
    }
    return sendJson(res, 401, { ok: false, authenticated: false });
  }

  if (pathname === '/api/data') {
    if (req.method === 'GET') {
      return sendJson(res, 200, db.getData());
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      try {
        const body = await readBody(req);
        const saved = db.saveData(body);
        return sendJson(res, 200, { ok: true, data: saved });
      } catch (e) {
        return sendJson(res, 400, { error: 'Invalid JSON' });
      }
    }
  }

  if (pathname === '/api/data/reset' && req.method === 'POST') {
    const data = db.resetData();
    return sendJson(res, 200, { ok: true, data });
  }

  if (pathname === '/api/leads') {
    if (req.method === 'GET') {
      const token = getAuthToken(req);
      if (!token || !db.validateSession(token)) return sendJson(res, 401, { error: 'Login diperlukan' });
      return sendJson(res, 200, db.getLeads());
    }
    if (req.method === 'POST') {
      try {
        const body = await readBody(req);
        const lead = db.addLead(body);
        return sendJson(res, 201, { ok: true, lead });
      } catch (e) {
        return sendJson(res, 400, { error: 'Invalid lead data' });
      }
    }
  }

  const leadMatch = pathname.match(/^\/api\/leads\/(\d+)$/);
  if (leadMatch) {
    const leadId = leadMatch[1];
    if (req.method === 'DELETE') {
      db.deleteLead(leadId);
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'PATCH') {
      try {
        const body = await readBody(req);
        db.updateLeadStatus(leadId, body.status || 'Dihubungi');
        return sendJson(res, 200, { ok: true });
      } catch (e) {
        return sendJson(res, 400, { error: 'Invalid update' });
      }
    }
  }

  if (pathname === '/api/employees') {
    if (req.method === 'GET') {
      return sendJson(res, 200, db.getEmployees());
    }
    if (req.method === 'POST') {
      try {
        const body = await readBody(req);
        const emp = db.addEmployee(body);
        return sendJson(res, 201, { ok: true, employee: emp });
      } catch (e) {
        return sendJson(res, 400, { error: 'Invalid employee data' });
      }
    }
  }

  const empMatch = pathname.match(/^\/api\/employees\/(\d+)$/);
  if (empMatch) {
    const empId = empMatch[1];
    if (req.method === 'DELETE') {
      db.deleteEmployee(empId);
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'PUT' || req.method === 'PATCH') {
      try {
        const body = await readBody(req);
        db.updateEmployee(empId, body);
        return sendJson(res, 200, { ok: true });
      } catch (e) {
        return sendJson(res, 400, { error: 'Invalid update' });
      }
    }
  }

  const distDir = path.join(__dirname, 'dist');
  const targetDir = fs.existsSync(distDir) ? distDir : __dirname;
  let filePath = path.join(targetDir, pathname === '/' ? 'index.html' : pathname);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(targetDir, 'index.html');
  }

  if (fs.existsSync(filePath)) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    return fs.createReadStream(filePath).pipe(res);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = server;
