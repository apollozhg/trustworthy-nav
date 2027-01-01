import http from 'node:http';
import crypto from 'node:crypto';
import { getPage, listPages, verifyPassword } from './store.js';
import { publicView, pageVisibility } from './visibility.js';
import {
  renderPage, renderGate, renderPrivate, renderNotFound, renderIndex,
} from './render.js';

function cookieName(slug) {
  return `tn_${slug.replace(/[^a-z0-9-]/gi, '')}`;
}

function unlockToken(page) {
  // 口令校验通过后的凭证：与口令摘要绑定，改口令即全部失效。
  return crypto.createHash('sha256').update(`trustnav:${page.slug}:${page.password_hash || ''}`).digest('hex').slice(0, 32);
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

// 口令解锁失败限速：同一 slug 连续失败 5 次锁 60 秒（内存实现，重启即清）。
const UNLOCK_MAX_FAILS = 5;
const UNLOCK_LOCK_MS = 60 * 1000;
const unlockState = new Map();

function unlockLocked(slug, now = Date.now()) {
  const item = unlockState.get(slug);
  if (!item) return 0;
  if (item.until > now) return Math.ceil((item.until - now) / 1000);
  if (item.until && item.until <= now) unlockState.delete(slug);
  return 0;
}

function recordUnlockFail(slug, now = Date.now()) {
  const item = unlockState.get(slug) || { fails: 0, until: 0 };
  item.fails += 1;
  if (item.fails >= UNLOCK_MAX_FAILS) {
    item.fails = 0;
    item.until = now + UNLOCK_LOCK_MS;
  }
  unlockState.set(slug, item);
}

export function resetUnlockState() {
  unlockState.clear();
}

function send(res, status, body, headers = {}) {
  const payload = Buffer.from(body, 'utf8');
  res.writeHead(status, {
    'content-type': 'text/html; charset=utf-8',
    'content-length': payload.length,
    'x-content-type-options': 'nosniff',
    ...headers,
  });
  res.end(payload);
}

function sendJson(res, status, data, headers = {}) {
  const payload = Buffer.from(JSON.stringify(data, null, 2), 'utf8');
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': payload.length,
    'x-content-type-options': 'nosniff',
    ...headers,
  });
  res.end(payload);
}

function readBody(req, limit = 4096) {
  return new Promise((resolve) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        req.destroy();
        resolve('');
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => resolve(''));
  });
}

export function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  if (pathname === '/healthz') return sendJson(res, 200, { ok: true });

  if (pathname === '/') {
    return send(res, 200, renderIndex(listPages()));
  }

  const pageMatch = pathname.match(/^\/p\/([A-Za-z0-9-]+)$/);
  const unlockMatch = pathname.match(/^\/p\/([A-Za-z0-9-]+)\/unlock$/);
  const apiMatch = pathname.match(/^\/api\/p\/([A-Za-z0-9-]+)$/);

  if (unlockMatch && req.method === 'POST') {
    const slug = unlockMatch[1].toLowerCase();
    const page = getPage(slug);
    if (!page) return send(res, 404, renderNotFound());
    return readBody(req).then((raw) => {
      const locked = unlockLocked(slug);
      if (locked > 0) {
        return send(res, 429, renderGate({ slug, brand: page.theme_color, error: `尝试过于频繁，请 ${locked} 秒后再试。` }), {
          'retry-after': String(locked),
          'cache-control': 'no-store',
        });
      }
      const form = new URLSearchParams(raw);
      const password = form.get('password') || '';
      if (!verifyPassword(password, page.password_hash)) {
        recordUnlockFail(slug);
        return send(res, 401, renderGate({ slug, brand: page.theme_color, error: '口令不正确，请重试。' }));
      }
      unlockState.delete(slug);
      const token = unlockToken(page);
      return send(res, 303, '', {
        location: `/p/${slug}/`,
        'set-cookie': `${cookieName(slug)}=${token}; Path=/p/${slug}; HttpOnly; SameSite=Lax; Max-Age=604800`,
      });
    });
  }

  if (pageMatch || apiMatch) {
    const slug = (pageMatch ? pageMatch[1] : apiMatch[1]).toLowerCase();
    const page = getPage(slug);
    if (!page) {
      return apiMatch ? sendJson(res, 404, { ok: false, error: 'not_found' }) : send(res, 404, renderNotFound());
    }
    const visibility = pageVisibility(page);
    const cookies = parseCookies(req.headers.cookie);
    const unlocked = visibility === 'password' && cookies[cookieName(slug)] === unlockToken(page);

    if (apiMatch) {
      if (visibility === 'private') return sendJson(res, 403, { ok: false, error: 'private_page' });
      if (visibility === 'password' && !unlocked) return sendJson(res, 401, { ok: false, error: 'password_required' });
      return sendJson(res, 200, { ok: true, item: publicView(page, { unlocked }) }, {
        ...(visibility === 'public' ? {} : { 'x-robots-tag': 'noindex' }),
      });
    }

    if (visibility === 'private') return send(res, 403, renderPrivate(), { 'x-robots-tag': 'noindex' });
    if (visibility === 'password' && !unlocked) {
      return send(res, 200, renderGate({ slug, brand: page.theme_color }), {
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex',
      });
    }
    return send(res, 200, renderPage(publicView(page, { unlocked })), {
      ...(visibility === 'public' ? {} : { 'cache-control': 'private, max-age=60', 'x-robots-tag': 'noindex' }),
    });
  }

  return send(res, 404, renderNotFound());
}

export function createServer() {
  return http.createServer(handler);
}
