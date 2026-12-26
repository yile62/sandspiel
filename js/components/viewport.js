import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const stage = document.querySelector(".stage");
const canvas = document.getElementById("sand-canvas");

export default function Viewport() {
  const [zoom, setZoom] = useState(100);
  const [moving, setMoving] = useState(false);
  const drag = useRef(null);

  // 只改变显示范围，两个图层共用位置，模拟和保存仍使用完整画布。
  useLayoutEffect(() => {
    stage.style.setProperty("--zoom", zoom / 100);
    if (zoom === 100) {
      setMoving(false);
      stage.style.removeProperty("--view-x");
      stage.style.removeProperty("--view-y");
    }
  }, [zoom]);

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const view = stage.getBoundingClientRect();
    const image = canvas.getBoundingClientRect();
    drag.current = {
      x: view.left - image.left + event.clientX,
      y: view.top - image.top + event.clientY,
      width: image.width - view.width,
      height: image.height - view.height,
    };
  }

  function move(event) {
    const origin = drag.current;
    if (!origin || !event.currentTarget.hasPointerCapture(event.pointerId))
      return;

    // 按可平移的距离记录比例，横竖屏切换后也不会拖出画布边缘。
    const percent = (distance, range) =>
      Math.max(0, Math.min(100, (distance / range) * 100)) + "%";
    if (origin.width > 0) {
      stage.style.setProperty(
        "--view-x",
        percent(origin.x - event.clientX, origin.width)
      );
    }
    if (origin.height > 0) {
      stage.style.setProperty(
        "--view-y",
        percent(origin.y - event.clientY, origin.height)
      );
    }
  }

  return (
    <div className="viewport" aria-label="视野调整">
      <button
        id="zoom-out"
        disabled={zoom === 100}
        onClick={() => setZoom(zoom - 25)}
      >
        缩小
      </button>
      <button id="zoom-reset" title="恢复全景" onClick={() => setZoom(100)}>
        {zoom}%
      </button>
      <button
        id="zoom-in"
        disabled={zoom === 300}
        onClick={() => setZoom(zoom + 25)}
      >
        放大
      </button>
      <button
        id="pan"
        disabled={zoom === 100}
        aria-pressed={moving}
        onClick={() => setMoving(!moving)}
      >
        {moving ? "绘制" : "移动"}
      </button>
      {moving &&
        createPortal(
          <div
            className="move-layer"
            onPointerDown={start}
            onPointerMove={move}
          />,
          stage
        )}
    </div>
  );
}

// 触摸离开画框后仍会收到移动事件，不能在被裁掉的区域落笔或吹风。
export function inViewport({ clientX, clientY }) {
  const view = stage.getBoundingClientRect();
  return (
    clientX >= view.left &&
    clientX < view.right &&
    clientY >= view.top &&
    clientY < view.bottom
  );
}
