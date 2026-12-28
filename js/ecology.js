import { Species } from "../crate/pkg/sandtable";
import { isHabitat } from "./animals";

export const lifeTools = [
  ["pine", "松树", "#377556", "点沙地或岩石栽松，耐旱，冬天仍常青。"],
  ["bamboo", "竹子", "#56847e", "点湿润的沙岸种竹，缺水时可用细雨浇灌。"],
  ["peach", "桃花", "#aa6589", "点水边的沙地播种，春季开花，冬季休眠。"],
  ["lotus", "荷花", "#9b595e", "点水面种荷，随水位升降，夏天盛开。"],
  ["fish", "游鱼", "#db4826", "点较深的清水放鱼，留足游动空间。"],
  ["bird", "飞鸟", "#313d40", "点开阔的天空放飞燕子，白天更活跃。"],
  ["butterfly", "蝴蝶", "#bb843c", "点空中放飞蝴蝶，白天会在花间盘旋。"],
  ["firefly", "萤火虫", "#94702f", "点草木上方的空处，入夜后能看到萤光。"],
].map(([id, name, color, tip]) => ({ id, name, color, tip }));

export const removeTool = {
  id: "remove",
  name: "移除",
  tip: "点树干、荷叶或小动物即可移除，地形不变。",
};

const roots = {
  pine: [Species.Stone, Species.Sand, Species.Soil, Species.Clay],
  bamboo: [Species.Sand, Species.Soil, Species.Clay],
  peach: [Species.Sand, Species.Soil, Species.Clay],
  lotus: [Species.Water],
};
const pondSurface = [Species.Water, Species.Ice];
const plantLimit = 24;
const animalLimit = 36;
const clamp = (value) => Math.min(1, Math.max(0, value));

// 生态单独存放，旧地图没有这部分数据时保留原有材料和玩法。
export function createLife(saved, width = 300, height = 300) {
  const valid = (p) =>
    p &&
    Number.isFinite(p.x) &&
    p.x >= 0 &&
    p.x < width &&
    Number.isFinite(p.y) &&
    p.y >= 0 &&
    p.y < height &&
    Number.isSafeInteger(p.seed) &&
    p.seed > 0;
  const plants = Array.isArray(saved?.plants) ? saved.plants : [];
  const animals = Array.isArray(saved?.animals) ? saved.animals : [];
  const life = {
    tick: Number.isSafeInteger(saved?.tick) && saved.tick >= 0 ? saved.tick : 0,
    plants: plants
      .slice(0, plantLimit)
      .filter(
        (p) =>
          valid(p) &&
          Object.keys(roots).includes(p.kind) &&
          Number.isInteger(p.x) &&
          Number.isInteger(p.y) &&
          [p.growth, p.bloom, p.health, p.moisture].every(
            (v) => Number.isFinite(v) && v >= 0 && v <= 1
          )
      )
      .map((p) => {
        // 火势与起火位置跟随存档和撤销，旧档缺少这些字段时仍按正常植株恢复。
        const { burn, fireX, fireY, damp, soak, ...plant } = p;
        if (
          p.kind !== "lotus" &&
          Number.isFinite(burn) &&
          burn > 0 &&
          burn < 1 &&
          Number.isInteger(fireX) &&
          fireX >= -64 &&
          fireX < 64 &&
          Number.isInteger(fireY) &&
          fireY >= -96 &&
          fireY < 0 &&
          p.x + fireX >= 0 &&
          p.x + fireX < width &&
          p.y + fireY >= 0
        ) {
          Object.assign(plant, { burn, fireX, fireY });
          if (Number.isInteger(soak) && soak > 0 && soak < 30)
            plant.soak = soak;
        } else if (Number.isInteger(damp) && damp > 0 && damp <= 48) {
          plant.damp = damp;
        }
        return plant;
      }),
    animals: animals
      .slice(0, animalLimit)
      .filter(
        (a) =>
          valid(a) &&
          ["fish", "bird", "butterfly", "firefly"].includes(a.kind) &&
          Number.isFinite(a.vx) &&
          Number.isFinite(a.vy)
      )
      .map((a) => ({ ...a })),
  };
  // 仅秋景带有落叶；空数组保留画例标记，旧地图不额外生成叶片。
  if (Array.isArray(saved?.leaves)) {
    life.leaves = saved.leaves
      .slice(0, 24)
      .filter(valid)
      .map(({ x, y, seed, floating }) => ({
        x,
        y,
        seed,
        floating: floating === true,
      }));
  }
  return life;
}

// 只在落点附近找表面，碰到别的材料就停下，不能隔墙种植。
function surface(cells, x, y, height, soil, reach, rooted = false) {
  const at = (row) => cells[(x * height + row) * 4];
  // 已经扎根的植株能跟随浅水或积雪下的沙岸移动。
  const open = (id) =>
    id === Species.Empty ||
    (rooted && (id === Species.Water || id === Species.Ice));
  let row = y;
  while (row < height && row < y + reach && open(at(row))) row++;
  if (row >= height || !soil.includes(at(row))) return -1;
  while (row > 0 && row > y - reach && soil.includes(at(row - 1))) row--;
  return row > 0 && open(at(row - 1)) ? row : -1;
}

// 先在副本上尝试，落点不合适时不占用撤销次数。
export function editLife(life, kind, x, y, cells, width, height) {
  const { plants, animals } = life;
  if (kind === "remove") {
    let target;
    let distance = 12;
    for (const animal of animals) {
      // 暂隐的动物不参与点选，避免挡住附近可见的动植物。
      if (animal.hidden) continue;
      const d = Math.hypot(animal.x - x, animal.y - y);
      if (d < distance) {
        distance = d;
        target = animal;
      }
    }
    for (const plant of plants) {
      const stem = (plant.kind === "lotus" ? 22 : 64) * plant.growth;
      const dy = Math.max(0, y - plant.y, plant.y - stem - y);
      const d = Math.hypot(plant.x - x, dy);
      if (d < distance) {
        distance = d;
        target = plant;
      }
    }
    if (!target) return "请点近一点，树木可点树干或根部。";
    const list = plants.includes(target) ? plants : animals;
    list.splice(list.indexOf(target), 1);
    return;
  }
  const seed = 1 + Math.floor(Math.random() * 2147483646);
  const tool = lifeTools.find((item) => item.id === kind);
  if (roots[kind]) {
    const row = surface(cells, x, y, height, roots[kind], 32);
    if (
      row < 0 ||
      // 最后一格下方没有水，不能把下一列顶部误当池底。
      (kind === "lotus" &&
        (row + 1 >= height ||
          cells[(x * height + row + 1) * 4] !== Species.Water))
    )
      return tool.tip;
    if (plants.length >= plantLimit) return "已种满 24 株，请先移除一株。";
    if (plants.some((p) => Math.hypot(p.x - x, p.y - row) < 10))
      return "这里已有植物，请留一点间距。";
    plants.push({
      kind,
      x,
      y: row,
      seed,
      growth: 0,
      bloom: 0,
      health: 1,
      moisture: 0.58,
    });
  } else {
    if (!isHabitat(kind, x, y, cells, width, height)) return tool.tip;
    if (animals.length >= animalLimit) {
      // 水域干涸后暂隐的鱼无法点选，满额时优先复用已失去栖息地的位置。
      const hidden = animals.findIndex(
        (a) => a.hidden && !isHabitat(a.kind, a.x, a.y, cells, width, height)
      );
      if (hidden < 0) return "已有 36 只小动物，请先移除一只。";
      animals.splice(hidden, 1);
    }
    animals.push({ kind, x, y, vx: seed % 2 ? 0.4 : -0.4, vy: 0, seed });
  }
}

// 每秒检查六次根部，避免整幅地图逐格扫描。水位变化时荷叶跟随水面。
export function stepPlants(life, cells, width, height, weather) {
  const { season, mode, event, shower } = weather;
  const drought = event === "drought";
  for (let i = life.plants.length - 1; i >= 0; i--) {
    const p = life.plants[i];
    // 燃烧时不再生长，避免根部吸水把火烧掉的生命值补回来。
    if (p.burn) continue;
    const { x, kind } = p;
    const lotus = kind === "lotus";
    const pine = kind === "pine";
    const ground = cells[(x * height + p.y) * 4];
    // 只允许种在水里，扎根后则能随波动的冰面越冬。
    const y = lotus
      ? surface(cells, x, p.y, height, pondSurface, 12)
      : surface(cells, x, p.y, height, roots[kind], 4, true);
    // 失去支撑或触及火、酸和岩浆后枯死。短暂的浪花或沙粒滑动不会立即拔根。
    if (y < 0) {
      const burn = [Species.Fire, Species.Acid, Species.Lava].includes(ground);
      p.health = clamp(p.health - (burn ? 0.3 : 0.055));
      p.bloom = clamp(p.bloom - 0.12);
      if (!p.health) life.plants.splice(i, 1);
      continue;
    }
    p.y = y;
    let wet = lotus;
    if (!wet && (shower || mode === "rain" || mode === "storm")) {
      wet = true;
      for (let row = 0; row < y; row++) {
        if (cells[(x * height + row) * 4] !== Species.Empty) {
          wet = false;
          break;
        }
      }
    }
    // 沙岸可从浅层水源吸水，隔得太远则要靠降雨补给。
    for (
      let col = Math.max(0, x - 14);
      !wet && col <= Math.min(width - 1, x + 14);
      col++
    ) {
      for (
        let row = Math.max(0, y - 3);
        row < Math.min(height, y + 14);
        row++
      ) {
        if (cells[(col * height + row) * 4] === Species.Water) {
          wet = true;
          break;
        }
      }
    }
    const frozen = lotus && cells[(x * height + y) * 4] === Species.Ice;
    const dormant = frozen || (season === 3 && !pine);
    if (!dormant) {
      const loss = kind === "bamboo" ? 0.009 : 0.005;
      p.moisture = clamp(
        p.moisture + (drought ? -0.08 : wet ? 0.06 : pine ? 0.01 : -loss)
      );
      const thirsty = p.moisture < 0.16;
      p.health = clamp(p.health + (thirsty ? (pine ? -0.003 : -0.026) : 0.04));
      const speed = [1, 1.15, 0.55, 0.22][season];
      if (!thirsty) p.growth = clamp(p.growth + speed * (wet ? 0.018 : 0.01));
    }
    // 花期随季节逐渐过渡。缺水时保留根系，重新浇灌可复苏。
    const inBloom =
      (kind === "peach" && season === 0) || (lotus && season === 1);
    const flowering =
      !dormant &&
      p.moisture >= 0.16 &&
      inBloom &&
      p.growth > 0.65 &&
      p.health > 0.6;
    p.bloom = clamp(p.bloom + (flowering ? 0.045 : -0.06));
  }
}
