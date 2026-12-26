import { Species } from "../crate/pkg/sandtable";

// 颜料编号只用于选笔，真正落在地图里的是水和它携带的三种色料。
export const paints = [
  ["松烟", "#172129", "落笔成墨，沿水流晕出深浅墨色。"],
  ["朱砂", "#ca4027", "鲜红偏暖，与藤黄相遇时调出橘色。"],
  ["藤黄", "#f6c528", "明亮的黄色，遇花青可调出草绿。"],
  ["花青", "#224e97", "清冷的蓝色，滴入清水后向四周渗开。"],
  ["石绿", "#218a60", "青绿入水，可用来染一池碧水。"],
  ["胭脂", "#b52d60", "偏紫的红色，和花青调出紫色。"],
  ["赭石", "#95502e", "褐色沉稳，用清水晕出浅赭色。"],
  ["石青", "#248dac", "水蓝色，配松烟可调成深青色。"],
  ["洗色", "#8d8476", "洗去笔下的颜料，保留原来的水。"],
].map(([name, color, tip], i) => ({
  id: 100 + i,
  name,
  color,
  tip,
  pigment: [1, 3, 5].map(
    (start) => 15 - Math.round(parseInt(color.slice(start, start + 2), 16) / 17)
  ),
}));

export function paintWater(cells, width, height, x, y, size, paint) {
  const radius = Math.floor(size / 2);
  for (
    let col = Math.max(0, x - radius);
    col <= Math.min(width - 1, x + radius);
    col++
  ) {
    for (
      let row = Math.max(0, y - radius);
      row <= Math.min(height - 1, y + radius);
      row++
    ) {
      const i = (col * height + row) * 4;
      if (
        (col - x) ** 2 + (row - y) ** 2 > (size * size) / 4 ||
        cells[i] !== Species.Water
      )
        continue;
      const a = cells[i + 1],
        b = cells[i + 2];
      if (paint.id === 108) {
        if (b >= 128) {
          cells[i + 1] = 126 | (a & 1);
          cells[i + 2] = 0;
        }
        continue;
      }
      // 与引擎一致，流向留在最低位。重复落笔只混色，不覆盖水底的沙石。
      const previous = (a >> 1) | ((b & 124) << 5);
      let color = 0;
      for (let k = 0; k < 3; k++) {
        const ink = paint.pigment[k];
        const old = (previous >> (k * 4)) & 15;
        color |= (b < 128 ? ink : Math.round((old + ink) / 2)) << (k * 4);
      }
      cells[i + 1] = (color << 1) | (a & 1);
      cells[i + 2] = 128 | ((color >> 5) & 124) | (b & 3);
    }
  }
}
