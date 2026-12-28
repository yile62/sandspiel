import React from "react";
import { Species } from "../../crate/pkg/sandtable";

// 标签与反应说明共用同一份表，图标按图集中的顺序排列。
export const materials = [
  [Species.Sand, "细沙", "#bb843c", "沙粒会沉入水底，堆起起伏的沙丘。"],
  [Species.Water, "清水", "#357f94", "沿低处流动，遇火能灭火。"],
  [Species.Stone, "岩石", "#505a5e", "可以堆成拱桥，受压时会碎成沙。"],
  [Species.Fire, "火焰", "#db4826", "能点燃树木、草叶和油，遇水熄灭。"],
  [Species.Wood, "树木", "#70452c", "可搭建木架，遇火会燃烧。"],
  [Species.Plant, "草木", "#377556", "水边长得更快，怕火也怕螨虫。"],
  [Species.Seed, "种子", "#94702f", "落在沙地、草木或菌丝上可以发芽。"],
  [Species.Fungus, "菌丝", "#9b595e", "附着在周围的表面，逐渐蔓延。"],
  [Species.Ice, "寒冰", "#72b2c0", "让相邻的水结冰，表面很滑。"],
  [Species.Lava, "岩浆", "#b72e15", "会引燃可燃物，遇水冷却成石。"],
  [Species.Oil, "原油", "#41354c", "浮在水上，点燃后冒出浓烟。"],
  [Species.Acid, "酸液", "#7f962c", "会逐渐腐蚀接触到的材料。"],
  [Species.Gas, "燃气", "#867f9d", "向上飘散，接触火焰容易爆燃。"],
  [Species.Dust, "彩尘", "#aa6589", "颜色绚丽，遇火会引发爆炸。"],
  [Species.Mite, "螨虫", "#884d31", "啃食木头和草木，喜欢彩尘。"],
  [Species.Rocket, "火箭", "#b43c2e", "记住碰到的材料，炸开时将它洒出。"],
  [Species.Wall, "石墙", "#313d40", "固定不动，可以围住其他材料。"],
  [Species.Cloner, "复制", "#505f92", "不断复制最先接触到的材料。"],
  [-1, "风", "#56847e", "拖动时带动周围的物质。"],
  [Species.Empty, "橡皮", "#8d8476", "擦除落笔位置的材料。"],
].map(([id, name, color, tip], index) => ({ id, name, color, tip, index }));

export function MaterialIcon({ item }) {
  const x = (item.index % 5) * 25;
  const y = (Math.floor(item.index / 5) * 100) / 3;
  return (
    <span
      className="swatch"
      aria-hidden="true"
      style={{ backgroundPosition: x + "% " + y + "%" }}
    />
  );
}
