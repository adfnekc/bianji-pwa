# 便记 · iOS PWA（玻璃动效版）

离线优先的排便记录 Web App，为 iPhone 主屏幕使用而设计。界面遵循 iOS 的圆角、分组列表、分段控件、原生日期/时间选择器和底部标签栏习惯，加入液态玻璃材质、流动光晕、高光扫过与弹性按压动效；功能与 Android 原生版对齐。

> 这是一个 **PWA（可安装网页应用）**，不是签名 `.ipa`。无需 Apple 开发者账号、年费或 SideStore，直接通过 Safari「添加到主屏幕」使用。首次安装需要能通过 HTTPS 打开站点，安装后可离线使用；数据只保存在这台设备。

## 在线地址

- **直接使用**：<https://adfnekc.github.io/bianji-pwa/>
- 源码仓库：<https://github.com/adfnekc/bianji-pwa>
- 部署方式：GitHub Pages，`gh-pages` 分支根目录由 `dist/` 发布（仓库为公开仓库，站点为静态 HTTPS）。

用 iPhone 的 **Safari** 打开在线地址，然后按下面的「在 iPhone 上安装」操作即可。

## 界面预览

| 首页 | 日历 | 统计 |
| --- | --- | --- |
| ![首页](screenshots/home.png) | ![日历](screenshots/calendar.png) | ![统计](screenshots/stats.png) |

| 新增记录 | 设置 | 深色模式 |
| --- | --- | --- |
| ![新增记录](screenshots/editor.png) | ![设置](screenshots/settings.png) | ![深色模式](screenshots/home-dark.png) |

截图由无头 Chromium 在 393×852 视口下生成，用于展示布局与配色；真机上的系统日期/时间选择器、状态栏和字体渲染会由 iOS 接管。

## 功能对齐

| 功能 | Android 原生版 | 本 PWA |
| --- | --- | --- |
| 首页概览 | 今日次数、上次时间、本周次数、最近 5 条 | 一致 |
| 记录新增/编辑/删除 | 时间、布里斯托分型、颜色、量、症状、备注 | 一致，含未保存确认和删除确认 |
| 日期/时间 | 原生日期、时间选择器 | 浏览器原生 `date` / `time` 输入，iOS 上调起系统选择器 |
| 布里斯托分型 | 1–7 型示意图与说明 | 一致；按单选处理，保存前校验 |
| 风险提示 | 红色/黑色/便血时提示 | 一致 |
| 日历 | 周一起始月历、每日次数、选中日记录、今天、补记 | 一致；只能浏览到当前月，不能进入未来月份 |
| 统计 | 周/月切换、上一周期、记录次数/天数/日均、每日柱状、分型分布、症状次数 | 一致；支持点按柱子查看当天次数 |
| 主题 | 跟随系统 / 浅色 / 深色 | 一致 |
| 每日提醒 | Android 系统通知（AlarmManager 调度） | **提醒设置一致，但 PWA 只能做站内提醒**：到达设定时间后首次打开应用时，首页显示提示。当天已记录或已关闭则不显示 |
| JSON 备份 | schemaVersion 1，合并/替换导入、导出 | 一致，格式两端互通 |
| 清空记录 | 二次确认，保留设置 | 一致 |

### 关于每日提醒

iOS 上的主屏幕 Web App 没有“离线本地定时通知”能力：

- Web Notification 和 Web Push 不能像原生 `UNUserNotificationCenter` 那样预先在设备本地排程；
- iOS 的 Web Push 需要先让用户授权、安装到主屏幕，并且推送必须由服务器联网发送。

本项目坚持“不联网、数据不出本机”的前提，所以提醒采用站内回退：**设置 → 每日提醒** 开启并设好时间后，如果当天还没记录，到达时间之后首次打开应用时首页会出现玻璃提醒条；点关闭后当天不再出现。Android 原生版仍保留真正的系统通知。如果你以后愿意增加一台推送服务器并联网，可以再做 Web Push，但那会改变纯离线的边界。

## 在 iPhone 上安装

1. 用 iPhone 的 **Safari** 打开 <https://adfnekc.github.io/bianji-pwa/>。它已经部署在 GitHub Pages 上，无需再上传文件。必须通过 Safari 的「分享」安装，Chrome/微信内置浏览器里的“添加到主屏幕”不会得到完整的独立 PWA 体验。
2. 点底部工具栏的「分享」→「添加到主屏幕」→ 名称保留「便记」→「添加」。
3. 从主屏幕打开一次「便记」，保持联网几秒钟，让 Service Worker 完成应用壳预缓存；之后即可离线使用。
4. 建议做一次飞行模式验收：打开「便记」应能正常进入、新增记录、切换日历和统计。如果站点没有 HTTPS，Service Worker 不会生效，也就无法可靠离线。

### 自行托管或迁移

如果以后想换域名或换托管，`dist/`（`npm run pack` 生成）可直接上传到任意支持 HTTPS 的静态托管，例如 Cloudflare Pages、Netlify、Vercel 或你自己的 HTTPS 服务器。所有资源都是相对路径，放在子目录也能用。

1. 把 `dist/` 部署到目标静态托管。
   - Cloudflare Pages：进入 Workers & Pages → 创建 Pages → 直接上传资源，上传 `dist/` 文件夹。
   - Netlify Drop：把 `dist/` 拖到站点即可得到一个 HTTPS 地址。
   - GitHub Pages：把 `dist/` 内容放到 `gh-pages` 分支根目录，并在仓库 Settings → Pages 中选择该分支。
   - Vercel：导入仓库，将输出目录（Output Directory）设为 `dist`。
   - 如需完全不让陌生人访问，可以给静态站点加访问控制；数据本身不会上传，公开托管的只是应用文件。
2. 用 iPhone 的 **Safari** 打开新的 HTTPS 地址，按上面的步骤添加到主屏幕。
3. 旧站点的本地数据**不会跟随域名迁移**：请先在旧站点导出 JSON 备份，再到新站点导入。

### 版本与更新

- 部署新版本后，把 `sw.js` 顶部的 `CACHE_NAME`（当前 `bianji-pwa-v1`）改成新版本号，再发布。否则设备会继续读取已缓存的旧资源。
- 更新后，已安装的主屏幕 App 需要在联网状态重新打开，让新的 Service Worker 接管；必要时关闭 App 再重新打开一次。
- 更改域名或端口后，浏览器会视为新的站点，原有本地数据不会跟随；请先在旧站点导出备份，再在新站点导入。
- 当前 GitHub Pages 的更新流程：修改源码并提交到 `main` → 执行 `npm run pack` → 把 `dist/` 的内容更新到 `gh-pages` 分支根目录并推送 → 等待 Pages 构建完成。`dist/` 中带有 `.nojekyll`，避免 Jekyll 处理静态资源。

### 不想公开托管时

PWA 的 Service Worker 要求安全上下文。想在局域网内自用，可以让 Linux 电脑跑一个 HTTPS 静态服务器（例如 Caddy 配上自签证书），在 iPhone 上安装并信任该证书后访问。这比使用免费 HTTPS 托管更折腾，而且电脑关机时无法首次加载；安装完成后则不再需要电脑。自签证书方案没有在本项目中验证。

## 开发与验证

项目是零运行时依赖的原生 ES Modules 静态站点，没有构建步骤。

```bash
cd bianji-pwa
npm test        # Node 内置测试运行器，13 个用例；需 Node 20+，TZ=Asia/Shanghai
npm run serve   # 本地预览：http://127.0.0.1:5173（仅用于开发，不要直接拿来给 iPhone 安装）
npm run pack    # 生成可上传的 dist/ 目录
```

文件结构：

```text
bianji-pwa/
  index.html            应用壳与 iOS/浏览器 meta
  styles.css            iOS 风格与液态玻璃视觉系统
  app.js               界面渲染、事件、弹层、文件导入导出
  domain.js             纯领域逻辑：日期、校验、统计、备份、合并（无 DOM 依赖）
  store.js              localStorage 持久化与业务动作
  sw.js                 应用壳离线缓存
  manifest.webmanifest  PWA 清单
  icons/                主屏幕图标、PWA 图标、maskable 图标
  tests/                Node 单元测试
  screenshots/          验收截图
  scripts/package.sh    生成 dist/
```

### 已验证

- **13/13 单元测试通过**：日期与周/月周期、格式化、表单校验、统计、备份解析与合并、本地存储业务动作、提醒回退逻辑。测试使用 `TZ=Asia/Shanghai`。
- **浏览器端自动化通过（无头 Chromium 157，393×852，iPhone 尺寸，时区 Asia/Shanghai）**：
  - 新增记录（必填校验、未来时间校验、分型/颜色/量/症状/备注、风险提示）；
  - 编辑、未保存确认（继续编辑与放弃）、删除确认、日历补记；
  - 首页、日历、周/月统计、柱状图选日、主题切换；
  - 导出备份、合并导入、空备份替换被拒、替换二次确认、清空；
  - 设置提醒时间与首页站内提醒、当日关闭；
  - 断网后刷新：Service Worker 从缓存加载应用，记录仍从 localStorage 恢复；
  - 整个流程没有发起外部网络请求；manifest、Service Worker、图标等资源均返回 200。
- 截图由同一浏览器环境生成，保存在 `screenshots/`。
- **GitHub Pages 线上部署**：已发布到 <https://adfnekc.github.io/bianji-pwa/>，并做 HTTPS 线上加载、Service Worker 注册、离线刷新和新增记录验证（以实际部署后的验收记录为准）。

### 尚未在真机验证

本机没有真正的 iPhone 和 Safari/iOS 环境，**没有进行过 iPhone 真机安装验收**。Chromium 的行为不能完全代表 iOS Safari。建议在真机上重点确认：

1. Safari「添加到主屏幕」后的图标、名称、独立窗口显示，以及浅色/深色模式下状态栏文字的对比度；
2. 刘海/灵动岛安全区和底部 Home Indicator 区域的留白；
3. 原生日期、时间选择器的显示与中文格式；
4. 玻璃模糊、Safari 的滚动性能和键盘弹出时的输入体验；
5. 飞行模式下打开、刷新、记录，以及导出备份时系统弹出的保存/分享面板；
6. 设置站内提醒后，在设定时间之后重新打开首页是否出现提醒条。

推荐 iPhone 使用 iOS 16.4 及以上版本。iOS 16.2 以下不支持 `color-mix()`，部分选中态边框会退化为普通边框，功能不受影响。

## 本地数据、备份与限制

- **数据只在本机**：使用 `localStorage`，键为 `bianji.records.v1`、`bianji.settings.v1`、`bianji.reminderDismissed.v1`；应用没有服务器、账号、统计或外部网络请求。
- **备份格式互通**：JSON 顶层为 `app: "bianji"`、`schemaVersion: 1`、`exportedAt`、`records[]`。记录字段为 `id / occurredAt / bristolType / color / amount / symptoms / note / createdAt / updatedAt`，与 Android 原生版一致。两端可以互相导入；合并时按 `id` 对齐，`updatedAt` 较新则更新，否则跳过。
- **备份不加密**：导出的 JSON 包含全部记录明文，请自行妥善保管。
- **存储可能被清理**：删除主屏幕 App、清除 Safari 网站数据、换域名或重置设备都可能丢失本地记录；`localStorage` 也不如原生 SQLite 可控。建议定期导出备份。
- **提醒不是系统通知**：如上文所述，离线状态下无法定时弹出系统通知；App 没有被打开时不会有任何后台任务运行。
- **不是 `.ipa`**：不能用 SideStore、AltStore、欧盟替代分发或 App Store 安装。它走的是浏览器安装路径，因此不需要签名、续签和 Apple 开发者会员。
- 本应用只用于个人记录，不构成医疗建议。

## 发布检查清单

- [ ] `npm test` 全部通过
- [ ] iPhone 真机 Safari 验收（上面的 6 项）
- [ ] 发布前按需更新 `sw.js` 的 `CACHE_NAME`
- [ ] 把 `dist/` 上传到 HTTPS 托管
- [ ] 确认托管站点没有额外的注入脚本或访问限制影响 Service Worker
- [ ] 在旧版本有记录的用户设备上验证“导出 → 升级 → 导入”流程
