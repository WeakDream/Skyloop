[![跃环疾驰 · Skyloop，点击开始游戏](./游戏截图/cover.png)](https://weakdream.github.io/Skyloop/)

# 跃环疾驰 · Skyloop

一款环形跑道上的 3D 跑酷游戏:在风车岛、枫糖湾、薄荷礁三个世界中绕圈疾驰,跳跃躲避史莱姆,积攒能量释放「爆种」冲刺,挑战环形魔王战!

基于 [three.js](https://github.com/mrdoob/three.js)(r160,MIT 协议)与 Web Audio API 构建,零依赖、纯静态,克隆即玩。

## 🎮 在线游玩

**无需下载,点开即玩 → <https://weakdream.github.io/Skyloop/>**

## 特性

- 🌀 环形跑道 3D 跑酷,三个风格各异的世界(风车岛 / 枫糖湾 / 薄荷礁)
- 🐰 精准跳跃、二段跳、慢动作接跳等操作技巧
- ⚡ 能量积攒触发「爆种」狂飙状态
- 👹 环形 Boss 战:看准落点踩击魔王
- 🎵 Web Audio 合成音效,无外部音频资源
- 📦 单文件 `Skyloop.html`,双击即玩

## 玩法

| 操作 | 键盘 | 说明 |
|------|------|------|
| 跳跃 | `空格` / `↑` / `W` | 精准落在史莱姆头上可踩击得分 |
| 冲刺爆种 | 能量满后自动/按键触发 | 短时间无敌加速 |
| 暂停 | `P` / `Esc` | 暂停游戏 |
| 静音 | `M` | 开关音效 |

*手机浏览器打开同样支持触屏操作。*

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

## Bilibili Toy 版

上传 [Bilibili Toy 平台](https://toy.bilibili.co)请使用 `Skyloop-Toy.zip`(准入合规包,包根即 index.html):

```bash
python Skyloop/desktop/toy_pack.py          # 生成 Skyloop-Toy.zip 并自动做准入自检
```

规则核对与发布前自检清单见 [TOY.md](./TOY.md)，平台对接方式（SDK 接入/排行榜/安全区）见 [TOY-INTEGRATION.md](./TOY-INTEGRATION.md)。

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

## 游戏截图

| 风车岛全景 | 慢动作接跳 |
| :---: | :---: |
| ![风车岛](./游戏截图/island.jpg) | ![慢动作接跳](./游戏截图/慢动作接跳.jpg) |
| **爆种冲刺** | **魔王踩击** |
| ![爆种](./游戏截图/爆种.jpg) | ![魔王踩击](./游戏截图/魔王踩击.jpg) |

[查看全部截图](./游戏截图/)

## 协议

游戏代码 MIT 协议。three.js 遵循其原 [MIT 协议](./Skyloop/package/LICENSE)。
