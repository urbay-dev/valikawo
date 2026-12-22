process.env.VALIKA_TEST_DB = 'memory';
process.env.VALIKA_ADMIN_PASSWORD = require('node:crypto').randomUUID();
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const db = require('./db.js');
const server = require('./server.js');

// 1. SQLite Database Checks
const siteData = db.getData();
assert.strictEqual(typeof siteData.phone, 'string');
assert(siteData.hero && siteData.hero.title, 'SQLite must have hero title');
assert(Array.isArray(siteData.packages) && siteData.packages.length > 0, 'SQLite must have packages');

const testLead = db.addLead({ name: 'Test Couple', date: '2026-11-20', guests: '250', status: 'Baru' });
assert(testLead.id > 0, 'db.addLead must return inserted id');

db.updateLeadStatus(testLead.id, 'Dihubungi');
const leadsAfterUpdate = db.getLeads();
const updatedLead = leadsAfterUpdate.find(l => l.id === testLead.id);
assert(updatedLead && updatedLead.status === 'Dihubungi', 'Lead status must update');

db.deleteLead(testLead.id);
assert(!db.getLeads().some(l => l.id === testLead.id), 'Lead must be deleted');

// Employee SQLite Checks
const initialEmployees = db.getEmployees();
assert(Array.isArray(initialEmployees) && initialEmployees.length === 0, 'Employees table must be initialized');

const newEmp = db.addEmployee({ name: 'Test Employee', role: 'Documentation & Media', phone: '00000000000', status: 'Aktif' });
assert(newEmp.id > 0, 'db.addEmployee must return inserted id');

db.updateEmployee(newEmp.id, { name: 'Test Employee', role: 'Documentation & Media', phone: '00000000000', status: 'Non-aktif' });
const empCheck = db.getEmployees().find(e => e.id === newEmp.id);
assert(empCheck && empCheck.status === 'Non-aktif', 'Employee status must update');

db.deleteEmployee(newEmp.id);
assert(!db.getEmployees().some(e => e.id === newEmp.id), 'Employee must be deleted');

// Auth SQLite Checks
assert(db.verifyUser('admin', process.env.VALIKA_ADMIN_PASSWORD) === true, 'Default admin password must verify');
assert(db.verifyUser('admin', 'wrongpass') === false, 'Wrong password must fail');

const token = db.createSession('admin');
assert(typeof token === 'string' && token.length > 0, 'Session token must be created');
assert(db.validateSession(token) === true, 'Session token must be valid');
db.destroySession(token);
assert(db.validateSession(token) === false, 'Destroyed token must be invalid');

// 2. React Entry & Dist Check
assert(fs.existsSync('./dist/index.html'), 'dist/index.html must exist after build');
assert(fs.existsSync('./src/App.jsx'), 'src/App.jsx must exist');
assert(fs.existsSync('./src/main.jsx'), 'src/main.jsx must exist');

// 3. Server HTTP API integration
const TEST_PORT = 4123;
server.listen(TEST_PORT, async () => {
  try {
    const resData = await fetch(`http://localhost:${TEST_PORT}/api/data`);
    const json = await resData.json();
    assert.strictEqual(json.hero.title, siteData.hero.title, 'API /api/data must return title from SQLite');

    // Test Login API
    const failLogin = await fetch(`http://localhost:${TEST_PORT}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'wrongpassword' })
    });
    assert.strictEqual(failLogin.status, 401, 'Invalid login must return 401');

    const successLogin = await fetch(`http://localhost:${TEST_PORT}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: process.env.VALIKA_ADMIN_PASSWORD })
    });
    assert.strictEqual(successLogin.status, 200, 'Valid login must return 200');
    const loginData = await successLogin.json();
    assert(loginData.token, 'Login must return auth token');

    const meRes = await fetch(`http://localhost:${TEST_PORT}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${loginData.token}` }
    });
    assert.strictEqual(meRes.status, 200, 'Auth check must return 200 with valid token');

    const logoutRes = await fetch(`http://localhost:${TEST_PORT}/api/logout`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${loginData.token}` }
    });
    assert.strictEqual(logoutRes.status, 200, 'Logout must succeed');

    const meAfterLogout = await fetch(`http://localhost:${TEST_PORT}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${loginData.token}` }
    });
    assert.strictEqual(meAfterLogout.status, 401, 'Token must be invalid after logout');

    const adminHtmlRes = await fetch(`http://localhost:${TEST_PORT}/admin`);
    assert.strictEqual(adminHtmlRes.status, 200, 'Direct /admin route must serve 200 SPA fallback');
    const adminHtmlText = await adminHtmlRes.text();
    assert(adminHtmlText.includes('id="root"'), '/admin must serve index.html with root div');

    server.close();
    console.log('All React, SQLite Auth, Leads & Employees tests passed.');
    process.exit(0);
  } catch (err) {
    server.close();
    console.error('Test failed:', err);
    process.exit(1);
  }
});
