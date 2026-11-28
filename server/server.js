// 01 World — Backend (trial)
// Node + Express, JSON file storage (server/data/db.json).
// No paid DB, no secrets in code. Admin login is env-based, trial defaults only.
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_FILE = path.join(__dirname, 'data', 'db.json');
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ---------- storage ----------
const SEED_SERVICES = [
  { id: 'svc-marketing', name: 'التسويق والإعلانات', desc: 'خطة وإعلانات توصل لجمهورك على المنصات.', color: '#0E3A43' },
  { id: 'svc-brand', name: 'الهوية البصرية', desc: 'لوجو وألوان وخطوط تخلي بيزنسك يتعرف عليه من أول نظرة.', color: '#FF8A70' },
  { id: 'svc-content', name: 'التصوير والمحتوى', desc: 'صور وفيديوهات وريلز بتحكي قصة شغلك.', color: '#8FD6C4' },
  { id: 'svc-web', name: 'مواقع وأنظمة', desc: 'مواقع وتطبيقات وأدوات تنظم شغلك.', color: '#092830' },
];

function loadDb() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { clients: [], requests: [], services: SEED_SERVICES };
  }
}
function saveDb(db) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
}
function hash(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}
function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
}
function tokenFor(kind, id) {
  return Buffer.from(`${kind}:${id}:${Date.now()}`).toString('base64');
}
function parseToken(req) {
  const h = req.headers.authorization || '';
  const raw = h.replace(/^Bearer\s+/i, '');
  if (!raw) return null;
  try {
    const [kind, id] = Buffer.from(raw, 'base64').toString('utf8').split(':');
    return { kind, id };
  } catch { return null; }
}
function requireAdmin(req, res, next) {
  const t = parseToken(req);
  if (!t || t.kind !== 'admin' || t.id !== ADMIN_USER) {
    return res.status(401).json({ ok: false, error: 'غير مصرح — دخول الأدمن فقط' });
  }
  next();
}

// ---------- public ----------
app.get('/api/health', (req, res) => res.json({ ok: true, service: '01-world-api' }));

app.get('/api/services', (req, res) => {
  res.json({ ok: true, services: loadDb().services });
});

// تسجيل عميل جديد — العملاء بس، مفيش تسجيل أدمن من الموقع
app.post('/api/auth/register', (req, res) => {
  const { name, company, services, requestType, phone, email, password } = req.body || {};
  const missing = [];
  if (!name) missing.push('الاسم');
  if (!company) missing.push('اسم الشركة أو المشروع أو المطعم');
  if (!phone) missing.push('رقم التليفون');
  if (!email) missing.push('الميل');
  if (!password || String(password).length < 6) missing.push('كلمة سر 6 حروف على الأقل');
  if (missing.length) return res.status(400).json({ ok: false, error: 'ناقص: ' + missing.join('، ') });
  if (!Array.isArray(services) || services.length === 0) {
    return res.status(400).json({ ok: false, error: 'اختار خدمة واحدة على الأقل' });
  }
  const validTypes = ['استشارة', 'عمل عقد شراكة', 'طلب خدمة محددة'];
  if (!validTypes.includes(requestType)) {
    return res.status(400).json({ ok: false, error: 'اختار نوع الطلب' });
  }
  const db = loadDb();
  if (db.clients.some((c) => c.email.toLowerCase() === String(email).toLowerCase())) {
    return res.status(409).json({ ok: false, error: 'الميل ده مسجل قبل كده — جرّب تسجيل الدخول' });
  }
  const client = {
    id: newId('cl'), name, company, services, requestType, phone, email,
    passwordHash: hash(password), createdAt: new Date().toISOString(),
  };
  db.clients.push(client);
  db.requests.push({
    id: newId('rq'), clientId: client.id, name, company, services, requestType, phone, email,
    status: 'جديد', createdAt: new Date().toISOString(),
  });
  saveDb(db);
  const { passwordHash: _h, ...safe } = client;
  res.json({ ok: true, token: tokenFor('client', client.id), client: safe });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const db = loadDb();
  const client = db.clients.find((c) => c.email.toLowerCase() === String(email || '').toLowerCase());
  if (!client || client.passwordHash !== hash(password || '')) {
    return res.status(401).json({ ok: false, error: 'الميل أو كلمة السر غلط' });
  }
  const { passwordHash: _h, ...safe } = client;
  res.json({ ok: true, token: tokenFor('client', client.id), client: safe });
});

// عميل يبعت طلب جديد (بعد تسجيل الدخول)
app.post('/api/requests', (req, res) => {
  const t = parseToken(req);
  if (!t || t.kind !== 'client') return res.status(401).json({ ok: false, error: 'سجّل دخولك الأول' });
  const db = loadDb();
  const client = db.clients.find((c) => c.id === t.id);
  if (!client) return res.status(401).json({ ok: false, error: 'الحساب مش موجود' });
  const { services, requestType, notes } = req.body || {};
  if (!Array.isArray(services) || services.length === 0) {
    return res.status(400).json({ ok: false, error: 'اختار خدمة واحدة على الأقل' });
  }
  const r = {
    id: newId('rq'), clientId: client.id, name: client.name, company: client.company,
    services, requestType: requestType || client.requestType, phone: client.phone, email: client.email,
    notes: notes || '', status: 'جديد', createdAt: new Date().toISOString(),
  };
  db.requests.push(r);
  saveDb(db);
  res.json({ ok: true, request: r });
});

app.get('/api/requests/mine', (req, res) => {
  const t = parseToken(req);
  if (!t || t.kind !== 'client') return res.status(401).json({ ok: false, error: 'سجّل دخولك الأول' });
  const db = loadDb();
  res.json({ ok: true, requests: db.requests.filter((r) => r.clientId === t.id) });
});

// ---------- admin (account manager) ----------
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    return res.json({ ok: true, token: tokenFor('admin', ADMIN_USER) });
  }
  res.status(401).json({ ok: false, error: 'بيانات الأدمن غلط' });
});

app.get('/api/admin/requests', requireAdmin, (req, res) => {
  res.json({ ok: true, requests: loadDb().requests.slice().reverse() });
});

app.get('/api/admin/clients', requireAdmin, (req, res) => {
  const clients = loadDb().clients.map(({ passwordHash: _h, ...c }) => c);
  res.json({ ok: true, clients: clients.slice().reverse() });
});

app.post('/api/admin/requests/:id/status', requireAdmin, (req, res) => {
  const db = loadDb();
  const r = db.requests.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ ok: false, error: 'الطلب مش موجود' });
  const allowed = ['جديد', 'قيد المراجعة', 'تم التواصل', 'مكتمل'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ ok: false, error: 'حالة مش صحيحة' });
  r.status = req.body.status;
  saveDb(db);
  res.json({ ok: true, request: r });
});

app.get('/api/admin/services', requireAdmin, (req, res) => {
  res.json({ ok: true, services: loadDb().services });
});

app.post('/api/admin/services', requireAdmin, (req, res) => {
  const { name, desc, color } = req.body || {};
  if (!name) return res.status(400).json({ ok: false, error: 'اكتب اسم الخدمة' });
  const db = loadDb();
  const svc = { id: newId('svc'), name, desc: desc || '', color: color || '#0E3A43' };
  db.services.push(svc);
  saveDb(db);
  res.json({ ok: true, service: svc });
});

app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const before = db.services.length;
  db.services = db.services.filter((s) => s.id !== req.params.id);
  if (db.services.length === before) return res.status(404).json({ ok: false, error: 'الخدمة مش موجودة' });
  saveDb(db);
  res.json({ ok: true });
});

// ---------- static fallback ----------
app.use((req, res) => res.status(404).json({ ok: false, error: 'المسار مش موجود' }));

app.listen(PORT, () => console.log(`01 World API on http://localhost:${PORT}`));
