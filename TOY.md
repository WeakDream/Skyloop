# Bilibili Toy 准入规则 · Skyloop

> 更新日期：2026-12-24
> 依据：Bilibili Toy 平台《开发手册与最佳实践》
> 适配对象：本仓库的 Toy 上传包（`Skyloop-Toy.zip`，由 `Skyloop/desktop/toy_pack.py` 生成）

## 1. 上传包怎么来

```bash
python Skyloop/desktop/toy_pack.py          # 单文件版(默认,推荐):包根一个 index.html
python Skyloop/desktop/toy_pack.py --multi  # 多文件版:index.html + 4 个 js + LICENSE.txt
```

- 产物是标准 .zip（zipfile 原生生成，非改后缀），包根直接含 `index.html`。
- 单文件版即现有的全内联 `index.html`（含 three.js MIT 协议头），three.js r160 全部内联，无散装资源。
- 多文件版的 `package/LICENSE` 无后缀、不在 Toy 白名单，打包时自动改名 `LICENSE.txt`；`desktop/` 里的打包脚本（`.py/.c/.cs`）**不会**进包。
- 打包脚本跑完会自动做第 3 节的自检并打印结果，不合规时以非零码退出。

## 2. 本项目对照 Toy 硬性规则的核查结论（2026-12-24 全量审计）

| Toy 规则 | 本项目现状 | 结论 |
|---|---|---|
| 包根含 index.html，只打包构建产物 | 单文件版包根仅 1 个文件；多文件版 6 个文件，无 node_modules/src/.git/.map | ✅ |
| 标准 .zip 格式 | zipfile 生成标准 zip | ✅ |
| 静态资源相对路径（base './'） | `three.min.js/world.js/music.js/game.js` 引用均为相对路径，无 `/assets/` 根路径 | ✅ |
| SPA hash 路由 | 本游戏是单页无路由，只有游戏内状态切换，不涉及 | ✅（不适用） |
| 文件数上限（建议数百 / ≤2000 / 硬限 10000） | 单文件版 1 个，多文件版 6 个 | ✅ |
| 后缀白名单 | 全部为 .html/.js/.txt（LICENSE 已改名） | ✅ |
| 外部请求 host 均需获批域名 | 全代码 0 个外部请求：无 fetch/XHR/WebSocket/RTCPeerConnection 实际调用（three.js 内置 Loader 类里存在 fetch/XHR 代码，但本项目资源全部程序化生成，从未调用），无 iceServers | ✅ |
| CSP 外部资源 | 零外部图片/音视频/字体/CDN 依赖，全内联或程序化生成 | ✅ |
| 禁止站外跳转，站内走 toy.navigate | 无 `window.open`、无 `target="_blank"`、无外站表单；无站内跳转需求，未接 toy.navigate | ✅ |
| 云存档/排行榜走 Toy SDK | 本项目未做云存档与排行榜，进度存 localStorage，不触发该规则 | ✅（不适用） |
| SDK 调用前 isSupport 检测 | 当前未调用任何 Toy SDK 能力 | ✅（不适用） |
| 安全区 | 全版本 viewport meta 正确，HUD 用 `env(safe-area-inset-*)` 留白 | ✅ |
| 多端输入 | 键鼠（键盘操控）+ 触屏（pointer 事件）均支持 | ✅ |
| AudioContext 手势解锁 | `sound()` 由「开始」按钮 onclick 触发（用户手势内创建 AudioContext），适配 WebView 自动播放政策 | ✅ |

## 3. 发布前自检清单（对照平台清单逐条落地）

- [x] 包根目录含 index.html，无 node_modules/、src/、.git/、.DS_Store、.map —— `toy_pack.py` 自动检查入口与后缀
- [x] 资源路径全相对，无 `/assets/` 根路径 —— `toy_pack.py` 正则扫描所有 html/css/js
- [x] 文件数 1（单文件版）远低于上限 —— `toy_pack.py` 自动计数
- [x] 后缀全在白名单 —— `toy_pack.py` 逐文件校验，LICENSE 已改 .txt
- [x] 外部 host 审计：代码与产物中出现的字符串域名仅 3 个且均非实际请求：`www.w3.org`（SVG 命名空间字符串）、`threejs.org`/`discourse.threejs.org`（three.js r155 弃用 console.warn 文案），脚本会打印域名清单供人工确认
- [x] 无站外跳转 —— `toy_pack.py` 扫描 window.open / target="_blank"
- [x] CSP：零外部资源，无需申请「外部服务访问」
- [x] 桌面宽窄屏 + 移动端视口已适配：响应式布局 + safe-area 留白 + 触屏 pointer 事件 + `user-scalable=no` 防双击缩放

## 4. Toy SDK 接入：云存档与排行榜（2026-12-24 已实现，随 test 分支迭代）

实现位于 `Skyloop/toy.js`（适配层，随 html.py 一并内联进单文件版），规则落地情况：

- **能力检测**：所有调用前先 `window.toy` 存在性 + `isSupport(ability)` 判断；非 Toy 环境（GitHub Pages / 本地）`toySync.env === 'off'`，行为与旧版完全一致（纯 localStorage）。
- **调用集中**：SDK 签名适配集中在 toy.js 的 `sdkCall` 一处，实测签名不符时只改该文件。
- **节流防抖**：改昵称/局末上报走 1.5s 防抖队列合并，绝不在每帧或高频点击中调用。
- **307044 退避**：失败按 1s → 2s → 4s 指数退避，超限后降为 30s 慢重试；其他错误有限重试后停止，等待下次玩家操作触发。
- **读改写同步**：写云端前先 `getCloudStorage` 拉取并按时间戳取最新昵称、成绩并集去重合并（保留前 10），避免覆盖其他设备的成绩。
- **排行榜**：局末 `submitScore(总分)` 上报；本机榜单 UI 复用现有 board 弹窗，云端合并结果经回调刷新。
- **CSP/域名**：全部走 Toy SDK，无任何自建外站请求，无需申请「外部服务访问」。

> 注意：SDK 真实签名（`setCloudStorage`/`getCloudStorage`/`submitScore` 的参数与返回值）以 Toy 开发者文档为准，当前按 Promise 风格对接；上架实测时如有出入只需调整 toy.js 顶部适配点。

### 站内跳转（如后续需要）

- 统一调用 `toy.navigate`，继续禁止 `window.open` / `<a target="_blank">`（打包自检会扫）。

## 5. 维护约定

- 改游戏代码后，重跑 `python Skyloop/desktop/toy_pack.py` 重新生成 `Skyloop-Toy.zip`（脚本会自动重新自检，规则变更时同步更新本文件）。
- 引入新外部域名/CDN 前，先确认平台「外部服务访问」与 CSP 白名单，再改代码；打不了包就过不了自检。
- `Skyloop.zip`（旧包，含 desktop 脚本与无后缀 LICENSE）**不要**上传 Toy，已由 `Skyloop-Toy.zip` 取代。
