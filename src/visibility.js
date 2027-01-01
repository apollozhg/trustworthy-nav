// 三态可见性：页面 public / password / private，链接 public / private（private 永不进公开页）。
// 个人版只做这三态，不做账号体系、不做排名、不做推荐。

export const PAGE_VISIBILITY = ['public', 'password', 'private'];

export const DEFAULT_SECTIONS = [
  { key: 'regulators', label: '管理机构' },
  { key: 'partners', label: '合作对象' },
  { key: 'supply_up', label: '供应链上游' },
  { key: 'supply_down', label: '供应链下游' },
  { key: 'favorites', label: '我的收藏' },
];

export function pageVisibility(page) {
  const value = String((page && page.visibility) || 'public').toLowerCase();
  return PAGE_VISIBILITY.includes(value) ? value : 'public';
}

// 链接级可见性：'public' 才会上公开页；'private' 与「竞争对象」一律占位。
export function linkIsPublic(link, page) {
  // 私有页整体不对外，任何链接都不算公开。
  if (pageVisibility(page) === 'private') return false;
  const value = String((link && link.visibility) || 'inherit').toLowerCase();
  if (value === 'private') return false;
  if (value === 'inherit') return true;
  return value === 'public';
}

function sectionLabel(page, key) {
  const custom = (page.sections || []).find((item) => item.key === key);
  if (custom && custom.label) return custom.label;
  const preset = DEFAULT_SECTIONS.find((item) => item.key === key);
  if (preset) return preset.label;
  return key.startsWith('custom_') ? `自定义分区 ${key.slice(7)}` : key;
}

// 公开视图：给渲染层和 /api 用。私有链接不泄露标题、网址与备注，只给占位。
export function publicView(page, options = {}) {
  const unlocked = Boolean(options.unlocked);
  const visibility = pageVisibility(page);
  const links = Array.isArray(page.links) ? page.links : [];
  const sectionOrder = [];
  const buckets = new Map();

  for (const link of links) {
    const key = String(link.section_key || 'favorites');
    if (!buckets.has(key)) {
      buckets.set(key, []);
      sectionOrder.push(key);
    }
    if (linkIsPublic(link, page)) {
      buckets.get(key).push({
        id: link.id || `${key}-${buckets.get(key).length + 1}`,
        title: String(link.title || '').trim(),
        url: String(link.url || '').trim(),
        note: String(link.note || '').trim(),
        tags: Array.isArray(link.tags) ? link.tags.map(String) : [],
        placeholder: false,
      });
    } else {
      buckets.get(key).push({
        placeholder: true,
        title: '私有链接 · 公开页不展示',
        note: '仅创建者可见；公开页只留占位，不显示标题与网址。',
        url: '',
        tags: [],
      });
    }
  }

  const sections = sectionOrder.map((key) => {
    const items = buckets.get(key) || [];
    return {
      key,
      label: sectionLabel(page, key),
      total: items.length,
      public_count: items.filter((item) => !item.placeholder).length,
      links: items,
    };
  });

  const publicLinks = sections.reduce((sum, section) => sum + section.public_count, 0);
  const hiddenLinks = sections.reduce((sum, section) => sum + (section.total - section.public_count), 0);

  return {
    slug: page.slug,
    title: String(page.title || page.slug),
    brand_title: String(page.brand_title || page.title || page.slug),
    visibility,
    unlocked: visibility === 'password' ? unlocked : true,
    noindex: visibility !== 'public',
    theme_color: String(page.theme_color || '#0f7f8c'),
    updated_at: page.updated_at || null,
    sections,
    stats: {
      sections: sections.length,
      public_links: publicLinks,
      hidden_links: hiddenLinks,
      total_links: publicLinks + hiddenLinks,
    },
  };
}
