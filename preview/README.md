# 便记 · Framework7 v9 首页视觉预览

仅用于确认「iOS 26 风格」视觉方向。它是单页静态预览，不是完整应用，也没有接入真实记录/存储；点击按钮只会用 Framework7 Toast 说明这一点。

## 使用

- 线上预览：<https://adfnekc.github.io/bianji-pwa/preview/>
- 本地查看：在本目录运行 `python3 -m http.server 5180 --bind 127.0.0.1`，访问 `http://127.0.0.1:5180/`。
- 浅色/深色外观跟随设备的系统设置。

## 依赖

- Framework7 v9.4.0（MIT），vendored 在 `vendor/framework7/`，未使用 CDN。
  - <https://framework7.io/>
- Framework7 Icons（MIT），vendored 在 `vendor/framework7/icons/`。

## 这个预览用了什么

- 大标题透明导航栏 + 玻璃圆形 `+` 按钮
- 系统分组灰背景、白色圆角卡片、inset 分组列表
- Framework7 Icons 的首页/日历/统计/设置图标
- iOS 26 玻璃胶囊标签栏（`.toolbar-pane`）
- F7 Toast（点击交互时出现）
- 列表行是标准 `media-list` 结构（开发者注意：F7 中带多行内容的媒体列表需要 `media-list` 类）

确认效果后，再把完整功能（记录增改删、日历、统计、设置、备份、离线 PWA）按 Framework7 的组件规范迁移到应用中。
