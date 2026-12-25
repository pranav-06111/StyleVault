import readline from 'node:readline';

const DEFAULT_API_BASE = 'https://pranav-06111-stylevault.onrender.com/api/v1';

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }
  update(res) {
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const raw of setCookies) {
      const [pair] = raw.split(';');
      const eq = pair.indexOf('=');
      if (eq > 0) {
        const k = pair.slice(0, eq).trim();
        const v = pair.slice(eq + 1).trim();
        if (v === '') this.cookies.delete(k);
        else this.cookies.set(k, v);
      }
    }
  }
  header() {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }
  csrf() {
    return this.cookies.get('csrf_token') || '';
  }
}

function askQuestion(rl, prompt) {
  return new Promise((resolve) => rl.question(prompt, resolve));
}

function askHiddenPassword(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('Interactive TTY is required for hidden password entry.'));
      return;
    }
    process.stdout.write(prompt);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    function onData(char) {
      if (char === '\r' || char === '\n' || char === '\u0004') {
        stdin.setRawMode(wasRaw);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(value);
      } else if (char === '\u0003') {
        stdin.setRawMode(wasRaw);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        reject(new Error('Cancelled by user.'));
      } else if (char === '\u007f' || char === '\b') {
        if (value.length > 0) value = value.slice(0, -1);
      } else {
        value += char;
      }
    }
    stdin.on('data', onData);
  });
}

async function apiFetch(baseUrl, jar, path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  const cookieHeader = jar.header();
  if (cookieHeader) headers.Cookie = cookieHeader;
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes((opts.method || 'GET').toUpperCase()) && jar.csrf()) {
    headers['X-CSRF-Token'] = jar.csrf();
  }
  const res = await fetch(`${baseUrl}${path}`, { ...opts, headers });
  jar.update(res);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json };
}

function assertOk(cond, label, status) {
  if (!cond) {
    throw new Error(`${label} failed (HTTP ${status})`);
  }
  console.log(`✔ ${label} (HTTP ${status})`);
}

async function main() {
  const baseUrl = (process.argv[2] || DEFAULT_API_BASE).replace(/\/+$/, '');
  console.log(`Verifying live authentication flow against ${baseUrl}`);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  let email;
  try {
    email = (await askQuestion(rl, 'Owner email: ')).trim();
  } finally {
    rl.close();
  }
  const password = await askHiddenPassword('Owner password (hidden): ');

  const jar = new CookieJar();

  const loginRes = await apiFetch(baseUrl, jar, '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assertOk(loginRes.status === 200, 'POST /auth/login', loginRes.status);

  const meRes = await apiFetch(baseUrl, jar, '/auth/me');
  assertOk(meRes.status === 200 && Boolean(meRes.json?.data?.user?.id), 'GET /auth/me (authenticated)', meRes.status);

  const dashRes = await apiFetch(baseUrl, jar, '/dashboard');
  assertOk(dashRes.status === 200, 'GET /dashboard', dashRes.status);

  const clothRes = await apiFetch(baseUrl, jar, '/clothing');
  assertOk(clothRes.status === 200, 'GET /clothing', clothRes.status);

  const outfitsRes = await apiFetch(baseUrl, jar, '/outfits');
  assertOk(outfitsRes.status === 200, 'GET /outfits', outfitsRes.status);

  const refreshRes = await apiFetch(baseUrl, jar, '/auth/refresh', { method: 'POST' });
  assertOk(refreshRes.status === 200, 'POST /auth/refresh (rotation)', refreshRes.status);

  const meAfterRefresh = await apiFetch(baseUrl, jar, '/auth/me');
  assertOk(meAfterRefresh.status === 200, 'GET /auth/me (after refresh)', meAfterRefresh.status);

  const logoutRes = await apiFetch(baseUrl, jar, '/auth/logout', { method: 'POST' });
  assertOk(logoutRes.status === 200, 'POST /auth/logout', logoutRes.status);

  const meAfterLogout = await apiFetch(baseUrl, jar, '/auth/me');
  assertOk(meAfterLogout.status === 401, 'GET /auth/me rejected after logout', meAfterLogout.status);

  console.log('ALL LIVE AUTHENTICATION CHECKS PASSED.');
}

main().catch((err) => {
  console.error('Live auth verification failed:', err.message);
  process.exit(1);
});
