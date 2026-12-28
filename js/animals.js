import { Species } from "../crate/pkg/sandtable";

const space = {
  fish: [8, 4],
  bird: [8, 5],
  butterfly: [3, 3],
  firefly: [1, 1],
};

// 轮廓只取自下方的固定笔画。摆尾和振翅改变画笔朝向，无需每帧重新解析路径。
const animalPaths = new Map();

// 只在连续水域或空处落笔。检查整个身体的范围，薄墙和孤立水滴不能穿过。
export function isHabitat(kind, x, y, cells, width, height) {
  if (!Array.isArray(space[kind])) return false;
  const [rx, ry] = space[kind];
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (!(cx >= rx && cx < width - rx && cy >= ry && cy < height - ry))
    return false;
  const medium = kind === "fish" ? Species.Water : Species.Empty;
  for (let i = cx - rx; i <= cx + rx; i++) {
    for (let j = cy - ry; j <= cy + ry; j++) {
      if (cells[(i * height + j) * 4] !== medium) return false;
    }
  }
  return true;
}

// 与天空层采用相同的晨昏过渡。白天的萤火虫仍可见，但不点灯。
function nightfall(weather) {
  if (weather.mode === "off") return 0;
  const light = Math.cos(weather.time * 2 * Math.PI);
  return Math.max(0, Math.min(1, 0.5 + light * 2));
}

// 蝶寻最近的花冠，萤火虫在草木间低飞。花位跟随植株生长。
function forage(a, plants, phase) {
  let distance = Infinity;
  let target;
  for (const p of plants) {
    // 着火时花冠还在，昆虫也应改寻别处。
    if (p.burn || p.health <= 0 || p.growth < 0.1) continue;
    let rise = 12;
    if (a.kind === "butterfly") {
      if (p.bloom < 0.1 || (p.kind !== "peach" && p.kind !== "lotus")) continue;
      rise = p.kind === "peach" ? 49 : 20;
    }
    const x = p.x - a.x;
    const y = p.y - a.y - rise * (0.08 + p.growth * 0.92);
    const d = x * x + y * y;
    if (d < distance) {
      distance = d;
      target = { x, y };
    }
  }
  if (!target) return;
  const dx = target.x + 10 * Math.cos(phase);
  const dy = target.y + 7 * Math.sin(phase);
  const norm = Math.max(10, Math.hypot(dx, dy));
  return { x: dx / norm, y: dy / norm };
}

export function stepAnimals(life, cells, width, height, weather) {
  const night = nightfall(weather);
  for (const a of life.animals) {
    const canMove = (x, y) => isHabitat(a.kind, x, y, cells, width, height);
    const fish = a.kind === "fish";
    // 水位骤降时随水下潜。原地干涸、结冰或被覆盖时暂隐，复原后继续活动。
    if (!canMove(a.x, a.y)) {
      const drop = fish && waterBelow(a, cells, width, height);
      if (!drop) {
        a.hidden = true;
        continue;
      }
      a.y += drop;
    }
    if (a.hidden) a.hidden = false;
    const phase = (a.seed % 997) + life.tick * 0.025;
    const direction = Math.sign(a.vx) || (a.seed % 2 ? 1 : -1);
    let dx = direction;
    let dy = Math.sin(phase) * 0.46;
    let speed = 0.38 + Math.sin(phase * 0.57) * 0.1;
    if (a.kind === "bird") {
      // 燕子在上空滑翔，夜深放慢。
      speed = 0.95 - night * 0.8;
      dy += (height * 0.26 - a.y) / height;
    } else if (!fish) {
      const butterfly = a.kind === "butterfly";
      const target = forage(a, life.plants, phase);
      dx = target ? target.x : Math.sin(phase * 0.7) + direction * 0.4;
      dy = (target ? target.y : dy) + 0.3 * Math.sin(phase * 4);
      speed = butterfly ? 0.43 - night * 0.36 : 0.09 + night * 0.2;
      if (butterfly && weather.mode !== "off" && weather.season === 3)
        speed = 0.06;
    }
    if (!fish) dx += (weather.wind || 0) * 0.33;

    // 每步每个方向至多一格，沿墙保留切向速度，避免斜穿拐角。
    const vx = a.vx * 0.87 + dx * speed * 0.13;
    const vy = a.vy * 0.87 + dy * speed * 0.13;
    a.vx = Math.max(-1, Math.min(1, vx));
    a.vy = Math.max(-1, Math.min(1, vy));
    if (canMove(a.x + a.vx, a.y)) a.x += a.vx;
    else a.vx *= -1;
    if (canMove(a.x, a.y + a.vy)) a.y += a.vy;
    else a.vy *= -1;
  }
}

function wash(ctx, color, path, edge = 0) {
  let shape = animalPaths.get(path);
  if (!shape) {
    shape = new Path2D(path);
    animalPaths.set(path, shape);
  }
  if (edge) {
    ctx.strokeStyle = "#101d26";
    ctx.lineWidth = edge;
    ctx.stroke(shape);
  }
  ctx.fillStyle = color;
  ctx.fill(shape);
}

function dab(ctx, color, x, y, rx, ry = rx, tilt = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function koi(ctx, t, seed, rich) {
  const scarlet = rich ? "#bc2019" : "#cb442c";
  const red = seed % 2 ? scarlet : rich ? "#ed4816" : "#de6535";
  const sway = Math.sin(t * 0.28);
  // 给转向和摆尾留出水域，贴近岸边时鱼尾仍在水内。
  ctx.scale(0.88, 0.88);
  // 尾鳍先铺淡墨，再用一笔朱砂提亮缘线。
  ctx.save();
  ctx.translate(-3, 0);
  ctx.rotate(sway * (rich ? 0.32 : 0.26));
  // 摆到两端时尾鳍略收拢，沿鳍骨拖出金线和两缕留白。
  if (rich) ctx.scale(1, 1 - 0.22 * sway * sway);
  wash(
    ctx,
    rich ? "#ffda8c" : "#f7e4c6cf",
    "M1 -1Q-2 -.3 -5.4 -2.6Q-5 -.7 -3 .1Q-5 1 -5.7 2.3Q-2.6 2.1 1 .8Z",
    rich ? 0.75 : 0
  );
  wash(
    ctx,
    rich ? red : "#d45b36ae",
    "M1 -.8Q-1 0 -5 -2.3L-2 .2Q-3.3 1 -5.6 2.2Q-3 1.8 1 .5"
  );
  if (rich) {
    wash(
      ctx,
      "#fff6d3",
      "M0 0Q-2 -.2 -5 -2L-2 -.3ZM0 .2Q-2 1.3 -5.5 2.1L-2 1.5Z"
    );
  }
  ctx.restore();
  dab(ctx, "#304a5240", 2, 1.1, 4.9, 1.9);
  dab(ctx, "#fff2d4c0", 1.2, 2, 2.1, 0.9, -0.6 + sway * 0.15);
  dab(ctx, "#ffe3bdcf", 1, -2, 1.7, 0.85, 0.7 - sway * 0.15);
  const body = ctx.createLinearGradient(0, -2.3, 0, 2.3);
  body.addColorStop(0, rich ? "#ffc463" : "#f6e3b9d4");
  body.addColorStop(0.39, "#fff9e7");
  body.addColorStop(1, rich ? "#b6c7b0" : "#ede7ceeb");
  wash(
    ctx,
    body,
    "M-4.6 0C-1 -1 1.5 -3.8 5.9 -2Q9 -.5 7.2 .9C4.6 3.9 0 1.2 -4.6 0",
    rich ? 0.86 : 0
  );
  wash(ctx, red, "M3 -2.25Q5.9 -2.9 7.3 -.98Q5.8 -.75 5.4 .7Q3.2 1.1 3.5 -.5Z");
  wash(ctx, red, "M-4 .1Q-2 .1 -1.2 -1.1Q.8 -2.3 1 -.7Q2 0 1 1.3Q.1 .9 -.9 1Z");
  dab(ctx, red + "88", 1.55, -1.41, 0.9, 0.62, 0.45);
  if (seed % 3)
    dab(ctx, rich ? "#1e2833" : "#474337ce", 2.1, 0.73, 0.85, 0.58, -0.5);
  if (rich) {
    wash(
      ctx,
      "#fa9b2a",
      "M-3 .4Q-.2 -.1 2 .42Q.1 .36 1 1.4L-1 .91ZM4 -1.8Q6 -2.1 6.9 -1L5 -1.3Z"
    );
    wash(
      ctx,
      "#761a18",
      "M4.8 1.8Q2.85 .9 4 -.64Q3.7 .95 4.8 1.8M-3 -.3Q-.8 .1 .6 -1Q.2 .35 -3 -.3"
    );
  }
  dab(ctx, "#fff3e379", 2.4, -1.46, 2.8, 0.29, -0.22);
  wash(ctx, "#9e523f87", "M5 1.7Q4 1.3 4 .05Q4.3 1.24 5 1.7");
  dab(ctx, "#292e2a", 6.38, -0.44, 0.49);
  dab(ctx, "#fffcde", 6.5, -0.59, 0.14);
}

function swallow(ctx, t, rich) {
  // 两翅错开收展，燕尾分叉留白。
  const flap = Math.sin(t * 0.36);
  ctx.save();
  ctx.scale(1, 0.62 + 0.38 * flap);
  wash(
    ctx,
    rich ? "#255a6a" : "#506369cf",
    "M.8 .2Q-.2 -4 -4 -7.4Q.9 -5.8 3 .1"
  );
  ctx.restore();
  wash(
    ctx,
    rich ? "#101724" : "#253539",
    "M-9 -2.1Q-3 .7 .5 -.99Q4 -2.4 5 -2.1Q6 -2 6.7 -.9L8.6 -.6L6.3 -.23Q4.5 2 0 1Q-4 .8 -9 3Q-7 1 -5 .2Z"
  );
  wash(ctx, "#fff3da", "M-1 .54Q4 -.93 5.7 -.08Q3 2 -1 .54");
  dab(ctx, rich ? "#eb4218" : "#bc4d35", 5.45, -0.18, 0.96, 0.46, -0.27);
  dab(ctx, "#fff8e5", 5.54, -1.42, 0.2);
  ctx.rotate(flap * 0.45);
  const ink = ctx.createLinearGradient(-8, -5, -1, 0);
  ink.addColorStop(0, rich ? "#166173" : "#294852a9");
  ink.addColorStop(0.8, rich ? "#0c1623" : "#172d38");
  // 飞羽随着翅根一同旋转，背部的青光和飞白随振翅伸缩。
  if (rich) ctx.scale(1, 0.88 + 0.15 * flap);
  wash(ctx, ink, "M2 .4Q-2 -6.5 -9 -6Q-5 -4.8 -4 -1.9L-5.2 -2.4Q-3 .2 .8 1Z");
  wash(ctx, "#324e59b8", "M-8.8 -5.5Q-4 -3.1 -3 -1.1L-5.8 -3.4Z");
  wash(ctx, "#79939887", "M-8 -5.7Q-2.7 -5 .7 -.1Q-3.6 -4.15 -8 -5.7");
  if (rich) {
    wash(
      ctx,
      "#0a1726",
      "M-9 -6Q-4 -7 1.6 -.12Q-4 -6.3 -9 -6M-7 -4.7L-1 .35Q-3 -.6 -7 -4.7"
    );
    wash(
      ctx,
      "#92cdc7",
      "M-8.7 -5.8Q-4 -5.5 -1 -1.72Q-5 -5.2 -8.7 -5.8M-4.1 -2.6L-.1 0L-3.6 -2.7Z"
    );
  }
}

function wings(ctx, t, seed, rich) {
  const gold = rich ? "#ffae22" : "#e98c2c";
  const wing = seed % 2 ? gold : rich ? "#68d4b1" : "#e7b940";
  ctx.rotate(0.98);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * (0.63 + 0.36 * Math.sin(t * 0.59)), 1);
    wash(
      ctx,
      rich ? "#141823" : "#533925",
      "M0 .7Q2 3.7 3.39 2Q4 .64 2.39 0Q5 -1.5 4.5 -4Q.73 -3.4 0 .7"
    );
    dab(ctx, wing, 1.9, -1.25, 2.03, 0.94, -0.73);
    dab(ctx, rich ? "#ee4c20" : "#f4bb49", 1.98, 1.03, 1.28, 0.91, 0.46);
    if (rich)
      wash(
        ctx,
        "#421925",
        "M0 0L3.68 -2.9L2.4 -1.4L2.6 -.5L2 -1L0 .4L3 1.63L2.9 1.2Z"
      );
    wash(ctx, "#8d4319ab", "M0 .4Q2 -1.8 3 -2.1Q1.8 -1.3 0 .4");
    dab(ctx, "#fff5cfbf", 2.3, -1.96, 0.94, 0.18, -0.73);
    dab(ctx, "#fff3bb", 3.75, -3.04, 0.31);
    wash(ctx, "#513721", "M0 -.69Q0 -2 1.65 -3.1Q.6 -2 0 -.69");
    ctx.restore();
  }
  dab(ctx, "#392c23", 0, 0, 0.38, 1.82);
}

function lantern(ctx, t, night, rich) {
  const glow = night * (0.65 + 0.35 * Math.sin(t * 0.15));
  if (glow > 0) {
    const halo = ctx.createRadialGradient(-1, 0, 0, -1, 0, 7 + glow * 3);
    halo.addColorStop(0, "#fbffa6");
    halo.addColorStop(0.26, rich ? "#fdd535cd" : "#f2ed739e");
    halo.addColorStop(1, rich ? "#96ed7b00" : "#e4fabc00");
    ctx.save();
    ctx.globalAlpha *= glow;
    ctx.fillStyle = halo;
    ctx.fillRect(-11, -10, 20, 20);
    dab(ctx, "#fff5ac", -3.1, 0, 1.7, 0.26);
    dab(ctx, "#fff5ac", -6, 0, 0.36);
    ctx.restore();
  }
  dab(ctx, rich ? "#122936" : "#374339d6", 0, 0, 1.44, 0.77);
  dab(
    ctx,
    rich ? "#7bc6af" : "#8a8c67df",
    -0.4,
    -0.7,
    1.2,
    0.44,
    0.53 + Math.sin(t) * 0.47
  );
  dab(ctx, night ? "#ffffba" : "#dda33b", -0.93, 0, 0.68 + glow * 0.43);
}

export function drawAnimals(ctx, life, weather, rich = false) {
  const night = nightfall(weather);
  for (const a of life.animals) {
    if (a.hidden) continue;
    const t = life.tick + (a.seed % 997);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.scale(a.vx < 0 ? -1 : 1, 1);
    const tilt = Math.atan2(a.vy, Math.abs(a.vx) + 0.2) * 0.57;
    ctx.rotate(a.kind === "fish" ? Math.max(-0.1, Math.min(0.1, tilt)) : tilt);
    if (a.kind !== "firefly") ctx.globalAlpha *= 1 - 0.3 * night;
    if (rich) ctx.lineJoin = "round";
    if (a.kind === "fish") koi(ctx, t, a.seed, rich);
    if (a.kind === "bird") swallow(ctx, t, rich);
    if (a.kind === "butterfly") wings(ctx, t, a.seed, rich);
    if (a.kind === "firefly") lantern(ctx, t, night, rich);
    ctx.restore();
  }
}

// 和荷叶一样只跟随附近 12 格的水位。逐行检查整个鱼身，不能穿过薄墙或冰层。
function waterBelow(a, cells, width, height) {
  const [rx, ry] = space.fish;
  const x = Math.floor(a.x);
  const y = Math.floor(a.y);
  if (x < rx || x >= width - rx || y < ry) return 0;
  let depth = 0;
  // 下潜一格后原来的最上沿已经离开，水面刚结的一层薄冰不挡住下方的水。
  for (let row = y - ry + 1; row < height && row <= y + ry + 12; row++) {
    let full = true;
    for (let col = x - rx; col <= x + rx; col++) {
      const id = cells[(col * height + row) * 4];
      if (id === Species.Empty) full = false;
      else if (id !== Species.Water) return 0;
    }
    depth = full ? depth + 1 : 0;
    if (depth === 2 * ry + 1) return row - y - ry;
  }
  return 0;
}
