use species::{update_sand, Species::*};
use {Cell, SandApi, EMPTY_CELL};

// 新材料与原有材料共用单元格。反应生成新物质时清空旧计时、含水量和染色标记。
pub fn update(cell: Cell, mut api: SandApi) {
    let kind = cell.species;
    if kind == Brick {
        return;
    }
    if kind == Glass {
        if api.get_fluid().pressure > 120 {
            api.set(0, 0, Cell::new(Sand));
        }
        return;
    }

    // 每步取一个相邻面，避免隔着墙角传水。下落的粉粒先处理正下方的水。
    let (dx, dy) = if matches!(kind, Soil | Ash | Salt) && api.get(0, 1).species == Water
        || kind == Salt && api.get(0, 1).species == Ice
    {
        (0, 1)
    } else {
        match api.rand_int(4) {
            0 => (0, 1),
            1 => (0, -1),
            2 => (1, 0),
            _ => (-1, 0),
        }
    };
    let neighbor = api.get(dx, dy);
    let near = neighbor.species;
    let hot = matches!(near, Fire | Lava | Ember);
    match kind {
        Soil | Ash if near == Water => {
            api.set(dx, dy, EMPTY_CELL);
            api.set(0, 0, Cell::new(if kind == Soil { Clay } else { Soil }));
        }
        Clay if hot => api.set(0, 0, Cell::new(Brick)),
        Salt if matches!(near, Water | Ice) => {
            api.set(0, 0, EMPTY_CELL);
            api.set(dx, dy, Cell::new(Brine));
        }
        Brine if hot || (matches!(near, Wood | Plant) && neighbor.rb > 0) => {
            // 析盐和灭火在同一步完成，岩浆只让盐水蒸干。
            api.set(0, 0, Cell::new(Salt));
            match near {
                Fire => api.set(dx, dy, EMPTY_CELL),
                Ember => api.set(dx, dy, Cell::new(Charcoal)),
                Wood | Plant => api.set(dx, dy, Cell { ra: 50, rb: 0, ..neighbor }),
                _ => (),
            }
        }
        Brine => {
            // 盐水单独流动，不能把相邻清水的染色标记带入盐水。
            let dir = api.rand_dir_2();
            for (x, y) in [(0, 1), (dir, 1), (-dir, 1), (dir, 0), (-dir, 0)] {
                let other = api.get(x, y);
                if matches!(other.species, Empty | Oil) {
                    api.set(0, 0, other);
                    api.set(x, y, cell);
                    break;
                }
            }
        }
        Charcoal if hot => api.set(0, 0, Cell::new(Ember)),
        Soil | Salt | Charcoal => update_sand(cell, api),
        Snow if hot || api.universe.thawing => api.set(0, 0, Cell::new(Water)),
        Steam | Mist => {
            // 水汽向上升腾，薄雾横向飘散。遇冷提前凝结，封闭空间内也会消散。
            let steam = kind == Steam;
            let cold = matches!(near, Ice | Chiller | Snow);
            if cold || cell.rb >= 180 {
                let drop = if steam {
                    Cell::new(Water)
                } else if cold {
                    Cell::new(Snow)
                } else {
                    EMPTY_CELL
                };
                api.set(0, 0, drop);
                return;
            }
            let x = api.rand_dir();
            let y = if steam {
                -1
            } else if api.once_in(6) {
                api.rand_dir()
            } else {
                0
            };
            let aged = Cell {
                rb: cell.rb + 1,
                ..cell
            };
            if api.get(x, y).species == Empty {
                api.set(0, 0, EMPTY_CELL);
                api.set(x, y, aged);
            } else {
                api.set(0, 0, aged);
            }
        }
        Leaf | Moss | Vine | Pollen if hot => api.set(0, 0, Cell::new(Ash)),
        Pollen if matches!(api.get(0, 1).species, Sand | Soil | Clay) => {
            api.set(0, 0, Cell::new(Seed))
        }
        Snow | Ash | Leaf | Pollen => {
            // 轻物只落入空格，不沉入水中。花粉比叶片、灰和雪降得慢。
            let period = match kind {
                Pollen => 8,
                Leaf => 4,
                Snow => 3,
                _ => 2,
            };
            if api.once_in(period) {
                let x = api.rand_dir();
                if api.get(x, 1).species == Empty {
                    api.set(0, 0, EMPTY_CELL);
                    api.set(x, 1, cell);
                }
            }
        }
        Moss if near == Water => {
            let x = api.rand_dir_2();
            if api.get(x, 0).species == Empty
                && matches!(
                    api.get(x, 1).species,
                    Soil | Clay | Sand | Stone | Brick | Wood | Wall
                )
            {
                api.set(x, 0, Cell::new(Moss));
            }
        }
        Vine if api.once_in(8) && api.get(0, -1).species == Empty => {
            for x in [-1, 1] {
                if matches!(api.get(x, 0).species, Wall | Wood | Stone | Brick) {
                    api.set(0, -1, Cell::new(Vine));
                    break;
                }
            }
        }
        Driftwood if hot => api.set(0, 0, Cell::new(Charcoal)),
        Driftwood => {
            // 浮木与上方的液体交换位置，保持池中水量不变。
            let above = api.get(0, -1);
            if matches!(above.species, Water | Brine) {
                api.set(0, 0, above);
                api.set(0, -1, cell);
            } else if api.get(0, 1).species == Empty {
                api.set(0, 0, EMPTY_CELL);
                api.set(0, 1, cell);
            }
        }
        Spring if near == Empty && api.once_in(6) => api.set(dx, dy, Cell::new(Water)),
        Drain if matches!(near, Water | Brine | Oil | Acid) => api.set(dx, dy, EMPTY_CELL),
        Sponge if near == Water && cell.rb < 12 => {
            api.set(dx, dy, EMPTY_CELL);
            api.set(
                0,
                0,
                Cell {
                    rb: cell.rb + 1,
                    ..cell
                },
            );
        }
        Sponge if hot && cell.rb > 0 => {
            // 上面被挡时可从侧面排汽。没有出口就保留含水量。
            for (x, y) in [(0, -1), (-1, 0), (1, 0), (0, 1)] {
                if api.get(x, y).species == Empty {
                    api.set(x, y, Cell::new(Steam));
                    api.set(
                        0,
                        0,
                        Cell {
                            rb: cell.rb - 1,
                            ..cell
                        },
                    );
                    break;
                }
            }
        }
        Ember if near == Water => api.set(0, 0, Cell::new(Charcoal)),
        Ember if cell.rb >= 120 => api.set(0, 0, Cell::new(Ash)),
        Ember => {
            if near == Empty && api.once_in(6) {
                api.set(dx, dy, Cell::new(Fire));
            }
            api.set(
                0,
                0,
                Cell {
                    rb: cell.rb + 1,
                    ..cell
                },
            );
        }
        Chiller if near == Water => {
            // 彩水结冰要保留颜料，融化时才能恢复原色。
            let water = api.get(dx, dy);
            let ice = if water.rb >= 128 {
                Cell { species: Ice, ..water }
            } else {
                Cell::new(Ice)
            };
            api.set(dx, dy, ice);
        }
        Fluorite if near == Salt => api.set(dx, dy, Cell::new(Fluorite)),
        _ => (),
    }
}
