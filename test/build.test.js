import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dataTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trustnav-build-data-'));
const outDir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'trustnav-build-out-')), 'dist');
process.env.TRUSTNAV_DATA = dataTmp;

const { exportStatic } = await import('../src/build.js');
const { seedDemo } = await import('../seeds/demo.js');

test('静态导出：只导出公开页，口令页与私有页不落盘，首页链接带 base', () => {
  seedDemo();
  const result = exportStatic({ outDir, base: '/trustworthy-nav/' });

  assert.deepEqual(result.exported, ['demo-public']);
  assert.deepEqual(result.skipped.map((item) => item.slug).sort(), ['demo-password', 'demo-private']);
  assert.ok(result.skipped.every((item) => item.reason.includes('不导出非公开页')));

  const indexFile = path.join(outDir, 'index.html');
  assert.ok(fs.existsSync(indexFile), '首页已生成');
  const indexHtml = fs.readFileSync(indexFile, 'utf8');
  assert.ok(indexHtml.includes('href="/trustworthy-nav/p/demo-public/"'), '首页链接带 base');
  assert.ok(!indexHtml.includes('demo-private'), '私有页不出现');
  assert.ok(!indexHtml.includes('demo-password'), '口令页不出现');

  const pageFile = path.join(outDir, 'p', 'demo-public', 'index.html');
  assert.ok(fs.existsSync(pageFile), '公开页已生成');
  const pageHtml = fs.readFileSync(pageFile, 'utf8');
  assert.ok(pageHtml.includes('商务部'), '内容完整');
  assert.ok(!pageHtml.includes('internal-crm'), '私有链接不泄露');
  assert.ok(!pageHtml.includes('example.com/competitor-a'), '竞争对象不泄露');

  for (const slug of ['demo-password', 'demo-private']) {
    assert.ok(!fs.existsSync(path.join(outDir, 'p', slug)), `${slug} 不落盘`);
  }

  assert.ok(fs.existsSync(path.join(outDir, '.nojekyll')));
  assert.ok(fs.existsSync(path.join(outDir, 'robots.txt')));
  assert.ok(fs.readFileSync(path.join(outDir, 'sitemap.xml'), 'utf8').includes('/trustworthy-nav/p/demo-public/'));
});
