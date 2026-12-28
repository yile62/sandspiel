import {
  height,
  universe,
  width,
  remember,
  requestRender,
  saveProgress,
  placeLife,
} from "./index.js";
import { sizeMap } from "./components/ui";
import { inViewport } from "./components/viewport";
import { Species } from "../crate/pkg/sandtable";
import * as wasm from "../crate/pkg/sandtable_bg.wasm";
import { paints, paintWater } from "./paints";
const canvas = document.getElementById("sand-canvas");

const eventDistance = (a, b) => {
  return Math.sqrt(
    Math.pow(a.clientX - b.clientX, 2) + Math.pow(a.clientY - b.clientY, 2),
    2
  );
};

const magnitude = (a) => {
  return Math.sqrt(Math.pow(a.clientX, 2) + Math.pow(a.clientY, 2), 2);
};

const norm = (a) => {
  let mag = magnitude(a);
  return { clientX: a.clientX / mag, clientY: a.clientY / mag };
};
const scale = (a, s) => {
  return { clientX: a.clientX * s, clientY: a.clientY * s };
};
const add = (a, b) => {
  return { clientX: a.clientX + b.clientX, clientY: a.clientY + b.clientY };
};
const sub = (a, b) => {
  return { clientX: a.clientX - b.clientX, clientY: a.clientY - b.clientY };
};

let painting = false;
let lastPaint = null;
let repeat = null;
let pendingTouch = null;

canvas.addEventListener("mousedown", (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  // 生物每次只投放一个，也不触发先前选中的风笔。
  if (window.UI.state.lifeTool) {
    event.stopImmediatePropagation();
    paint(event);
    return;
  }
  remember();
  painting = true;
  clearInterval(repeat);
  repeat = window.setInterval(() => paint(event), 100);
  paint(event);
  lastPaint = event;
});

// 松手位置可能在画布外；切出窗口后也要结束当前笔画。
window.addEventListener(
  "mouseup",
  (event) => {
    if (event.button === 0) finishStroke();
  },
  true
);
window.addEventListener("blur", finishStroke);

// 按住画布时用另一只手操作工具栏，或通过键盘清空、撤销，都应先结束这一笔。
document.addEventListener(
  "pointerdown",
  (event) => {
    if (event.target !== canvas) finishStroke();
  },
  true
);
document.addEventListener(
  "keydown",
  (event) => {
    const undo = (event.ctrlKey || event.metaKey) && event.key === "z";
    const activate =
      (event.key === "Enter" || event.key === " ") &&
      event.target.closest?.("button, a");
    if (undo || activate) finishStroke();
  },
  true
);

canvas.addEventListener("mousemove", (event) => {
  if (!(event.buttons & 1)) {
    if (painting) finishStroke();
    return;
  }
  smoothPaint(event);
});

canvas.addEventListener("mouseleave", (event) => {
  clearInterval(repeat);
  lastPaint = null;
});

canvas.addEventListener("touchcancel", finishStroke);

canvas.addEventListener(
  "touchstart",
  (event) => {
    if (event.cancelable) event.preventDefault();
    finishStroke();
    if (event.targetTouches.length !== 1) {
      event.stopImmediatePropagation();
      return;
    }
    // 静止时给第二指留出时间，轻点和明确拖动仍能立即落笔。
    pendingTouch = event.targetTouches[0];
    // 生物等抬指再放，长按或随后加入第二指都不会重复投放。
    if (window.UI.state.lifeTool) {
      event.stopImmediatePropagation();
      return;
    }
    repeat = window.setTimeout(beginTouch, 320);
  },
  true
);

canvas.addEventListener("touchend", (event) => {
  if (event.cancelable) event.preventDefault();
  if (pendingTouch) {
    if (window.UI.state.lifeTool) paint(pendingTouch);
    else beginTouch();
  }
  finishStroke();
});

canvas.addEventListener(
  "touchmove",
  (event) => {
    if (event.cancelable) event.preventDefault();
    if (window.UI.state.lifeTool) {
      event.stopImmediatePropagation();
      return;
    }
    if (
      pendingTouch &&
      event.targetTouches.length === 1 &&
      eventDistance(pendingTouch, event.targetTouches[0]) >= 4
    ) {
      beginTouch();
    }
    // 双指结束后须重新落指才可绘制，避免残留手指吹风或划线。
    if (!painting || event.targetTouches.length !== 1) {
      event.stopImmediatePropagation();
      return;
    }
    smoothPaint(event.targetTouches[0]);
  },
  true
);

function smoothPaint(event) {
  clearInterval(repeat);
  let startEvent = { clientX: event.clientX, clientY: event.clientY };
  if (!painting) {
    return;
  }
  repeat = window.setInterval(() => paint(event), 100);
  let size = sizeMap[window.UI.state.size];
  let i = 0;
  // 每次移动只测量一次。所有补点共用相同的画框和画布，缩放后下次移动再测量。
  const view = canvas.parentElement.getBoundingClientRect();
  const bounds = canvas.getBoundingClientRect();
  const cell = bounds.width / width;
  const step = Math.max(size / 5, 1) * cell;
  if (lastPaint) {
    while (eventDistance(startEvent, lastPaint) > step) {
      let d = eventDistance(startEvent, lastPaint);
      lastPaint = add(
        lastPaint,
        scale(norm(sub(lastPaint, event)), -Math.min(step, d))
      );
      i++;
      if (i > width + height) {
        break;
      }
      paint(lastPaint, view, bounds);
    }
  }
  paint(startEvent, view, bounds);

  lastPaint = inViewport(event, view) ? event : null;
}

const paint = (event, view, bounds) => {
  if ((!painting && !window.UI.state.lifeTool) || !inViewport(event, view)) {
    return;
  }
  const boundingRect = bounds || canvas.getBoundingClientRect();

  const scaleX = width / boundingRect.width;
  const scaleY = height / boundingRect.height;

  const canvasLeft = (event.clientX - boundingRect.left) * scaleX;
  const canvasTop = (event.clientY - boundingRect.top) * scaleY;

  const x = Math.min(Math.floor(canvasLeft), width - 1);
  const y = Math.min(Math.floor(canvasTop), height - 1);
  if (window.UI.state.lifeTool) return placeLife(x, y);
  const { selectedElement, size } = window.UI.state;
  if (selectedElement < 0) return;
  requestRender();
  const diameter = sizeMap[size];
  const paint = paints[selectedElement - 100];
  if (!paint) return universe.paint(x, y, diameter, selectedElement);
  // 墨彩在空处落为有色水滴；洗色只作用于已有的水。
  if (paint.id !== 108) universe.paint(x, y, diameter, Species.Water);
  const cells = new Uint8Array(
    wasm.memory.buffer,
    universe.cells(),
    width * height * 4
  );
  paintWater(cells, width, height, x, y, diameter, paint);
};

function beginTouch() {
  remember();
  painting = true;
  smoothPaint(pendingTouch);
  pendingTouch = null;
}

export function finishStroke() {
  clearInterval(repeat);
  pendingTouch = null;
  if (!painting) return;
  painting = false;
  lastPaint = null;
  // 暂停时没有定时存档，落笔结束就提交当前画面，不等下一帧。
  saveProgress();
}
