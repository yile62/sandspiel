import React, { useEffect, useState } from "react";
import { changeWorld, saveProgress } from "../index";
import {
  conflictNotice,
  readRecord,
  readWorld,
  storageNotice,
} from "../worlds";

const slots = [1, 2, 3];

export default function WorldPanel({ width, busy, onBusy }) {
  const [records, setRecords] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    // 打开面板时只读存档摘要，点击读取后才载入整张地图。
    let active = true;
    Promise.all(
      slots.map((slot) => readRecord("slot-" + slot + "-info", true))
    ).then(
      (items) => {
        if (active) setRecords(items);
      },
      () => {
        // 摘要读取失败时保持存入按钮禁用，避免把已有存档显示成空位。
        if (active) setMessage("存档列表读取失败，请关闭后重新打开。");
      }
    );
    return () => {
      active = false;
    };
  }, []);

  async function run(action) {
    onBusy(true);
    try {
      await action();
    } catch (error) {
      setMessage(error.message);
    } finally {
      onBusy(false);
    }
  }

  async function openMap(nextWidth, slot) {
    const record = await readWorld(slot ? "slot-" + slot : "auto-" + nextWidth);
    if (slot) {
      if (!record) throw new Error("找不到这份存档。");
      // 另一页面可能在确认期间换了存档，核对版本后才能替换对应地图。
      const latest = await readRecord("slot-" + slot + "-info", true);
      if (
        latest?.time !== records[slot - 1].time ||
        record.width !== nextWidth
      ) {
        setRecords(records.map((item, i) => (i === slot - 1 ? latest : item)));
        setMessage("这个存档已在其他页面更新。本次没有读取，请核对后再试。");
        return;
      }
    }
    // 打开面板时已经保存原图，切换成功后再更新上次使用的地图。
    changeWorld(record?.width || nextWidth, record);
    await saveProgress();
  }

  async function writeSlot(slot) {
    const previous = records[slot - 1];
    const summary = await saveProgress(slot, previous?.time || 0);
    // 打开面板后其他页面也可能存入同一位置，先更新提示，再由玩家决定是否覆盖。
    if (!summary) {
      const latest = await readRecord("slot-" + slot + "-info", true);
      setRecords(records.map((item, i) => (i === slot - 1 ? latest : item)));
      setMessage("这个存档已在其他页面更新。本次没有覆盖，请核对后再存入。");
      return;
    }
    setRecords(records.map((item, i) => (i === slot - 1 ? summary : item)));
    setMessage("已存入存档 " + slot + "。");
  }

  return (
    <section id="worlds-panel" aria-busy={busy}>
      <h2>地图与存档</h2>
      <div className="map-options">
        {[300, 600].map((w) => (
          <button
            key={w}
            id={w === 300 ? "map-small" : "map-large"}
            className="mat"
            disabled={busy}
            aria-pressed={width === w}
            onClick={() => {
              if (w !== width) run(() => openMap(w));
            }}
          >
            {w === 300 ? "小地图" : "大地图"}
            <small>{w === 300 ? "300 × 300" : "600 × 450"}</small>
          </button>
        ))}
      </div>
      <p>两张地图分别自动保存，切换后可继续创作。</p>
      <h2>手动存档</h2>
      {slots.map((slot) => {
        const item = records?.[slot - 1];
        return (
          <div className="slot" key={slot}>
            <div>
              <strong>存档 {slot}</strong>
              {item && <span>{item.width === 600 ? "大地图" : "小地图"}</span>}
              <small>
                {item
                  ? new Date(item.time).toLocaleString("zh-CN", {
                      hour12: false,
                    })
                  : records
                  ? "空位"
                  : message
                  ? "读取失败"
                  : "读取中…"}
              </small>
            </div>
            <button
              id={"write-" + slot}
              disabled={busy || !records}
              onClick={() => {
                if (
                  !item ||
                  window.confirm("覆盖存档 " + slot + "？旧存档将被替换。")
                )
                  run(() => writeSlot(slot));
              }}
            >
              存入
            </button>
            <button
              id={"read-" + slot}
              disabled={busy || !item}
              onClick={() => {
                if (
                  window.confirm(
                    "读取存档 " + slot + "？对应地图的自动进度会被替换。"
                  )
                )
                  run(() => openMap(item.width, slot));
              }}
            >
              读取
            </button>
          </div>
        );
      })}
      <p role="status">
        {storageNotice ||
          message ||
          conflictNotice ||
          "存档仅在本机，清除浏览数据会丢失进度。"}
      </p>
    </section>
  );
}
