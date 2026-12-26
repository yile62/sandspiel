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
