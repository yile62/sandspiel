import { Species } from "../crate/pkg/sandtable";
import { lifeTools } from "./ecology";

export const challenges = [
  {
    id: "canal",
    name: "引水入池",
    goal: "用橡皮横擦左上木闸的下端，把水引入右下石池。",
    tools: [Species.Empty, Species.Wall],
  },
  {
    id: "fire",
    name: "山谷灭火",
    goal: "用粗笔在火焰上方浇水，淹没三处火源，等余火熄灭。",
    tools: [Species.Water],
  },
  {
    id: "forest",
    name: "沿溪造林",
    goal: "在溪边沙岸种下松、竹、桃各一株，缺水时浇灌，等它们长大。",
    tools: ["pine", "bamboo", "peach", Species.Water],
  },
];

const hearths = [65, 150, 235];
const trees = lifeTools.filter((tool) =>
  ["pine", "bamboo", "peach"].includes(tool.id)
);

// 三关均使用独立的 300 格地图。布景和判定读取同一份材料，水和火都由引擎推进。
export function setupChallenge(level, cells, life) {
  function fill(x, top, bottom, type, rb = 0) {
    for (let y = top; y < bottom; y++) {
      const i = (x * 300 + y) * 4;
      cells[i] = type;
      cells[i + 1] = 100 + ((23 * x + y * 37) % 50);
      cells[i + 2] = rb;
    }
  }

  for (let x = 0; x < 300; x++) {
    const ripple = Math.round(3 * Math.sin(x * 0.14) + Math.sin(x * 0.67));
    let ground;
    if (level.id === "canal") {
      // 左高右低，木闸紧贴石坡。右池没有水源，只能靠上游来水。
      ground =
        Math.round(
          Math.min(
            126 + Math.max(0, x - 105) * 1.45,
            265,
            142 + Math.max(0, 254 - x) * 6
          )
        ) + ripple;
      if (x < 98) fill(x, 70, ground, Species.Water);
      else if (x <= 106) fill(x, 59, ground, Species.Wood);
    } else if (level.id === "fire") {
      const distance = Math.min(
        ...hearths.map((center) => Math.abs(x - center))
      );
      ground = Math.round(212 - Math.max(0, distance - 24) * 1.9);
      if (distance > 24) ground += ripple;
      if (x >= 22 && x <= 40) ground = 173;
      // 三个复制器持续点火。水封住出火口后，余焰才会彻底熄灭。
      if (distance <= 10) {
        fill(x, 210, 212, Species.Cloner, Species.Fire);
        fill(x, 192 + ripple, 210, Species.Fire);
      }
    } else {
      // 沙岸在溪水两侧略微隆起，留下可直接取水的栽种带。
      const distance = Math.abs(x - 150);
      ground =
        distance < 38
          ? 252 + ripple
          : Math.round(195 - (distance - 38) * 0.5) + ripple;
      if (distance < 38) fill(x, 198, ground, Species.Water);
    }
    const cut = ground + 16 + ripple * 2;
    fill(x, ground, cut, level.id === "forest" ? Species.Sand : Species.Stone);
    fill(x, cut, 300, level.id === "forest" ? Species.Stone : Species.Sand);
    if (
      (level.id === "canal" && x === 261) ||
      (level.id === "fire" && x === 33)
    ) {
      life.plants.push({
        kind: "pine",
        x,
        y: ground,
        seed: 17,
        growth: 0.86,
        bloom: 0,
        moisture: 1,
        health: 1,
      });
    }
  }
  life.animals.push(
    { kind: "bird", x: 148, y: 53, vx: 0.6, vy: 0, seed: 23 },
    { kind: "bird", x: 177, y: 41, vx: 0.6, vy: 0, seed: 49 }
  );
  if (level.id === "canal") {
    life.plants.push({
      kind: "lotus",
      x: 32,
      y: 70,
      seed: 23,
      growth: 1,
      health: 1,
      moisture: 1,
      bloom: 0,
    });
    life.animals.push({
      kind: "fish",
      x: 61,
      y: 93,
      vx: -0.4,
      vy: 0,
      seed: 12,
    });
  }
  if (level.id === "forest")
    life.animals.push(
      { kind: "fish", x: 134, y: 215, vx: 0.4, vy: 0, seed: 21 },
      { kind: "fish", x: 160, y: 236, vx: -0.4, vy: 0, seed: 19 },
      { kind: "butterfly", x: 230, y: 131, vx: -0.2, vy: 0, seed: 6 }
    );
}

export function challengeProgress(level, cells, life) {
  if (level.id === "canal") {
    // 只统计下游池底，擦掉水源或铺石墙都不能计作蓄水。
    let water = 0;
    for (let x = 181; x < 236; x++) {
      for (let y = 222; y < 270; y++) {
        if (cells[(x * 300 + y) * 4] === Species.Water) water++;
      }
    }
    const percent = Math.min(100, Math.floor((water * 100) / 500));
    return { done: percent === 100, text: "石池蓄水 " + percent + "%" };
  }
  if (level.id === "fire") {
    let covered = 0;
    for (const x of hearths) {
      let wet = 0;
      for (let col = x - 11; col <= x + 11; col++) {
        if (cells[(col * 300 + 209) * 4] === Species.Water) wet++;
      }
      if (wet === 23) covered++;
    }
    if (covered < 3) return { done: false, text: "封住火源 " + covered + "/3" };
    // 树木仍在冒火时，即使两簇火苗之间短暂空白也不能提前通关。
    if (life.plants.some((p) => p.burn))
      return { done: false, text: "等待余火熄灭" };
    for (let i = 0; i < cells.length; i += 4) {
      if (cells[i] === Species.Fire)
        return { done: false, text: "等待余火熄灭" };
    }
    return { done: true, text: "三处火源已熄灭" };
  }
  // 重复栽种同一树种不累计，干枯的苗木浇水后可以重新计入。
  let grown = 0;
  let dry;
  for (const tree of trees) {
    const plants = life.plants.filter((p) => p.kind === tree.id);
    if (
      plants.some(
        (p) =>
          !p.burn && p.growth >= 0.75 && p.health >= 0.7 && p.moisture >= 0.16
      )
    )
      grown++;
    else if (plants.length && plants.every((p) => p.moisture < 0.16))
      dry = tree.name;
  }
  return {
    done: grown === 3,
    text: (dry ? dry + "缺水 " : "成活树种 ") + grown + "/3",
  };
}
