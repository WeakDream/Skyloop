# Skyloop × Bilibili Toy 平台对接指南

> 更新日期：2026-12-24
> 参考：官方《Toy JS SDK 能力清单》（`toy-js-sdk-abilities.md`，2026-12-23 版）、TOY.md 准入规范
> 本文回答"游戏代码如何与 Toy 平台对接"；打包与准入规则见 [TOY.md](./TOY.md)。

## 1. 对接架构总览

```
index.html (单文件版,html.py 内联全部 JS)
 ├── <head> 注入官方 SDK:<script src="//s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js">
 │      └─ 平台域资源,CSP 放行;加载后全局出现 window.toy
 ├── toy.js        适配层:排行榜上报 + App 内安全区(所有 SDK 调用集中在此)
 └── game.js       接入点:toySync.init() / recordRun() / boardNote 文案 / 显示榜单入口
```

环境判定（toy.js 自动完成）：

| 环境 | window.toy | 行为 |
|---|---|---|
| B站 App / Toy 宿主页 | 存在（SDK 注入） | `env='toy'`：submitScore 上报 + SDK safeArea 适配；保留游戏内入口，展示 B站总榜与本人排名 |
| Toy Web 端（浏览器） | 存在 | 同上；容器能力抛 unsupported，被 isSupport 探测挡住，safeArea 走 Toy 预览 CSS 或 SDK 真值兜底 |
| GitHub Pages / 本地 | 不存在 | `env='off'`：本机 localStorage 排行榜，不向平台提交或读取榜单 |

## 2. 排行榜对接（纯平台方案）

分工：**平台提供真实榜单数据，游戏负责显示入口**。总榜 board=1、period=all，局末上报积分，用户主动查看时读取，支持手动刷新。

### 上报实现（toy.js）

```js
// 官方签名:submitScore({board?, score, scoreNote?}) → Promise<{score}>
// board 1~5 含义自定,单榜位传 1;score 为绝对分,服务端只保留该用户历史最高分
const submit = n => window.toy.submitScore({ board: 1, score: n })

// isSupport 返回 Promise<boolean>，等待 true 后才标记 platformBoard。
// 局末进入最高分队列:800ms 防抖、单请求并发；成功后只再上报更高的待提交分数。
// 结算弹窗显示同步状态；游戏内榜单使用平台 SDK 读取并展示。
```

### 调用节奏（官方最佳实践，违反会被限流 307044）

- **按事件提交**：只在局末（结算）提交一次；submitScore 幂等且只增不减，重复提交同分不覆盖但照样消耗额度
- **不轮询榜单**：榜单列表/我的排名有 3~5 秒服务端缓存，拉一次本地复用；确需刷新交给用户手动触发
- **307044 退避**：捕获 `error.code === 307044` 后按 1s→2s→4s 指数退避，退避耗尽暂缓，保留最高待提交分数并等待下次真实结算触发；不写死阈值、不立即原样重试
- 分数取值范围 ±1677 万整数，允许 0/负；无需 `scoreNote`（不展示达成说明）

### 榜单显示（2026-12-24 官方 SDK 文档核对）

B站提供数据接口，并不替游戏生成榜单。游戏底部、结算及暂停菜单的排行榜按钮保留：
- 总榜：getRankList({board:1, period:'all', limit:10})，返回 RankItem 数组（rank、nickname、score 等），游客也可读。
- 我的排名：getMyRank({board:1, period:'all'})，按 ranked 布尔值判断是否上榜；0 分也可上榜。此查询需登录，失败不影响游客读取公开榜单。
- 两项独立检测 isSupport，按需顺序读取，页面内缓存，并提供手动刷新。3.5 秒内复用最近结果是依据服务端缓存窗口减少重复请求，并非平台限流阈值。
- 所有昵称使用 textContent 渲染，不读取额外用户资料，不将平台成绩与本机记录混同。Toy 预览不支持时明确提示正式页面再验证；GitHub/本地普通网页仍展示本机榜。

官方协议：https://www.bilibili.com/toy/publish/sdk#api-getranklist 及 https://www.bilibili.com/toy/publish/sdk#api-getmyrank

### 平台侧配置

无需申请权限点，`submitScore` 所有 Toy 直接可用；首次提交前平台自动完成用户数据确认弹窗。

## 3. App 内安全区适配

官方规范：**App 沉浸态下不要用 `env(safe-area-inset-*)` 自估**，直接读 SDK 的 `safeArea`（CSS px，已含右上角胶囊按钮，除 top 外无需单独留白）。

### 实现链路（toy.js + index.html CSS）

```js
// toy.js:读一次 + 持续监听(旋转/尺寸变化自动跟进)
s.getContainerState().then(apply)      // 首屏读一次
s.onContainerChange(apply)             // 状态变化推送(先收到一次完整状态)

function apply(state){
  document.documentElement.style.setProperty('--safe-t', state.safeArea.top+'px')
  document.documentElement.style.setProperty('--safe-b', state.safeArea.bottom+'px')
}
```

```css
/* index.html:HUD 使用真实安全区，并给 Toy 包额外的 6px 间隔 */
header{top:max(2%,calc(var(--safe-t,0px) + var(--hud-safe-gap,0px)),env(safe-area-inset-top,0px))}
footer{bottom:max(12px,calc(var(--safe-b,0px) + var(--hud-safe-gap,0px)),env(safe-area-inset-bottom,0px))}
```

要点：

- `getContainerState`/`onContainerChange` **仅 B站 App 内支持**，Web 端抛 unsupported——用 `isSupport('getContainerState')` 探测后再调用
- 非平台环境变量为 0，`env()` 值照常生效，行为与旧版完全一致
- 对于 Toy 发布后台的手机预览、未就绪或不支持容器能力的客户端，打包器给入口加 `data-toy-package`：竖屏暂预留上边 94px、下边 64px，矮横屏各 48px，另加 6px HUD 间隔；数字是预览体验的兜底，不代替 App SDK 真实值。
- 后台近方形竖屏（375×429 等，宽高比 ≥ 3:4 且高度 ≤ 600 CSS px）按半屏预览撤销默认上下留白；App SDK 真值仍覆盖默认规则。
- 同一半屏条件小幅增大 HUD 字号和触控面（总分 18px、操作按钮 38px），保留紧凑卡片内边距，Boss 卡片随顶排实际高度排列；全屏原尺寸及上下定位保持不变。
- 真实 App 容器值有效时覆盖对应 CSS 变量（包括 0），也读取左右安全区；普通 GitHub 网页没有包标记，保留原布局。
- Toy 打包始终从模块化源码重新内联，避免上传陈旧根入口；多文件包也必须带 toy.js。

## 4. SDK 能力使用边界（本项目）

| 能力 | 用/不用 | 理由 |
|---|---|---|
| submitScore | ✅ | 排行榜上报（§2） |
| getContainerState / onContainerChange | ✅ | App 内安全区（§3） |
| isSupport | ✅ | 所有调用前能力探测 |
| ~~setCloudStorage~~ | ❌ 不接入 | 排行榜走平台榜后无跨设备需求；历史实现见 test 分支 `6b1e13e` |
| ~~checkInputSafety~~ | ❌ 无需 | 包内已无自由文本输入（昵称输入框已删，本机榜固定"小兔"）；提交审核时开访问者水印 |
| getRankList / getMyRank | ✅ | 平台总榜前 10、本人排名（独立能力检测，不轮询） |
| navigate / share / getQrCode | ❌ 未用 | 无站内跳转与分享需求 |

## 5. 环境降级验证清单

改动 toy.js 后跑这四条（Mock 测试脚本模式，改 mock 对象即可）：

- [ ] 无 `window.toy`：`env='off'`，recordRun/queueSave 均为空操作，note 返回本机文案
- [ ] Toy 环境正常路径：`submitScore` 收到 `{board:1, score:<本局总分>}`
- [ ] 307044：reject 一次后退避 1s 重试成功；初次失败后 3 次退避仍失败则等待下次真实结算
- [ ] Web 端 Toy：`isSupport('getContainerState')` 为 false → 不碰容器能力，safeArea 走 CSS env()

## 6. 发布流程速查

```bash
# 1. 构建单文件 + 打包 + 自检
python Skyloop/desktop/html.py           # 内联 toy.js(清单已含)
python Skyloop/desktop/toy_pack.py       # 生成 Skyloop-Toy.zip + 准入自检

# 2. 官方静态预检(skill 自带 doctor)
python ~/.claude/skills/toy/scripts/toy_doctor.py Skyloop-Toy.zip

# 3. toy-cli 发布(两段式:先预览后审核,--yes 是确认闸门)
toy login                                # OAuth 登录(浏览器)
toy create Skyloop-Toy.zip --json        # 不带 --yes:只出 preview_url
toy update <id> Skyloop-Toy.zip --json --yes   # 用户确认预览后才加 --yes
```

## 7. 踩坑记录（防复发）

- **submitScore 是对象参数** `{board, score}`，不是裸数字——最初按直觉实现，对文档核对后才发现
- **html.py 内联清单**加新 js 文件必须同步（漏了会残留外链 script 占位，Toy 环境下 404）
- **main 与 test 分支各自独立**：发布正式版必须用户明确下令并确认版本，禁止"cp test 最新构建"自动提升（2026-12-24 第二章内容事故）
- **入口 index.html 解压后 ≤1MB**（doctor 会查）：当前 193KB 安全，后续加资源注意
