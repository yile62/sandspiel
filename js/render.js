const reglBuilder = require("regl");
import * as wasm from "../crate/pkg/sandtable_bg.wasm";
import { extraMaterials } from "./components/extraMaterials";

const vertex = require("./glsl/sandVertex.glsl");
const pixels = require("./glsl/sand.glsl");
const pigment = require("./glsl/pigment.glsl");
const ink = require("./glsl/ink.glsl");

let startWebGL = ({
  canvas,
  universe,
  isSnapshot = false,
  night = () => 0,
}) => {
  const regl = reglBuilder({
    canvas,
    attributes: { preserveDrawingBuffer: isSnapshot },
  });
  const grid = [universe.width(), universe.height()];
  const resolution = [canvas.width, canvas.height];
  // Rust 按列存放材料，每行纹理对应地图的一列，着色时再转回屏幕方向。
  const data = regl.texture({ width: grid[1], height: grid[0] });
  // 三种画风与图鉴共用扩展色表，按单元格里的材料编号取色。
  const shades = new Uint8Array(64 * 4);
  for (const { id, color } of extraMaterials) {
    const rgb = parseInt(color.slice(1), 16);
    shades.set([rgb >> 16, rgb >> 8, rgb, 255], id * 4);
  }
  const palette = regl.texture({ width: 64, height: 1, data: shades });
  const sheet = regl.framebuffer({
    color: regl.texture({
      width: grid[0],
      height: grid[1],
      min: "linear",
      mag: "linear",
    }),
    depthStencil: false,
  });

  // 固定纸纹，暂停和保存时墨迹不会随帧数闪动。
  const grain = new Uint8Array(256 * 256 * 4);
  let seed = 21;
  for (let i = 0; i < grain.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    grain[i] = seed >>> 24;
  }
  const paper = regl.texture({
    width: 256,
    height: 256,
    data: grain,
    wrap: "repeat",
    min: "linear",
    mag: "linear",
  });
  const triangle = {
    vert: vertex,
    attributes: {
      position: [
        [-1, 4],
        [-1, -1],
        [4, -1],
      ],
    },
    count: 3,
  };
  let frame = 0;
  const rich = () => window.UI?.state.art === "rich";
  const drawPixels = regl({
    ...triangle,
    frag: pixels,
    uniforms: {
      t: () => frame,
      data,
      palette,
      resolution: () => resolution,
      dpi: window.devicePixelRatio * 2,
      night,
      isSnapshot,
    },
  });
  const layColor = regl({
    ...triangle,
    frag: pigment,
    framebuffer: sheet,
    uniforms: { data, paper, palette, rich, t: () => frame },
  });
  const drawInk = regl({
    ...triangle,
    frag: ink,
    uniforms: {
      sheet: sheet.color[0],
      data,
      paper,
      grid: () => grid,
      rich,
      night,
      isSnapshot,
    },
  });

  // 三种画风读取同一份模拟结果，只对颜色做插值，不能混合材料编号。
  const draw = (steps = 0) => {
    regl.poll();
    // 水纹和火光跟随模拟步数，暂停重绘和导出都不改变时间。
    frame += steps;
    const cells = new Uint8Array(
      wasm.memory.buffer,
      universe.cells(),
      grid[0] * grid[1] * 4
    );
    data.subimage(cells);
    if (window.UI?.state.art === "pixel") {
      drawPixels();
    } else {
      layColor();
      drawInk();
    }
  };
  // 换地图时复用着色器和纸纹，调整材料纹理和绘制图层的尺寸。
  draw.setUniverse = (next, savedFrame = 0) => {
    universe = next;
    grid[0] = next.width();
    grid[1] = next.height();
    resolution[0] = canvas.width;
    resolution[1] = canvas.height;
    data.resize(grid[1], grid[0]);
    sheet.resize(grid[0], grid[1]);
    frame = savedFrame;
  };
  draw.getFrame = () => frame;
  return draw;
};

// 预览复用一个绘图环境，反复开关发布窗口不会挤掉沙盘的 WebGL 上下文。
let previewCanvas;
let renderPreview;
let snapshot = (universe) => {
  if (!previewCanvas) previewCanvas = document.createElement("canvas");
  previewCanvas.width = universe.width() / 2;
  previewCanvas.height = universe.height() / 2;
  if (renderPreview) renderPreview.setUniverse(universe);
  else {
    renderPreview = startWebGL({
      universe,
      canvas: previewCanvas,
      isSnapshot: true,
    });
  }
  renderPreview();
  return previewCanvas.toDataURL("image/png");
};

export { startWebGL, snapshot };
