import { Species } from "../../crate/pkg/sandtable";

// 与基础元素共用图鉴字段，名称和反应说明按引擎编号排列。
export const extraMaterials = [
  [Species.Soil, "泥土", "#825536", "落地堆成土坡，吸水变黏土，可播种。"],
  [Species.Clay, "黏土", "#b4694b", "能捏出固定形状，遇火烧成青砖。"],
  [Species.Brick, "青砖", "#54657a", "能挡水、耐火，适合垒墙筑堤。"],
  [Species.Glass, "琉璃", "#8bcac2", "可做挡水屏风，受冲击会碎成细沙。"],
  [Species.Snow, "积雪", "#e2edf7", "缓缓飘落，遇火或暖季会融成清水。"],
  [Species.Steam, "水汽", "#b1c2cb", "向上升腾，遇冷或过一阵会凝成水滴。"],
  [Species.Mist, "薄雾", "#c7bddd", "在空中缓缓散开，遇冰凝成积雪。"],
  [Species.Salt, "粗盐", "#eadbbc", "溶入清水或融化寒冰，形成盐水。"],
  [Species.Brine, "盐水", "#4574b8", "流动时不易结冰，受热会析出粗盐。"],
  [Species.Charcoal, "木炭", "#34323a", "可堆成炭堆，点燃后变成持久的火种。"],
  [Species.Ash, "草灰", "#928c86", "随风飘落，吸水后变成泥土。"],
  [Species.Leaf, "落叶", "#c8762e", "打着旋落在水面，遇火烧成草灰。"],
  [Species.Pollen, "花粉", "#e7b331", "轻盈易吹散，落在沙土上会变成种子。"],
  [Species.Moss, "青苔", "#758b3f", "在水边沿着地面铺开，遇火枯焦。"],
  [Species.Vine, "藤蔓", "#397751", "沿着墙壁、树木或岩石向上攀爬。"],
  [Species.Driftwood, "浮木", "#ad7749", "落入水中再浮起，遇火变成木炭。"],
  [Species.Spring, "泉眼", "#287d84", "从周围的空处不断涌出清水。"],
  [Species.Drain, "排水口", "#273849", "排走紧邻的清水、盐水、油和酸液。"],
  [Species.Sponge, "海绵", "#d6a457", "吸收有限的清水，遇热释放水汽。"],
  [Species.Ember, "火种", "#e55021", "持续冒出火苗，燃尽成灰，遇水熄灭。"],
  [Species.Chiller, "冰源", "#58b0d2", "把紧邻的清水冻成寒冰。"],
  [Species.Fluorite, "萤石", "#89c573", "能在夜间发亮，接触粗盐后长出新晶体。"],
].map(([id, name, color, tip]) => ({ id, name, color, tip }));
