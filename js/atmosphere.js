const turn = Math.PI * 2;
const limit = (n) => Math.min(1, Math.max(0, n));
const seasons = ["#8bbbab", "#7dacc4", "#dea066", "#88a4bd"];
let clouds;

// 叠加不同尺度的墨色，固定纹理并让左右两端相接，云层平移时不会闪烁。
function cloudWash() {
  const paper = document.createElement("canvas");
  paper.width = 512;
  paper.height = 112;
  const ctx = paper.getContext("2d");
  const image = ctx.createImageData(paper.width, paper.height);
  const field = new Float32Array(paper.width * paper.height);
  let seed = 47;
  for (let size = 64; size >= 1; size /= 2) {
    const count = paper.width / size;
    const rows = Math.ceil((paper.height * 2) / size) + 1;
    const values = new Float32Array(count * rows);
    const strength = Math.pow(size / 64, 0.43);
    for (let i = 0; i < values.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      values[i] = (seed / 4294967296 - 0.5) * strength;
    }
    for (let y = 0; y < paper.height; y++) {
      const row = Math.floor((y * 2) / size) * count;
      const dy = ((y * 2) / size) % 1;
      for (let x = 0; x < paper.width; x++) {
        const a = row + Math.floor(x / size);
        const b = (a + 1) % count === 0 ? row : a + 1;
        const dx = (x / size) % 1;
        const top = values[a] * (1 - dx) + values[b] * dx;
        const bottom = values[a + count] * (1 - dx) + values[b + count] * dx;
        field[y * paper.width + x] += top * (1 - dy) + bottom * dy;
      }
    }
  }
  for (let i = 0; i < field.length; i++) {
    const edge = Math.sin(
      (Math.PI * Math.floor(i / paper.width)) / paper.height
    );
    const density = limit((field[i] + edge * 0.67 - 0.39) * 1.5);
    image.data[i * 4] = 56;
    image.data[i * 4 + 1] = 78;
    image.data[i * 4 + 2] = 86;
    image.data[i * 4 + 3] = 255 * density * edge;
  }
  ctx.putImageData(image, 0, 0);
  return paper;
}

function drawSky(ctx, state, width, height) {
  const { mode, season, time, tick, cloud, event } = state;
  const cloudX = state.cloudX ?? (tick * 0.00009) % 1;
  const night = limit(0.5 + Math.cos(time * turn) * 2);
  const dusk = 4 * night * (1 - night);
  const heat = event === "drought" || event === "volcano";
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, heat ? "#d88146" : seasons[season]);
  sky.addColorStop(0.69, "#fbf7ea00");
  ctx.fillStyle = sky;
  ctx.globalAlpha = 0.44;
  ctx.fillRect(0, 0, width, height);
  if (cloud > 0) {
    const overcast = ctx.createLinearGradient(0, 0, 0, height);
    overcast.addColorStop(0, "#34505e");
    overcast.addColorStop(1, "#8fa3b200");
    ctx.fillStyle = overcast;
    ctx.globalAlpha = cloud * (mode === "storm" ? 0.78 : 0.41);
    ctx.fillRect(0, 0, width, height);
  }
  if (night > 0) {
    const blue = ctx.createLinearGradient(0, 0, 0, height);
    blue.addColorStop(0, "#152938");
    blue.addColorStop(0.65, "#405868");
    blue.addColorStop(1, "#889691");
    ctx.fillStyle = blue;
    // 给底层的墨烟留出透光量，夜晚和导出的画作都能看到烟雾。
    ctx.globalAlpha = night * 0.8;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#fff5d6";
    for (let i = 1; i < 64; i++) {
      ctx.globalAlpha = night * (0.48 + 0.22 * Math.sin(tick / 40 + i));
      ctx.fillRect(
        (i * 137.1) % width,
        (i * i * 7.13) % (height * 0.56),
        height / 650,
        height / 650
      );
    }
  }
  if (dusk > 0) {
    const amber = ctx.createLinearGradient(0, 0, 0, height);
    amber.addColorStop(0, "#f7b67b00");
    amber.addColorStop(0.49, "#efa46d");
    amber.addColorStop(1, "#f8ecce00");
    ctx.globalAlpha = dusk;
    ctx.fillStyle = amber;
    ctx.fillRect(0, 0, width, height);
  }
  // 日月分别沿弧线升落，在晨昏时渐入、渐出。
  for (const moon of [false, true]) {
    const arc = ((time + (moon ? 0.5 : 1)) % 1) - 0.25;
    const light = moon ? limit(2 * night - 1) : limit(2 * (1 - night));
    if (light <= 0) continue;
    const x = (0.06 + 1.76 * arc + 0.17 * Math.sin(arc * turn)) * width;
    const y = (0.52 - Math.sin(arc * turn) * 0.36) * height;
    const radius = height * 0.046;
    const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 3.2);
    glow.addColorStop(0, moon ? "#fff4c861" : "#ffb97e65");
    glow.addColorStop(1, "#f9e6bc00");
    const strength = light * (1 - cloud) ** 2;
    ctx.globalAlpha = strength;
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 4, y - radius * 4, radius * 8, radius * 8);
    ctx.fillStyle = moon ? "#fff3d2" : "#ca482b";
    ctx.globalAlpha = 0.46 * strength;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(
        x + (Math.sin(i * 3) * radius) / 26,
        y + (Math.cos(i * 5) * radius) / 20,
        radius,
        0,
        turn
      );
      ctx.fill();
    }
  }
  if (cloud > 0) {
    if (!clouds) clouds = cloudWash();
    // 用已累积的位移平铺云层，接缝落在完整像素上，变风速也不会跳帧。
    const left =
      (Math.round(cloudX * ctx.canvas.width) * width) / ctx.canvas.width;
    ctx.globalAlpha = cloud * (mode === "storm" ? 0.9 : 0.64);
    ctx.drawImage(clouds, left - width, 0, width, height * 0.29);
    ctx.drawImage(clouds, left, 0, width, height * 0.29);
  }
  if (mode === "wind") {
    ctx.lineWidth = height / 580;
    ctx.strokeStyle = night > 0.5 ? "#d3eaec" : "#477976";
    for (let i = 0; i < 12; i++) {
      const t = (cloudX * 24 + i * 0.39) % 1;
      const x = (1.2 * t - 0.2) * width;
      const y = height * (0.2 + ((i * 0.37) % 0.6));
      ctx.globalAlpha = 0.48 * Math.sin(t * Math.PI);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + width * 0.1,
        y - height * 0.02,
        x + width * 0.2,
        y
      );
      ctx.stroke();
    }
  }
  return night;
}

// 闪电的笔锋沿固定折线落到实际着火格，亮度随余辉消退。
function drawBolt(ctx, bolt, height) {
  const { x, y, life } = bolt;
  const top = Math.min(y, height * 0.13);
  const start = x + height * 0.067;
  ctx.beginPath();
  ctx.moveTo(start, top);
  for (let i = 1; i < 26; i++) {
    const t = i / 26;
    const bend = Math.sin(i * 1.1) * 0.018 + Math.sin(i * 32) * 0.009;
    const px = start + (x - start) * t + bend * height;
    const py = top + (y - top) * t;
    ctx.lineTo(px, py);
    if (i % 7 === 0) {
      const dx = (i % 2 ? 1 : -1) * height * 0.034;
      ctx.lineTo(px + dx, py + height * 0.025);
      ctx.lineTo(px + dx * 1.5, py + height * 0.065);
      ctx.moveTo(px, py);
    }
  }
  ctx.lineTo(x, y);
  ctx.globalAlpha = life / 9;
  ctx.strokeStyle = "#657ba45c";
  ctx.lineWidth = height / 95;
  ctx.stroke();
  ctx.strokeStyle = "#fffbe2";
  ctx.lineWidth = height / 300;
  ctx.stroke();
}

export function drawAtmosphere(canvas, state, width, height) {
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  let night = 0;
  if (state.mode !== "off") {
    night = drawSky(ctx, state, width, height);
    const unit = height / 300;
    // 沿用模拟格坐标。雨丝从落点向来风方向延伸，不穿入材料下方。
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const drop of state.drops) {
      if (drop.snow) continue;
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - state.wind * 2 * unit, drop.y - 6 * unit);
    }
    ctx.globalAlpha = 0.76;
    ctx.lineWidth = unit * 0.69;
    ctx.strokeStyle = night > 0.5 ? "#d3eaec" : "#447182";
    ctx.stroke();
    ctx.beginPath();
    for (const drop of state.drops) {
      if (!drop.snow) continue;
      ctx.moveTo(drop.x + unit, drop.y);
      ctx.arc(drop.x, drop.y, unit, 0, turn);
    }
    ctx.strokeStyle = "#83a6b5";
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = night > 0.5 ? "#d3eaec" : "#73989e";
    ctx.lineWidth = unit * 1.5;
    ctx.beginPath();
    for (const { x, y } of state.vapor) {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 2 * unit, y + 2 * unit, x, y + 4 * unit);
    }
    ctx.stroke();
    if (state.bolt) drawBolt(ctx, state.bolt, height);
  }
  ctx.restore();
  return night;
}
