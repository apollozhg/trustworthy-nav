import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trustnav-http-'));
process.env.TRUSTNAV_DATA = tmp;

const { createServer } = await import('../src/server.js');
const { seedDemo, DEMO_ACCESS_PASSWORD } = await import('../seeds/demo.js');

seedDemo();
const server = createServer();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

after(() => server.close());

test('公开页：统计行、分区导航、搜索框、私有占位、合规口径', async () => {
  const res = await fetch(`${base}/p/demo-public/`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /个分区/);
  assert.match(html, /条入口/);
  assert.match(html, /排名不分先后/);
  assert.match(html, /不承诺|不代表合作、推荐或背书/);
  assert.match(html, /id="q"/, '有搜索框');
  assert.match(html, /class="chip"/, '有分区快捷导航');
  assert.match(html, /私有链接 · 公开页不展示/);
  assert.ok(!html.includes('example.com/internal-crm'), '私有链接网址不进 HTML');
  assert.ok(!html.includes('secret'), '内部域名不进 HTML');
  assert.ok(!html.includes('example.com/competitor-a'), '竞争对象网址不进 HTML');
  assert.ok(html.includes('rel="noopener nofollow"'), '外链 nofollow');
});

test('口令页：先给口令门，错口令 401，正确口令 303 + Cookie 后可看内容', async () => {
  const gateRes = await fetch(`${base}/p/demo-password/`);
  assert.equal(gateRes.status, 200);
  assert.equal(gateRes.headers.get('x-robots-tag'), 'noindex');
  const gateHtml = await gateRes.text();
  assert.match(gateHtml, /需要访问口令/);
  assert.ok(!gateHtml.includes('浙江政务服务网'), '未解锁不泄露内容');

  const bad = await fetch(`${base}/p/demo-password/unlock`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'password=wrong',
  });
  assert.equal(bad.status, 401);

  const ok = await fetch(`${base}/p/demo-password/unlock`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `password=${encodeURIComponent(DEMO_ACCESS_PASSWORD)}`,
    redirect: 'manual',
  });
  assert.equal(ok.status, 303);
  const cookie = (ok.headers.get('set-cookie') || '').split(';')[0];
  assert.match(cookie, /^tn_demo-password=/);
  assert.match(ok.headers.get('set-cookie') || '', /HttpOnly/);

  // 带上 Cookie：页面解锁，API 也解锁
  const apiLocked = await fetch(`${base}/api/p/demo-password`);
  assert.equal(apiLocked.status, 401);
  const apiUnlocked = await fetch(`${base}/api/p/demo-password`, { headers: { cookie } });
  assert.equal(apiUnlocked.status, 200);
  const body = await apiUnlocked.json();
  assert.equal(body.item.unlocked, true);
  assert.ok(body.item.stats.public_links >= 32);
  assert.ok(!JSON.stringify(body).includes('example.com/member-roster'), '口令页的私有占位同样不泄露');

  const pageUnlocked = await fetch(`${base}/p/demo-password/`, { headers: { cookie } });
  assert.equal(pageUnlocked.status, 200);
  const pageHtml = await pageUnlocked.text();
  assert.match(pageHtml, /会员专属服务/);
  assert.ok(pageHtml.includes('浙江政务服务网'));
});

test('私有页 403，未知页面 404，首页列出页面', async () => {
  const priv = await fetch(`${base}/p/demo-private/`);
  assert.equal(priv.status, 403);
  assert.equal(priv.headers.get('x-robots-tag'), 'noindex');

  const missing = await fetch(`${base}/p/nope`);
  assert.equal(missing.status, 404);

  const apiPriv = await fetch(`${base}/api/p/demo-private`);
  assert.equal(apiPriv.status, 403);

  const index = await fetch(`${base}/`);
  const html = await index.text();
  assert.match(html, /可信导航 · 个人版/);
  assert.match(html, /\/p\/demo-public\//);
  assert.ok(!html.includes('/p/demo-private/'), '私有页不给链接');

  const health = await fetch(`${base}/healthz`);
  assert.equal(health.status, 200);
});

test('口令页解锁限速：连续 5 次错口令后锁 60 秒，锁定期内正确口令也拒', async () => {
  const { savePage, hashPassword } = await import('../src/store.js');
  savePage({
    slug: 'demo-locked',
    title: '限速测试页',
    visibility: 'password',
    password_hash: hashPassword('right-pass-1'),
    links: [],
  });
  const post = (password) => fetch(`${base}/p/demo-locked/unlock`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `password=${encodeURIComponent(password)}`,
    redirect: 'manual',
  });

  for (let i = 0; i < 5; i += 1) {
    const res = await post('wrong-pass');
    assert.equal(res.status, 401, `第 ${i + 1} 次错口令应 401`);
  }
  const locked = await post('wrong-pass');
  assert.equal(locked.status, 429, '第 6 次被限速');
  assert.ok(Number(locked.headers.get('retry-after')) > 0, '带 Retry-After');
  const lockedHtml = await locked.text();
  assert.match(lockedHtml, /尝试过于频繁/);

  const rightWhileLocked = await post('right-pass-1');
  assert.equal(rightWhileLocked.status, 429, '锁定期内正确口令也拒绝');
});
