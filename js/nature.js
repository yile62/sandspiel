import { Species } from "../crate/pkg/sandtable";

// 材料按列存储。只取从上方能碰到的第一格，屋檐下的水和木材不受影响。
export function surfaceY(cells, x, height) {
  const base = x * height * 4;
  let y = 0;
  while (y < height && cells[base + y * 4] === Species.Empty) y++;
  return y;
}

export function strike(state, cells, width, height, treeTops) {
  const fuel = [
    Species.Wood,
    Species.Plant,
    Species.Gas,
    Species.Oil,
    Species.Dust,
    Species.Fungus,
    Species.Seed,
  ];
  const start = Math.floor(Math.random() * width);
  let x = start;
  // 用画布外的位置表示空列，最底行的地面也能成为落点。
  let y = height;
  // 优先击中露天可燃物，没有目标时电光止于地面。
  for (let n = 0; n < width; n++) {
    const column = (start + n) % width;
    const surface = surfaceY(cells, column, height);
    // 树冠只占用露天的空格，不能透过屋顶去点燃下方的树。
    const top = Math.min(surface, treeTops?.[column] ?? height);
    if (top === height) continue;
    const i = (column * height + top) * 4;
    if (top < y) {
      x = column;
      y = top;
    }
    if (top < surface || fuel.includes(cells[i])) {
      cells.set([Species.Fire, 175, 0, state.generation], i);
      x = column;
      y = top;
      break;
    }
  }
  state.bolt = { x, y: Math.min(y, height - 1), life: 9 };
}

export function runEvent(state, cells, width, height) {
  const tick = state.eventTick;
  if (state.event === "flood") {
    // 两侧涌入，清水的奇偶值控制初始流向，沿岸遇到障碍即停。
    const top = Math.floor(height * (0.54 + 0.05 * Math.cos(tick / 12)));
    for (let y = top; y < top + height * 0.15; y++) {
      for (let side = 0; side < 2; side++) {
        for (let n = 0; n < width / 150; n++) {
          const x = side ? width - 1 - n : n;
          const i = (x * height + y) * 4;
          if (cells[i] === Species.Water) continue;
          if (cells[i] !== Species.Empty) break;
          cells.set([Species.Water, 120 + side, 0, state.generation], i);
        }
      }
    }
  } else if (state.event === "drought") {
    // 分列蒸发，让水位渐降。封闭水层不会隔着墙消失。
    const stride = Math.round(1200 / height);
    for (let x = tick % stride; x < width; x += stride) {
      const y = surfaceY(cells, x, height);
      const i = (x * height + y) * 4;
      if (y < height && cells[i] === Species.Water) cells.fill(0, i, i + 4);
    }
  } else if (state.event === "volcano") {
    erupt(state, cells, width, height);
  }
}

function erupt(state, cells, width, height) {
  const center = Math.floor(width * 0.91);
  const speed = Math.round(Math.sqrt(height * 0.8));
  // 岩浆的第二个寄存器记录剩余上冲速度。自上而下处理，每格只移动一次。
  for (let y = 0; y < height; y++) {
    for (let x = center - 3 * speed; x < width; x++) {
      const i = (x * height + y) * 4;
      if (cells[i] !== Species.Lava || !cells[i + 2]) continue;
      // 中途取消喷发时旧岩浆可能还带有上冲速度，新一轮不再推动它。
      if (state.eventTick === 0) {
        cells[i + 2] = 0;
        continue;
      }
      const lift = cells[i + 2];
      const drift = (cells[i + 1] % 5) - 3;
      const steps = Math.max(lift, Math.abs(drift));
      let target = i;
      cells[i + 2]--;
      // 逐格检查喷射路径，撞到障碍后交回原有的岩浆下落和冷却逻辑。
      for (let step = 1; step <= steps; step++) {
        const nx = x + Math.round((drift * step) / steps);
        const ny = y - Math.round((lift * step) / steps);
        const j = (nx * height + ny) * 4;
        if (ny < 0 || cells[j] !== Species.Empty) {
          if (cells[j] !== Species.Lava) cells[i + 2] = 0;
          break;
        }
        target = j;
      }
      if (target !== i) {
        cells.copyWithin(target, i, i + 4);
        cells.fill(0, i, i + 4);
      }
    }
  }

  // 分三轮从右侧山口喷发。空地图从底部开始，最后一段时间留给岩浆回落。
  if (state.eventTick % 50 >= 22) return;
  const radius = Math.round(width / 120);
  for (let x = center - radius; x <= center + radius; x++) {
    let y = 0;
    while (y < height) {
      const id = cells[(x * height + y) * 4];
      if (id !== Species.Empty && id !== Species.Lava && id !== Species.Fire)
        break;
      y++;
    }
    const i = (x * height + y - 1) * 4;
    if (y === 0 || cells[i] !== Species.Empty) continue;
    const heat = 100 + Math.floor(Math.random() * 40);
    const lift = speed - Math.floor(Math.random() * 5);
    cells.set([Species.Lava, heat, lift, state.generation], i);
  }
}

// 树根到枝叶、起火处到木构件之间逐格检查，墙体两侧不能隔空传火或浇水。
export function connected(p, x, y, cells, height) {
  const dx = x - p.x;
  const dy = y - p.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 1; i < steps; i++) {
    const col = p.x + Math.round((dx * i) / steps);
    const row = p.y + Math.round((dy * i) / steps);
    const id = cells[(col * height + row) * 4];
    if (
      id === Species.Wall ||
      id === Species.Stone ||
      id === Species.Brick ||
      id === Species.Glass ||
      id === Species.Ice
    )
      return false;
  }
  return true;
}
