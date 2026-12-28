import React, { useEffect, useState } from "react";
import { changeWorld, pendingSave, saveProgress } from "../index";
import { readRecord, readWorld, saveWarning } from "../worlds";

const slots = [1, 2, 3];

export default function WorldPanel({ width, warning, busy, onBusy }) {
  const [records, setRecords] = useState(null);
  const [message, setMessage] = useState("");
  const [backedUp, setBackedUp] = useState(false);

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
  }, [warning]);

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
    // 打开面板时的自动保存可能尚未结束，切图前必须核对实际写入结果。
    await pendingSave;
    if (saveWarning(width) === "temporary") await saveProgress();
    if (!backedUp && saveWarning(width) === "conflict") {
      setMessage("请先把当前画面存入手动存档，再切换地图或读档。");
      return;
    }
    if (slot && saveWarning(nextWidth)) {
      setMessage("请先切回对应地图，处理未保存的画面再读档。");
      return;
    }
    if (
      !backedUp &&
      saveWarning(width) === "temporary" &&
      !window.confirm("原画仅在当前页面保留，刷新或关闭会丢失。仍要切换地图吗？")
    )
      return;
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
    // 面板内保持暂停。只有副本真正写入后才允许离开冲突的地图。
    setBackedUp(true);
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
      {warning === "conflict" ? (
        <p>
          其他页面已更新这张地图，自动保存已暂停。
          {backedUp
            ? "副本已存入，可以切换地图。"
            : "请先另存副本，或关闭此面板保留当前画面。"}
        </p>
      ) : warning ? (
        <>
          <p>
            自动保存失败，刷新或关闭会丢失未保存的笔画。请检查本机存储空间或另存副本。
          </p>
          <button
            id="retry-save"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const saved = await saveProgress();
                setMessage(
                  saved ? "已恢复自动保存。" : "未能保存，请先保留当前页面。"
                );
              })
            }
          >
            重试保存
          </button>
        </>
      ) : (
        <p>两张地图分别自动保存，切换后可继续创作。</p>
      )}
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
        {warning === "temporary" && "进度仅在当前页面保留。"}
        {message || (!warning && "存档仅在本机，清除浏览数据会丢失进度。")}
      </p>
    </section>
  );
}
