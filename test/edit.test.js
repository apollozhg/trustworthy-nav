import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trustnav-edit-'));
process.env.TRUSTNAV_DATA = tmp;

const edit = await import('../src/edit.js');
const { seedDemo } = await import('../seeds/demo.js');
const { getPage, verifyPassword } = await import('../src/store.js');
const { publicView } = await import('../src/visibility.js');

test('addLink：校验网址、去重、默认取域名作标题、可见性限制', () => {
  seedDemo();
  const out = edit.addLink('demo-public', {
    url: 'https://example.org/niche-portal',
    section: 'favorites',
    tags: '外贸, 工具',
    visibility: 'private',
  });
  assert.equal(out.link.title, 'example.org', '缺标题时用域名');
  assert.deepEqual(out.link.tags, ['外贸', '工具']);
  assert.equal(out.link.visibility, 'private');

  const view = publicView(getPage('demo-public'));
  assert.equal(view.stats.hidden_links, 5, '私有条目只算占位');
  assert.ok(!JSON.stringify(view).includes('niche-portal'), '私有条目不泄露');

  assert.throws(() => edit.addLink('demo-public', { url: 'javascript:alert(1)' }), /只支持 http\/https/);
  assert.throws(() => edit.addLink('demo-public', { url: '' }), /缺少网址/);
  assert.throws(() => edit.addLink('demo-public', { url: 'https://example.org/niche-portal' }), /条目已存在/);
  assert.throws(() => edit.addLink('nope', { url: 'https://example.org/' }), /找不到页面/);
  assert.throws(
    () => edit.addLink('demo-public', { url: 'https://example.org/x2', visibility: 'secret' }),
    /链接可见性只能是/
  );
});

test('parseBookmarks / importBookmarks：解析 Netscape 书签，去重并按 section 落库', () => {
  const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<DL><p>
  <DT><A HREF="https://example.org/portal" ADD_DATE="1700000000">行业门户 &amp; 政策</A>
  <DT><A HREF="https://example.org/second">第二个站</A>
  <DT><A HREF="https://example.org/second">第二个站（重复）</A>
  <DT><A HREF="javascript:void(0)">书签小工具</A>
  <DT><A HREF="place:type=6">最近使用</A>
</DL><p>`;
  const parsed = edit.parseBookmarks(html);
  assert.equal(parsed.length, 2, '去重并跳过 javascript:/place:');
  assert.equal(parsed[0].title, '行业门户 & 政策', '解码实体');
  assert.equal(parsed[1].url, 'https://example.org/second');

  const result = edit.importBookmarks('demo-public', html, { section: 'partners', visibility: 'public', tags: '书签' });
  assert.equal(result.parsed, 2);
  assert.equal(result.added, 2, '两条都新增（原示范库没有这两个站点）');
  assert.equal(result.skipped, 0);

  const again = edit.importBookmarks('demo-public', html, { section: 'partners' });
  assert.equal(again.added, 0, '重复导入不再新增');
  assert.equal(again.skipped, 2);

  const page = getPage('demo-public');
  const imported = page.links.filter((item) => item.section_key === 'partners' && item.tags.includes('书签'));
  assert.equal(imported.length, 2);
  assert.ok(page.updated_at);
});

test('renameSection / setPageVisibility：改名、设口令（≥6 位）、设回公开会清掉口令摘要', () => {
  seedDemo();
  const renamed = edit.renameSection('demo-public', 'custom_1', '内部跟进名单');
  assert.equal(renamed.label, '内部跟进名单');
  const view = publicView(getPage('demo-public'));
  assert.equal(view.sections.find((s) => s.key === 'custom_1').label, '内部跟进名单');

  assert.throws(() => edit.renameSection('demo-public', 'custom_1', ''), /缺少分区名称/);
  assert.throws(() => edit.renameSection('nope', 'k', 'v'), /找不到页面/);

  assert.throws(() => edit.setPageVisibility('demo-public', 'secret'), /页面可见性只能是/);
  assert.throws(() => edit.setPageVisibility('demo-public', 'password', { password: '123' }), /口令至少 6 位/);

  const locked = edit.setPageVisibility('demo-public', 'password', { password: 'my-pass-2027' });
  assert.equal(locked.visibility, 'password');
  assert.ok(verifyPassword('my-pass-2027', getPage('demo-public').password_hash));
  assert.equal(publicView(getPage('demo-public')).noindex, true, '口令页 noindex');

  const reopened = edit.setPageVisibility('demo-public', 'public');
  assert.equal(reopened.visibility, 'public');
  assert.equal(getPage('demo-public').password_hash, undefined, '改回公开清掉口令摘要');
});
