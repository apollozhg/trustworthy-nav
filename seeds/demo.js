// 示范数据：外贸出口企业（浙江·宁波）。
// 链接全部为公开可访问的官方 / 公共服务 / 知名服务商首页，排名不分先后，
// 不代表合作、推荐或评价；「竞争对象」与内部名单使用占位链接且默认私有，不会出现在公开页。
import { hashPassword, savePage } from '../src/store.js';

export const DEMO_ACCESS_PASSWORD = 'demo-2027';

const REGULATORS = [
  { title: '商务部', url: 'https://www.mofcom.gov.cn/', note: '外贸政策、进出口管理政策发布', tags: ['管理机构', '外贸政策'] },
  { title: '海关总署', url: 'https://www.customs.gov.cn/', note: '报关、监管与海关统计（统计月报入口）', tags: ['管理机构', '海关'] },
  { title: '国家税务总局', url: 'https://www.chinatax.gov.cn/', note: '出口退税政策与办税指引', tags: ['管理机构', '税务'] },
  { title: '国家外汇管理局', url: 'https://www.safe.gov.cn/', note: '收付汇、跨境资金与外汇政策', tags: ['管理机构', '外汇'] },
  { title: '中国国际贸易单一窗口', url: 'https://www.singlewindow.cn/', note: '报关、原产地证、退税等一网通办（官方）', tags: ['管理机构', '公共服务'] },
  { title: '海关企业进出口信用信息公示平台', url: 'https://credit.customs.gov.cn/', note: '查合作方海关信用等级与认证状态（官方）', tags: ['管理机构', '尽调'] },
  { title: '中国国际贸易促进委员会（贸促会）', url: 'https://www.ccpit.org/', note: '原产地证、商事证明与海外商协会联络', tags: ['管理机构', '贸促会'] },
  { title: '浙江省商务厅', url: 'https://zcom.zj.gov.cn/', note: '浙江外贸政策、展会与专项资金通知', tags: ['管理机构', '浙江'] },
  { title: '宁波海关', url: 'http://ningbo.customs.gov.cn/', note: '本地报关、口岸通关与业务公告', tags: ['管理机构', '宁波'] },
  { title: '宁波市商务局', url: 'https://swj.ningbo.gov.cn/', note: '宁波外贸扶持政策、参展与补贴申报', tags: ['管理机构', '宁波'] },
];

const PARTNERS = [
  { title: '阿里巴巴国际站', url: 'https://www.alibaba.com/', note: 'B2B 跨境贸易平台（公开服务商参考）', tags: ['服务商', '平台'] },
  { title: '中国制造网', url: 'https://www.made-in-china.com/', note: 'B2B 外贸平台（公开服务商参考）', tags: ['服务商', '平台'] },
  { title: 'Shopify', url: 'https://www.shopify.com/', note: '独立站建站（公开服务商参考）', tags: ['服务商', '建站'] },
  { title: 'SGS', url: 'https://www.sgs.com/', note: '检测、检验与认证（公开服务商参考）', tags: ['服务商', '认证'] },
  { title: 'TÜV 莱茵', url: 'https://www.tuv.com/', note: '产品与体系认证（公开服务商参考）', tags: ['服务商', '认证'] },
  { title: 'Payoneer 派安盈', url: 'https://www.payoneer.com/', note: '跨境收款（公开服务商参考）', tags: ['服务商', '收款'] },
  { title: 'PingPong', url: 'https://www.pingpongx.com/', note: '跨境收款与结汇（公开服务商参考）', tags: ['服务商', '收款'] },
  { title: 'XTransfer', url: 'https://www.xtransfer.cn/', note: '外贸 B2B 跨境收款（公开服务商参考）', tags: ['服务商', '收款'] },
  { title: '中国出口信用保险公司', url: 'https://www.sinosure.com.cn/', note: '出口信用保险与海外买家资信调查（政策性）', tags: ['服务商', '风控'] },
];

const SUPPLY_UP = [
  { title: '1688 批发网', url: 'https://www.1688.com/', note: '国内货源与工厂直采', tags: ['上游', '货源'] },
  { title: 'Chinagoods（义乌小商品城）', url: 'https://www.chinagoods.com/', note: '义乌市场线上货源入口', tags: ['上游', '货源'] },
  { title: '中国供应商', url: 'https://www.china.cn/', note: '国内供应商信息平台', tags: ['上游', '供应商'] },
];

const SUPPLY_DOWN = [
  { title: '亚马逊全球开店', url: 'https://sell.amazon.com/', note: '亚马逊卖家入驻入口', tags: ['下游', '渠道'] },
  { title: 'AliExpress 速卖通', url: 'https://www.aliexpress.com/', note: '速卖通平台', tags: ['下游', '渠道'] },
  { title: 'Walmart Marketplace', url: 'https://marketplace.walmart.com/', note: '沃尔玛第三方卖家平台', tags: ['下游', '渠道'] },
  { title: 'eBay', url: 'https://www.ebay.com/', note: 'eBay 跨境零售平台', tags: ['下游', '渠道'] },
];

const FAVORITES = [
  { title: '中国货币网', url: 'https://www.chinamoney.com.cn/', note: '人民币汇率中间价与外汇行情', tags: ['工具', '汇率'] },
  { title: '上海航运交易所', url: 'https://www.sse.net.cn/', note: '出口集装箱运价指数（CCFI/SCFI）', tags: ['工具', '运价'] },
  { title: '中国进出口商品交易会（广交会）', url: 'https://www.cantonfair.org.cn/', note: '广交会展会与参展报名入口', tags: ['工具', '展会'] },
  { title: '中国国际进口博览会', url: 'https://www.ciie.org/', note: '进博会官网（进口与双向贸易）', tags: ['工具', '展会'] },
  { title: 'DeepL 翻译', url: 'https://www.deepl.com/translator', note: '外贸函电与产品描述翻译', tags: ['工具', '翻译'] },
];

// 敏感分区：默认私有，公开页只留占位。
const COMPETITORS = [
  { title: '同行竞品 A（示例占位）', url: 'https://example.com/competitor-a', note: '竞争对象名单默认私有；此处为占位示例', tags: ['竞争', '私有'] },
  { title: '同行竞品 B（示例占位）', url: 'https://example.com/competitor-b', note: '避免泄露商业策略，公开前需二次确认', tags: ['竞争', '私有'] },
];

const INTERNAL = [
  { title: '内部客户跟进清单（示例占位）', url: 'https://example.com/internal-crm', note: '内部名单，默认私有', tags: ['内部', '私有'] },
  { title: '工厂与报价台账（示例占位）', url: 'https://example.com/internal-quote', note: '内部台账，默认私有', tags: ['内部', '私有'] },
];

// 口令页额外展示（会员专属服务）。
const MEMBER_ONLY = [
  { title: '浙江政务服务网', url: 'https://www.zjzwfw.gov.cn/', note: '政策申报与补贴办理入口', tags: ['会员', '申报'] },
  { title: '协会内部通讯录（示例占位）', url: 'https://example.com/member-roster', note: '会员专属，页面为口令访问', tags: ['会员', '私有'] },
];

function links(extra = []) {
  return [
    ...REGULATORS.map((item) => ({ ...item, section_key: 'regulators', visibility: 'inherit' })),
    ...PARTNERS.map((item) => ({ ...item, section_key: 'partners', visibility: 'public' })),
    ...SUPPLY_UP.map((item) => ({ ...item, section_key: 'supply_up', visibility: 'public' })),
    ...SUPPLY_DOWN.map((item) => ({ ...item, section_key: 'supply_down', visibility: 'public' })),
    ...FAVORITES.map((item) => ({ ...item, section_key: 'favorites', visibility: 'inherit' })),
    ...COMPETITORS.map((item) => ({ ...item, section_key: 'competitors', visibility: 'private' })),
    ...INTERNAL.map((item) => ({ ...item, section_key: 'custom_1', visibility: 'private' })),
    ...extra,
  ];
}

export function demoPages() {
  const now = new Date().toISOString();
  const sections = [
    { key: 'competitors', label: '竞争对象（默认私有）' },
    { key: 'custom_1', label: '内部跟进（默认私有）' },
    { key: 'custom_2', label: '会员专属服务' },
  ];
  return [
    {
      slug: 'demo-public',
      title: '示范：外贸出口企业（浙江·宁波）行业入口',
      brand_title: '宁波外贸出口 · 行业入口（示范）',
      theme_color: '#0f7f8c',
      visibility: 'public',
      sections,
      links: links(),
      updated_at: now,
    },
    {
      slug: 'demo-password',
      title: '示范：园区会员专属入口（口令访问）',
      brand_title: '宁波跨境电商园区 · 会员入口（示范）',
      theme_color: '#1d6fa5',
      visibility: 'password',
      password_hash: hashPassword(DEMO_ACCESS_PASSWORD),
      sections,
      links: links(MEMBER_ONLY.map((item) => ({
        ...item,
        section_key: 'custom_2',
        visibility: item.title.includes('占位') ? 'private' : 'public',
      }))),
      updated_at: now,
    },
    {
      slug: 'demo-private',
      title: '示范：外贸企业内部入口（私有）',
      brand_title: '外贸企业 · 内部入口（示范）',
      theme_color: '#4b5563',
      visibility: 'private',
      sections,
      links: links(),
      updated_at: now,
    },
  ];
}

export function seedDemo() {
  const pages = demoPages();
  for (const page of pages) savePage(page);
  return pages.map((page) => ({
    slug: page.slug,
    visibility: page.visibility,
    links: page.links.length,
  }));
}
