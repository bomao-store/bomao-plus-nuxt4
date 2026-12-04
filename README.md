# Bomao Plus 商城前台

> `bomao-plus-nuxt4` · 数字商品 / 卡密商城前台

基于 **Nuxt 4 + Vue 3 + Pinia** 构建的商城前台，支持桌面端与移动端双端布局。覆盖商品浏览、SKU 下单、支付、卡密查看、钱包充值、会员套餐、邀请返利、分销白标站点、开放 API 凭证、帮助中心等完整购物链路，并内置 SSR、Sitemap、robots.txt、llms.txt 与 IndexNow 等 SEO/GEO 能力。

![Nuxt](https://img.shields.io/badge/Nuxt-4.7-00DC82?logo=nuxt&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3.5-42b883?logo=vue.js&logoColor=white)
![Pinia](https://img.shields.io/badge/Pinia-4-F7D336)
![Naive UI](https://img.shields.io/badge/Naive%20UI-2.45-18A058)
![Vant](https://img.shields.io/badge/Vant-4-1989FA)

## 配套项目

| 项目 | 说明 |
| --- | --- |
| [bomao-plus-go](https://github.com/bomao-store/bomao-plus-go) | Go 后端服务（商品、订单、支付、会员、分销等 API） |
| [bomao-plus-admin-template](https://github.com/bomao-store/bomao-plus-admin-template) | Vue 3 管理后台 |

## 功能特性

### 商城购物
- 首页商品聚合：分类导航、轮播图、搜索过滤、热门商品
- 商品详情：图片放大、多规格 SKU、批发阶梯价、库存/销量、起购数量
- 自定义购买字段、优惠码、商品公告、售后协议
- 实物商品收货信息填写，虚拟商品自动发卡
- 直接下单支付，无需购物车（下单时要求登录）
- 支付方式由后端配置驱动：余额支付、支付宝扫码轮询、第三方支付跳转

### 订单与钱包
- 我的订单：分页、状态、金额、支付方式
- 卡密查看：一键复制、下载 `.txt`
- 实物订单：收货信息、物流公司、物流单号
- 催促发货、订单公告
- 钱包：余额、积分、累计消费
- 余额充值：按设备/场景过滤支付渠道，扫码结果轮询
- 卡密兑换：图形验证码校验
- 消费记录、充值记录

### 会员与增长
- 邮箱 + 密码注册登录 / 找回密码（注册是否需邮箱验证码由后台开关控制）
- 会员套餐购买、到期倒计时、会员权益展示
- 邀请返利：推广链接与二维码、返利比例、邀请用户与返利订单
- 积分按 1:1 划转到余额
- 积分提现：支付宝 / USDT-TRC20，手续费与最低提现限制

### 分销白标站点
- 分销中心：工作台、申请入驻、域名绑定、站点装修、商品定价、销售订单、财务提现
- 白标站点：站点名、Logo、Favicon、主题色、SEO、公告、导航、页脚、客服配置
- 按访问域名自动识别分销站点（`X-Site-Host`），站点停用展示不可用页
- 商品定价：商品级 / SKU 级，支持继承平台价、比例加价、固定加价、固定售价
- 分销订单、利润流水、余额与提现独立结算

### 开放 API
- 开放 API 凭证管理：申请、重置、启用/停用
- Secret 仅一次性展示
- 内置签名文档：`Dujiao-Next-Api-Key` / `Timestamp` / `Signature`，HMAC-SHA256

### 内容与支持
- 帮助中心 / 新闻资讯：按分类浏览文章
- 文章详情：Markdown、KaTeX 数学公式、代码高亮、视频文章、相关推荐
- 隐私政策、用户协议（后台 Markdown 配置）
- Crisp 在线客服、微信客服弹窗、客服工作时间展示

### 体验与安全
- 桌面端 / 移动端双组件树，按 UA 自动选择布局
- 深色模式：Cookie 持久化、服务端首屏无闪烁、圆形扩散切换动画
- 后台配置驱动文案与功能开关，无需改代码
- Markdown 默认禁用原始 HTML，JSON-LD 安全序列化，白标主题色正则校验，客服链接协议白名单
- 登录跳转仅允许站内路径，防止开放重定向

### SEO / GEO
- 默认开启 SSR，服务端直出首屏
- 全站 canonical 自动去除查询参数，登录页/用户中心 `noindex`
- 商品、文章结构化数据（JSON-LD），不伪造评分与评论
- 动态 Sitemap：商品与文章自动生成
- 自定义 `robots.txt`：禁止用户中心，显式放行主流 AI 爬虫
- `llms.txt`：面向大模型搜索的站点摘要
- IndexNow：主动提交 URL 至 Bing / Yandex / Naver
- 分销站点支持独立的 sitemap、robots 与白标 SEO

## 技术栈

| 类别 | 技术 |
| --- | --- |
| 框架 | Nuxt 4.7、Vue 3.5、Vue Router 5.5 |
| 状态管理 | Pinia 4、pinia-plugin-persistedstate |
| UI 组件 | Naive UI 2.45（主力）、Ant Design Vue 4.2（桌面）、Vant 4.10（移动） |
| 样式 | Less、CSS 变量、`--bomaos-*` 设计令牌 |
| 请求 | Nuxt `$fetch` / `useAsyncData` |
| 内容渲染 | markdown-it、KaTeX、highlight.js |
| 视频 | xgplayer |
| SEO | @nuxtjs/sitemap、Nitro server routes |
| 日期 | dayjs-nuxt |
| 客服 | Crisp SDK |
| 构建 | Vite 8、TypeScript 5.9、Yarn 1.22 |

## 页面路由

| 路由 | 功能 |
| --- | --- |
| `/` | 首页 / 全部商品（分类、轮播、搜索、热门商品） |
| `/blog` | 帮助中心 / 新闻资讯 |
| `/post/:id` | 文章详情（Markdown、视频、分享、相关文章） |
| `/product/:uniqueLink` | 商品详情 / SKU 选择 / 下单支付 |
| `/login` | 邮箱 + 密码登录 |
| `/register` | 邮箱 + 密码注册（后台开启邮箱验证时需要验证码） |
| `/forgot-password` | 邮箱验证码找回密码 |
| `/user` | 用户中心（重定向至 `/user/orders`） |
| `/user/orders` | 我的订单、卡密、物流、催促发货 |
| `/user/wallet` | 钱包、余额充值、卡密兑换、消费/充值记录 |
| `/user/spread` | 邀请返利、积分划转、积分提现 |
| `/user/join-agent` | 会员套餐购买与权益 |
| `/user/reseller` | 分销中心（白标站点） |
| `/user/api` | 开放 API 凭证管理 |
| `/agreement/privacy` | 隐私政策 |
| `/agreement/user` | 用户协议 |

> 本项目采用“商品详情直接下单”模式，不包含购物车、结算页、独立分类页或独立搜索页。

## 目录结构

```text
bomao-plus-nuxt4/
├── app/
│   ├── api/                 # 按业务域封装的后端接口客户端
│   ├── assets/              # 全局 Less、设计变量、Vant 样式、过渡动画
│   ├── components/
│   │   ├── common/          # 桌面/移动共用业务组件
│   │   ├── desktop/         # 桌面端业务组件
│   │   └── mobile/          # 移动端业务组件
│   ├── composables/         # 请求、SEO、SKU、主题、功能开关等
│   ├── config/setting.ts    # API 地址、项目名、鉴权白名单
│   ├── layouts/             # 桌面端 / 移动端布局
│   ├── middleware/          # 全局登录鉴权、功能开关
│   ├── pages/               # 文件路由页面
│   ├── plugins/             # 设备判断、指令、Naive SSR、白标初始化等
│   ├── store/               # Pinia store
│   ├── utils/               # 格式化、支付、复制、退出登录等工具
│   ├── app.vue              # 全局设置、主题、SEO、布局选择
│   └── error.vue            # 全局错误页
├── server/
│   ├── api/                 # sitemap 动态数据源、IndexNow 提交
│   ├── routes/              # robots.txt、llms.txt、IndexNow Key
│   └── utils/catalog.ts     # 服务端数据聚合工具
├── shared/                  # 前后端共用纯函数（SEO、商品报价）
├── public/                  # favicon、支付图标、静态图片
├── .env.example             # 环境变量示例（含运行时配置）
├── nuxt.config.ts
└── package.json
```

## 快速开始

### 环境要求

- Node.js `^22.22.3` 或 `^24.15.0` 或 `>=26.0.0`（Nuxt 4.7 要求）
- Yarn 1.22.x（仓库使用 `yarn.lock`）

### 安装与启动

```bash
# 安装依赖
yarn install

# 启动开发服务器（加载 .env.development）
yarn dev
```

开发地址默认为 `http://localhost:3000`。

### 连接后端

开发环境默认请求 `bomao-plus-go`：

```dotenv
# .env.development（构建期默认值）
VITE_API_URL=http://localhost:8081/api        # SSR 服务端请求地址
VITE_API_LOCAL_URL=http://localhost:8081/api  # 浏览器请求地址
```

请先启动后端服务（默认端口 `8081`），或修改以上变量指向实际后端。生产环境推荐使用下方的运行时配置，构建后修改并重启即可，无需重新编译。

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `NUXT_API_BASE_URL` | **运行时**：SSR / 服务端请求后端的 API 地址，可指向内网 |
| `NUXT_PUBLIC_API_BASE_LOCAL_URL` | **运行时**：浏览器请求后端的 API 地址（公网，需包含 `/api`） |
| `NUXT_PUBLIC_SITE_URL` | **运行时**：canonical / robots / llms 的规范站点地址 |
| `VITE_APP_NAME` | 站点默认名称 / 品牌名，构建期使用 |
| `VITE_API_URL` | 构建期默认的 SSR API 地址，可被 `NUXT_API_BASE_URL` 覆盖 |
| `VITE_API_LOCAL_URL` | 构建期默认的浏览器 API 地址，可被 `NUXT_PUBLIC_API_BASE_LOCAL_URL` 覆盖 |
| `VITE_SITE_URL` | 构建期站点规范地址兜底 |
| `NUXT_INDEXNOW_KEY` | IndexNow 域名校验 Key，会公开在 `/indexnow-key.txt` |
| `NUXT_INDEXNOW_SECRET` | 调用后台 `/api/indexnow/submit` 的私密密钥，必须保密 |

> ⚠️ 当前 `.env`、`.env.development`、`.env.production` 均被 Git 跟踪。生产环境的 `NUXT_INDEXNOW_SECRET` 等敏感值建议改为部署时通过环境变量注入，并避免继续提交到仓库。

### 运行时配置（构建一次，部署时修改）

生产环境建议通过运行时环境变量配置 API 地址，而不是每次重新构建：

```bash
# 构建一次
yarn build

# 在部署目录创建 .env（可复制 .env.example 并修改）
# 修改配置后重启即可生效，无需重新执行 yarn build
node --env-file=.env .output/server/index.mjs
```

- `NUXT_API_BASE_URL`：Nuxt 服务端 / SSR 请求后端的地址，可以填内网地址。
- `NUXT_PUBLIC_API_BASE_LOCAL_URL`：浏览器请求后端的地址，必须是公网可访问地址，并包含 `/api`。
- 修改环境变量后需要重启 Node 进程，不需要重新构建。
- 使用 PM2、Docker 等方式部署时，在对应配置中注入相同环境变量即可。
- 浏览器端 API 地址留空时，前端会回退到同源 `/api`，适合由 Nginx / Caddy 反向代理后端 API 的部署方式。
- 部署包中已提供 `.env.example`，可作为配置模板。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `yarn dev` | 启动开发服务器，加载 `.env.development` |
| `yarn build` | 生产构建，加载 `.env.production`，输出 `.output/` |
| `yarn preview` | 本地预览构建产物 |
| `yarn generate` | 静态站点生成（未指定 dotenv 与 prerender 清单） |
| `yarn postinstall` | 生成 Nuxt 类型与构建辅助文件 |

## 与后端对接

- 所有业务接口通过 `$fetch` 请求，统一响应格式为 `{ code, message, data }`，分页为 `{ list, count }`。
- 认证 Token 保存在 `token` Cookie 中，请求时原样放入 `Authorization` 头（无 `Bearer` 前缀）。
- 请求自动携带 `X-Site-Host`，后端据此识别当前访问域名对应的分销白标站点。
- 推广归因参数 `?sid=` 写入 `sid` Cookie（7 天），登录和创建订单时通过 `Sid` 请求头发送。
- 401 时清除登录态并跳转登录页；403 时跳转会员开通页。
- 需要登录的路径：用户中心及其子页面；登录成功后仅允许跳回转站内路径。

## 主题与双端布局

- **双组件树**：页面文件仅根据设备渲染 `desktop-*` 或 `mobile-*` 组件，业务逻辑分别位于 `components/desktop` 与 `components/mobile`。
- 设备判断基于 `mobile-detect`：SSR 读取 User-Agent，客户端读取 `navigator.userAgent`；平板通常使用桌面布局。
- 断点：`max-width: 768px` 为移动端，`min-width: 769px` 为桌面端。
- **深色模式**：主题存储在 `bomaos-color-mode` Cookie（1 年），服务端写入 `<html>` class 避免首屏闪烁，支持 View Transitions 圆形扩散切换。
- 品牌主色默认为 `#F56C6C`；分销站点可通过后台配置覆盖主题色。
- 大量文案、公告、协议、客服信息与功能开关由后台「网站设置」驱动，无需修改前端代码。

## SEO 与收录

- **SSR**：默认开启，商品、文章、首页均服务端渲染。
- **Canonical**：由 `app.vue` 统一生成，自动去掉 `?sid` 等查询参数。
- **结构化数据**：商品（`Product` + `Offer` / `AggregateOffer` + `BreadcrumbList`）、文章（`Article` + `BreadcrumbList` + `WebPage`）、全站 `Organization` + `WebSite`。
- **Sitemap**：`/sitemap.xml`，动态包含商品与文章，排除 `/login`、`/user/**`。
- **robots.txt**：禁止 `/user`、`/login`、`/api/`，显式放行主流 AI 爬虫，输出当前域名的 sitemap。
- **llms.txt**：输出站点摘要、最多 500 个商品与主要页面，便于 AI 搜索理解站点。
- **IndexNow**：提供 `/indexnow-key.txt` 与 `POST /api/indexnow/submit`，支持主站与分销站点。

## 构建与部署

```bash
# 生产构建
yarn build

# 启动生产服务
node .output/server/index.mjs

# 或加载运行时配置后启动
node --env-file=.env .output/server/index.mjs
```

- 构建输出为 Nitro `node-server` 预设，目录 `.output/`，生产环境需要 Node.js 运行时。
- 构建时需安装 devDependencies（Nuxt、UI 库等声明在 `devDependencies` 中）。
- 确保 Nuxt 服务端可访问 `NUXT_API_BASE_URL`，浏览器可访问 `NUXT_PUBLIC_API_BASE_LOCAL_URL`，并正确配置后端 CORS。
- 未设置运行时变量时，会回退到构建期的 `VITE_API_URL` / `VITE_API_LOCAL_URL`。
- 建议通过 Nginx / Caddy 反向代理到 Node 服务端口，并配置 HTTPS。
- 仓库未内置 Docker、PM2、Nginx 或 CI 配置，部署时需自行补充。
- `yarn generate` 未加载 `.env.production` 且未配置显式 prerender 路由，如需静态化请先补充构建配置。

## 已知说明

- 项目为中文单语应用，未接入 i18n。
- 未集成 PWA、`@nuxt/image` 图片优化模块。
- 未配置 ESLint、Prettier、单元测试、E2E 测试与 CI。
- 前台部分内容依赖后台配置；若后端未启动或设置缺失，页面会使用兜底文案或显示错误状态。

## 相关项目

- 后端服务：[bomao-plus-go](https://github.com/bomao-store/bomao-plus-go)
- 管理后台：[bomao-plus-admin-template](https://github.com/bomao-store/bomao-plus-admin-template)
