import { Species } from "../crate/pkg/sandtable";
import { connected } from "./nature";
import { drawPlants, treeFallAt } from "./botany";

const outlines = new WeakMap();
let mask;

// 用同一株树的种子描出枝叶，只缓存有笔迹的格子。画风和飘动的花瓣不改变碰撞范围。
function treeOutline(plant, season) {
  const stage = Math.round(plant.growth * 12);
  // 枯萎或烧焦时树冠会收缩，分档更新，避免每帧重新描树。
  const health = Math.round(plant.health * 4) / 4;
  const bloom = Math.round(plant.bloom * 2) / 2;
  const cached = outlines.get(plant);
  if (
    cached &&
    cached.stage === stage &&
    cached.season === season &&
    cached.health === health &&
    cached.bloom === bloom
  )
    return cached.points;

  // 以树根为原点，左右各留 64 格，覆盖最长的斜枝。无需回读游戏画布。
  if (!mask) {
    const paper = document.createElement("canvas");
    paper.width = 128;
    paper.height = 96;
    mask = paper.getContext("2d", { willReadFrequently: true });
  }
  mask.clearRect(0, 0, 128, 96);
  drawPlants(
    mask,
    {
      plants: [
        { ...plant, x: 64, y: 96, growth: stage / 12, burn: 0, health, bloom },
      ],
    },
    { mode: "sun", season, time: 0.5 }
  );
  const data = mask.getImageData(0, 0, 128, 96).data;
  const offsets = [];
  for (let i = 0; i < 128 * 96; i++) {
    if (data[i * 4 + 3] > 12)
      offsets.push((i % 128) - 64, Math.floor(i / 128) - 96);
  }
  const points = new Int8Array(offsets);
  outlines.set(plant, { stage, season, health, bloom, points });
  return points;
}

// 共用每秒 30 步的轮廓检查，酸液、藤蔓与火焰都只作用于实际接触的枝干。
export function stepTreeFire(life, cells, width, height, weather, generation) {
  const { mode, season, event, shower } = weather;
  const drought = event === "drought";
  const rain = !drought && (mode === "rain" || mode === "storm" || shower);
  let changed = false;
  for (let i = life.plants.length - 1; i >= 0; i--) {
    const p = life.plants[i];
    if (p.kind === "lotus") continue;
    const damp = !!p.damp;
    if (damp && --p.damp === 0) delete p.damp;
    const points = treeOutline(p, season);
    let hot = !!p.burn;
    const falling = p.burn >= treeFallAt;
    const wetLimit = 4 * p.growth;
    let water = 0;
    let acid = -1;
    let vine = -1;
    let vineY = p.y;
    const climbing = !hot && life.tick % 4 === 0;
    for (let j = 0; !falling && j < points.length; j += 2) {
      const x = p.x + points[j];
      const y = p.y + points[j + 1];
      if (x < 0 || x >= width || y < 0) continue;
      const k = (x * height + y) * 4;
      const id = cells[k];
      if (id === Species.Empty) {
        // 轮廓从上往下排。每次只长一格，优先直上，斜枝允许绕过一格空隙。
        if (!climbing || y > vineY || y >= p.y - 1) continue;
        const below = cells[k + 4];
        const diagonal =
          vine < 0 &&
          below === Species.Empty &&
          (cells[k + 4 - height * 4] === Species.Vine ||
            cells[k + 4 + height * 4] === Species.Vine);
        if (below !== Species.Vine && !diagonal) continue;
        if (connected(p, x, y, cells, height)) {
          vine = k;
          vineY = y;
        }
        continue;
      }
      // 排水口先排酸，与材料层相同，只看上下左右四格。
      if (id === Species.Acid && acid < 0) {
        if (
          (y === 0 || cells[k - 4] !== Species.Drain) &&
          cells[k + 4] !== Species.Drain &&
          cells[k - height * 4] !== Species.Drain &&
          cells[k + height * 4] !== Species.Drain &&
          connected(p, x, y, cells, height)
        )
          acid = k;
        continue;
      }
      if (damp || water > wetLimit) continue;
      // 临水扎根不等于树冠湿透，清水和盐水都需要实际浇到树身。
      if (id === Species.Water || id === Species.Brine) {
        if (p.y - y > wetLimit && connected(p, x, y, cells, height))
          water++;
      } else if (
        !hot &&
        (id === Species.Fire ||
          id === Species.Lava ||
          id === Species.Ember ||
          (cells[k + 2] &&
            (id === Species.Wood || id === Species.Oil || id === Species.Plant))) &&
        connected(p, x, y, cells, height)
      ) {
        hot = true;
        p.fireX = x - p.x;
        p.fireY = y - p.y;
      }
    }
    // 每次消耗一滴接触到的酸。少量腐蚀可恢复，持续浸泡会毁掉整株。
    if (acid >= 0) {
      cells.fill(0, acid, acid + 4);
      changed = true;
      p.health = Math.max(0, p.health - 0.12);
      p.bloom = Math.min(p.bloom, p.health);
      if (!p.health) {
        life.plants.splice(i, 1);
        continue;
      }
    } else if (vine >= 0 && !hot) {
      cells.set([Species.Vine, 120, 0, generation], vine);
    }
    // 同时接触水火时，先看到水或先看到火都应得到相同的保湿效果。
    if (!hot && water <= wetLimit) continue;
    if (hot && (falling || life.tick % 3 === 0)) changed = true;
    // 淋雨需要时间，少量水滴也能积累。烧断的树干不会因最后一滴水重新直立。
    if (hot && !falling && rain && exposed(p, cells, height))
      p.soak = (p.soak || 0) + (mode === "storm" ? 2 : 1);
    else if (!water) delete p.soak;
    if (water) p.soak = (p.soak || 0) + water;
    if (water > wetLimit || p.soak >= 30) {
      // 短暂保湿，避免刚扑灭就被原处余焰反复点燃。
      p.damp = 48;
      p.moisture = 1;
      delete p.soak;
      delete p.burn;
      delete p.fireX;
      delete p.fireY;
      continue;
    }
    const dry = drought || p.moisture < 0.2;
    const speed = dry ? 1.6 : season >= 2 ? 1.25 : 1;
    p.burn = (p.burn || 0) + speed / (72 + 66 * p.growth);
    p.health = Math.min(p.health, 1 - p.burn);
    p.bloom = Math.min(p.bloom, p.health);
    if (life.tick % 3 === 0)
      shedSparks(p, points, cells, width, height, life.tick, generation);
    if (p.burn >= 1) life.plants.splice(i, 1);
  }
  return changed;
}

function exposed(p, cells, height) {
  const base = (p.x + p.fireX) * height;
  for (let row = p.y + p.fireY - 1; row >= 0; row--) {
    const id = cells[(base + row) * 4];
    if (id !== Species.Empty && id !== Species.Fire && id !== Species.Water)
      return false;
  }
  return true;
}

// 火从接触点向外蔓延。只往枝叶上的空格落火或落灰，不改写水、墙和其他材料。
function shedSparks(p, points, cells, width, height, tick, generation) {
  const ash = p.burn >= treeFallAt;
  const radius = 3 + p.burn * (12 + p.growth * 90);
  let left = ash ? 3 : 1 + Math.round(p.growth * 11);
  const start = (p.seed + tick * 47) % (points.length / 2);
  for (let n = 0; n < points.length / 2 && left; n++) {
    const j = (start * 2 + n * 2) % points.length;
    const dx = points[j];
    const dy = points[j + 1];
    const x = p.x + dx;
    const y = p.y + dy;
    if (x < 0 || x >= width || y < 0 || dy === -1) continue;
    const k = (x * height + y) * 4;
    if (cells[k] !== Species.Empty) continue;
    if ((dx - p.fireX) ** 2 + (dy - p.fireY) ** 2 > radius * radius) continue;
    if (!connected(p, x, y, cells, height)) continue;
    cells[k] = ash ? Species.Ash : Species.Fire;
    cells[k + 1] = ash ? 120 : 60 + ((tick + n) % 24);
    cells[k + 2] = 0;
    cells[k + 3] = generation;
    left--;
  }
}

// 雷击时才汇总每列最高的枝叶。最后由天气系统和同列的屋顶、地形一起比较。
export function treeTops(life, cells, width, height, season) {
  const tops = new Int16Array(width).fill(height);
  for (const p of life.plants) {
    if (p.kind === "lotus" || p.burn >= treeFallAt) continue;
    const points = treeOutline(p, season);
    for (let j = 0; j < points.length; j += 2) {
      const x = p.x + points[j];
      const y = p.y + points[j + 1];
      if (x < 0 || x >= width || y < 0 || y >= tops[x]) continue;
      if (connected(p, x, y, cells, height)) tops[x] = y;
    }
  }
  return tops;
}
