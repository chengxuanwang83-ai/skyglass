# SkyGlass 天景引擎

[![CI](https://github.com/chengxuanwang83-ai/skyglass/actions/workflows/ci.yml/badge.svg)](https://github.com/chengxuanwang83-ai/skyglass/actions/workflows/ci.yml)

**SkyGlass** 是一个零外部依赖的本地实时天景、天文气象与自适应磨砂玻璃 UI 引擎，面向 AI 桌面工作区打造。

**[在线体验 Live Demo →](https://chengxuanwang83-ai.github.io/skyglass/)** · [English](README.md) | 简体中文

## 效果预览

| 日落晚霞 | 晴朗夜空与真实星图 |
| :---: | :---: |
| ![日落晚霞](docs/previews/sunset-afterglow.png) | ![晴朗夜晚](docs/previews/clear-night.png) |
| **夜间降雨** | **白天雷暴自动深色对比度** |
| ![晚上下雨](docs/previews/night-rain.png) | ![白天雷暴](docs/previews/day-storm.png) |
| **大彗星与 4,080 颗深空星图** | **动态落雪堆积与极寒窗霜玻璃** |
| ![大彗星与深空星图](docs/previews/comet-deep-sky.png) | ![动态落雪与窗霜玻璃](docs/previews/winter-frost-snow.png) |

## 核心功能

- **免 Key 实时气象与多源逆地理定位**：通过 Open-Meteo 实时获取气温、云量云型、风速、能见度与空气质量；自动定位采用 `photon.komoot.io`、`api-bdc.net` 与 `api.bigdatacloud.net` 三源并发竞速，并带有本地缓存与常见城市近邻兜底。
- **真实球面天文与深空星图**：按城市经纬度实时计算太阳仰角、日出日落时间、29.53 天连续月相与球面月位，内置 4,080 颗 BSC5 真实恒星（142 颗命名亮星与 3,938 颗 Base64 紧凑编码暗星，极限 5.8 等，亮星支持中英日三语标注），支持低频星光闪烁、月光/云量/PM2.5 消光与 自动 / 城市 / 郊区 / 暗夜 光污染档位动态调暗星等，并在控制面板与 Antigravity 桌面端均支持右键拖动旋转朝向与调节 `5°–85°` 俯仰角。
- **实时空间天气、空间站与彗星天象**：
  - **极光**：接入 NOAA SWPC 实时地磁 Kp 指数与 OVATION 极光卵格点数据，呈现多层丝绸状极光帷幕。
  - **空间站与彗星**：接入 CelesTrak 国际空间站 ISS、天宫 CSS 与哈勃轨道根数并预报 24 小时下次过境，同步 MPC 彗星双尾追踪并提供空间站与大彗星模拟预设。
  - **日月食、流星与交互时光机**：内置 2026–2030 年 NASA 日食与月食目录，支持辐射点流星群、GMN 流量与 NASA 火流星、控制面板与 Antigravity 桌面端鼠标悬停认星牌，以及点击天象文字一键跳转时光机预览。
- **活体气象玻璃与节能模式**：实时采样天光亮度切换高对比深浅玻璃（含 Antigravity 夜间选区悬浮条清晰度修复），支持随温度连续变化的窗霜、潮湿边缘水汽与悬停/打字擦雾效果、落雪堆积与交互抖落、雨滴边框飞溅、玻璃通透度/模糊滑块及节能降帧模式。
- **中英日三语切换**：控制面板支持 中文 / English / 日本語 一键切换并持久化保存。

## 快速开始

需安装 **Node.js 18 或更高版本**，零第三方 npm 依赖：

```bash
git clone https://github.com/chengxuanwang83-ai/skyglass.git
cd skyglass
npm start
```

启动后在浏览器访问 `http://127.0.0.1:47890` 即可打开实时控制面板与交互预览。

## 客户端适配一览

| 适配目标 | 目录 | 支持平台 | 接入方式 | 说明 |
| --- | --- | --- | --- | --- |
| 浏览器预览与控制面板 | `public/` | Windows / macOS / Linux | 本地 HTTP（`127.0.0.1:47890`） | 完全无侵入，不修改任何客户端 |
| Cherry Studio | [`adapters/cherry-studio/`](adapters/cherry-studio/README.md) | Windows / macOS / Linux | 一行自定义 CSS `@import` | 无侵入式接入，实时提供动态 SVG 天空背景与悬浮状态卡 |
| Antigravity 桌面端（CDP 无改包版） | [`adapters/antigravity-cdp/`](adapters/antigravity-cdp/README.md) | Windows / macOS / Linux | 本机 Chrome DevTools Protocol（`127.0.0.1:47922`） | **推荐方案**：完全不改 `app.asar` 与客户端文件、保留官方签名、跨平台可用、更新不失效、支持免重启热更新 |
| Antigravity 桌面端（旧版文件补丁） | [`adapters/antigravity-patch/`](adapters/antigravity-patch/README.md) | 仅限 Windows | 可选本地 `resources/app.asar` 补丁 | 保留兼容的旧方案；含 SHA-256 完整备份与一键还原（`uninstall.bat`），官方更新后需重打补丁 |
| Antigravity 自动启停桥接 | [`adapters/antigravity-autostart/`](adapters/antigravity-autostart/README.md) | Windows（WMI）/ 跨平台 | 可选 MCP 插件 | 随 Antigravity 启动自动拉起本地引擎，退出后延时 120 秒关闭以免重打补丁中断 |

## 架构概览

- `src/core/astronomy.js` — 前后端共享的纯 JS 太阳、月球、4,080 颗 BSC5 星图、行星、食象与流星计算核心
- `src/core/weather.js` — Open-Meteo 实时天气与多语言城市搜索解析
- `src/core/aurora.js`、`src/core/meteors.js`、`src/core/satellites.js` 与 `src/core/comets.js` — NOAA 实时极光、GMN 流星监测网、NASA 火流星、CelesTrak 空间站与 MPC 彗星数据源
- `src/core/config.js` — 本地配置持久化与多源并发逆地理编码兜底
- `src/core/backdrop-svg.js` — 为纯 CSS 适配客户端生成动态 SVG 天空背景与状态卡片
- `src/core/cdp-client.js` 与 `src/core/antigravity-cdp.js` — 零依赖本机 WebSocket CDP 客户端、跨平台启动器与无改包热注入管理器
- `src/server.js` — 仅监听 `127.0.0.1:47890` 的本地 HTTP 服务与生命周期管理
- `public/` — Canvas 2D 天景渲染器（`sky-engine.js`）、磨砂玻璃样式变量（`glass.css`）、三语字典（`i18n.js`）与控制面板（`index.html`）

## 隐私与安全边界

- 服务端严格绑定于 `127.0.0.1:47890` 本机回环地址，不对外网暴露端口。
- 无任何统计埋点、无遥测上报、无第三方 npm 依赖。
- 仅请求公开的气象天文与地理接口（Open-Meteo、NOAA SWPC、GMN、NASA JPL CNEOS、CelesTrak、vanbuitenen / MPC、Photon / BigDataCloud），不会读取或传输任何应用凭据或对话内容。

## 免责声明

本项目以 [MIT License](LICENSE) 开源，为独立非官方定制工具。核心引擎、网页预览、Cherry Studio CSS 样式与 `adapters/antigravity-cdp/`（本机 CDP 运行时外观注入）均不修改任何第三方客户端安装包或磁盘文件。

**关于旧版 `app.asar` 补丁（`adapters/antigravity-patch/`）的风险提示：** 修改本地 `resources/app.asar` 会变更官方程序文件并破坏客户端完整性校验与签名。虽然 SkyGlass 仅在本地渲染界面与玻璃外观、从不接触账号令牌或中转 API 请求，但第三方桌面软件的服务条款可能限制对客户端文件的修改。为降低条款与更新维护风险，推荐优先使用无改包的 `adapters/antigravity-cdp/` 方案，并随时可通过 `adapters/antigravity-patch/uninstall.bat` 无损恢复原版客户端。是否启用本地文件补丁由使用者自行判断并承担相应风险。本仓库不包含或分发任何专有软件二进制文件，与 Google、OpenAI、Anthropic 及 Cherry Studio 均无官方关联。
