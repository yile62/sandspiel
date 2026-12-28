const turn = Math.PI * 2;
const limit = (n) => Math.min(1, Math.max(0, n));
const pigments = {
  bark: "#493833",
  umber: "#885738",
  ink: "#1c3733",
  pine: "#27544b",
  jade: "#508168",
  grass: "#89994c",
  moss: "#afb572",
  gold: "#dda447",
  rose: "#bd3450",
  blush: "#eb7880",
  pearl: "#ffdacf",
  white: "#fff7e2",
};

// 同纸面一起入夜，保留淡彩的明暗层次。
function palette(time) {
  const night = limit(0.5 + Math.cos(time * turn) * 2);
  if (!night) return pigments;
  const colors = {};
  for (const name in pigments) {
    const hex = pigments[name];
    colors[name] =
      "#" +
      [0.48, 0.32, 0.15]
        .map((weight, i) => {
          const channel = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
          return Math.round(channel * (1 - weight * night))
            .toString(16)
            .padStart(2, "0");
        })
        .join("");
  }
  return colors;
}

function brushes(ctx) {
  function dot(x, y, w, h, ink, angle = 0) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, turn);
    ctx.fill();
  }
  // 从落笔到收锋，让竹叶、花瓣和枝梢共用轻重不同的曲线。
  function brush(x, y, dx, dy, width, ink, bend = 0) {
    const scale = 1 / (Math.hypot(dx, dy) || 1);
    const nx = -dy * scale;
    const ny = dx * scale;
    const cx = x + dx * 0.45 + nx * bend;
    const cy = y + dy * 0.45 + ny * bend;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(cx + nx * width, cy + ny * width, x + dx, y + dy);
    ctx.quadraticCurveTo(cx - nx * width, cy - ny * width, x, y);
    ctx.fill();
  }
  // 枝干的首尾保持圆润，在转折处接起下一笔。
  function stroke(x, y, dx, dy, width, ink, bend = 0) {
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * 0.5 + bend, y + dy * 0.5, x + dx, y + dy);
    ctx.stroke();
  }

  return { ctx, dot, brush, stroke };
}

// 同一幅画里的上千朵小花和松针只描一遍，再按每簇大小盖印。
function stamp(color, season, pine, snow) {
  const paper = document.createElement("canvas");
  paper.width = paper.height = 48;
  const { ctx, dot, brush } = brushes(
    paper.getContext("2d", { willReadFrequently: true })
  );
  ctx.translate(24, 24);
  ctx.scale(16, 16);
  if (pine) {
    dot(0, 0, 1.12, 0.74, color.pine + "9a");
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.42;
      brush(
        0,
        0.24,
        Math.sin(a) * 1.31,
        -Math.cos(a) * 1.31,
        0.16,
        j % 2 ? color.ink + "cb" : color.jade + "d9"
      );
    }
    dot(
      0,
      -0.65,
      0.75,
      0.41,
      (season === 3 ? color.white : color.grass) + "60"
    );
    // 把积雪画在松针印模的上沿，让每簇针叶随枝条长大、覆雪。
    if (snow) {
      ctx.globalAlpha = snow;
      dot(-0.1, -0.66, 1.03, 0.22 + snow * 0.32, color.white + "bf", -0.08);
      dot(0.15, -0.83, 0.75, 0.13 + snow * 0.31, color.white, 0.18);
      brush(-1.15, -0.59, 1.28, -0.19, 0.41, color.white, -0.5);
    }
  } else {
    dot(0, 0, 1.3, 1.15, color.blush + "51", 0.37);
    for (let p = 0; p < 5; p++) {
      const a = (p * turn) / 5 + 0.33;
      dot(
        Math.cos(a) * 0.6,
        Math.sin(a) * 0.6,
        0.61,
        0.44,
        (p % 2 ? color.blush : color.pearl) + "cf",
        a
      );
    }
    dot(0, 0, 0.35, 0.33, color.rose + "d9");
    dot(-0.12, -0.15, 0.1, 0.13, color.gold);
  }
  return paper;
}

export function drawPlants(ctx, life, weather) {
  const season = weather.mode === "off" ? 0 : weather.season;
  const color = palette(weather.mode === "off" ? 0.5 : weather.time);
  const height = { pine: 0.92, bamboo: 0.92, peach: 0.82, lotus: 1 };
  // 每株各自用种子定形，落叶与开花都不会挪动枝条。
  let seed;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const tools = { ...brushes(ctx), random, color, season, snow: weather.snow };
  const { dot, brush } = tools;
  for (const plant of life.plants) {
    const { x, y, kind, growth, bloom, health } = plant;
    seed = plant.seed;
    tools.live = limit((health - 0.1) * 1.4);
    tools.bloom = bloom * tools.live;
    const opacity = ctx.globalAlpha;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = "round";
    const size = (0.08 + 0.92 * growth) * (0.94 + random() * 0.1);
    const direction = random() < 0.5 ? 1 : -1;
    // 子叶与新枝交替显现，刚落下的种子也能看清。
    if (growth < 0.22) {
      ctx.globalAlpha *= limit((0.22 - growth) / 0.08);
      dot(0, -0.8, 2.1, 1, color.umber, -0.25);
      brush(0, 0, 0, -4, 0.9, color.pine);
      brush(0, -3, 4, -2, 1.8, color.grass, -1);
      brush(0, -3, -3, -1.2, 1.6, color.jade, 1);
    }
    if (growth > 0.06) {
      ctx.globalAlpha = opacity * limit((growth - 0.06) / 0.08);
      ctx.scale(
        direction * size * (0.84 + 0.32 * random()),
        size * height[kind]
      );
      ctx.transform(1, 0, random() * 0.34 - 0.17, 1, 0, 0);
      if (kind === "lotus") lotus(tools);
      else if (kind === "bamboo") bamboo(tools);
      else tree(tools, kind === "pine");
    }
    ctx.restore();
  }
}

// 松枝横展，桃枝上扬。主干折处加赭色飞白，末梢再分叉。
function tree(tools, pine) {
  const { ctx, random, brush, dot, color, season } = tools;
  if (pine && !tools.needles)
    tools.needles = stamp(color, season, true, tools.snow);
  if (!pine && tools.bloom && !tools.flower)
    tools.flower = stamp(color, season, false);
  const trunk = pine
    ? "M-10 .5Q-2 -2 -5 -15L1 -25Q2 -30 .5 -35L5.8 -43L4 -51L10 -63L5.8 -51L8 -42L3.4 -35Q5 -31 5 -23L-.6 -14Q-.5 -2 8 0L2 -.3L4 .9Z"
    : "M-9 .5Q1 -1 .7 -13L-2 -23L-9 -34L-3 -42L-7 -51L-1 -60L-5 -51L-.6 -42L-5.6 -34L2 -24Q7 -14 4 -6Q4 -2 9 0L1 -1L-3 .7Z";
  // 每根大枝从主干上的起点伸向树冠，末端略微错开。
  const boughs = pine
    ? [
        [3, -24, -24, -29],
        [3, -24, 25, -35],
        [2, -35, -17, -42],
        [7, -43, 26, -48],
        [5, -51, -7, -53],
        [10, -62, 11, -62],
      ]
    : [
        [0, -23, 27, -39],
        [-7, -34, -31, -44],
        [-7, -34, 16, -51],
        [-2, -42, -20, -56],
        [-6, -51, 10, -62],
        [-2, -58, -4, -64],
      ];
  const wood = pine ? color.ink : color.bark;
  ctx.fillStyle = wood;
  const outline = new Path2D(trunk);
  ctx.fill(outline);
  const sign = pine ? -1 : 1;
  ctx.save();
  ctx.clip(outline);
  brush(-1, -0.5, sign * 3, -14, 2.1, color.umber + "c0", sign * 2.8);
  brush(-0.4, 0, sign * 2, -11, 0.42, color.moss + "78", sign * 2.6);
  brush(sign * 3, -14, -sign * (pine ? 6 : 3), -10, 2, color.umber + "b9");
  for (let i = 0; i < 8; i++) {
    dot(
      sign * (random() * 4),
      -2 - random() * 9,
      0.35 + random() * 0.96,
      0.54,
      color.grass + "b0",
      -0.5
    );
  }
  ctx.restore();
  function branch(x, y, tx, ty, w, tip) {
    const dx = tx - x;
    const dy = ty - y;
    const bend = random() * 5 - 2.5;
    branchStroke(ctx, x, y, dx, dy, bend, w, tip, wood);
    if (w > 1.2) {
      branchStroke(
        ctx,
        x,
        y - w * 0.15,
        dx,
        dy,
        bend,
        w * 0.38,
        0,
        color.umber + "9e"
      );
      dot(x + w * 0.33, y - 1, w * 0.26, w * 0.14, color.grass + "9b", -0.5);
    }
    return bend;
  }
  for (const [i, [x, y, endX, endY]] of boughs.entries()) {
    const tx = endX + random() * 5 - 2.5;
    const ty = endY + random() * 4 - 2;
    const mx = (x + tx) / 2;
    const my = (y + ty) / 2 + random() * 5;
    const joint = 1.72 - i * 0.15;
    branch(x, y, mx, my, 3.16 - i * 0.33, joint);
    const bend = branch(mx, my, tx, ty, joint, 0.5);
    for (let j = 0; j < 3; j++) {
      const sx = mx + ((tx - mx) * j) / 2 + (j === 1 ? bend * 0.5 : 0);
      const sy = my + ((ty - my) * j) / 2;
      const dx = Math.sign(tx - mx) * ((j - 1) * 5 + random() * 5 - 2);
      const dy = -3 - random() * (pine ? 4 : 8);
      branchStroke(ctx, sx, sy, dx, dy, dx * 0.3, 1.12, 0, wood);
      if (pine) pineSpray(tools, sx + dx, sy + dy);
      else peachTwig(tools, sx, sy, dx, dy);
    }
  }
}

function pineSpray({ ctx, random, live, needles }, x, y) {
  for (let i = -2; i <= 2; i++) {
    const cx = x + (i * 2.6 + random() - 0.5) * live;
    const cy = y + (Math.abs(i) * 0.77 - random() * 3.5) * live;
    const radius = (2.5 + random() * 2.6) * live * 1.5;
    if (radius)
      ctx.drawImage(needles, cx - radius, cy - radius, radius * 2, radius * 2);
  }
}

function peachTwig(tools, x, y, dx, dy) {
  const { ctx, random, brush, color, live, bloom, season, flower } = tools;
  for (let i = 0; i < 4; i++) {
    const t = i / 4;
    const sx = x + dx * t + 0.6 * dx * t * (1 - t);
    const sy = y + dy * t;
    const vx = (i % 2 ? 1 : -1) * (2 + random() * 5);
    const vy = -1 - random() * 5;
    brush(sx, sy, vx, vy, 0.57, color.bark, vx * 0.15);
    for (let j = 0; j < 3; j++) {
      const px = sx + vx * j * 0.5;
      const py = sy + vy * j * 0.5;
      const r = random();
      if (r < bloom) {
        const radius = (0.9 + r * 1.65) * 1.5;
        ctx.drawImage(flower, px - radius, py - radius, radius * 2, radius * 2);
      } else if (season !== 3 && r < live * (season === 2 ? 0.57 : 1)) {
        brush(
          px,
          py,
          vx * (0.76 + r * 0.6),
          vy + j * 2.4 - r * 3,
          1.7 + 0.9 * r,
          season === 2
            ? color.gold + "c5"
            : r > 0.55
            ? color.jade + "de"
            : color.grass + "de",
          vx * 0.4
        );
      }
    }
  }
}

// 竹节向两侧错开，失水时缩短竹叶，保留枝干。
function bamboo({ random, dot, brush, color, live, stroke }) {
  for (const lean of [-1, 1, 0]) {
    const stem = live > 0.25 ? (lean ? color.jade : color.pine) : color.umber;
    const step = lean === 0 ? 9 : 5 + random() * 3;
    let x = lean * 4,
      y = 0;
    for (let i = 0; i < 7; i++) {
      const dx = lean * (1 + i * 0.37) + random() - 0.5;
      const w = (lean ? 1.6 : 2.2) - i * 0.16;
      stroke(x, y, dx, -step, w * 0.82, stem);
      brush(x - w * 0.23, y, dx, -step, w * 0.24, color.moss + "aa");
      x += dx;
      y -= step;
      dot(x, y, w * 0.77, 0.51, color.ink, dx * 0.1);
      if (i < 2) continue;
      const side = (i % 2 ? 1 : -1) * (lean || 1);
      const spread = side * (5 + random() * 7);
      const lift = -3 - random() * 4;
      brush(x, y, spread, lift, 0.79, stem, side * -3);
      for (let j = 0; j < 8; j++) {
        const t = (j + 2) * 0.1;
        const length = (5 + random() * 6) * live;
        const angle = -1.3 + t * 1.7 + (j % 2 ? 0.6 : -0.7) + random() * 0.7;
        const shade = random();
        if (length > 0.5)
          brush(
            x + spread * t,
            y + lift * t - 5 * t * (1 - t),
            side * Math.cos(angle) * length,
            Math.sin(angle) * length,
            (1.2 + shade) * Math.sqrt(live),
            shade > 0.5 ? color.pine + "dd" : color.jade + "cf",
            -side * length * 0.28
          );
      }
    }
  }
}

function lotus({ random, dot, brush, color, live, bloom, stroke, season }) {
  const stem = live > 0.25 ? color.jade : color.umber;
  for (const [x, y, w] of [
    [-9, -10, 8],
    [10, -6, 7],
    [-3, -2, 9],
  ]) {
    stroke(0, 0, x, y, 0.58, stem, 1.4);
    const radius = w * (0.36 + 0.64 * live);
    const leaf = live > 0.25 ? (x > 0 ? color.jade : color.pine) : color.umber;
    dot(x, y, radius, radius * 0.36, leaf + "d9");
    for (let i = 0; i < 13; i++) {
      const a = (i * turn) / 13;
      const dx = Math.cos(a) * radius;
      const dy = Math.sin(a) * radius * 0.37;
      dot(
        x + dx * 0.79,
        y + dy * 0.79,
        radius * 0.3,
        radius * 0.12,
        (i % 3 ? leaf : stem) + "af",
        Math.sin(a) * 0.15
      );
      brush(x, y, dx, dy, 0.32, color.moss + "a9");
    }
    dot(x, y, 0.8, 0.36, color.moss);
  }
  const x = random() * 5;
  stroke(0, 0, x, -19, 0.66, stem, 1.5);
  // 春夏先结花苞，秋冬花谢后留下莲蓬。
  if (bloom < 0.04) {
    if (season < 2 && live > 0.25) {
      brush(x, -18, 1, -5, 3.3, color.grass, 0.6);
      brush(x, -18, 1, -5.6, 2.2, color.moss, -0.3);
      return;
    }
    dot(x, -19, 2.2, 1.5, stem, 0.26);
    dot(x, -19.75, 2.3, 0.84, color.grass, 0.26);
    for (let i = -1; i <= 1; i++)
      dot(x + i, -19.9 + i * 0.26, 0.34, 0.2, color.ink);
    return;
  }
  stroke(-3, 0, -8, -15, 0.54, stem, -2);
  brush(-11, -15, -1, -5, 3, color.rose);
  brush(-11, -15, -2, -5, 2, color.blush, -0.8);
  for (let i = -4; i <= 4; i++) {
    const dx = i * bloom * 2.02;
    const dy = -8 + Math.abs(i) * bloom * 1.43;
    brush(x, -18, dx, dy, 3.3, color.rose + "d9", i * 0.58);
    brush(x, -18, dx * 0.98, dy * 0.91, 2.8, color.blush, i * 0.48);
    brush(x, -18, dx * 0.91, dy * 0.72, 2, color.pearl + "c7", i * 0.44);
  }
  for (const side of [-1, 1]) {
    brush(x, -17, side * 6.5 * bloom, -2.6, 2.6, color.rose + "cf", side * 2.5);
    brush(
      x,
      -17,
      side * 6.1 * bloom,
      -2.4,
      2.2,
      color.pearl + "d3",
      side * 2.2
    );
  }
  for (let i = -3; i <= 3; i++)
    dot(
      x + i * bloom,
      -19.5 - Math.cos(i * 0.71) * 1.2,
      0.44,
      0.59,
      color.gold
    );
}

// 沿枝条首尾的切线转动笔锋，根部按笔，梢端提笔。分叉沿用同一条弧线。
function branchStroke(ctx, x, y, dx, dy, bend, width, tip, ink) {
  const cx = x + dx * 0.5 + bend;
  const cy = y + dy * 0.5;
  const tx = x + dx;
  const ty = y + dy;
  const start = (width * 0.5) / (Math.hypot(cx - x, cy - y) || 1);
  const end = (tip * 0.5) / (Math.hypot(tx - cx, ty - cy) || 1);
  const ax = (y - cy) * start;
  const ay = (cx - x) * start;
  const bx = (cy - ty) * end;
  const by = (tx - cx) * end;
  const mx = (ax + bx) * 0.6;
  const my = (ay + by) * 0.6;
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(x + ax, y + ay);
  ctx.quadraticCurveTo(cx + mx, cy + my, tx + bx, ty + by);
  ctx.lineTo(tx - bx, ty - by);
  ctx.quadraticCurveTo(cx - mx, cy - my, x - ax, y - ay);
  ctx.fill();
}
