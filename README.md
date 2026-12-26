# 墨里流沙

在画布上堆一座沙丘，画一条河，再把种子撒在岸边。按下「继续」，看水流沿着地势汇聚，草木慢慢长出来。

这是基于 [Sandspiel](https://github.com/MaxBittker/sandspiel) 二次开发的中文水墨沙盒。沙粒、水纹、岩石和火焰都随模拟实时变化。点「对比像素」，可以在同一幅画面上切换两种画风。

![墨里流沙桌面版，左侧是松树、沙丘和湖泊，右侧是常驻工具栏](docs/ink-desktop.png)

[查看手机竖屏效果](docs/ink-mobile.png) · [查看开发计划](#开发计划) · [构建离线版](#本地运行)

## 目前可以做什么

- **画出地形**　从 18 种材料中选择细沙、清水、岩石等，用五档笔触绘制，另有风和橡皮两种工具。
- **观察变化**　随时暂停、落笔、撤销或继续。打开「元素图鉴」可以查看每种材料的用途。
- **放大细节**　用常驻文字工具栏在 100% 到 300% 之间缩放。点「移动」拖动画面，点「绘制」继续落笔，点百分比恢复全景。
- **离线创作**　单个 HTML 文件可在支持 WebGL 和 WebAssembly 的浏览器中运行。保存会导出整幅 PNG 图片。

## 开发计划

当前模拟范围为 300 × 300 格。缩放只改变显示比例，导出的 PNG 也只保留画面。第一阶段优先扩大实际可绘制的范围，并支持下次打开时继续模拟。

### 第一阶段 · 大地图与本地存档

- [ ] 增加 600 × 450 格地图，让可模拟的面积达到现在的 3 倍，保留原有小地图。
- [ ] 支持双指缩放和平移，避免移动视野时误画。
- [ ] 自动保存材料分布与模拟状态，支持多个本地存档和恢复。
- [ ] 在手机上测试大地图的帧率、内存占用和离线加载速度。

### 第二阶段 · 天气与自然

- [ ] 让水蒸发、凝结成云、降雨并流回河道，形成水循环。
- [ ] 加入降雪、雷电、刮风、昼夜与四季变化。
- [ ] 让洪水、干旱和火山喷发改变地形与水量。

### 第三阶段 · 生命与生态

- [ ] 扩展植物的发芽、生长、开花和枯萎过程，让水分和季节影响生长。
- [ ] 增加松树、竹子、桃花和荷花，分别适应不同环境。
- [ ] 让游鱼、飞鸟、蝴蝶和萤火虫在合适的环境中活动。

### 第四阶段 · 水墨质感

- [ ] 模拟墨汁入水后的扩散、浓淡变化和多种颜料的混合。
- [ ] 为岩石增加皴纹，让树枝的笔锋随生长方向变化。
- [ ] 细化水流与烟雾的边缘，让它们在运动中自然晕开。

### 第五阶段 · 创造与探索

- [ ] 将材料逐步扩展至 40～60 种，增加亭台、楼阁、小桥和水车。
- [ ] 设计引水、灭火和造林关卡，保留自由创作模式。
- [ ] 记录创作过程，支持回放和高清视频导出。

## 本地运行

准备好 Node.js、pnpm、Rust 和 wasm-pack，在仓库根目录运行以下命令。

```sh
rustup target add wasm32-unknown-unknown
pnpm install --frozen-lockfile
pnpm run build
node build-offline.cjs
```

用浏览器打开生成的 `dist/ink.html` 即可离线游玩。也可以只把这个文件复制到手机，用支持运行本地 HTML 的浏览器打开。离线版提供「画例」，无需登录。画廊和发布功能需要联网版及相应的后端服务。

开发时可运行 `pnpm start`，打开终端显示的本地地址。

## 来源与许可

原项目由 Max Bittker 开发，沿用 [MIT 许可证](LICENSE)。流体模拟基于 Pavel Dobryakov 的 [WebGL Fluid Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation)。

<details>
<summary>Sandspiel 原版说明（英文）</summary>

## sandspiel

"Imagine the cool phenomenon when the wind blows the falling leaves. This game simulates the phenomenon with powder (dots)!" -DAN-BALL

![](Screenshot.png)

This is a [falling sand](https://en.wikipedia.org/wiki/Falling-sand_game) game built in rust (via wasm), webgl, and some JS glueing things together.

You can [play online](https://sandspiel.club) or read [a longer post on the project](https://maxbittker.com/making-sandspiel)

The goal was to produce an cellular automata environment that's interesting to play with and supports the sharing and forking of fun creations with other players.
Ultimately, I want the platform to support editing and uploading of your own elements via a programmable cellular automata API.

### 🛠️ Build:

```
# build the wasm once:
cd crate && wasm-pack build && cd ..;
npm install;
npm run start;

# then in a separate terminal:
cargo watch -s 'wasm-pack build'
```

a successor to my previous efforts in [javascript](https://github.com/MaxBittker/dust) and [lua](https://github.com/MaxBittker/sand-toy)

Fluid simulation code adopted from
https://github.com/PavelDoGreat/WebGL-Fluid-Simulation

</details>
