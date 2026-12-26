const reglBuilder = require("regl");
import * as wasm from "../crate/pkg/sandtable_bg.wasm";

const vertex = require("./glsl/sandVertex.glsl");
const pixels = require("./glsl/sand.glsl");
const pigment = require("./glsl/pigment.glsl");
const ink = require("./glsl/ink.glsl");

let startWebGL = ({ canvas, universe, isSnapshot = false }) => {
  const regl = reglBuilder({
    canvas,
    attributes: { preserveDrawingBuffer: isSnapshot },
  });
  const width = universe.width();
  const height = universe.height();
  const data = regl.texture({ width, height });
  const sheet = regl.framebuffer({
    color: regl.texture({ width, height, min: "linear", mag: "linear" }),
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
  const drawPixels = regl({
    ...triangle,
    frag: pixels,
    uniforms: {
      t: () => frame,
      data,
      resolution: [canvas.width, canvas.height],
      dpi: window.devicePixelRatio * 2,
      isSnapshot,
    },
  });
  const layColor = regl({
    ...triangle,
    frag: pigment,
    framebuffer: sheet,
    uniforms: { data, paper, t: () => frame },
  });
  const drawInk = regl({
    ...triangle,
    frag: ink,
    uniforms: {
      sheet: sheet.color[0],
      data,
      paper,
      grid: [width, height],
      isSnapshot,
    },
  });

  // 两种画风读取同一份模拟结果，只对颜色做插值，不能混合材料编号。
  return () => {
    regl.poll();
    if (!window.paused) frame++;
    const cells = new Uint8Array(
      wasm.memory.buffer,
      universe.cells(),
      width * height * 4
    );
    data.subimage(cells);
    if (window.UI?.state.pixel) {
      drawPixels();
    } else {
      layColor();
      drawInk();
    }
  };
};

let snapshot = (universe) => {
  const canvas = document.createElement("canvas");
  canvas.width = universe.width() / 2;
  canvas.height = universe.height() / 2;
  const render = startWebGL({ universe, canvas, isSnapshot: true });
  render();
  return canvas.toDataURL("image/png");
};

export { startWebGL, snapshot };
