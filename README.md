# 墨里流沙

在画布上堆一座沙丘，画一条河，再把种子撒在岸边。按下「继续」，看水流沿着地势汇聚，草木慢慢长出来。

这是基于 [Sandspiel](https://github.com/MaxBittker/sandspiel) 二次开发的中文水墨沙盒。沙粒、水纹、岩石和火焰都随模拟实时变化。点「画风」，可以在同一幅作品上切换淡彩水墨、重彩水墨和原始像素。

![墨里流沙桌面版，左侧是松树、沙丘和湖泊，右侧是常驻工具栏](docs/ink-desktop.png)

[查看手机竖屏效果](docs/ink-mobile.png) · [查看开发计划](#开发计划) · [构建离线版](#本地运行)

## 目前可以做什么

- **画出地形**　「元素」提供 18 种基础材料和风、橡皮两种工具。「扩展」再提供 22 种材料，合计 40 种。试试用泉眼蓄水，让泥土吸水变成黏土，再用火烧成青砖。
- **观察变化**　随时暂停、落笔、撤销或继续。打开「元素图鉴」可以查看每种材料的用途。
- **对比画风**　打开「画例」→「秋 · 风过溪桥」，暂停后点「画风」，比较桥下的水纹和岸边的石纹。首次打开默认使用重彩，旧存档沿用原来的淡彩或像素。导出的 PNG 会保留当前画风。
- **选择笔触**　点「笔触」从极细到极粗选一档，选好后面板自动收起。按钮上会显示当前粗细。
- **放大细节**　点「视野」在 100% 到 300% 之间缩放。点「移动」拖动画面，再从「视野」中选「绘制」继续落笔，点「全景」复位。收起面板后仍可双指缩放和平移。
- **游览四季**　点「画例」选择春塘桃花、荷塘流萤、风过溪桥或雪落松亭，也可以打开原版松石山水。两种尺寸的地图都能继续编辑和保存，点「撤销」可逐步回到原画。
- **保存进度**　在「地图」中切换 300 × 300 和 600 × 450 两种画布。两张地图分别自动保存，另有三个手动存档位。用同一浏览器打开同一文件即可继续。
- **改变天气**　打开「天气」，选择「自然循环」观察水循环和四季变化，也可以手动选季节、时辰和天气。
- **调色入水**　点「墨彩」→「墨池画例」。八种颜料可以直接滴入水中，也能画成彩色水滴。用「洗色」可去掉笔下的颜色，留下清水。
- **搭建水乡**　点「建筑」→「水乡画例」，在岸边建亭台和楼阁，在池面架桥。水车会把池水提到右上方，水位过低或水面结冰时停转。
- **挑战三关**　点「闯关」，任选「引水入池」「山谷灭火」或「沿溪造林」。每关都有目标和进度，可以随时重试。退出后回到自由画布，还能继续撤销之前的笔画。
- **种植与放养**　在本地地图点「生态」→「春塘画例」，看春天的桃花和水里的游鱼。把天气调到夏季夜晚，等荷花绽开、萤火虫亮起。点「撤销」可逐步回到原画。
- **离线创作**　单个 HTML 文件可在支持 WebGL 和 WebAssembly 的浏览器中运行。保存会导出整幅 PNG 图片。

## 开发计划

前七阶段和第八阶段的画风功能已完成。画风面板和常用工具已在 Chrome 的 37 种桌面与移动端尺寸下检查。大地图的手机真机性能仍待测试。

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

### 第六阶段 · 四季画例

在「画例」中按春、夏、秋、冬选择场景。每幅画例都能继续模拟和编辑，支持撤销回到原画。

- [x] 春 · 春塘桃花。沿用「春塘画例」，让燕子掠过竹梢，蝴蝶在桃花间飞舞。
- [x] 夏 · 荷塘流萤。夏夜荷花盛开，锦鲤游过荷叶，萤火虫在岸边闪烁。
- [x] 秋 · 风过溪桥。秋风卷起落叶，叶片顺着溪水漂过小桥，岸边水车转动。
- [x] 冬 · 雪落松亭。雪花落在松枝和亭顶，池水逐渐结冰，回暖后冰面消融。

### 第七阶段 · 界面精简与工具收纳

让画布占用更多屏幕空间，保留常用元素栏，按需展开笔触和缩放工具。

- [x] 将笔触大小收纳到「笔触」按钮中，点开选择粗细，选好后自动收起并显示当前档位。
- [x] 将放大、缩小、平移和恢复全景收纳到「视野」按钮中。收起后仍可用双指缩放和平移。
- [x] 让画布利用工具收起后腾出的空间，保持当前缩放比例和观察位置。
- [x] 在桌面和手机横竖屏上检查画布大小、按钮可点范围和面板遮挡，确保展开或收起工具时不会误画。

### 第八阶段 · 重彩水墨

参考《雾山五行》的浓墨勾线、飞白笔触和冷暖对比，让玩家画出的地形、生物和流动的水都呈现重彩水墨质感。

- [x] 保留现有淡彩水墨，支持在同一幅作品上切换淡彩与重彩，切换时保持模拟和存档不变。
- [x] 用赭色表现沙土层次，用浓墨和飞白刻画岩石棱面，以石青水色衬托朱红火焰。
- [x] 细化松竹、桃花和荷花的枝叶笔触，让锦鲤摆尾、飞鸟振翅时的线条随动作变化。
- [x] 让水流撞岸时溅起浪花，回流处形成漩涡，让墨迹随水晕开、花瓣随风飘落。
- [ ] 在手机上对比两种画风的帧率和内存占用，重点优化大地图上水流、烟雾和落花同时出现时的流畅度。

重彩特效分批检测水面，每次只检查大地图四分之一的列，同时最多绘制 12 处水纹和 36 颗火星。桌面 Chrome 模拟 390 × 844 手机屏幕，在春塘画例上加入落水和燃烧的原油，两张地图各测三轮，淡彩和重彩都约为每秒 60 帧。大地图回收后脚本内存的中位数分别为 6.36 和 6.44 MiB，不含图形内存。实际手机表现待验证。

暂停且没有操作时，沙盘停止重绘。播放时复用风场计算所需的材料和热量纹理。用同一模拟屏幕在大地图上以极细笔画 15 段折线，预热后测五轮，笔画处理耗时中位数从 8.1 毫秒降至 2.0 毫秒，8,420 个落笔点的位置、粗细和材料均保持一致。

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
