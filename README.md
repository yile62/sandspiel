# 墨里流沙

在画布上堆一座沙丘，画一条河，再把种子撒在岸边。按下「继续」，看水流沿着地势汇聚，草木慢慢长出来。

这是基于 [Sandspiel](https://github.com/MaxBittker/sandspiel) 二次开发的中文水墨沙盒。沙粒、水纹、岩石和火焰都随模拟实时变化。点「对比像素」，可以在同一幅画面上切换两种画风。

![墨里流沙桌面版，左侧是松树、沙丘和湖泊，右侧是常驻工具栏](docs/ink-desktop.png)

[查看手机竖屏效果](docs/ink-mobile.png) · [查看开发计划](#开发计划) · [构建离线版](#本地运行)

## 目前可以做什么

- **画出地形**　「元素」提供 18 种基础材料和风、橡皮两种工具。「扩展」再提供 22 种材料，合计 40 种。试试用泉眼蓄水，让泥土吸水变成黏土，再用火烧成青砖。
- **观察变化**　随时暂停、落笔、撤销或继续。打开「元素图鉴」可以查看每种材料的用途。
- **放大细节**　用常驻文字工具栏在 100% 到 300% 之间缩放。点「移动」拖动画面，点「绘制」继续落笔，点百分比恢复全景。
- **保存进度**　在「地图」中切换 300 × 300 和 600 × 450 两种画布。两张地图分别自动保存，另有三个手动存档位。用同一浏览器打开同一文件即可继续。
- **改变天气**　打开「天气」，选择「自然循环」观察水循环和四季变化，也可以手动选季节、时辰和天气。
- **调色入水**　点「墨彩」→「墨池画例」。八种颜料可以直接滴入水中，也能画成彩色水滴。用「洗色」可去掉笔下的颜色，留下清水。
- **搭建水乡**　点「建筑」→「水乡画例」，在岸边建亭台和楼阁，在池面架桥。水车会把池水提到右上方，水位过低或水面结冰时停转。
- **挑战三关**　点「闯关」，任选「引水入池」「山谷灭火」或「沿溪造林」。每关都有目标和进度，可以随时重试。退出后回到自由画布，还能继续撤销之前的笔画。
- **种植与放养**　在本地地图点「生态」→「春塘画例」，看春天的桃花和水里的游鱼。把天气调到夏季夜晚，等荷花绽开、萤火虫亮起。点「撤销」可逐步回到原画。
- **离线创作**　单个 HTML 文件可在支持 WebGL 和 WebAssembly 的浏览器中运行。保存会导出整幅 PNG 图片。

## 开发计划

前五阶段的功能已完成。手机端已用 Chrome 模拟横竖屏操作，大地图的真机性能仍待测试。

### 第一阶段 · 大地图与本地存档

- [x] 增加 600 × 450 格地图，可模拟面积为原有小地图的 3 倍，保留两种尺寸。
- [x] 支持双指缩放和平移，避免移动视野时误画。
- [x] 自动保存材料分布与模拟状态，支持多个本地存档和恢复。
- [ ] 在手机上测试大地图的帧率、内存占用和离线加载速度。

### 第二阶段 · 天气与自然

- [x] 让水蒸发、凝结成云、降雨并流回河道，形成水循环。
- [x] 加入降雪、雷电、刮风、昼夜与四季变化。
- [x] 让洪水、干旱和火山喷发改变地形与水量。

### 第三阶段 · 生命与生态

- [x] 扩展植物的发芽、生长、开花和枯萎过程，让水分和季节影响生长。
- [x] 增加松树、竹子、桃花和荷花，分别适应不同环境。
- [x] 让游鱼、飞鸟、蝴蝶和萤火虫在合适的环境中活动。

本地存档会保留天气、生物和生长进度。导出的 PNG 只保留画面。画廊沿用原来的材料格式，含扩展材料的作品请保存在本机。

### 第四阶段 · 水墨质感

- [x] 模拟墨汁入水后的扩散、浓淡变化和多种颜料的混合。
- [x] 为岩石增加皴纹，让树枝的笔锋随生长方向变化。
- [x] 细化水流与烟雾的边缘，让它们在运动中自然晕开。

### 第五阶段 · 创造与探索

- [x] 将材料扩展至 40 种，颜料、动植物和建筑单独计算。
- [x] 增加亭台、楼阁、小桥和水车。
- [x] 设计引水、灭火和造林关卡，保留自由创作模式。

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
