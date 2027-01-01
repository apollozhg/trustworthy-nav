#!/usr/bin/env node
// 可信导航 · 个人版 CLI：serve / seed / list
import { createServer } from '../src/server.js';
import { listPages, getPage } from '../src/store.js';
import { publicView } from '../src/visibility.js';
import { seedDemo } from '../seeds/demo.js';
import { exportStatic } from '../src/build.js';
import { addLink, cleanDuplicates, importBookmarks, removeLink, renameSection, setPageVisibility } from '../src/edit.js';
import fs from 'node:fs';

const args = process.argv.slice(2);
const command = args[0] || 'serve';

process.on('uncaughtException', (err) => {
  console.error(`错误：${err && err.message ? err.message : err}`);
  process.exit(1);
});

function flag(name, fallback) {
  const index = args.indexOf(`--${name}`);
  if (index < 0) return fallback;
  const value = args[index + 1];
  return value && !value.startsWith('--') ? value : fallback;
}

function help() {
  console.log(`可信导航 · 个人版（MIT）

用法：
  trustnav serve [--port 8787] [--host 127.0.0.1]   启动本地服务并打开公开页
  trustnav seed                                     写入示范数据（宁波外贸出口行业入口）
  trustnav list                                     列出已有页面与条数
  trustnav export <slug>                            打印某个页面的公开 JSON
  trustnav build [--out dist] [--base /repo/]        静态导出公开页（GitHub Pages 等）
  trustnav add-link <slug> --url URL [--title T] [--section partners] [--note N] [--tags a,b] [--visibility public|private|inherit]
  trustnav import <bookmarks.html> --page <slug> [--section favorites] [--visibility public] [--tags a,b]
  trustnav rename-section <slug> <key> <label>     改分区名称
  trustnav visibility <slug> public|password|private [--password 口令]
  trustnav remove-link <slug> [--url URL | --id ID | --index N]   删除一个条目
  trustnav clean <slug>                           去掉重复网址（保留第一条）
  trustnav --version | --help

数据文件：./data/pages.json（可用环境变量 TRUSTNAV_DATA 指定其他目录）
`);
}

if (command === '--help' || command === '-h' || command === 'help') {
  help();
  process.exit(0);
}

if (command === 'seed') {
  const summary = seedDemo();
  console.log(JSON.stringify({ ok: true, pages: summary }, null, 2));
  console.log('\n启动：npm start → http://127.0.0.1:8787/p/demo-public/');
  console.log('口令页：/p/demo-password/（口令 demo-2027）');
  process.exit(0);
}

if (command === 'list') {
  const pages = listPages();
  if (!pages.length) {
    console.log('还没有页面，先运行：npm run seed');
    process.exit(0);
  }
  for (const page of pages) {
    const view = publicView(page);
    console.log(`${page.slug}\t${view.visibility}\t${view.stats.public_links} 条公开 / ${view.stats.hidden_links} 条私有\t${page.title || ''}`);
  }
  process.exit(0);
}

if (command === 'export') {
  const slug = args[1];
  const page = slug ? getPage(slug) : null;
  if (!page) {
    console.error('找不到页面：', slug || '(未指定 slug)');
    process.exit(1);
  }
  console.log(JSON.stringify(publicView(page, { unlocked: true }), null, 2));
  process.exit(0);
}

if (command === 'build') {
  const outDir = flag('out', 'dist');
  const base = String(flag('base', '')).replace(/\/*$/, '/');
  const result = exportStatic({ outDir, base: base === '/' ? '' : base });
  console.log(JSON.stringify(result, null, 2));
  console.log(`\n静态站已输出到 ${result.outDir}，可直接上传到静态托管（如 GitHub Pages）。`);
  process.exit(0);
}

if (command === 'add-link') {
  const slug = args[1];
  const result = addLink(slug, {
    url: flag('url', args[2] || ''),
    title: flag('title', ''),
    note: flag('note', ''),
    section: flag('section', 'favorites'),
    tags: flag('tags', ''),
    visibility: flag('visibility', 'inherit'),
  });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

if (command === 'import') {
  const file = args[1];
  if (!file) {
    console.error('用法：trustnav import <bookmarks.html> --page <slug>');
    process.exit(1);
  }
  const page = flag('page', 'demo-public');
  const html = fs.readFileSync(file, 'utf8');
  const result = importBookmarks(page, html, {
    section: flag('section', 'favorites'),
    visibility: flag('visibility', 'public'),
    tags: flag('tags', ''),
  });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

if (command === 'rename-section') {
  const result = renameSection(args[1], args[2], args[3]);
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

if (command === 'visibility') {
  const result = setPageVisibility(args[1], args[2], { password: flag('password', '') });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

if (command === '--version' || command === '-v') {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  console.log(pkg.version);
  process.exit(0);
}

if (command === 'remove-link') {
  const result = removeLink(args[1], {
    url: flag('url', ''),
    id: flag('id', ''),
    index: flag('index', ''),
  });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

if (command === 'clean') {
  const result = cleanDuplicates(args[1]);
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

if (command === 'serve') {
  const port = Number(flag('port', process.env.PORT || 8787));
  const host = flag('host', process.env.HOST || '127.0.0.1');
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`可信导航 · 个人版已启动：http://${host}:${port}/`);
    const pages = listPages();
    if (pages.length) {
      for (const page of pages) {
        const label = page.visibility === 'public' ? '' : `（${page.visibility === 'password' ? '口令访问' : '私有'}）`;
        console.log(`  /p/${page.slug}/  ${page.title || ''}${label}`);
      }
    } else {
      console.log('  还没有页面，另开一个终端运行：npm run seed');
    }
  });
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  process.exitCode = undefined;
} else {
  console.error(`未知命令：${command}`);
  help();
  process.exit(1);
}
