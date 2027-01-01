// 公开页渲染：统计行、分区快捷导航、搜索、卡片「打开 ↗」、私有占位、口令门、合规口径。
// 无第三方依赖，样式与脚本全部内联，方便自托管。

export function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STYLE = `
*{box-sizing:border-box}
body{margin:0;background:#f5f7fa;color:#1f2d3d;font:15px/1.65 -apple-system,BlinkMacSystemFont,'Segoe UI','Microsoft YaHei',Arial,sans-serif}
a{color:inherit}
.wrap{max-width:960px;margin:0 auto;padding:28px 18px 48px}
.head{padding:18px 20px;border-radius:14px;background:var(--brand,#0f7f8c);color:#fff}
.head h1{margin:0 0 6px;font-size:20px}
.head p{margin:0;font-size:13px;opacity:.9}
.stats{margin:14px 0 0;font-size:13px;color:#64748b}
.stats b{color:#1f2d3d}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}
.chip{display:inline-block;padding:5px 11px;border-radius:999px;background:#e8eef3;color:#334155;font-size:13px;text-decoration:none}
.chip:hover{background:#dbe5ee}
.search{margin:16px 0 0}
.search input{width:100%;padding:10px 13px;border:1px solid #dbe3ea;border-radius:10px;font-size:14px;background:#fff}
.search-count{margin:8px 0 0;font-size:13px;color:#64748b}
.section{margin:26px 0 0}
.section h2{margin:0 0 4px;font-size:16px}
.section .sub{margin:0 0 10px;font-size:12.5px;color:#94a3b8}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.card{position:relative;display:block;padding:13px 14px;border:1px solid #e2e8f0;border-radius:12px;background:#fff;text-decoration:none;transition:border-color .15s,box-shadow .15s}
.card:hover{border-color:var(--brand,#0f7f8c);box-shadow:0 4px 14px rgba(15,127,140,.12)}
.card .t{display:block;font-weight:600;font-size:14.5px;padding-right:46px}
.card .n{display:block;margin:4px 0 0;font-size:12.5px;color:#64748b}
.card .go{position:absolute;top:11px;right:12px;font-size:12px;color:#94a3b8}
.card:hover .go{color:var(--brand,#0f7f8c)}
.card.private{background:#f8fafc;border-style:dashed;cursor:default}
.card.private:hover{border-color:#e2e8f0;box-shadow:none}
.tags{margin:7px 0 0;display:flex;flex-wrap:wrap;gap:6px}
.tag{font-size:11.5px;padding:2px 7px;border-radius:6px;background:#eef4f8;color:#4b6b7c}
.foot{margin:34px 0 0;padding:16px 18px;border-radius:12px;background:#fff;border:1px solid #e2e8f0;font-size:12.5px;color:#64748b}
.foot p{margin:0 0 6px}
.gate{max-width:460px;margin:60px auto;padding:26px 22px;background:#fff;border:1px solid #e2e8f0;border-radius:14px}
.gate h1{margin:0 0 6px;font-size:18px}
.gate p{margin:0 0 14px;font-size:13px;color:#64748b}
.gate input{width:100%;padding:10px 12px;border:1px solid #dbe3ea;border-radius:10px;font-size:14px}
.gate button{margin-top:10px;width:100%;padding:10px 12px;border:0;border-radius:10px;background:var(--brand,#0f7f8c);color:#fff;font-size:14px;font-weight:600;cursor:pointer}
.err{margin:10px 0 0;font-size:13px;color:#b91c1c}
.empty{margin:14px 0 0;padding:14px;border-radius:10px;background:#fff;border:1px dashed #cbd5e1;font-size:13px;color:#64748b}
`;

function shell({ title, head, body, noindex, brand }) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
${noindex ? '<meta name="robots" content="noindex,nofollow">' : ''}
<style>${STYLE}</style>
</head>
<body style="--brand:${esc(brand || '#0f7f8c')}">
${head || ''}
${body}
</body>
</html>`;
}

export function renderGate({ slug, brand, error, base = '' }) {
  const action = `${base}p/${esc(slug)}/unlock`;
  const body = `<div class="wrap">
  <form class="gate" method="post" action="${action}">
    <h1>需要访问口令</h1>
    <p>该入口只对内部成员开放，输入口令后可查看完整分区（页面不收录、不缓存）。</p>
    <input name="password" type="password" autocomplete="off" placeholder="访问口令" autofocus>
    <button type="submit">进入</button>
    ${error ? `<p class="err">${esc(error)}</p>` : ''}
  </form>
</div>`;
  return shell({ title: '需要访问口令', body, noindex: true, brand });
}

export function renderPrivate() {
  const body = `<div class="wrap"><div class="gate">
    <h1>私有页面</h1>
    <p>这个入口被创建者设为私有，不对外展示。个人版不提供账号体系，私有内容只保存在你自己的数据文件里。</p>
  </div></div>`;
  return shell({ title: '私有页面', body, noindex: true });
}

export function renderNotFound() {
  const body = '<div class="wrap"><div class="gate"><h1>页面不存在</h1><p>检查链接是否正确，或先运行 <code>npm run seed</code> 生成示范数据。</p></div></div>';
  return shell({ title: '页面不存在', body, noindex: true });
}

export function renderIndex(pages, options = {}) {
  const base = options.base || '';
  const items = pages.map((item) => {
    const badge = item.visibility === 'public' ? '公开' : item.visibility === 'password' ? '口令访问' : '私有';
    const url = `${base}p/${esc(item.slug)}/`;
    const inner = item.visibility === 'private'
      ? `<span class="t">${esc(item.title || item.slug)}</span><span class="n">私有页，不对外展示</span>`
      : `<span class="t">${esc(item.title || item.slug)}</span><span class="n">/p/${esc(item.slug)}/ · ${esc(badge)}</span><span class="go">打开 ↗</span>`;
    return item.visibility === 'private'
      ? `<div class="card private">${inner}</div>`
      : `<a class="card" href="${url}">${inner}</a>`;
  }).join('\n');

  const body = `<div class="wrap">
  <div class="head">
    <h1>可信导航 · 个人版</h1>
    <p>一个页面管好你的行业入口：公开 / 口令 / 私有三态可见性，链接由你自己维护。</p>
  </div>
  <div class="section"><h2>我的入口</h2><p class="sub">排名不分先后，不代表合作、推荐或背书。</p>
  <div class="grid">${items || '<div class="empty">还没有页面，先运行 <code>npm run seed</code> 生成示范数据。</div>'}</div></div>
  ${footer()}
</div>`;
  return shell({ title: '可信导航 · 个人版', body });
}

function footer() {
  const mail = esc(process.env.TRUSTNAV_CONTACT || 'service@lesiai.cn');
  return `<div class="foot">
    <p>排名不分先后：本页只做条目整理，不代表合作、推荐或背书；链接内容与可用性由创建者自行维护。</p>
    <p>示例链接均为公开官方站 / 公共服务 / 知名服务商首页；竞争对象与内部名单使用占位链接且默认私有，不会出现在公开页。</p>
    <p>发现不当条目？请发 ${mail} 举报，我们核对后 3 个工作日内下架。</p>
    <p>开源个人版（MIT）· 由乐丝科技维护 · 单位版与园区版（白标、成员、子页面、导出）见 <a href="https://www.lesiai.cn/nav/hub/" rel="noopener">lesiai.cn/nav/hub/</a></p>
  </div>`;
}

export function renderPage(view) {
  const stats = `<p class="stats"><b>${view.stats.sections}</b> 个分区 · <b>${view.stats.public_links}</b> 条入口${view.stats.hidden_links ? ` · <b>${view.stats.hidden_links}</b> 条私有（公开页不展示）` : ''}${view.updated_at ? ` · 最近更新 <b>${esc(view.updated_at.slice(0, 10))}</b>` : ''} · 排名不分先后</p>`;

  const chips = view.sections
    .map((section) => `<a class="chip" href="#s-${esc(section.key)}">${esc(section.label)} <b>${section.public_count}</b></a>`)
    .join('');

  const sections = view.sections.map((section) => {
    const cards = section.links.map((link) => {
      if (link.placeholder) {
        return `<div class="card private" data-search=""><span class="t">${esc(link.title)}</span><span class="n">${esc(link.note)}</span></div>`;
      }
      const tags = link.tags.length ? `<span class="tags">${link.tags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join('')}</span>` : '';
      const haystack = esc(`${link.title} ${link.note} ${link.tags.join(' ')}`.toLowerCase());
      return `<a class="card" href="${esc(link.url)}" target="_blank" rel="noopener nofollow" data-search="${haystack}">
        <span class="t">${esc(link.title)}</span><span class="go">打开 ↗</span>
        ${link.note ? `<span class="n">${esc(link.note)}</span>` : ''}${tags}
      </a>`;
    }).join('\n');
    return `<section class="section" id="s-${esc(section.key)}">
      <h2>${esc(section.label)}</h2>
      <p class="sub">${section.total} 条（公开 ${section.public_count} 条${section.total > section.public_count ? `，私有占位 ${section.total - section.public_count} 条` : ''}）</p>
      <div class="grid">${cards || '<div class="empty">这个分区还没有条目。</div>'}</div>
    </section>`;
  }).join('\n');

  const body = `<div class="wrap">
  <div class="head">
    <h1>${esc(view.brand_title)}</h1>
    <p>${esc(view.title)}${view.visibility === 'password' ? ' · 口令访问页，不收录、不缓存' : ''}</p>
    ${stats}
    <div class="chips">${chips}</div>
  </div>
  <div class="search">
    <input id="q" type="search" placeholder="搜索标题、说明或标签（不搜域名）" autocomplete="off">
    <p class="search-count" id="count"></p>
  </div>
  ${sections}
  ${footer()}
</div>
<script>
(function(){
  var input=document.getElementById('q');
  var count=document.getElementById('count');
  var cards=[].slice.call(document.querySelectorAll('.card'));
  var total=cards.filter(function(c){return !c.classList.contains('private')}).length;
  function render(){
    var q=(input.value||'').trim().toLowerCase();
    var shown=0;
    cards.forEach(function(card){
      var hay=card.getAttribute('data-search')||'';
      var isPrivate=card.classList.contains('private');
      var hit=!q||hay.indexOf(q)>=0;
      card.style.display=hit?'':'none';
      if(hit&&!isPrivate)shown++;
    });
    count.textContent=q?('找到 '+shown+' 条匹配'):('共 '+total+' 条入口');
  }
  input.addEventListener('input',render);
  render();
})();
</script>`;
  return shell({ title: view.brand_title, body, noindex: view.noindex, brand: view.theme_color });
}
