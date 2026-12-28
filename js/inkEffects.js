import { Species } from "../crate/pkg/sandtable";

const wet = (id) => id === Species.Water || id === Species.Brine;

// 重彩特效只读材料。按列轮流采样，避免每帧复制整幅地图或调用模拟的随机数。
export function createInkEffects() {
  const waves = [];
  const sparks = [];
  let previous;
  let tick = 0;
  let seed = 79;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function step(cells, width, height, wind = 0) {
    const dirty = waves.length || sparks.length;
    if (previous?.length !== width * height) {
      previous = new Uint8Array(width * height);
      waves.length = sparks.length = tick = 0;
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      const p = waves[i];
      // 水位退下或水面结冰后，涡纹随之消退，不能悬在空中。
      if (++p.age >= 24 || (p.pool && !wet(cells[p.contact * 4])))
        waves.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += wind * 0.76 + p.dx + 0.18 * Math.sin(p.age * 0.48);
      p.y -= p.rise * (1 - p.age / p.life);
      if (++p.age >= p.life || p.y < 0) sparks.splice(i, 1);
    }

    // 小图每次查看一半的列，大图查看四分之一。轮换起点，让两岸都能溅起水花。
    const stride = width > 300 ? 4 : 2;
    let flares = 0;
    for (let n = 0; n < width; n += stride) {
      const x = (tick * 73 + n) % width;
      let trail = 0;
      for (let y = 0, k = x * height; y < height; y++, k++) {
        const id = cells[k * 4];
        const wasWet = previous[k];
        previous[k] = wet(id);
        const exposed = y > 0 && cells[k * 4 - 4] === Species.Empty;
        if (
          previous[k] &&
          !wasWet &&
          exposed &&
          tick >= stride &&
          y + 1 < height &&
          waves.length < 12
        ) {
          const below = cells[k * 4 + 4];
          const pool = previous[k + 1] && wet(below);
          if (pool || (trail && below && !wet(below))) {
            addWave(waves, cells, x, y, width, height, pool, trail);
          }
        }
        // 低八位是上次采样时本格上方八格的水迹，可区分落水和池水缓慢上涨。
        trail = ((trail << 1) | wasWet) & 255;
        if (
          sparks.length < 36 &&
          flares < 3 &&
          (id === Species.Fire ||
            id === Species.Ember ||
            id === Species.Lava) &&
          exposed &&
          random() < 0.32
        ) {
          sparks.push({
            x: x + 0.5,
            y,
            age: 0,
            dx: (random() - 0.5) * 0.72,
            rise: 0.64 + random() * 0.9,
            life: 14 + Math.floor(random() * 17),
          });
          flares++;
        }
      }
    }
    tick++;
    return !!(dirty || waves.length || sparks.length);
  }

  function draw(ctx) {
    ctx.save();
    ctx.lineCap = "round";
    for (const p of waves) drawWave(ctx, p);
    for (const p of sparks) {
      const t = p.age / p.life;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = "#d5481e";
      ctx.lineWidth = (1 - t) * 1.16;
      ctx.beginPath();
      ctx.moveTo(p.x - p.dx * 2, p.y + p.rise * 1.8);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.fillStyle = "#ffe291";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 0.68 - 0.42 * t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return { step, draw };
}

function drawWave(ctx, p) {
  const t = p.age / 24;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.dir, 1);
  ctx.strokeStyle = "#dafaf4";
  ctx.globalAlpha = 0.94 * (1 - t);
  ctx.lineWidth = 0.7 - 0.35 * t;
  if (p.pool) {
    // 短弧向外舒展，靠岸一侧留白。涡线随水势从内圈松开。
    const r = Math.min(p.span, 1 + 10 * t);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.24, 0, -0.6, 1.42);
    if (!p.bank) {
      ctx.moveTo(-r, 0);
      ctx.ellipse(0, 0, r, r * 0.24, 0, Math.PI, 1.7 * Math.PI);
    }
    ctx.stroke();
    if (p.eddy) {
      ctx.beginPath();
      for (let i = 0; i <= 28; i++) {
        const angle = i * 0.34 + t * 4.8;
        const radius = i * (0.09 + t * 0.04);
        ctx.lineTo(
          4 + radius * Math.cos(angle),
          3.8 + 0.74 * radius * Math.sin(angle)
        );
      }
      ctx.stroke();
    }
  }

  // 同一束飞沫以不同初速抛出，水珠到达最高点后落回水面。
  if (p.splash && p.age < 14) {
    for (let i = 0; i < 5; i++) {
      const u = p.age / (10 + i);
      if (u >= 1) continue;
      const x =
        (i % 2 || p.bank ? 1 : -1) *
        (1.5 + 1.8 * i) *
        u *
        Math.min(1, p.span / 10);
      const y = -4 * (9 - i * 1.2) * u * (1 - u);
      ctx.beginPath();
      ctx.ellipse(x, y, 0.48, 0.9, x * 0.12 * (1 - 2 * u), 0, 2 * Math.PI);
      ctx.fillStyle = "#fffdf0";
      ctx.fill();
      ctx.strokeStyle = "#3396a8";
      ctx.lineWidth = 0.34;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 只在有支撑的水面落笔。沿当前水柱检查到首个空隙，空中下落的水团不会冒出涡纹。
function addWave(waves, cells, x, y, width, height, pool, trail) {
  if (waves.some((p) => Math.abs(p.x - x) < 10 && Math.abs(p.y - y) < 8))
    return;
  const contact = x * height + y + 1;
  const drift = cells[(contact - 1) * 4 + 1] & 1 ? -1 : 1;
  let dir = drift;
  let span = 10;
  let bank = false;
  let eddy = false;
  if (pool) {
    const end = (x + 1) * height;
    let bottom = contact;
    while (bottom < end && wet(cells[bottom * 4])) bottom++;
    if (bottom < end && cells[bottom * 4] === Species.Empty) return;

    // 窄渠中浪纹止于岸边，水花反弹向开阔的一侧。
    let left = 0;
    let right = 0;
    while (
      left < 10 &&
      x > left &&
      wet(cells[(contact - (left + 1) * height) * 4])
    )
      left++;
    while (
      right < 10 &&
      x + right + 1 < width &&
      wet(cells[(contact + (right + 1) * height) * 4])
    )
      right++;
    span = Math.max(left, right);
    if (!span) return;
    bank = Math.min(left, right) < 6;
    if (left !== right) dir = left > right ? -1 : 1;
    if (!bank) span = Math.min(left, right);

    // 只有足够深的水面且两股水流迎面相遇或被岸壁折回时才绘制漩涡。
    if (span >= 8 && bottom - contact > 6) {
      const center = contact + dir * height * 4;
      const counter = cells[center * 4 + 1] & 1 ? -1 : 1;
      eddy =
        (bank || (trail && counter !== drift)) && wet(cells[(center + 6) * 4]);
    }
  }
  waves.push({
    x: x + 0.5,
    y: y + 1,
    age: 0,
    dir,
    span,
    bank,
    eddy,
    pool,
    contact,
    splash: span >= 3 && (trail || bank),
  });
}
