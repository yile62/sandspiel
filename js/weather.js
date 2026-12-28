import { Species } from "../crate/pkg/sandtable";
import { runEvent, strike, surfaceY } from "./nature";

export const modes = {
  off: "关闭",
  cycle: "自然循环",
  sun: "晴天",
  rain: "细雨",
  storm: "雷雨",
  snow: "落雪",
  wind: "起风",
};
export const seasons = ["春", "夏", "秋", "冬"];
export const events = { flood: "洪水", drought: "干旱", volcano: "火山喷发" };

// 旧作品默认不开天气。读档时只接收有限的粒子和有效坐标。
export function createWeather(saved, width = 300, height = 300) {
  const mode = Object.keys(modes).includes(saved?.mode) ? saved.mode : "off";
  const data = mode === "off" ? {} : saved;
  // 关掉天气只暂停空中水分，重开后仍可落回沙盘，不延续雷电和自然事件。
  const water = saved?.mode === "off" ? saved : data;
  const valid = (p) =>
    p &&
    p.x >= 0 &&
    p.x < width &&
    p.y >= 0 &&
    p.y < height &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.y);
  const points = (list) =>
    Array.isArray(list)
      ? list
          .slice(0, 1200)
          .filter(valid)
          .map((p) => ({ ...p }))
      : [];
  const integer = (v, max) =>
    Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
  const state = {
    mode,
    season: integer(data.season, 3),
    time:
      Number.isFinite(data.time) && data.time >= 0 && data.time < 1
        ? data.time
        : 0.5,
    auto: data.auto === true,
    tick: integer(data.tick, Number.MAX_SAFE_INTEGER),
    cloudX: Number.isFinite(data.cloudX) ? data.cloudX % 1 : 0,
    event: Object.keys(events).includes(data.event) ? data.event : "",
    eventTick: integer(data.eventTick, 149),
    bolt:
      valid(data.bolt) && integer(data.bolt.life, 9) ? { ...data.bolt } : null,
    // 晴天反复添水后，云中累计的水量可以超过画布格数。
    moisture: integer(water.moisture, Number.MAX_SAFE_INTEGER),
    // 切到晴天时结束自然降雨，避免旧的降雨状态一直挡住蒸发。
    shower: mode === "cycle" && data.shower === true,
    vapor: points(water.vapor),
    drops: points(water.drops),
  };
  sky(state, width);
  return state;
}

function sky(state, width) {
  const { mode, tick, moisture, season } = state;
  const gust = 0.8 + 0.2 * Math.sin(tick * 0.08);
  state.wind = 0;
  state.cloud = 0.12;
  // 松针与瓦檐共用同一层雪，换成暖天后立即显出原来的枝叶和屋面。
  state.snow = mode === "snow" ? Math.min(1, (tick + 30) / 180) : 0;
  if (mode === "cycle") {
    state.cloud = Math.min(1, moisture / (width * 0.45));
    if (season === 2) state.wind = 0.3;
  } else if (mode === "storm") {
    state.wind = gust * 0.6;
    state.cloud = 1;
  } else if (mode === "rain" || mode === "snow") {
    if (mode === "rain") state.wind = 0.12;
    state.cloud = 0.75;
  } else if (mode === "wind") {
    state.wind = gust;
  }
}

// 从天空向下采样一小部分列，只处理暴露在外的表面，屋檐下的水不会穿墙蒸发。
function surface(state, cells, width, height) {
  const cold = !isThawing(state);
  const sunny = state.time > 0.25 && state.time < 0.75;
  const evaporation =
    (state.mode === "cycle" || state.mode === "sun") &&
    !state.shower &&
    sunny &&
    state.vapor.length < 400;
  if (!evaporation && !cold && !sunny) return;
  const samples = Math.ceil(width / 24);
  for (let k = 0; k < samples; k++) {
    const x = Math.floor(Math.random() * width);
    const base = x * height * 4;
    const y = surfaceY(cells, x, height);
    if (y === height) continue;
    const i = base + y * 4;
    if (!cold && sunny) {
      // 阳光能穿过融水逐层化冰，但不能穿过岩石或屋顶。
      let ice = i;
      const bottom = base + height * 4;
      while (ice < bottom && cells[ice] === Species.Water) ice += 4;
      if (ice < bottom && cells[ice] === Species.Ice) {
        cells[ice] = Species.Water;
        continue;
      }
    }
    if (cells[i] === Species.Water) {
      if (cold) cells[i] = Species.Ice;
      else if (
        evaporation &&
        Math.random() < (state.season === 1 ? 0.8 : 0.45)
      ) {
        cells.fill(0, i, i + 4);
        state.vapor.push({ x, y });
      }
    }
  }
}

function precipitation(state, cells, width, height) {
  const { mode, season, tick } = state;
  // 一份水汽对应一格水，只有抵达云层才可再次降下。
  state.vapor = state.vapor.filter((p) => {
    p.y -= height / 64;
    if (p.y > height * 0.15) return true;
    state.moisture++;
    return false;
  });
  const snow = mode === "snow" || (mode === "cycle" && season === 3);
  let amount =
    mode === "storm" ? 7 : mode === "rain" ? 3 : mode === "snow" ? 2 : 0;
  if (mode === "cycle") {
    // 浅水池也能完成循环，无须攒满一整片雨云。
    if (state.moisture >= width * 0.45 || tick % 270 === 0) state.shower = true;
    if (!state.moisture) state.shower = false;
    if (state.shower) amount = Math.min(state.moisture, width / 100);
  }
  if (state.event === "drought") amount = 0;
  for (let n = 0; n < amount; n++) {
    const x = Math.floor(Math.random() * width);
    const base = x * height * 4;
    let y = 0;
    while (y < height * 0.14 && cells[base + y * 4] === Species.Empty) y++;
    if (!y) continue;
    state.drops.push({ x, y: y - 1, snow });
    if (mode === "cycle") state.moisture--;
  }
  // 雨滴逐格探测落点；雪先落在表面，积成可融化的寒冰。
  state.drops = state.drops.filter((p) => {
    const drift = p.snow ? Math.sin(tick / 13 + p.y / 20) * 0.6 : 0;
    let x = Math.max(0, Math.min(width - 1, p.x + drift + state.wind * 1.7));
    // 阵风可能让雪花横跨两格。逐列检查，遇到薄墙就沿来风侧落下。
    const target = Math.floor(x);
    const start = Math.floor(p.x);
    const direction = Math.sign(target - start);
    for (let col = start; col !== target; col += direction) {
      const i = ((col + direction) * height + Math.floor(p.y)) * 4;
      if (cells[i] !== Species.Empty) {
        x = col;
        break;
      }
    }
    const base = Math.floor(x) * height * 4;
    const end = p.y + height / (p.snow ? 120 : 26);
    for (let y = Math.floor(p.y); y <= Math.floor(end); y++) {
      if (y < height && cells[base + y * 4] === Species.Empty) continue;
      let i = base + (y - 1) * 4;
      while (i >= base && cells[i] !== Species.Empty) i -= 4;
      if (i >= base) {
        cells[i] = p.snow ? Species.Ice : Species.Water;
        cells[i + 1] = 100 + Math.floor(Math.random() * 50);
        cells[i + 2] = 0;
        cells[i + 3] = state.generation;
      } else if (mode === "cycle") state.moisture++;
      return false;
    }
    p.x = x;
    p.y = end;
    return true;
  });
}

// 固定每秒 30 步，昼夜与季节只跟随沙盘时间推进。
export function stepWeather(state, cells, width, height, generation, getTreeTops) {
  if (state.mode === "off") return;
  state.generation = generation;
  state.tick++;
  if (state.auto) {
    state.time += 1 / 1800;
    if (state.time >= 1) {
      state.time--;
      state.season = (state.season + 1) % 4;
    }
  }
  surface(state, cells, width, height);
  precipitation(state, cells, width, height);
  sky(state, width);
  state.cloudX = (state.cloudX + 0.00009 + state.wind * 0.00055) % 1;
  if (state.bolt && --state.bolt.life <= 0) state.bolt = null;
  if (state.mode === "storm" && state.tick % 150 === 18)
    strike(state, cells, width, height, getTreeTops?.());
  if (state.event) {
    runEvent(state, cells, width, height);
    if (++state.eventTick >= 150) state.event = "";
  }
}

// 天气和材料模拟共用同一套结冰条件，未启用天气时保留原来的材料反应。
export function isThawing(state) {
  return state.mode !== "off" && state.mode !== "snow" && state.season !== 3;
}
