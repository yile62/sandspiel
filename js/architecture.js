import { Species } from "../crate/pkg/sandtable";
import { connected } from "./nature";

export const buildingTools = [
  ["pavilion", "亭台", "#af4030", "点岸边的沙地或石台建亭，夜里檐下亮灯。"],
  ["tower", "楼阁", "#505a5e", "点地面建三层楼阁，屋顶上方要留足空间。"],
  ["bridge", "小桥", "#56847e", "点河面架起石拱桥，水流和游鱼可从桥下通过。"],
  ["wheel", "水车", "#94702f", "点水面架水车，向右上方提水。水位降下后停转。"],
].map(([id, name, color, tip]) => ({ id, name, color, tip }));

export const demolishTool = {
  id: "demolish",
  name: "移除",
  tip: "点建筑即可拆除，原有材料和生物会保留。",
};

// 锚点在底座中央，两侧各留半宽。放置、点选与存档校验沿用同一范围。
const bounds = {
  pavilion: [29, 49],
  tower: [30, 78],
  bridge: [42, 26],
  wheel: [25, 34],
};
const limit = 16;
const turn = Math.PI * 2;
const burnTime = 120;
const fallTime = 24;
const groundMaterials = [
  Species.Stone,
  Species.Wall,
  Species.Sand,
  Species.Wood,
  Species.Brick,
  Species.Soil,
  Species.Clay,
];
// 瓦垄、桥栏、水斗的笔画数量固定。转动与位移沿用画布变换，复用原路径。
const buildingPaths = new Map();

export function createBuildings(saved, width = 300, height = 300) {
  if (!Array.isArray(saved)) return [];
  const buildings = [];
  for (const item of saved.slice(0, limit)) {
    if (typeof item?.kind !== "string" || !Object.hasOwn(bounds, item.kind))
      continue;
    const { kind, x, y, phase = 0 } = item;
    const [radius, rise] = bounds[kind];
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < radius ||
      x >= width - radius ||
      y < rise ||
      y >= height
    )
      continue;
    if (kind === "wheel") {
      if (!Number.isInteger(phase) || phase < 0 || phase >= 360) continue;
      buildings.push({ kind, x, y, phase });
    } else {
      // 撤销与读档保留正在燃烧、倒塌的进度，旧作品默认完好。
      const b = { kind, x, y };
      const { burn, fire, damp, fall } = item;
      if (Number.isInteger(fall) && fall > 0 && fall < fallTime) b.fall = fall;
      if (
        Number.isInteger(burn) &&
        burn > 0 &&
        burn <= burnTime &&
        Number.isInteger(fire) &&
        fire >= 0 &&
        fire % 2 === 0 &&
        fire < buildingShape(kind).timber.length
      ) {
        b.burn = burn;
        b.fire = fire;
      } else if (Number.isInteger(damp) && damp > 0 && damp <= 48) {
        b.damp = damp;
      }
      buildings.push(b);
    }
  }
  return buildings;
}

export function editBuilding(buildings, kind, x, y, cells, width, height) {
  if (kind === "remove") {
    for (let i = buildings.length - 1; i >= 0; i--) {
      const b = buildings[i];
      const [radius, rise] = bounds[b.kind];
      if (Math.abs(x - b.x) <= radius && y >= b.y - rise && y <= b.y + 6) {
        buildings.splice(i, 1);
        return;
      }
    }
    return "请点要移除的建筑。";
  }
  const tool = buildingTools.find((t) => t.id === kind);
  if (
    !tool ||
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    y < 0 ||
    y >= height
  )
    return "请点画布内。";
  if (buildings.length >= limit) return "已有 16 座建筑，请先移除一座。";
  const [radius, rise] = bounds[kind];
  if (x < radius || x >= width - radius) return "离画框太近，请往中间挪一些。";
  // 仅吸附到落点附近的地面或水面，搭建和拆除都不改动原材料。
  const at = (row) => cells[(x * height + row) * 4];
  let row = y;
  while (row < height && row < y + 28 && at(row) === Species.Empty) row++;
  while (row > 0 && row > y - 28 && at(row - 1) !== Species.Empty) row--;
  if (row >= height || row < rise || at(row - 1) !== Species.Empty)
    return tool.tip;
  const ground = at(row);
  const supported =
    ground === Species.Water
      ? kind === "wheel" || kind === "bridge"
      : groundMaterials.includes(ground) && kind !== "wheel";
  if (!supported) return tool.tip;
  if (kind === "bridge" && !hasSupport({ kind, x, y: row }, cells, height))
    return tool.tip;
  if (
    buildings.some(
      (b) =>
        Math.abs(x - b.x) < radius + bounds[b.kind][0] - 4 &&
        row - rise < b.y &&
        row > b.y - bounds[b.kind][1]
    )
  )
    return "这里已有建筑，请留出间距。";
  if (kind === "tower" || kind === "pavilion") {
    // 只检查屋顶与梁柱实际占用的位置，保留亭下空隙和两侧坡地。
    const { roof, timber } = buildingShape(kind);
    const walls = [Species.Wall, Species.Brick, Species.Wood, Species.Glass];
    for (const points of [roof, timber]) {
      for (let i = 0; i < points.length; i += 2) {
        const col = x + points[i];
        const level = row + points[i + 1];
        if (walls.includes(cells[(col * height + level) * 4]))
          return "这里有墙体挡住屋顶或梁柱，请换个位置。";
      }
    }
  }
  buildings.push(
    kind === "wheel" ? { kind, x, y: row, phase: 0 } : { kind, x, y: row }
  );
}

// 建筑按生态时钟更新。静止且完好的建筑不必每帧重绘。
export function stepBuildings(buildings, cells, width, height, generation = 0) {
  let changed = false;
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (b.kind !== "wheel") {
      if (
        !b.fall &&
        b.kind !== "bridge" &&
        stepTimber(b, cells, height, generation)
      )
        changed = true;
      // 刚失去地基时允许流沙重新填上空隙，烧断后则无法复原。
      if (b.burn === burnTime || b.fall >= 6 || !hasSupport(b, cells, height)) {
        changed = true;
        b.fall = (b.fall || 0) + 1;
        if (b.fall === fallTime) {
          for (let dx = -15; dx <= 15; dx += 3) {
            const k = ((b.x + dx) * height + b.y - 2) * 4;
            if (cells[k] === Species.Empty)
              cells.set(
                [b.burn ? Species.Ash : Species.Stone, 120, 0, generation],
                k
              );
          }
          buildings.splice(i--, 1);
        }
      } else if (b.fall) {
        delete b.fall;
        changed = true;
      }
      continue;
    }
    // 每经过一个水斗，将一格原水搬到右侧出水口，不覆盖已有材料。
    const { x, y } = b;
    if (x < 5 || x + 24 >= width || y < 26 || y >= height) continue;
    let source = -1;
    // 从出水槽高度检查冰层，涨水或冰下留有空隙时也不能隔冰取水。
    for (let col = x - 5; source < 0 && col <= x + 5; col++) {
      for (let row = y - 26; row <= Math.min(y + 4, height - 1); row++) {
        const i = (col * height + row) * 4;
        if (cells[i] === Species.Ice) break;
        if (row < y - 1 || cells[i] === Species.Empty) continue;
        if (cells[i] === Species.Water) source = i;
        break;
      }
    }
    if (source < 0) continue;
    changed = true;
    b.phase = (b.phase + 2) % 360;
    if (b.phase % 24 >= 2) continue;
    // 提水途中或水槽里有遮挡时保留原水，等下一斗再试。
    let col = Math.floor(source / (height * 4));
    let row = y - 26;
    while (row < y - 1) {
      const material = cells[(col * height + row) * 4];
      if (material !== Species.Empty && material !== Species.Water) break;
      row++;
    }
    if (row < y - 1) continue;
    while (
      col <= x + 24 &&
      cells[(col * height + y - 26) * 4] === Species.Empty
    )
      col++;
    if (col <= x + 24) continue;
    const outlet = ((x + 24) * height + y - 26) * 4;
    cells.copyWithin(outlet, source, source + 4);
    cells.fill(0, source, source + 4);
  }
  return changed;
}

// 建筑沿用沙盘坐标。晨昏只改变墨色和灯光，避免切换时辰后屋檐晃动。
export function drawBuildings(ctx, buildings, weather, rich = false) {
  const night =
    weather.mode === "off"
      ? 0
      : Math.max(0, Math.min(1, 0.5 + 2 * Math.cos(weather.time * turn)));
  // 重彩用石绿釉瓦与朱漆梁柱，夜里压低瓦石的明度，窗格仍透出灯色。
  const ink = rich ? "#101c27" : "#253c3b";
  const timber = rich ? "#48201c" : "#6b3f30";
  const cinnabar = rich ? "#d43a19" : "#a33926";
  const gold = rich ? "#efa936" : "#cf9946";
  const stone = rich
    ? `rgb(${221 - 114 * night},${195 - 71 * night},${142 - 16 * night})`
    : `rgb(${195 - 65 * night},${188 - 44 * night},${165 - 25 * night})`;
  const tile = rich
    ? `rgb(${27 - 9 * night},${121 - 59 * night},${114 - 42 * night})`
    : `rgb(${83 - 31 * night},${102 - 31 * night},${97 - 24 * night})`;
  const light = rich
    ? `rgb(255,${224 - 51 * night},${134 - 69 * night})`
    : `rgb(${236 + 13 * night},${213 - 33 * night},${158 - 68 * night})`;
  function paint(path, fill, stroke, weight = 0.45) {
    let shape = buildingPaths.get(path);
    if (!shape) {
      shape = new Path2D(path);
      buildingPaths.set(path, shape);
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = weight;
      ctx.stroke(shape);
    }
  }
  function dot(x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, turn);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function lantern(x, y) {
    if (night) {
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 9);
      glow.addColorStop(0, "#ffb642a0");
      glow.addColorStop(1, "#ffb64200");
      ctx.save();
      ctx.globalAlpha *= night;
      dot(x, y, 9, 9, glow);
      ctx.restore();
    }
    ctx.fillStyle = timber;
    ctx.fillRect(x - 0.25, y - 5, 0.5, 5);
    ctx.fillStyle = gold;
    ctx.fillRect(x - 0.36, y + 2, 0.72, 3);
    dot(x, y, 2.25, 2.8, night > 0.5 ? "#fb7633" : "#c73522");
    dot(x - 0.55, y, 1.13, 2.4, night > 0.5 ? "#ffe494" : "#e76836");
    dot(x, y + 2.6, 1.05, 0.42, timber);
    dot(x, y - 2.6, 1.05, 0.42, timber);
    if (rich) {
      ctx.save();
      ctx.translate(x, y);
      paint("M-1.3 -2.4Q-3 0 -1.3 2.4M1 -2.4Q3 0 1 2.4", null, "#831907", 0.65);
      paint("M0 3.7L.8 7L-.2 6L-.7 7Z", cinnabar);
      dot(-0.6, -0.6, 0.55, 1.28, light);
      ctx.restore();
    }
  }
  // 檐口两端上挑，瓦垄从正脊向两侧放开，檐下用深墨压一道阴影。
  function roof(y, scale, top) {
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(scale, scale);
    const glaze = ctx.createLinearGradient(0, -17, 0, 1);
    glaze.addColorStop(0, ink);
    glaze.addColorStop(0.6, tile);
    glaze.addColorStop(1, rich ? ink : "#203131");
    paint(
      "M-29 -8Q-14 -3 0 -17Q14 -3 29 -8Q22 1 0 1Q-22 1 -29 -8",
      glaze,
      ink,
      0.8
    );
    for (let i = -12; i <= 12; i++) {
      const x = i * 1.95 + Math.sin(i * 3.4) * 0.32;
      const end = -1 - 0.007 * x * x;
      paint(
        `M${x * 0.36} ${-15 + Math.abs(x) * 0.23} Q${x * 0.55} -7 ${x} ${end}`,
        null,
        i % 3 ? "#162d326e" : "#e4e6d35e",
        0.48 + Math.cos(i * 2.3) * 0.21
      );
    }
    paint("M-27 -8Q-13 -6 0 -17Q-10 -4 -19 -4Z", "#e9eed431");
    paint("M-29 -8Q-15 -4 0 -17Q15 -4 29 -8M-27 -6Q0 4 27 -6", null, ink, 1.42);
    paint("M-29 -11Q-29 -7 -23 -6L-28 -7ZM29 -11Q29 -7 23 -6L28 -7Z", ink);
    paint(
      "M-26 -5Q0 5 26 -5M-29 -8Q-15 -4.5 0 -17Q15 -4.5 29 -8",
      null,
      stone,
      0.44
    );
    paint("M-25 -4Q0 3 25 -4L17 .5L12 .5L10 2H-10L-12 .5H-17Z", ink);
    paint("M-18 .3H18M-14 2H14", null, timber, 1.1);
    paint("M-16 .7H16", null, gold, 0.51);
    paint("M-16 1L-13 5L-9 2H-13ZM16 1L13 5L9 2H13Z", timber);
    if (rich) {
      // 瓦脊挑出飞白，斗拱和檐铃成对落在檐下；后画的雪只盖住脊线。
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        paint("M0 -16Q11 -4 25 -7Q12 -3 0 -16M9 -9L19 -5L15 -5Z", "#f6d787");
        paint(
          "M1 -14Q0 -10 3 -5L2 -5ZM6 -10L11 -4L8 -6ZM18 -6L22 -4L20 -4Z",
          "#a7efe1a8"
        );
        paint("M1 -.3H11L14 -1L19 -1L10 .8H3ZM10 2L14 2L13 4Z", cinnabar);
        paint("M24 -4V-.6M21 -5Q28 -3 29 -10", null, ink, 0.66);
        paint("M24 -1L22.9 1H25.1Z", gold, ink, 0.38);
        ctx.restore();
      }
    }
    // 雪沿瓦脊堆起，檐口留出深色瓦纹和不齐的雪边。
    if (weather.snow) {
      ctx.save();
      ctx.globalAlpha *= weather.snow;
      const frost = `rgb(${255 - 124 * night},${247 - 81 * night},${
        226 - 45 * night
      })`;
      const snow = ctx.createLinearGradient(0, -14, 0, -4);
      snow.addColorStop(0, frost);
      snow.addColorStop(1, "#83a6b586");
      paint(
        "M-28 -8Q-15 -4 0 -17Q15 -4 28 -8Q21 -3 15 -4Q11 -5 9 -4Q7 -5 5 -8Q3 -7 1 -10Q-2 -7 -6 -6Q-8 -4 -10 -5Q-14 -3 -18 -5Q-24 -4 -28 -8",
        snow
      );
      paint(
        "M-28 -8Q-15 -4 0 -17Q15 -4 28 -8",
        null,
        frost,
        1 + 2 * weather.snow
      );
      paint("M-24 -5Q0 3 24 -5", null, frost, 0.86);
      ctx.restore();
    }
    if (top) {
      paint("M-3 -15L0 -21L3 -15Z", ink);
      dot(0, -20.2, 1.13, 1.17, gold);
      paint("M0 -20V-23", null, ink, 0.65);
    }
    ctx.restore();
  }
  function hall(tower) {
    dot(0, 0.65, 23, 1.9, "#243f3c54");
    paint("M-20 -1H20L19 2L14 2.5H-16L-20 1Z", tile);
    paint("M-21 0L-18 -4H18L21 0Z", stone, ink, 0.75);
    paint("M-9 0L-6 -4H6L9 0ZM-8 -1.5H8M-7 -2.8H7", null, tile, 0.6);
    const levels = tower ? 3 : 1;
    for (let level = 0; level < levels; level++) {
      const scale = 1 - 0.15 * level;
      const floor = level === 0 ? -4 : level === 1 ? -25 : -44;
      const eave = level === 0 ? -25 : level === 1 ? -44 : -60;
      const span = 14 * scale;
      if (tower) {
        const wall = ctx.createLinearGradient(-span, eave, span, floor);
        wall.addColorStop(0, stone);
        wall.addColorStop(0.46, night > 0.5 ? "#897562" : "#eaddc4");
        wall.addColorStop(1, timber);
        ctx.fillStyle = wall;
        ctx.fillRect(-span, eave, 2 * span, floor - eave);
        for (let n = -1; n <= 1; n++) {
          const x = (n * 9 - 3) * scale;
          ctx.fillStyle = timber;
          ctx.fillRect(x, eave + 3, 6 * scale, floor - eave - 5);
          ctx.fillStyle = light;
          for (let i = 0; i < 3; i++) {
            ctx.fillRect(x + (i * 1.8 + 0.5) * scale, eave + 4, 1.3 * scale, 3);
            ctx.fillRect(
              x + (i * 1.8 + 0.5) * scale,
              eave + 7.5,
              1.3 * scale,
              floor - eave - 11
            );
          }
        }
      }
      if (!tower) {
        paint("M-13 -24V-18L-9 -22H9L13 -18V-24Z", timber);
        paint("M-4 -24H4V-20H-4Z", ink, gold);
        paint("M-2 -22H-1M1 -22H2", null, gold, 1);
      }
      for (let n of [-1, 1]) {
        const x = span * n;
        ctx.fillStyle = timber;
        ctx.fillRect(x - 1.45, eave, 2.9, floor - eave);
        ctx.fillStyle = cinnabar;
        ctx.fillRect(x - 0.9, eave, 1.68, floor - eave);
        ctx.fillStyle = "#fff5da69";
        ctx.fillRect(x - 0.75, eave, 0.4, floor - eave);
        ctx.fillStyle = ink;
        ctx.fillRect(x - 1.75, floor - 2, 3.5, 2);
        if (level === 0) lantern(n * 18, eave + 3);
      }
      ctx.save();
      ctx.translate(0, floor);
      ctx.scale(scale, scale);
      paint(
        "M-18 -5H-6M6 -5H18M-18 -1H-6M6 -1H18M-18 0H18",
        null,
        timber,
        1.15
      );
      for (let n = -18; n <= 18; n += 3)
        if (Math.abs(n) >= 6) paint(`M${n} 0v-6`, null, cinnabar, 0.88);
      ctx.restore();
      roof(eave, scale, level === levels - 1);
    }
  }
  function bridge() {
    const rock = ctx.createLinearGradient(0, -17, 0, 2);
    rock.addColorStop(0, stone);
    rock.addColorStop(0.87, tile);
    rock.addColorStop(1, ink);
    paint("M-42 2V-6Q0 -31 42 -6V2H27Q0 -27 -27 2Z", rock, ink, 0.9);
    paint("M-27 2Q0 -27 27 2H23Q0 -22 -22 2Z", tile, ink, 0.65);
    if (rich) {
      // 拱洞内收墨，石阶上的断线和向阳侧的金边沿桥面弧度起伏。
      paint("M-41 -5Q0 -30 41 -5L38 -3Q-2 -28 -41 -5", "#fff1adbc");
      paint("M-27 2Q0 -27 27 2Q2 -24 -21 -1L-25 2Z", ink);
      paint("M-40 -9Q0 -33.5 40 -9", null, cinnabar, 0.72);
      paint(
        "M-39 -2L-28 -5L-33 -2ZM-20 -9L-11 -13L-18 -9ZM2 -15L12 -13L9 -13ZM28 -4L39 0L30 -2Z",
        "#fff0c9bc"
      );
    }
    for (let i = -6; i <= 6; i++) {
      const x = i * 4.6;
      const y = -12.5 + x * x * 0.019;
      paint(`M${x} ${y}l${x * 0.13} -5`, null, "#414b477a", 0.53);
    }
    paint("M-42 -6Q0 -31 42 -6M-42 -11Q0 -36 42 -11", null, timber, 1.2);
    paint("M-42 -11.6Q0 -36.6 42 -11.6", null, gold, 0.38);
    for (let i = -6; i <= 6; i++) {
      const x = i * 7;
      const y = -18.5 + 12.5 * (i / 6) ** 2;
      paint(`M${x} ${y}v-6`, null, ink, 1.35);
      dot(x, y - 6, 1, 1.1, rich ? gold : stone);
    }
    for (let n of [-1, 1]) {
      ctx.fillStyle = tile;
      ctx.fillRect(n * 34 - 8, -1.2, 16, 4.4);
      ctx.save();
      ctx.scale(n, 1);
      paint(
        "M29 -4H42M36 -8H40M32 -1V-4M38 -4V-8M27 -.5H40",
        null,
        "#e9ead66e",
        0.54
      );
      paint("M23 4Q32 3 43 4M30 6L39 5M34 7H36", null, "#dee6d495", 0.65);
      ctx.restore();
      dot(n * 34, 3, 10, 0.8, "#193c4244");
    }
  }
  function wheel(phase) {
    paint("M-13 2L0 -17L13 2M-12 -1H12", null, timber, 2.4);
    paint("M8 -29L24 -26L24 -24L8 -27Z", gold, timber, 0.63);
    ctx.save();
    ctx.translate(0, -14);
    ctx.rotate((phase * turn) / 360);
    for (let i = 0; i < 15; i++) {
      ctx.rotate(turn / 15);
      paint("M0 0L-2 -15L4 -17M0 0L3 -14", null, timber, 0.78);
      paint("M-2 -15L-2 -18L3 -17L2 -15Z", gold, timber, 0.68);
      // 水斗与轮辐的朱漆和磨痕随轮身转动，不额外推进水车。
      if (rich) {
        paint("M-1.7 -17.7L2.7 -16.8L1.8 -15.3H-1.7Z", cinnabar);
        paint("M0 0L-2 -14L-1.3 -12ZM-1.7 -17.5L2 -16.8H-1.7Z", "#ffdc8f");
      }
      dot(-2, -15, 0.48, 0.48, stone);
    }
    for (const r of [12, 15]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, turn);
      ctx.strokeStyle = timber;
      ctx.lineWidth = 1.45;
      ctx.stroke();
      ctx.strokeStyle = "#f5d084";
      ctx.lineWidth = 0.35;
      ctx.stroke();
    }
    ctx.restore();
    paint("M-7 3L0 -14L7 3", null, timber, 2.4);
    dot(0, -14, 3.1, 3.1, ink);
    dot(0, -14, 2.2, 2.2, gold);
    dot(0, -14, 1.2, 1.2, timber);
    dot(0, 2.7, 18, 0.65, "#29443e45");
  }
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  for (const b of buildings) {
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.fall) {
      const drop = (b.fall / fallTime) ** 2;
      ctx.scale(1, 1 - drop);
      ctx.globalAlpha *= 1 - drop;
    }
    if (b.kind === "bridge") bridge();
    else if (b.kind === "wheel") wheel(b.phase);
    else hall(b.kind === "tower");
    if (b.burn) {
      // 从起火点逐渐烧穿木窗，露出材料层正在蔓延的火苗。
      const { timber } = buildingShape(b.kind);
      const x = timber[b.fire];
      const y = timber[b.fire + 1];
      const hole = ctx.createRadialGradient(x, y, 0, x, y, 12 + b.burn * 0.6);
      hole.addColorStop(0, ink + "d0");
      hole.addColorStop(1, ink + "00");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = hole;
      ctx.fillRect(-16, -bounds[b.kind][1], 32, bounds[b.kind][1] - 4);
    }
    ctx.restore();
  }
  ctx.restore();
}

// 按画面上的檐高和层宽记录相对坐标，放置、挡雨和木构件受火共用同一轮廓。
const shapes = new Map();
function buildingShape(kind) {
  if (shapes.has(kind)) return shapes.get(kind);
  const roof = [];
  const timber = [];
  if (kind === "bridge") {
    for (let x = -42; x <= 42; x++)
      roof.push(x, Math.round(-18.5 + 12.5 * (x / 42) ** 2));
  } else {
    const tower = kind === "tower";
    let floor = -4;
    for (const eave of tower ? [-25, -44, -60] : [-25]) {
      const scale = eave === -25 ? 1 : eave === -44 ? 0.85 : 0.7;
      const edge = Math.floor(29 * scale);
      for (let x = -edge; x <= edge; x++) {
        const t = Math.abs(x) / edge;
        roof.push(x, eave + Math.round(scale * (-17 + 28 * t - 19 * t * t)));
        // 亭子中间通风，只有柱、梁和栏杆可着火。楼阁另有木窗。
        const dx = Math.abs(x);
        if (dx > 14 * scale + 1.5) continue;
        for (let y = eave; y < floor; y++) {
          if (
            tower ||
            dx >= 14 * scale - 1.5 ||
            y <= eave + 3 ||
            (y >= floor - 5 && dx >= 6)
          )
            timber.push(x, y);
        }
      }
      floor = eave;
    }
  }
  const shape = { roof, timber };
  shapes.set(kind, shape);
  return shape;
}

// 岸上建筑检查台基下方。桥可以架在水面上，也可以在退水后由两侧的桥墩支撑。
function hasSupport(b, cells, height) {
  const bridge = b.kind === "bridge";
  const span = bridge ? 42 : 18;
  for (let dx = -span; dx <= span; dx++) {
    for (let y = b.y; y < Math.min(height, b.y + 3); y++) {
      const id = cells[((b.x + dx) * height + y) * 4];
      if (id === Species.Empty) continue;
      if (
        bridge &&
        (id === Species.Water || id === Species.Ice || id === Species.Brine)
      )
        return true;
      if (bridge && Math.abs(dx) < 27) continue;
      if (groundMaterials.includes(id) || id === Species.Glass) return true;
    }
  }
  return false;
}

// 从接触点引燃木构件，水浇到梁柱上可灭火。瓦顶和石拱桥不参与燃烧。
function stepTimber(b, cells, height, generation) {
  if (b.damp) {
    if (--b.damp === 0) delete b.damp;
    return false;
  }
  const { timber } = buildingShape(b.kind);
  let water = 0;
  for (let i = 0; i < timber.length; i += 2) {
    const k = ((b.x + timber[i]) * height + b.y + timber[i + 1]) * 4;
    const id = cells[k];
    if (id === Species.Empty) continue;
    if (id === Species.Water || id === Species.Brine) {
      if (++water < 5) continue;
      const burning = !!b.burn;
      delete b.burn;
      delete b.fire;
      b.damp = 48;
      return burning;
    }
    if (
      b.fire === undefined &&
      (id === Species.Fire ||
        id === Species.Ember ||
        id === Species.Lava ||
        (cells[k + 2] &&
          (id === Species.Wood || id === Species.Oil || id === Species.Plant)))
    )
      b.fire = i;
  }
  if (b.fire === undefined) return false;
  b.burn = (b.burn || 0) + 1;
  if (b.burn % 3) return false;
  const radius = 3 + b.burn * 0.6;
  const source = { x: b.x + timber[b.fire], y: b.y + timber[b.fire + 1] };
  let left = 8;
  for (let i = 0; i < timber.length && left; i += 2) {
    // 跳开相邻的窗格，让火星分散到已烧到的梁柱上。
    const j = (b.burn * 74 + i * 71) % timber.length;
    const x = b.x + timber[j];
    const y = b.y + timber[j + 1];
    if ((x - source.x) ** 2 + (y - source.y) ** 2 > radius ** 2) continue;
    const k = (x * height + y) * 4;
    if (cells[k] !== Species.Empty || !connected(source, x, y, cells, height))
      continue;
    cells.set([Species.Fire, 64 + (j % 20), 0, generation], k);
    left--;
  }
  return true;
}

// 每个材料步只在空处临时挡住沙水。两格厚的斜瓦防止水沿对角缝钻进屋内。
export function coverRoofs(buildings, cells, height) {
  const covered = [];
  for (const b of buildings) {
    if (b.kind === "wheel" || b.fall >= 6) continue;
    const { roof } = buildingShape(b.kind);
    for (let i = 0; i < roof.length; i += 2) {
      const k = ((b.x + roof[i]) * height + b.y + roof[i + 1]) * 4;
      for (let j = k; j <= k + 4; j += 4) {
        if (cells[j] !== Species.Empty) continue;
        cells[j] = Species.Wall;
        covered.push(j);
      }
    }
  }
  return covered;
}
