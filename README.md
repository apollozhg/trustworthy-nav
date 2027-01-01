# 可信导航 · 个人版（开源）

[English](README.en.md) · [CHANGELOG](CHANGELOG.md) · [在线演示](https://apollozhg.github.io/trustworthy-nav/)

[![test](https://github.com/apollozhg/trustworthy-nav/actions/workflows/test.yml/badge.svg)](https://github.com/apollozhg/trustworthy-nav/actions/workflows/test.yml)
[![pages](https://github.com/apollozhg/trustworthy-nav/actions/workflows/pages.yml/badge.svg)](https://github.com/apollozhg/trustworthy-nav/actions/workflows/pages.yml)
[![license MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![node >= 20](https://img.shields.io/badge/node-%3E%3D20-3c873a.svg)](package.json)

一条命令，给自己做一个**行业入口页**：把行业上下游、管理机构、常用工具整理成一个页面，**公开 / 口令 / 私有**三态可见性，竞争对象与内部名单默认不对外。

零依赖（只用 Node.js 20+ 标准库）、单文件数据、自托管、MIT 许可。

```bash
npm run seed && npm start
# → http://127.0.0.1:8787/p/demo-public/      （公开示范页）
# → http://127.0.0.1:8787/p/demo-password/   （口令页，口令 demo-2027）
# → http://127.0.0.1:8787/p/demo-private/    （私有页，403）
```

## 在线演示

- 静态站（GitHub Pages，公开示范页）：<https://apollozhg.github.io/trustworthy-nav/>
- 线上完整版（含口令页、私有页、管理台）：<https://www.lesiai.cn/p/demo-public/>

## 它解决什么问题

- **导航站太多、太乱**：收藏夹、群消息、Excel 清单散在各处，新人进来还在问「报关在哪个站」。
- **不想把内部名单摊在公网上**：竞争对象、客户跟进、报价台账这类内容，公开页只能看到占位。
- **不想注册 SaaS、也不想贡献数据**：个人版本地跑，数据是你自己的 `data/pages.json`。

## 三态可见性

| 页面可见性 | 行为 |
|---|---|
| `public` | 正常渲染，可被搜索收录；外链带 `rel="noopener nofollow"` |
| `password` | 先给口令门（`scrypt` 校验 + HttpOnly Cookie，连续错 5 次锁 60 秒并返回 429），`noindex`、不缓存 |
| `private` | 返回 403，只提示「私有页面」；首页只显示「私有页，不对外展示」 |

| 链接可见性 | 行为 |
|---|---|
| `public` / `inherit` | 上公开页 |
| `private` | 公开页只留「私有链接 · 公开页不展示」占位，**标题与网址都不下发** |

> 私有内容在公开视图与 `/api/p/:slug` 里都被剥离，测试用例里也有对应断言。

## 命令

```bash
trustnav seed                     # 写入示范数据（浙江·宁波 外贸出口行业入口）
trustnav serve --port 8787        # 启动本地服务
trustnav list                     # 列出页面、可见性与条数
trustnav export <slug>            # 打印某个页面的公开 JSON
trustnav build --out dist         # 静态导出公开页（可放 GitHub Pages）
trustnav add-link <slug> --url https://example.org/ --title 名称 \
    --section partners --note 说明 --tags 平台,认证 --visibility public
trustnav import bookmarks.html --page <slug> --section favorites   # 导入浏览器导出的书签
trustnav rename-section <slug> custom_1 内部跟进名单              # 改分区名称
trustnav visibility <slug> password --password 你的口令            # 改页面可见性
trustnav remove-link <slug> --url https://example.org/             # 删除一个条目（也支持 --id / --index）
trustnav clean <slug>                                               # 去掉重复网址（保留第一条）
trustnav --version
trustnav --help
```

环境变量：

| 变量 | 默认 | 说明 |
|---|---|---|
| `PORT` / `HOST` | `8787` / `127.0.0.1` | 监听地址 |
| `TRUSTNAV_DATA` | `./data` | 数据目录（`pages.json` 所在处） |
| `TRUSTNAV_CONTACT` | `service@lesiai.cn` | 页脚举报 / 下架邮箱 |

接口：

- `GET /p/:slug/` 公开页 HTML；`POST /p/:slug/unlock` 提交口令（失败限速 5 次 / 60 秒）
- `GET /api/p/:slug` 公开 JSON（口令页未解锁返回 401，私有页 403）
- `GET /healthz` 健康检查

## 合规口径（写进页面，也写进代码）

- **排名不分先后**：条目按分区平铺，不代表合作、推荐或背书；链接内容与可用性由创建者自行维护。
- **示例不越界**：示范页只用公开官方站、公共服务与知名服务商首页；竞争对象与内部名单用 `example.com` 占位且默认 `private`。
- **可举报下架**：页脚常驻举报邮箱，核对后 3 个工作日内下架。
- **不承诺 AI 推荐**：这里只做条目整理，不保证任何平台收录或推荐。

## 自己改数据

`data/pages.json` 就是全部数据，直接改或用 CLI：

```json
{
  "version": 1,
  "pages": [
    {
      "slug": "my-hub",
      "title": "我的行业入口",
      "brand_title": "XX 行业入口",
      "theme_color": "#0f7f8c",
      "visibility": "public",
      "sections": [{ "key": "custom_1", "label": "内部跟进" }],
      "links": [
        { "section_key": "partners", "title": "某平台", "url": "https://example.com/", "note": "说明", "tags": ["平台"], "visibility": "public" },
        { "section_key": "custom_1", "title": "内部台账", "url": "https://example.com/internal", "note": "不对外", "visibility": "private" }
      ]
    }
  ]
}
```

口令页需要在页面里存 `password_hash`（`trustnav visibility <slug> password --password xxx` 会自动生成）：

```bash
node -e "import('./src/store.js').then(m=>console.log(m.hashPassword('你的口令')))"
```

## 与单位版 / 园区版的分工

个人版（本仓库，MIT）只做「一个页面的整理与三态可见性」。下面这些是云服务付费版的能力，本仓库不包含、也不打算包含：

| 能力 | 个人版（开源） | 单位版 / 园区版（云服务） |
|---|---|---|
| 页面 / 子页面 | 1 / 0 | 1 / 3 与 1 / 10 |
| 成员账号 | 无 | 5 / 50 |
| 白标（logo、标题、主题色、favicon） | 手动改配置 | 后台配置 |
| 自定义字段、带批次号与水印的 CSV 导出 | 无 | 有 |
| 举报处置、内容抽检、账号与订阅管理 | 无 | 有 |

需要云端托管、成员协作、白标与导出，看 [lesiai.cn/nav/hub/](https://www.lesiai.cn/nav/hub/)（单位版 ¥999/年，园区·协会版 ¥3,000/年）。

## 开发

```bash
npm test    # node:test，11 个用例：可见性、口令门、限速、编辑、删除去重、书签导入、静态导出
```

```
bin/trustnav.js      CLI 入口（serve / seed / list / export / build / add-link / import / rename-section / visibility / remove-link / clean / --version）
src/store.js         JSON 文件存储 + scrypt 口令
src/visibility.js    三态可见性、公开视图（私有内容剥离）
src/render.js        公开页 / 口令门 / 首页渲染（内联样式与搜索脚本）
src/server.js        HTTP 服务（页面 / 口令 / JSON API / healthz / 解锁限速）
src/build.js         静态导出（只导出公开页，口令页与私有页不落盘）
src/edit.js          编辑：加条目 / 改分区名 / 改可见性 / 导入浏览器书签
seeds/demo.js        宁波外贸出口行业入口示范数据
test/                可见性、口令门、限速、编辑与静态导出用例
```

## Roadmap

- [x] 页面编辑 CLI（`trustnav add-link` / `trustnav rename-section` / `trustnav visibility`）
- [x] 书签 HTML 导入（`trustnav import bookmarks.html`，去重并跳过 `javascript:` / `place:`）
- [x] 静态导出（`trustnav build`，本仓库的 GitHub Pages 演示就是这样生成的）
- [x] 口令页解锁限速（连续 5 次错口令锁 60 秒，429 + `Retry-After`）
- [x] 英文 README（[README.en.md](README.en.md)）
- [x] 批量清理 / 去重命令（`trustnav clean <slug>`、`trustnav remove-link`）
- [ ] 书签文件夹映射为分区（按 `<H3>` 文件夹自动建 section）
- [ ] 可选 SQLite 存储后端（当前 JSON 适合 < 500 条）
- [ ] 口令失败审计日志（落文件即可，云服务版已具备）

## 许可

代码 MIT（见 `LICENSE`）；文档与示例数据 CC BY 4.0。
「乐丝」「可信导航」为北京乐丝科技有限公司的商标与产品名；本仓库为个人版实现，不含云服务端代码与生产配置。
