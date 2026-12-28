import { Species } from "../crate/pkg/sandtable";
import { editBuilding } from "./architecture";
import { surfaceY } from "./nature";

// 在可编辑的春塘上布景，动植物、建筑和水面都沿用普通地图的模拟。
export function setupSeason(scene, cells, width, height, life, buildings) {
  const water = Math.round(height * 0.64);
  const bamboo = life.plants.find((p) => p.kind === "bamboo");
  const peach = life.plants.find((p) => p.kind === "peach");
  if (scene === "spring") {
    // 以实际树梢定位，宽地图上也让燕子和蝴蝶靠近枝头。
    const birds = life.animals.filter((a) => a.kind === "bird");
    for (const [i, bird] of birds.entries()) {
      bird.x = bamboo.x + 21 * i - 9;
      bird.y = bamboo.y - 73 - (i % 2) * 13;
    }
    for (const a of life.animals) {
      if (a.kind !== "butterfly") continue;
      a.x = peach.x + (a.vx > 0 ? 15 : -18);
      a.y = peach.y - (a.vx > 0 ? 56 : 42);
    }
    return { mode: "cycle", season: 0, time: 0.52 };
  }

  life.plants = life.plants.filter((p) => p.kind !== "lotus");
  for (const p of life.plants) p.bloom = 0;
  if (scene === "summer") {
    // 荷叶错落铺在水面上，留出锦鲤游动的水域。
    const flowers = width === 600 ? 9 : 5;
    for (let i = 0; i < flowers; i++) {
      life.plants.push({
        kind: "lotus",
        x: Math.round(width * (0.35 + (0.33 * i) / (flowers - 1))),
        y: water,
        seed: 23 + i * 17,
        growth: i % 3 === 0 ? 0.79 : 1,
        bloom: 1,
        moisture: 1,
        health: 1,
      });
    }
    life.animals = life.animals.filter(
      (a) => a.kind === "fish" || a.kind === "firefly"
    );
    for (let i = 0; i < 6; i++) {
      life.animals.push({
        kind: "firefly",
        x: Math.round(width * (0.3 + i * 0.08)),
        y: water - 34 - 26 * Math.sin(i * 2.2),
        vx: 0.15,
        vy: 0,
        seed: 89 + i * 41,
      });
    }
    return { mode: "sun", season: 1, time: 0.97 };
  }

  if (scene === "autumn") {
    life.animals = life.animals.filter(
      (a) => a.kind === "fish" || a.kind === "bird"
    );
    // 左岸的地下水可继续滋养秋树，桥下不砌实墙，保留通水的拱洞。
    bamboo.kind = "peach";
    bamboo.seed = 76;
    for (const [kind, t] of [
      ["bridge", 0.46],
      ["wheel", 0.685],
    ]) {
      editBuilding(
        buildings,
        kind,
        Math.round(width * t),
        water,
        cells,
        width,
        height
      );
    }
    life.leaves = [];
    // 预先吹落几片叶子，打开画例就能看见空中和水面的不同轨迹。
    for (let tick = 1; tick <= width; tick++) {
      const weather = { mode: "wind", season: 2, tick, wind: 0.8 };
      stepLeaves(cells, width, height, weather, life);
    }
    return { mode: "wind", season: 2, time: 0.56, tick: width };
  }

  life.animals = life.animals.filter((a) => a.kind === "fish");
  life.plants = life.plants.filter((p) => p.kind === "pine");
  life.plants.push({ ...bamboo, kind: "pine", seed: 38, growth: 0.87 });
  // 沿左岸削坡、补齐亭基。积雪与融水仍可落到真实地面上。
  const x = Math.round(width * 0.23);
  const y = surfaceY(cells, x, height);
  for (let col = x - 19; col <= x + 19; col++) {
    const top = surfaceY(cells, col, height);
    for (let row = Math.min(y, top); row < Math.max(y + 2, top); row++) {
      const i = (col * height + row) * 4;
      cells[i] = row < y ? Species.Empty : Species.Brick;
      cells[i + 1] = row < y ? 0 : 120;
    }
  }
  editBuilding(buildings, "pavilion", x, y, cells, width, height);
  const drops = Array.from({ length: 76 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height * 0.34,
    snow: true,
  }));
  return { mode: "snow", season: 3, time: 0.5, drops };
}

// 落叶是随风运动的景物，不占用水格。擦掉水面会继续下落，遇到岸边或新画的墙就停下。
export function stepLeaves(cells, width, height, weather, life) {
  const { leaves, plants } = life;
  const { tick, wind } = weather;
  // 只有秋风能吹落新叶。停风后，已离枝的叶片继续落向地面或水面。
  const autumnWind = weather.mode === "wind" && weather.season === 2;
  if (autumnWind && tick % 18 === 0 && leaves.length < 24) {
    const trees = plants.filter(
      (p) => p.kind === "peach" && !p.burn && p.growth > 0.5 && p.health > 0.3
    );
    if (trees.length) {
      const tree = trees[(tick / 18) % trees.length];
      leaves.push({
        x: tree.x + 11 + 12 * Math.sin(tick),
        y: tree.y - tree.growth * (43 + 9 * Math.cos(tick)),
        seed: tick,
        floating: false,
      });
    }
  }
  for (let i = leaves.length - 1; i >= 0; i--) {
    const leaf = leaves[i];
    const phase = tick * 0.1 + leaf.seed;
    const x =
      leaf.x + 0.63 * wind + (leaf.floating ? 0 : 0.35 * Math.cos(phase));
    const y = leaf.y + 0.56 + 0.18 * Math.sin(phase);
    const base = Math.floor(x) * height * 4;
    let row = Math.floor(leaf.y);
    // 水车落水会泛起波纹，叶片随小浪抬高，不能穿过墙或厚水层。
    for (
      let n = 0;
      n < 3 && row > 0 && cells[base + row * 4] === Species.Water;
      n++
    )
      row--;
    if (
      x < 0 ||
      x >= width ||
      row < 0 ||
      row >= height - 1 ||
      cells[base + row * 4] !== Species.Empty
    ) {
      leaves.splice(i, 1);
      continue;
    }
    const below = cells[base + (row + 1) * 4];
    leaf.floating = below === Species.Water;
    if (!leaf.floating && below !== Species.Empty) {
      leaves.splice(i, 1);
      continue;
    }
    leaf.x = x;
    leaf.y = leaf.floating ? row + 0.7 : y;
  }
}

export function drawLeaves(ctx, life, rich = false) {
  for (const p of life.leaves) {
    const tilt = Math.sin(life.tick * 0.11 + p.seed);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.floating ? tilt * 0.1 : tilt * 0.95);
    // 枝梢上的叶片翻卷，触水后贴着水面舒展，叶尖沿用树叶的收锋。
    ctx.scale(1, p.floating ? 0.5 : 0.85 + tilt * 0.15);
    const red = p.seed % 5 < 2;
    const vermilion = rich ? "#dd3414" : "#cb442c";
    const gold = rich ? "#f2ad1c" : "#dda447";
    ctx.fillStyle = red ? vermilion : gold;
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.quadraticCurveTo(-0.8, -3.2, 3.5, -0.4);
    ctx.quadraticCurveTo(-0.4, 2.8, -3, 0);
    if (rich) {
      // 以深色勾边，背光半叶压暗，叶脉随翻卷一同收窄。
      ctx.lineWidth = 0.72;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#4e1f17";
      ctx.stroke();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.quadraticCurveTo(-0.4, 2.8, 3.5, -0.4);
      ctx.fillStyle = red ? "#8f2011" : "#d74c16";
    }
    ctx.fill();
    ctx.strokeStyle = rich ? "#ffdc81" : "#885738b3";
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(-4, 0.55);
    ctx.quadraticCurveTo(-2.5, -0.45, 1.7, -0.23);
    ctx.stroke();
    ctx.restore();
  }
}
