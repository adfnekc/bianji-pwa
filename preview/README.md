# 便记 · Framework7 v9 首页视觉预览（Apple 玻璃/光影版）

仅用于确认「iOS 26 风格 + 玻璃光影」视觉方向。它是单页静态预览，不是完整应用，也没有接入真实记录/存储；点击按钮只会用 Framework7 Toast 说明这一点。

## 使用

- 线上预览：<https://adfnekc.github.io/bianji-pwa/preview/>
- 本地查看：在本目录运行 `python3 -m http.server 5180 --bind 127.0.0.1`，访问 `http://127.0.0.1:5180/`。
- 浅色/深色外观跟随设备系统设置；支持 iPhone 视口，无外部请求。

## 依赖

- Framework7 v9.4.0（MIT），vendored 在 `vendor/framework7/`，未使用 CDN。
  - <https://framework7.io/>
- Framework7 Icons（MIT），vendored 在 `vendor/framework7/icons/`。
- Inter Variable（SIL OFL 1.1），vendored 在 `vendor/fonts/inter/`，仅作为非 Apple 设备上的 SF Pro 近似回退；Apple 设备上仍使用系统 SF Pro。

## 这一版怎么做了「玻璃和光影」

F7 原生只提供较克制的平台玻璃基底；只在纯灰背景上使用，几乎看不出材质。这次在 F7 组件上补了 Apple 风的材质与光影层：

- 柔和多色壁纸光场（暖橙、粉、长春花蓝、天蓝），顶部渐隐到系统分组灰；底部有淡紫/蓝反光，用于映出标签栏材质。
- **今日卡片**：28px 圆角、半透明渐变、`backdrop-filter: blur(28px) saturate(190%)`、高光边、内阴影和柔和外投影。
- **最近记录**：仍是 F7 `media-list` 结构，外容器改成 26px 圆角毛玻璃 + 高光描边；列表行、分隔线、箭头都保持 F7 原生。
- **顶部 `+` 按钮**：玻璃圆形浮按钮；**底部标签栏**：F7 `toolbar-pane` 加深毛玻璃、内高光、边缘亮线和外投影，未选中项改为系统灰、选中项为主题蓝。
- 大标题收拢、安全区、Tabbar 与列表的滚动关系仍由 Framework7 管理。
- 排版优先 `-apple-system / SF Pro`，在非 Apple 设备回退到 Inter Variable；正文颜色使用语义变量。
- 深色模式单独调了材质与壁纸：深靛紫/琥珀光、深色玻璃与白色主文字，不是简单反色。

## 验收记录

- 393×852 与 375×667 iPhone 视口，浅色/深色均无横向溢出、无控制台错误、无外部请求。
- 5 条示例记录完整可用；列表底部与玻璃标签栏顶部贴合，滚动可完整查看。
- Tabbar 实际使用 `backdrop-filter: blur(24px) saturate(225%) brightness(1.06) contrast(1.05)`；浅色/深色均截取了底部特写（`screenshots/tabbar-light.png`、`screenshots/tabbar-dark.png`）。
- 滚动后 F7 大标题收拢为居中小标题。
- 点击 `+`、记录行和其他 Tab 会弹出 F7 Toast，说明对应页面待完整改造。
- `Inter var` 在 Linux 无头浏览器中实际加载；iPhone 上将优先使用 SF Pro。
- 仍未在真实 iPhone Safari 上验收；真机需确认动态模糊、安全区、壁纸与字体渲染。

确认效果后，再把完整功能（记录增改删、日历、统计、设置、备份、离线 PWA）按 Framework7 组件规范迁移到应用中。
