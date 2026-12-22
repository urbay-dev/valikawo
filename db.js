const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const crypto = require('node:crypto');
const initialData = require('./data.js');

const dbPath = path.join(__dirname, 'valika.db');
const db = new DatabaseSync(process.env.VALIKA_TEST_DB === 'memory' ? ':memory:' : dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    date TEXT,
    guests TEXT,
    status TEXT DEFAULT 'Baru',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    phone TEXT,
    status TEXT DEFAULT 'Aktif',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );
  CREATE TABLE IF NOT EXISTS users (
    username TEXT PRIMARY KEY,
    password_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );
`);

try {
  db.exec("ALTER TABLE leads ADD COLUMN status TEXT DEFAULT 'Baru'");
} catch (e) {}

const getStmt = db.prepare('SELECT value FROM config WHERE key = ?');
const setStmt = db.prepare('INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)');

if (!getStmt.get('site_data')) {
  setStmt.run('site_data', JSON.stringify(initialData));
}

function getData() {
  const row = getStmt.get('site_data');
  return row ? JSON.parse(row.value) : initialData;
}

function saveData(data) {
  setStmt.run('site_data', JSON.stringify(data));
  return data;
}

function resetData() {
  setStmt.run('site_data', JSON.stringify(initialData));
  return initialData;
}

// Leads CRUD
const columns = db.prepare('PRAGMA table_info(leads)').all();
for (const field of ['contact', 'packageName']) {
  if (!columns.some(column => column.name === field)) {
    db.exec("ALTER TABLE leads ADD COLUMN " + field + " TEXT DEFAULT ''");
  }
}

const addLeadStmt = db.prepare('INSERT INTO leads (name, date, guests, status, contact, packageName) VALUES (?, ?, ?, ?, ?, ?)');
function addLead({ name, date, guests, contact = '', packageName = '', status = 'Baru' }) {
  const result = addLeadStmt.run(name || '', date || '', String(guests || ''), status, String(contact), String(packageName));
  return { id: Number(result.lastInsertRowid), name, date, guests, status };
}

const getLeadsStmt = db.prepare('SELECT * FROM leads ORDER BY id DESC');
function getLeads() {
  return getLeadsStmt.all();
}

const deleteLeadStmt = db.prepare('DELETE FROM leads WHERE id = ?');
function deleteLead(id) {
  return deleteLeadStmt.run(Number(id));
}

const updateLeadStatusStmt = db.prepare('UPDATE leads SET status = ? WHERE id = ?');
function updateLeadStatus(id, status) {
  return updateLeadStatusStmt.run(status, Number(id));
}

// Employees CRUD
const getEmployeesStmt = db.prepare('SELECT * FROM employees ORDER BY id DESC');
function getEmployees() {
  return getEmployeesStmt.all();
}

const addEmployeeStmt = db.prepare('INSERT INTO employees (name, role, phone, status) VALUES (?, ?, ?, ?)');
function addEmployee({ name, role, phone, status = 'Aktif' }) {
  const result = addEmployeeStmt.run(name || '', role || '', phone || '', status);
  return { id: Number(result.lastInsertRowid), name, role, phone, status };
}

const updateEmployeeStmt = db.prepare('UPDATE employees SET name = ?, role = ?, phone = ?, status = ? WHERE id = ?');
function updateEmployee(id, { name, role, phone, status }) {
  return updateEmployeeStmt.run(name, role, phone, status, Number(id));
}

const deleteEmployeeStmt = db.prepare('DELETE FROM employees WHERE id = ?');
function deleteEmployee(id) {
  return deleteEmployeeStmt.run(Number(id));
}

// Auth & Users
function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

const getUserStmt = db.prepare('SELECT * FROM users WHERE username = ?');
const addUserStmt = db.prepare('INSERT OR REPLACE INTO users (username, password_hash) VALUES (?, ?)');
if (process.env.VALIKA_ADMIN_PASSWORD && !getUserStmt.get('admin')) {
  addUserStmt.run('admin', hashPassword(process.env.VALIKA_ADMIN_PASSWORD));
}

function verifyUser(username, password) {
  const user = getUserStmt.get(username);
  if (!user) return false;
  return user.password_hash === hashPassword(password);
}

const addSessionStmt = db.prepare('INSERT INTO sessions (token, username) VALUES (?, ?)');
const getSessionStmt = db.prepare('SELECT * FROM sessions WHERE token = ?');
const deleteSessionStmt = db.prepare('DELETE FROM sessions WHERE token = ?');

function createSession(username) {
  const token = crypto.randomBytes(24).toString('hex');
  addSessionStmt.run(token, username);
  return token;
}

function validateSession(token) {
  if (!token) return false;
  return !!getSessionStmt.get(token);
}

function destroySession(token) {
  if (!token) return;
  deleteSessionStmt.run(token);
}

module.exports = {
  db,
  getData,
  saveData,
  resetData,
  addLead,
  getLeads,
  deleteLead,
  updateLeadStatus,
  getEmployees,
  addEmployee,
  updateEmployee,
  deleteEmployee,
  verifyUser,
  createSession,
  validateSession,
  destroySession
};
