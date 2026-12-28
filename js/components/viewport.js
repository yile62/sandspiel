import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { finishStroke } from "../paint";

const stage = document.querySelector(".stage");
const canvas = document.getElementById("sand-canvas");

const sizes = ["极细", "细", "中", "粗", "极粗"];

export default function Viewport({ size, onSize }) {
  const [zoom, setZoom] = useState(100);
  const [moving, setMoving] = useState(false);
  const [panel, setPanel] = useState(null);
  const tools = useRef(null);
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

  // 从画框捕获双指事件，绘制模式与移动模式共用同一套缩放和平移。
  useLayoutEffect(() => {
    let pinch = null;
    const track = (event) => {
      if (event.targetTouches.length !== 2) return;
      if (event.cancelable) event.preventDefault();
      const [a, b] = event.targetTouches;
      const x = (a.clientX + b.clientX) / 2;
      const y = (a.clientY + b.clientY) / 2;
      const span = Math.max(
        1,
        Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      );
      if (event.type === "touchstart") {
        drag.current = null;
        pinch = {
          anchor: imagePoint(x, y),
          zoom: Number(stage.style.getPropertyValue("--zoom")) * 100,
          span,
        };
        return;
      }
      if (!pinch) return;
      const next = Math.round((pinch.zoom * span) / pinch.span);
      setZoom(Math.max(100, Math.min(300, next)));
      followPoint(pinch.anchor, x, y);
    };
    stage.addEventListener("touchstart", track, true);
    stage.addEventListener("touchmove", track, true);
    return () => {
      stage.removeEventListener("touchstart", track, true);
      stage.removeEventListener("touchmove", track, true);
    };
  }, []);

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = imagePoint(event.clientX, event.clientY);
  }

  function move(event) {
    const origin = drag.current;
    if (!origin || !event.currentTarget.hasPointerCapture(event.pointerId))
      return;

    followPoint(origin, event.clientX, event.clientY);
  }

  // 面板浮在工具栏旁，切换时保留缩放、拖动位置和双指监听。
  useLayoutEffect(() => {
    if (!panel) return;
    finishStroke();
    const dismiss = (event) => {
      if (event.type === "keydown") {
        if (event.key !== "Escape") return;
        document.getElementById(panel + "-toggle")?.focus();
      } else if (tools.current.contains(event.target)) return;
      setPanel(null);
    };
    document.addEventListener("click", dismiss, true);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("click", dismiss, true);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [panel]);

  return (
    <div className="viewport" ref={tools}>
      {size !== null && (
        <button
          id="brush-toggle"
          aria-expanded={panel === "brush"}
          onClick={() => setPanel(panel === "brush" ? null : "brush")}
        >
          笔触 <span>{sizes[size]}</span>
        </button>
      )}
      {panel === "brush" && (
        <div className="tool-panel sizes" role="group" aria-label="笔触大小">
          {sizes.map((name, i) => (
            <button
              key={name}
              aria-label={name + "笔触"}
              aria-pressed={size === i}
              onClick={(event) => {
                onSize(event, i);
                setPanel(null);
                document.getElementById("brush-toggle").focus();
              }}
            >
              <i style={{ width: [4, 7, 12, 17, 23][i] }} />
              {name}
            </button>
          ))}
        </div>
      )}
      <button
        id="view-toggle"
        aria-expanded={panel === "view"}
        aria-pressed={moving}
        onClick={() => setPanel(panel === "view" ? null : "view")}
      >
        视野 <span>{moving ? "移动" : zoom + "%"}</span>
      </button>
      {panel === "view" && (
        <div className="tool-panel" role="group" aria-label="视野调整">
          <button
            id="zoom-out"
            disabled={zoom === 100}
            onClick={() => setZoom(Math.max(100, zoom - 25))}
          >
            缩小
          </button>
          <button id="zoom-reset" title="恢复全景" onClick={() => setZoom(100)}>
            全景
          </button>
          <button
            id="zoom-in"
            disabled={zoom === 300}
            onClick={() => setZoom(Math.min(300, zoom + 25))}
          >
            放大
          </button>
          <button
            id="pan"
            disabled={zoom === 100}
            aria-pressed={moving}
            onClick={() => {
              setMoving(!moving);
              setPanel(null);
            }}
          >
            {moving ? "绘制" : "移动"}
          </button>
        </div>
      )}
      {/* 这一层只接住收起面板的第一下，避免将它画成一笔。 */}
      {panel && createPortal(<div className="tool-guard" />, stage)}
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

// 以画布内的相对坐标记住手指下的材料，兼容不同地图比例。
function imagePoint(x, y) {
  const image = canvas.getBoundingClientRect();
  return {
    x: (x - image.left) / image.width,
    y: (y - image.top) / image.height,
  };
}

function followPoint(point, x, y) {
  const view = stage.getBoundingClientRect();
  const image = canvas.getBoundingClientRect();
  // 缩放时画框也可能变大，只在有余量的方向移动，最多移到画布边缘。
  const percent = (distance, range) =>
    Math.max(0, Math.min(100, (distance / range) * 100)) + "%";
  if (image.width > view.width) {
    stage.style.setProperty(
      "--view-x",
      percent(view.left + point.x * image.width - x, image.width - view.width)
    );
  }
  if (image.height > view.height) {
    stage.style.setProperty(
      "--view-y",
      percent(view.top + point.y * image.height - y, image.height - view.height)
    );
  }
}
