// 页面编辑：加条目 / 改分区名 / 改可见性 / 导入浏览器书签（Netscape bookmarks.html）。
// 只做个人版范围：单页、链接级可见性 private/public、无账号体系。
import { getPage, savePage, hashPassword } from './store.js';
import { DEFAULT_SECTIONS, PAGE_VISIBILITY, pageVisibility } from './visibility.js';

export function fail(message) {
  return Object.assign(new Error(message), { code: 'bad_param' });
}

export function normalizeUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) throw fail('缺少网址');
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw fail(`网址格式不正确：${raw}`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw fail(`只支持 http/https 链接：${raw}`);
  }
  return url.toString();
}

export function normalizeTags(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 8);
  return String(value || '')
    .split(/[,，;；]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
}

export function sectionLabelOf(page, key) {
  const custom = (page.sections || []).find((item) => item.key === key);
  if (custom && custom.label) return custom.label;
  const preset = DEFAULT_SECTIONS.find((item) => item.key === key);
  return preset ? preset.label : key;
}

function touch(page) {
  page.updated_at = new Date().toISOString();
  return page;
}

export function addLink(slug, input = {}) {
  const page = getPage(slug);
  if (!page) throw fail(`找不到页面：${slug}`);
  const url = normalizeUrl(input.url);
  const links = Array.isArray(page.links) ? page.links : [];
  if (links.some((item) => String(item.url || '').trim() === url)) {
    throw fail(`条目已存在：${url}`);
  }
  const section = String(input.section || 'favorites').trim() || 'favorites';
  if ((page.links || []).length >= 500) throw fail('个人版单页最多 500 条链接');
  const link = {
    id: `l${links.length + 1}`,
    section_key: section,
    title: String(input.title || '').trim() || new URL(url).hostname,
    url,
    note: String(input.note || '').trim().slice(0, 200),
    tags: normalizeTags(input.tags),
    visibility: String(input.visibility || 'inherit').trim() || 'inherit',
  };
  if (!['public', 'private', 'inherit'].includes(link.visibility)) {
    throw fail('链接可见性只能是 public / private / inherit');
  }
  page.links = [...links, link];
  touch(page);
  savePage(page);
  return { page: page.slug, link, total: page.links.length };
}

export function renameSection(slug, key, label) {
  const page = getPage(slug);
  if (!page) throw fail(`找不到页面：${slug}`);
  const cleanKey = String(key || '').trim();
  const cleanLabel = String(label || '').trim();
  if (!cleanKey) throw fail('缺少分区 key');
  if (!cleanLabel) throw fail('缺少分区名称');
  const sections = Array.isArray(page.sections) ? [...page.sections] : [];
  const index = sections.findIndex((item) => item.key === cleanKey);
  if (index >= 0) sections[index] = { ...sections[index], label: cleanLabel };
  else sections.push({ key: cleanKey, label: cleanLabel });
  page.sections = sections;
  touch(page);
  savePage(page);
  return { page: page.slug, key: cleanKey, label: cleanLabel };
}

export function setPageVisibility(slug, visibility, options = {}) {
  const page = getPage(slug);
  if (!page) throw fail(`找不到页面：${slug}`);
  const value = String(visibility || '').trim().toLowerCase();
  if (!PAGE_VISIBILITY.includes(value)) throw fail('页面可见性只能是 public / password / private');
  if (value === 'password') {
    const password = String(options.password || '').trim();
    if (password.length < 6) throw fail('口令至少 6 位');
    page.password_hash = hashPassword(password);
  }
  if (value !== 'password') delete page.password_hash;
  page.visibility = value;
  touch(page);
  savePage(page);
  return { page: page.slug, visibility: pageVisibility(page) };
}

// 解析浏览器导出的 Netscape 书签（bookmarks.html）。返回 [{title, url}]，去重、跳过 javascript:/place:
export function parseBookmarks(html) {
  const out = [];
  const seen = new Set();
  const re = /<a\s[^>]*href\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = re.exec(String(html || '')))) {
    const rawUrl = match[1].trim();
    if (!/^https?:\/\//i.test(rawUrl)) continue;
    const title = match[2]
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
    let url;
    try {
      url = new URL(rawUrl).toString();
    } catch {
      continue;
    }
    if (seen.has(url)) continue;
    seen.add(url);
    out.push({ title: title || new URL(url).hostname, url });
  }
  return out;
}

// 删除一个条目：按 id / url / index 任一匹配。
export function removeLink(slug, options = {}) {
  const page = getPage(slug);
  if (!page) throw fail(`找不到页面：${slug}`);
  const links = Array.isArray(page.links) ? [...page.links] : [];
  const id = String(options.id || '').trim();
  const url = String(options.url || '').trim();
  const hasIndex = options.index !== undefined && options.index !== null && options.index !== '';

  let target = -1;
  if (id) {
    target = links.findIndex((item) => String(item.id || '') === id);
  } else if (url) {
    let normalized = url;
    try {
      normalized = new URL(url).toString();
    } catch {
      normalized = url;
    }
    target = links.findIndex((item) => {
      const current = String(item.url || '').trim();
      return current === url || current === normalized;
    });
  } else if (hasIndex) {
    const index = Number(options.index);
    if (!Number.isInteger(index) || index < 0 || index >= links.length) throw fail(`索引超出范围：0 ~ ${links.length - 1}`);
    target = index;
  } else {
    throw fail('请指定 --url / --id / --index 之一');
  }

  if (target < 0) throw fail('没有找到该条目');
  const [removed] = links.splice(target, 1);
  page.links = links;
  touch(page);
  savePage(page);
  return {
    page: page.slug,
    removed: { id: removed.id || null, title: removed.title || '', url: removed.url || '' },
    total: links.length,
  };
}

// 去掉重复网址（保留第一条），返回删除条数。
export function cleanDuplicates(slug) {
  const page = getPage(slug);
  if (!page) throw fail(`找不到页面：${slug}`);
  const links = Array.isArray(page.links) ? page.links : [];
  const seen = new Set();
  const kept = [];
  let removed = 0;
  for (const link of links) {
    const key = String(link.url || '').trim();
    if (seen.has(key)) {
      removed += 1;
      continue;
    }
    seen.add(key);
    kept.push(link);
  }
  if (removed) {
    page.links = kept;
    touch(page);
    savePage(page);
  }
  return { page: page.slug, removed, total: kept.length };
}

export function importBookmarks(slug, html, options = {}) {
  const page = getPage(slug);
  if (!page) throw fail(`找不到页面：${slug}`);
  const section = String(options.section || 'favorites').trim() || 'favorites';
  const visibility = String(options.visibility || 'public').trim() || 'public';
  const parsed = parseBookmarks(html);
  const links = Array.isArray(page.links) ? [...page.links] : [];
  const existing = new Set(links.map((item) => String(item.url || '').trim()));
  let added = 0;
  let skipped = 0;
  const limit = 500;
  for (const item of parsed) {
    if (existing.has(item.url) || links.length >= limit) {
      skipped += 1;
      continue;
    }
    links.push({
      id: `l${links.length + 1}`,
      section_key: section,
      title: item.title,
      url: item.url,
      note: '',
      tags: normalizeTags(options.tags),
      visibility,
    });
    existing.add(item.url);
    added += 1;
  }
  page.links = links;
  touch(page);
  savePage(page);
  return { page: page.slug, section, parsed: parsed.length, added, skipped, total: links.length };
}
