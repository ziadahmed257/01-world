// API layer — يحاول الباك الحقيقي الأول، ولو مش موجود يشتغل في وضع تجريبي
// (localStorage) عشان التجربة على Vercel المجاني تشتغل من غير سيرفر.
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const DEMO_SERVICES = [
  { id: 'svc-marketing', name: 'التسويق والإعلانات', desc: 'خطة وإعلانات توصل لجمهورك على المنصات.', color: '#0E3A43' },
  { id: 'svc-brand', name: 'الهوية البصرية', desc: 'لوجو وألوان وخطوط تخلي بيزنسك يتعرف عليه من أول نظرة.', color: '#FF8A70' },
  { id: 'svc-content', name: 'التصوير والمحتوى', desc: 'صور وفيديوهات وريلز بتحكي قصة شغلك.', color: '#8FD6C4' },
  { id: 'svc-web', name: 'مواقع وأنظمة', desc: 'مواقع وتطبيقات وأدوات تنظم شغلك.', color: '#092830' },
];

function demoGet(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function demoSet(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

async function call(path, opts = {}) {
  if (!BASE) throw new Error('no-backend');
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'حصلت مشكلة، جرّب تاني');
  return data;
}

export const isDemoMode = !BASE;

export async function getServices() {
  try {
    const d = await call('/api/services');
    return d.services;
  } catch {
    return demoGet('ow_services', DEMO_SERVICES);
  }
}

export async function registerClient(payload) {
  try {
    return await call('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
  } catch (e) {
    if (BASE) throw e;
    // وضع تجريبي
    const clients = demoGet('ow_clients', []);
    if (clients.some((c) => c.email.toLowerCase() === payload.email.toLowerCase())) {
      throw new Error('الميل ده مسجل قبل كده — جرّب تسجيل الدخول');
    }
    const client = { id: 'cl_demo_' + Date.now(), ...payload, createdAt: new Date().toISOString() };
    delete client.password;
    clients.push({ ...client, password: payload.password });
    demoSet('ow_clients', clients);
    const requests = demoGet('ow_requests', []);
    requests.push({ id: 'rq_demo_' + Date.now(), clientId: client.id, name: client.name, company: client.company, services: client.services, requestType: client.requestType, phone: client.phone, email: client.email, status: 'جديد', createdAt: new Date().toISOString() });
    demoSet('ow_requests', requests);
    return { ok: true, token: 'demo:' + client.id, client };
  }
}

export async function loginClient({ email, password }) {
  try {
    return await call('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  } catch (e) {
    if (BASE) throw e;
    const clients = demoGet('ow_clients', []);
    const c = clients.find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password);
    if (!c) throw new Error('الميل أو كلمة السر غلط');
    const { password: _p, ...safe } = c;
    return { ok: true, token: 'demo:' + c.id, client: safe };
  }
}

export async function myRequests(token) {
  try {
    return (await call('/api/requests/mine', { headers: { Authorization: 'Bearer ' + token } })).requests;
  } catch {
    const id = String(token || '').replace('demo:', '');
    return demoGet('ow_requests', []).filter((r) => r.clientId === id);
  }
}

export async function submitRequest(token, payload) {
  try {
    return await call('/api/requests', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify(payload) });
  } catch (e) {
    if (BASE) throw e;
    const id = String(token || '').replace('demo:', '');
    const clients = demoGet('ow_clients', []);
    const c = clients.find((x) => x.id === id) || {};
    const requests = demoGet('ow_requests', []);
    const r = { id: 'rq_demo_' + Date.now(), clientId: id, name: c.name, company: c.company, services: payload.services, requestType: payload.requestType, phone: c.phone, email: c.email, notes: payload.notes || '', status: 'جديد', createdAt: new Date().toISOString() };
    requests.push(r);
    demoSet('ow_requests', requests);
    return { ok: true, request: r };
  }
}

export async function adminLogin({ username, password }) {
  try {
    return await call('/api/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) });
  } catch (e) {
    if (BASE) throw e;
    if (username === 'admin' && password === 'admin123') return { ok: true, token: 'demo-admin' };
    throw new Error('بيانات الأدمن غلط');
  }
}

export async function adminData(token) {
  try {
    const [reqs, clients, services] = await Promise.all([
      call('/api/admin/requests', { headers: { Authorization: 'Bearer ' + token } }),
      call('/api/admin/clients', { headers: { Authorization: 'Bearer ' + token } }),
      call('/api/admin/services', { headers: { Authorization: 'Bearer ' + token } }),
    ]);
    return { requests: reqs.requests, clients: clients.clients, services: services.services };
  } catch {
    return {
      requests: demoGet('ow_requests', []).slice().reverse(),
      clients: demoGet('ow_clients', []).map(({ password: _p, ...c }) => c),
      services: demoGet('ow_services', DEMO_SERVICES),
    };
  }
}

export async function adminAddService(token, svc) {
  try {
    return await call('/api/admin/services', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify(svc) });
  } catch (e) {
    if (BASE) throw e;
    const services = demoGet('ow_services', DEMO_SERVICES);
    const s = { id: 'svc_demo_' + Date.now(), ...svc };
    services.push(s);
    demoSet('ow_services', services);
    return { ok: true, service: s };
  }
}

export async function adminDeleteService(token, id) {
  try {
    return await call('/api/admin/services/' + id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } });
  } catch (e) {
    if (BASE) throw e;
    demoSet('ow_services', demoGet('ow_services', DEMO_SERVICES).filter((s) => s.id !== id));
    return { ok: true };
  }
}

export async function adminSetStatus(token, id, status) {
  try {
    return await call('/api/admin/requests/' + id + '/status', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify({ status }) });
  } catch (e) {
    if (BASE) throw e;
    const requests = demoGet('ow_requests', []);
    const r = requests.find((x) => x.id === id);
    if (r) r.status = status;
    demoSet('ow_requests', requests);
    return { ok: true, request: r };
  }
}
