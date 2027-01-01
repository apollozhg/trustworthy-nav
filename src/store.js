import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';

// 数据目录：默认 ./data，可用 TRUSTNAV_DATA 覆盖（测试用临时目录）。
export function dataDir() {
  return process.env.TRUSTNAV_DATA || path.join(process.cwd(), 'data');
}

function dbFile() {
  return path.join(dataDir(), 'pages.json');
}

const EMPTY = { version: 1, pages: [] };

export function readDb() {
  const file = dbFile();
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.pages)) return { ...EMPTY };
    return parsed;
  } catch {
    return { ...EMPTY };
  }
}

export function writeDb(db) {
  fs.mkdirSync(dataDir(), { recursive: true });
  const file = dbFile();
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(db, null, 2)}${os.EOL}`, 'utf8');
  fs.renameSync(tmp, file);
}

export function listPages() {
  return readDb().pages;
}

export function getPage(slug) {
  const clean = String(slug || '').trim().toLowerCase();
  return readDb().pages.find((page) => page.slug === clean) || null;
}

export function savePage(page) {
  const db = readDb();
  const clean = String(page.slug || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(clean)) {
    throw new Error('slug 只允许小写字母、数字和连字符，长度不超过 60');
  }
  const index = db.pages.findIndex((item) => item.slug === clean);
  const next = { ...page, slug: clean };
  if (index >= 0) db.pages[index] = next;
  else db.pages.push(next);
  writeDb(db);
  return next;
}

export function removePage(slug) {
  const db = readDb();
  const before = db.pages.length;
  db.pages = db.pages.filter((page) => page.slug !== String(slug || '').trim().toLowerCase());
  writeDb(db);
  return db.pages.length < before;
}

// 口令只存 scrypt 摘要，不存明文。
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  const text = String(stored || '');
  if (!text.startsWith('scrypt$')) return false;
  const [, salt, expected] = text.split('$');
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(String(password || ''), salt, 32).toString('hex');
  const a = Buffer.from(actual, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
