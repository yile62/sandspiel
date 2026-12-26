import { Species } from "../crate/pkg";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function boot(width, height) {
  //   for (let r = 0; r <= width * 1.7; r += 28) {
  //     for (let s = 6; s >= 1; s -= 1) {
  //       let rr = r - s * 4;
  //       window.u.paint(width / 2, height / 2, rr + 5, Species.Sand);
  //       window.u.paint(width / 2, height / 2, rr, Species.Empty);
  //       await sleep(16);
  //     }
  //   }

  //   for (let x = 5; x <= width - 5; x += Math.random() * 9) {
  //     window.u.paint(
  //       x,
  //       Math.floor(height - 40 + 20 * Math.sin(x / 50)),
  //       3,
  //       Species.Stone
  //     );
  //     await sleep(2);
  //   }
  for (let x = 5; x <= width - 5; x += 10) {
    // 暂停也要停下开场落沙和播种，清空或切图后则直接结束。
    while (window.paused && !window.stopboot) await sleep(100);
    if (window.stopboot) return;
    window.u.paint(
      x,
      Math.floor(height - 40 + 5 * Math.sin(x / 20)),
      Math.random() * 6 + 10,
      Species.Sand
    );
    // window.u.paint(
    //   width - x,
    //   Math.floor(height - 40 + 5 * Math.sin(x / 20)),
    //   Math.random() * 6 + 10,
    //   Species.Sand
    // );
    await sleep(16);
  }
  for (let x = 40; x <= width - 40; x += 50 + Math.random() * 10) {
    while (window.paused && !window.stopboot) await sleep(100);
    if (window.stopboot) return;
    window.u.paint(
      x,
      Math.floor(height / 2 + 20 * Math.sin(x / 20)),
      6,
      Species.Seed
    );
    await sleep(180);
  }

  //   for (let a = 0; a <= 180; a += 4) {
  //     let x = (width / 3 + 10) * Math.cos(a * (Math.PI / 180));
  //     let y = (height / 3 + 10) * Math.sin(a * (Math.PI / 180));
  //     window.u.paint(width / 2 + x, height / 2 + y, 21, Species.Sand);
  //     window.u.paint(width / 2 - x, height / 2 - y, 21, Species.Sand);
  //     await sleep(8);
  //   }
}
function drawBowl() {
  window.u.paint(h, h, d + 2, Species.Sand);
  window.u.paint(h, h, d - 2, Species.Empty);
}

export { sleep, boot };

export function paintExample(world) {
  // 画例是可继续操作的沙盘，松树、石岸与池水全部由真实材料组成。
  const scale = world.height() / 300;
  const extra = world.width() / scale - 300;
  const paint = (x, y, d, id) =>
    world.paint(Math.round(x * scale), Math.round(y * scale), d * scale, id);
  const branch = (width, points) => {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1];
      const [a, b] = points[i];
      const steps = Math.ceil(Math.hypot(a - x, b - y) * 1.5);
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const d = width * (1 - (i - 1 + t) / points.length);
        paint(x + (a - x) * t, y + (b - y) * t, Math.max(1, d), Species.Wood);
      }
    }
  };
  // 先落主干和侧枝，再用疏密不同的草木点出松针。
  branch(13, [
    [49, 243],
    [44, 202],
    [51, 178],
    [75, 157],
    [78, 140],
    [64, 108],
    [66, 91],
    [83, 70],
    [83, 61],
  ]);
  branch(7, [
    [53, 179],
    [68, 172],
    [93, 175],
    [113, 165],
    [133, 162],
  ]);
  branch(6, [
    [72, 161],
    [57, 150],
    [27, 148],
    [12, 135],
  ]);
  branch(6, [
    [78, 145],
    [89, 132],
    [119, 131],
    [139, 121],
    [147, 109],
  ]);
  branch(5, [
    [70, 118],
    [53, 115],
    [36, 96],
    [23, 90],
  ]);
  branch(5, [
    [65, 104],
    [89, 105],
    [109, 87],
    [119, 83],
  ]);
  branch(4, [
    [66, 91],
    [41, 76],
  ]);
  branch(4, [
    [80, 74],
    [100, 67],
    [106, 51],
  ]);
  branch(6, [
    [47, 221],
    [63, 233],
    [83, 252],
  ]);
  branch(7, [
    [45, 218],
    [36, 224],
    [19, 232],
  ]);
  for (const [x, y, r] of [
    [88, 59, 24],
    [104, 49, 17],
    [42, 76, 27],
    [29, 95, 26],
    [117, 85, 28],
    [145, 113, 29],
    [97, 130, 17],
    [15, 136, 25],
    [43, 147, 13],
    [133, 162, 27],
    [85, 174, 18],
  ]) {
    for (let i = 0; i < r * 1.7; i++) {
      const dx = (Math.random() * 2 - 1) * r;
      const dy = Math.random() * r * 0.38 + 6 - Math.abs(dx) * 0.24;
      if (i % 7 === 0)
        branch(2, [
          [x, y],
          [x + dx * 0.4, y - 1],
          [x + dx, y - dy],
        ]);
      paint(x + dx, y - dy, 3 + Math.random() * 9, Species.Plant);
      paint(x + dx, y - dy - Math.random() * 5, 2, Species.Plant);
    }
  }
  // 宽画幅向右延展湖面，逐格铺底，避免放大后在沙岸留下缝隙。
  for (let column = 0; column < world.width(); column++) {
    const x = column / scale;
    const right = x - extra;
    const hill = Math.max(0, 76 - x * 0.48, (right - 211) * 0.58);
    const shore = 291 - hill + 4 * Math.sin(x / 11);
    const crest = Math.max(
      0,
      68 - Math.abs(right - 277) * 1.61,
      36 - Math.abs(right - 238) * 1.25,
      23 - Math.abs(x - 110) * 1.36
    );
    const top = Math.round(
      shore -
        crest +
        (crest ? 4 * Math.sin(x * 0.41) + 3 * Math.sin(x * 0.17) : 0) +
        Math.random() * 3
    );
    const bank = Math.round(top * scale);
    for (let y = bank; y < world.height(); y++)
      world.paint(
        column,
        y,
        1,
        y < shore * scale ? Species.Stone : Species.Sand
      );
    for (let y = Math.round(249 * scale); y < bank; y++)
      world.paint(column, y, 1, Species.Water);
  }
  for (const x of [7, 22, 34, 73, 87, 291 + extra])
    paint(x, 204, 6, Species.Seed);
  for (let i = 0; i < 23; i++)
    paint(
      188 + 6 * Math.cos(i * 0.18),
      92 + i * 5,
      5 + Math.random() * 8,
      Species.Water
    );
}

// 春塘以真实沙石围出水域。两岸留出沙地与石台，载入后仍能改河道、种植和放鱼。
export function paintPond(cells, width, height) {
  const water = Math.round(height * 0.64);
  const bank = [];
  const column = (x) => Math.round((width * x) / 300);
  const row = (y) => Math.round((height * y) / 300);
  for (let x = 0; x < width; x++) {
    const t = (x * 300) / width;
    const ripple =
      Math.sin(t * 0.12) * 2 +
      Math.sin(t * 0.59) * 0.8 +
      Math.sin(t * 1.65) * 0.5;
    const bed = 261 + 11 * Math.sin(t * 0.063) + ripple;
    const left = 147 + t * 0.5 + Math.max(0, t - 80) * 2.6;
    const right = 153 + (300 - t) * 0.2 + Math.max(0, 228 - t) * 2.5;
    const crag = Math.min(
      132 + Math.max(0, Math.abs(t - 259) - 6) * 1.9,
      174 + Math.abs(t - 225) * 1.6,
      109 + Math.abs(t - 297) * 1.8
    );
    const shelf = Math.min(left, right);
    const rock =
      Math.min(crag, shelf + 7, 185 + Math.abs(t - 87) * 3.2) + ripple * 2.2;
    const shore = Math.round(
      (Math.min(bed, shelf + ripple, rock) * height) / 300
    );
    bank[x] = shore;
    const base = Math.min(bed - 6, shelf + 20 + 9 * Math.sin(t * 0.052));
    for (let y = Math.min(water, shore); y < height; y++) {
      const i = (x * height + y) * 4;
      if (y < shore) cells[i] = Species.Water;
      else if (y >= row(rock) && y < row(base + ripple * 2))
        cells[i] = Species.Stone;
      else cells[i] = Species.Sand;
      cells[i + 1] = 100 + Math.floor(Math.random() * 50);
    }
  }
  const plants = [];
  const animals = [];
  function plant(kind, t, seed, growth = 1) {
    const x = column(t);
    plants.push({
      kind,
      x,
      y: kind === "lotus" ? water : bank[x],
      seed,
      growth,
      bloom: kind === "peach" ? 1 : 0,
      moisture: 1,
      health: 1,
    });
  }
  // 山坡下留泉水滋养竹林与桃树。用固定石墙承重，普通岩石会沉入水中。
  for (const spring of width === 600
    ? [column(27), column(51)]
    : [column(27)]) {
    const top = bank[spring] + 7;
    for (let x = spring - 6; x <= spring + 6; x++) {
      for (let y = top; y <= top + 4; y++) {
        const edge = Math.abs(x - spring) === 6 || y === top || y === top + 4;
        cells[(x * height + y) * 4] = edge ? Species.Wall : Species.Water;
      }
    }
  }
  plant("bamboo", 27, 16);
  plant("peach", 74, 45);
  plant("pine", 259, 8);
  plant("lotus", 117, 23);
  plant("lotus", 189, 32, 0.78);
  if (width === 600) {
    plant("pine", 287, 55, 0.84);
    plant("peach", 51, 39, 0.74);
    plant("lotus", 175, 14);
  }
  function animal(kind, x, y, seed) {
    animals.push({
      kind,
      x: column(x),
      y: row(y),
      seed,
      vx: seed % 2 ? 0.4 : -0.4,
      vy: 0,
    });
  }
  animal("bird", 108, 54, 15);
  animal("bird", 81, 68, 23);
  animal("bird", 66, 45, 17);
  animal("butterfly", 96, 104, 7);
  animal("butterfly", 117, 132, 28);
  animal("fish", 130, 220, 29);
  animal("fish", 157, 236, 52);
  animal("fish", 183, 211, 14);
  for (let i = 0; i < 8; i++)
    animal("firefly", 53 + i * 22, 151 + Math.sin(i * 4) * 19, 25 + i * 31);
  return { tick: 0, plants, animals };
}
