import * as wasm from "../crate/pkg/sandtable_bg.wasm";
import { paints } from "./paints";
import { Species } from "../crate/pkg/sandtable";

// 离线文件按路径隔离，同一设备上的不同副本不会互相覆盖。
let database;
const temporary = new Map();
const revisions = new Map();
let pending;
export let conflictNotice = "";
export let storageNotice = "";

function connect() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const path = location.protocol === "file:" ? location.pathname : "";
      const request = indexedDB.open("sandspiel-ink" + path, 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("worlds");
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = reject;
    });
  }
  return database;
}

export async function readRecord(key, required = false) {
  if (temporary.has(key)) return temporary.get(key);
  try {
    const db = await connect();
    return await new Promise((resolve, reject) => {
      const request = db.transaction("worlds").objectStore("worlds").get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = reject;
    });
  } catch {
    // 读图失败不能当成空地图。已退回页面内存时仍允许在临时地图间切换。
    if (required && !storageNotice)
      throw new Error("读取存档失败，请稍后重试。");
    storageNotice = "浏览器无法读取本地存档。本次进度仅在当前页面保留。";
  }
}

// 只复制当前地图的材料与风场，避免把整个 WebAssembly 内存写进存档。
export async function writeWorld(world, settings, slot, expectedTime) {
  const width = world.width();
  const key = slot ? "slot-" + slot : "auto-" + width;
  const length = width * world.height() * 4;
  const copy = (address) =>
    new Uint8Array(wasm.memory.buffer, address, length).slice();
  const record = {
    width,
    generation: world.generation(),
    cells: copy(world.cells()),
    winds: copy(world.winds()),
    ...settings,
  };
  const summary = { width, time: Date.now() };
  const label = key + "-info";
  // 读取失败时不能把临时画例写回，避免覆盖设备中仍然可用的记录。
  if (!storageNotice) {
    if (!slot) pending = { record, base: revisions.get(key) || 0 };
    try {
      const db = await connect();
      // 只读小型摘要，在同一个事务中比对版本并写入，避免旧标签页覆盖新进度。
      const saved = await new Promise((resolve, reject) => {
        const tx = db.transaction("worlds", "readwrite");
        let changed = false;
        tx.oncomplete = () => resolve(changed);
        tx.onabort = reject;
        const store = tx.objectStore("worlds");
        const request = store.get(label);
        request.onsuccess = () => {
          const current = request.result?.time || 0;
          const expected = slot ? expectedTime : revisions.get(key);
          if (expected !== undefined && current !== expected) return;
          summary.time = Math.max(summary.time, current + 1);
          if (!slot) {
            record.revision = summary.time;
            revisions.set(key, summary.time);
            if (pending?.record.width === width && pending.record !== record)
              pending.base = summary.time;
            store.put(key, "last");
          }
          store.put(record, key);
          store.put(summary, label);
          changed = true;
          tx.commit?.();
        };
      });
      if (!saved) {
        if (!slot && !conflictNotice) {
          conflictNotice =
            "其他页面已更新这张地图，自动保存已暂停。请另存到空位后刷新。";
          if (!document.hidden) window.alert(conflictNotice);
        }
        return null;
      }
      if (!slot) conflictNotice = "";
      return summary;
    } catch {
      storageNotice = "浏览器未能写入本地存档。本次进度仅在当前页面保留。";
    } finally {
      if (pending?.record === record) pending = null;
    }
  }
  temporary.set(key, record);
  if (slot) temporary.set(label, summary);
  return summary;
}

// 写回 Rust 前核对尺寸和材料编号，避免损坏的存档覆盖当前画面。
export async function readWorld(key, draft) {
  let record = await readRecord(key, true);
  // 仅恢复该标签页离开时未写完的笔画。其他页面已保存新版本时以磁盘为准。
  if (draft && draft.base === (record?.revision || 0)) {
    record = draft.record;
    record.revision = draft.base;
  }
  if (!record) {
    if (key.startsWith("auto-")) revisions.set(key, 0);
    return null;
  }
  const { width, generation, cells, winds } = record;
  const length = width === 600 ? 600 * 450 * 4 : 300 * 300 * 4;
  if (
    ![300, 600].includes(width) ||
    !Number.isInteger(generation) ||
    generation < 0 ||
    generation > 255 ||
    !(cells instanceof Uint8Array) ||
    cells.length !== length ||
    !(winds instanceof Uint8Array) ||
    winds.length !== length ||
    (key.startsWith("auto-") && key !== "auto-" + width)
  )
    throw new Error("存档数据不完整，无法恢复。");
  for (let i = 0; i < length; i += 4) {
    if (unknownMaterial(cells, i, Species.Fluorite))
      throw new Error("存档含有未知材料，无法恢复。");
  }
  // 工具设置无效时回到清水和中号笔触，保留有效的作品。
  const id = record.selectedElement;
  if (
    !Number.isInteger(id) ||
    id < -1 ||
    (id > Species.Fluorite && !paints[id - 100]) ||
    id === 10
  )
    record.selectedElement = 3;
  if (![0, 1, 2, 3, 4].includes(record.size)) record.size = 2;
  // 旧地图只有像素开关。没有画风字段的水墨作品仍以原来的淡彩打开。
  if (!["light", "rich", "pixel"].includes(record.art))
    record.art = record.pixel === true ? "pixel" : "light";
  // 旧存档没有版本号，首次成功保存时补上。
  if (key.startsWith("auto-")) {
    revisions.set(key, record.revision || 0);
    conflictNotice = "";
  }
  return record;
}

export async function lastWorld() {
  const { inkDraft, ...state } = history.state || {};
  if (inkDraft) history.replaceState(state, "");
  const key = inkDraft
    ? "auto-" + inkDraft.record.width
    : await readRecord("last");
  const known = key === "auto-300" || key === "auto-600";
  let damaged = false;
  let latest = null;
  // 优先恢复上次使用的地图。文件损坏时尝试另一份，绝不直接覆盖它。
  const order =
    key === "auto-600" ? ["auto-600", "auto-300"] : ["auto-300", "auto-600"];
  for (const name of order) {
    try {
      const record = await readWorld(name, name === key ? inkDraft : null);
      if (!record) continue;
      if (known) return record;
      if (!latest || record.revision > (latest.revision || 0)) latest = record;
    } catch (error) {
      damaged = true;
      window.alert(error.message);
    }
  }
  if (!latest && (damaged || known))
    storageNotice = "无法恢复旧存档。本次进度仅在当前页面保留。";
  return latest;
}

// 刷新可能中断 IndexedDB 的写事务。只在有未完成写入时保留一份当前标签页草稿。
export function keepDraft() {
  if (!pending) return;
  try {
    history.replaceState({ ...history.state, inkDraft: pending }, "");
  } catch {
    // 浏览器限制历史记录大小时，仍由正常的自动存档负责恢复。
  }
}

// 复制器和火箭还会在第三个字节保存材料编号。100 表示火箭尚未选定目标。
export function unknownMaterial(cells, i, max) {
  const id = cells[i];
  if (id > max || id === 10) return true;
  if (id !== Species.Cloner && id !== Species.Rocket) return false;
  const source = cells[i + 2];
  if (id === Species.Rocket && source === 100) return false;
  return source > max || source === 10;
}
