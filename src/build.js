// 静态导出：把公开页生成可直接放到 GitHub Pages / 任意静态托管 的 HTML。
// 只导出 public 页面：password 页（无服务端口令校验）与 private 页一律跳过，不落盘。
import fs from 'node:fs';
import path from 'node:path';
import { listPages } from './store.js';
import { publicView, pageVisibility } from './visibility.js';
import { renderPage, renderIndex } from './render.js';

function writeFile(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

export function exportStatic({ outDir = 'dist', base = '' } = {}) {
  const root = path.resolve(outDir);
  const pages = listPages();
  const exported = [];
  const skipped = [];

  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(root, { recursive: true });

  for (const page of pages) {
    const visibility = pageVisibility(page);
    if (visibility !== 'public') {
      skipped.push({ slug: page.slug, visibility, reason: '静态托管没有服务端口令校验，不导出非公开页' });
      continue;
    }
    const html = renderPage(publicView(page));
    writeFile(path.join(root, 'p', page.slug, 'index.html'), html);
    exported.push(page.slug);
  }

  // 首页只列公开页，私有/口令页在静态站不暴露 slug 与链接。
  const publicPages = pages.filter((page) => pageVisibility(page) === 'public');
  writeFile(path.join(root, 'index.html'), renderIndex(publicPages, { base }));
  writeFile(path.join(root, '.nojekyll'), '');
  writeFile(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${base ? '' : '/'}sitemap.xml\n`);
  writeFile(
    path.join(root, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicPages
      .map((page) => `  <url><loc>${base}p/${page.slug}/</loc></url>`)
      .join('\n')}\n</urlset>\n`
  );

  return { outDir: root, base, exported, skipped };
}
