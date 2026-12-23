# 跃环疾驰 · Skyloop

一款环形跑道上的 3D 跑酷游戏:在风车岛、枫糖湾、薄荷礁三个世界中绕圈疾驰,连跳踩踏史莱姆,积攒能量释放「爆种」冲刺,挑战环形魔王战!

基于 [three.js](https://github.com/mrdoob/three.js)(r160,MIT 协议)与 Web Audio API 构建,零依赖、纯静态,克隆即玩。

## 🎮 在线游玩

**无需下载,点开即玩 → <https://weakdream.github.io/Skyloop/>**

## 特性

- 🌀 环形跑道 3D 跑酷,三个风格各异的世界(风车岛 / 枫糖湾 / 薄荷礁)
- 🐰 精准放怪、连跳加速、慢动作接跳等操作技巧
- ⚡ 能量积攒触发「爆种」狂飙状态
- 👹 环形 Boss 战:看准落点踩击魔王
- 🎵 Web Audio 合成音效,无外部音频资源
- 📦 单文件 `Skyloop.html`,双击即玩

## 玩法

建议手机横屏试玩。点击金色落点放怪，手动连踩 5 次后，点击中央家园爆气，再连续点击家园追击魔王。被魔王追上即失败。

| 操作 | 手机 | 电脑 |
|---|---|---|
| 放怪 | 点跑道 | 鼠标左键 |
| 爆气与连续支援 | 连点中央家园 | 连按空格或点击家园 |
| 切换镜头 | 点底部 D 分段、E 弹性、A 全景 | D、E、A |
| 暂停 | 右上角暂停 | P 或 Esc |

## 快速开始

**方式一:在线游玩(最简单)**

直接访问 **<https://weakdream.github.io/Skyloop/>**(GitHub Pages,手机浏览器同样支持触屏操作)。

**方式二:本地游玩**

下载仓库中的 [`Skyloop.html`](./Skyloop.html),双击用浏览器打开即可。

**方式三:本地服务**

```bash
git clone https://github.com/WeakDream/Skyloop.git
cd Skyloop
# 任意静态服务器,例如:
python -m http.server 8000
# 浏览器访问 http://localhost:8000/Skyloop/
```

**方式四:桌面版**

在 [Releases](../../releases) 页面下载对应平台的打包版本:

| 文件 | 平台 |
|------|------|
| `Skyloop-Windows-x64.zip` | Windows 10/11 x64(基于 WebView2) |
| `Skyloop-macOS-Universal.zip` | macOS Universal(Apple Silicon + Intel) |
| `Skyloop-h5.zip` | 纯 H5 网页版压缩包 |

## 发布网页

在仓库根目录运行 `python Skyloop/desktop/html.py`，同步生成离线版和 Pages 入口。将源码及两个 HTML 一起提交到 main 后，GitHub Pages 自动发布。

## 项目结构

```
Skyloop/
├── index.html      # 页面结构与 HUD 界面
├── game.js         # 游戏主循环、角色控制、战斗逻辑
├── world.js        # 三个世界的场景生成
├── desktop/        # 桌面打包脚本(Windows WebView2 / macOS)
└── package/
    ├── build/      # three.min.js(r160)
    └── LICENSE     # three.js MIT 协议
Skyloop.html        # 全部内联的单文件版,双击即玩
```

## 截图

见 [`游戏截图/`](./游戏截图/) 目录(岛屿全景、跳跃、爆种、慢动作接跳、魔王踩击等)。

## 协议

游戏代码 MIT 协议。three.js 遵循其原 [MIT 协议](./Skyloop/package/LICENSE)。
