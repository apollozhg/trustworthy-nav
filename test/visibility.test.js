import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trustnav-vis-'));
process.env.TRUSTNAV_DATA = tmp;

const { publicView, linkIsPublic } = await import('../src/visibility.js');
const { seedDemo, DEMO_ACCESS_PASSWORD } = await import('../seeds/demo.js');
const { getPage, verifyPassword } = await import('../src/store.js');

test('三态可见性：私有链接永不进公开页，只留占位', () => {
  const page = {
    slug: 't1',
    title: 'T1',
    visibility: 'public',
    links: [
      { section_key: 'partners', title: '公开条目', url: 'https://example.com/a', visibility: 'public' },
      { section_key: 'partners', title: '内部条目', url: 'https://example.com/secret', visibility: 'private' },
      { section_key: 'favorites', title: '继承条目', url: 'https://example.com/b', visibility: 'inherit' },
    ],
  };
  const view = publicView(page);
  const partners = view.sections.find((s) => s.key === 'partners');
  assert.equal(partners.public_count, 1);
  assert.equal(partners.links.length, 2, '私有条目仍占位计数');
  const placeholder = partners.links.find((item) => item.placeholder);
  assert.ok(placeholder);
  assert.equal(placeholder.url, '', '占位不泄露网址');
  assert.ok(!JSON.stringify(view).includes('secret'), '公开视图不含私有网址');
  assert.ok(!JSON.stringify(view).includes('内部条目'), '公开视图不含私有标题');
  assert.equal(view.stats.hidden_links, 1);
  assert.equal(view.noindex, false);
  assert.equal(linkIsPublic({ visibility: 'inherit' }, page), true);
  assert.equal(linkIsPublic({ visibility: 'inherit' }, { visibility: 'private' }), false);
});

test('示范数据：公开页 31 条公开 + 4 条私有占位；口令页多会员专属；私有页 noindex', () => {
  seedDemo();
  const pub = publicView(getPage('demo-public'));
  assert.equal(pub.stats.sections, 7, '5 个分区 + 竞争对象 + 内部跟进');
  assert.equal(pub.stats.public_links, 31);
  assert.equal(pub.stats.hidden_links, 4, '竞争对象 2 条 + 内部跟进 2 条');
  assert.equal(pub.noindex, false);

  const pwd = getPage('demo-password');
  assert.equal(pwd.visibility, 'password');
  assert.ok(verifyPassword(DEMO_ACCESS_PASSWORD, pwd.password_hash), '口令摘要可校验');
  assert.ok(!verifyPassword('wrong-pass', pwd.password_hash));
  const pwdView = publicView(pwd, { unlocked: true });
  assert.equal(pwdView.noindex, true);
  assert.equal(pwdView.stats.public_links, 32, '口令页多一条会员专属公开条目');

  const priv = getPage('demo-private');
  assert.equal(priv.visibility, 'private');
  const privView = publicView(priv);
  assert.equal(privView.stats.public_links, 0, '私有页公开条数为 0');
  assert.equal(privView.noindex, true);
});
