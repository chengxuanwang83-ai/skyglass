# SkyGlass · Antigravity Windows 桌面主题（旧版文件补丁）

> **推荐替代方案：** 如果你希望不改动任何客户端文件、保留官方数字签名且跨 Windows / macOS / Linux 使用，请优先使用无改包方案 [`adapters/antigravity-cdp/`](../antigravity-cdp/README.md)。
>
> **风险提示：** 本目录方案会修改本地 `resources/app.asar`，从而改变官方文件与签名完整性。虽然 SkyGlass 仅作本地界面与背景渲染，不接触登录令牌或模型请求，仍建议充分知晓非官方客户端修改带来的服务条款风险，并随时可用 `uninstall.bat` 恢复原版。

从完整 SkyGlass 仓库双击本目录的 install.bat，完成后打开 Antigravity。需要 Windows、Python 3.9 或更新版本。自定义安装位置可把 Antigravity.exe 拖到批处理文件上。安装和卸载会关闭对应客户端，请先保存正在编辑的内容。

在仓库根目录运行 npm start 启动天气服务。访问 http://127.0.0.1:47890/api/state 可核对当前城市。主题每分钟同步一次。服务不可达时用上次地点计算天文数据，并标注上次天气。首次离线运行使用北京默认地点。右上角开关恢复原版界面，左下天气卡可折叠。偏好和最近实况保存在窗口本地存储中。

## 还原与更新

双击 uninstall.bat 会用同版本备份还原归档并逐字节校验。备份是首次安装前的完整文件。若安装前已有其他主题，恢复后也是当时的状态。请保留 resources 中的 app.asar.skyglass-bak 和 app.asar.skyglass.json。

官方升级后重新运行安装。新版本首次安装时，旧备份按 SHA-256 留存。同版本未知变更、备份冲突或不兼容的完整性设置会导致安装器停止。Windows 2.36.0–2.38.0 已验证真实归档安装与还原、本机天气同步、离线缓存及开关；未来版本可能调整界面结构。

## 命令行

在本目录运行以下命令。安装器可将自定义安装位置作为最后一个参数传入。

    python patch.py status
    python patch.py dry-run
    python patch.py install
    python patch.py uninstall
    python -B -m unittest discover -s tests

dry-run 在内存中构建与校验。自动化归档测试使用人工生成的小型 ASAR。分发内容仅包含适配器源码。

## 从本地控制面板应用

打开 http://127.0.0.1:47890/，选择城市和 Antigravity 外观，点击“应用到 Antigravity”。日常应用无需重启。“客户端已应用”表示收到本次配置的回执；客户端关闭时保存配置，下次启动时读取。模拟月份、天气与时间用于面板预览，桌面端使用城市实况。

首次安装或更新后，面板提供安装入口并提示关闭和重新打开客户端。自定义安装位置仍可使用批处理。
