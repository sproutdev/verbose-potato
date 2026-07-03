// Legend for public/tiles/tinytown.png — Kenney "Tiny Town" (CC0), 16x16, 12 cols x 11 rows.
// Built from a numbered-grid screenshot review (Phase 1). No code outside this file
// may reference raw [col, row] sprite coordinates.

export type TileCoord = [col: number, row: number];

export const TILE_SIZE = 16;
export const SHEET_COLS = 12;
export const SHEET_ROWS = 11;
export const SHEET_SRC = "tiles/tinytown.png";

export const T = {
  // Terrain
  GRASS: [0, 0],
  GRASS_FLOWER: [1, 0],
  GRASS_SPARKLE: [2, 0],
  DIRT: [0, 1],
  DIRT_PEBBLE: [1, 1],
  DIRT_ALT: [2, 1],
  GRASS_DIRT_CORNER: [3, 3],
  GRASS_DIRT_EDGE: [4, 3],
  DIRT_GRASS_TUFT: [5, 3],
  DIRT_GRASS_EDGE: [6, 3],
  PATH_STONE: [7, 3],

  // Trees (top / mid / base, stack vertically)
  TREE_AUTUMN_TOP: [3, 0],
  TREE_AUTUMN_MID: [3, 1],
  TREE_AUTUMN_BASE: [3, 2],
  TREE_GREEN_TOP: [4, 0],
  TREE_GREEN_MID: [4, 1],
  TREE_GREEN_BASE: [4, 2],
  PINE_DARK_TOP: [6, 0],
  PINE_DARK_MID: [6, 1],
  PINE_DARK_BASE: [6, 2],
  PINE_LIGHT_TOP: [7, 0],
  PINE_LIGHT_MID: [7, 1],
  PINE_LIGHT_BASE: [7, 2],
  TREE_GOLD_TOP: [9, 0],
  TREE_GOLD_MID: [9, 1],
  TREE_GOLD_BASE: [9, 2],

  // Plants / decor
  BUSH_TOP: [8, 0],
  BUSH_MID: [8, 1],
  BUSH_BASE: [8, 2],
  VINE: [5, 1],
  MUSHROOM_RED: [5, 2],

  // Walls
  WALL_STONE: [0, 4],
  WALL_BRICK_RED: [4, 4],
  WALL_WOOD: [0, 6],
  WALL_WOOD_DOORWAY: [2, 6],
  WALL_STONE_PLAIN: [4, 6],
  WALL_STONE_DOORWAY: [6, 6],
  WINDOW_BLUE_TOP: [3, 4],
  WINDOW_BLUE_TOP_ALT: [7, 4],
  ROOF_GABLE_BLUE: [3, 5],
  ROOF_GABLE_BLUE_ALT: [7, 5],

  // Watchtower landmark (3x3, stamp as a unit) — the "completed lit tower" for offers
  TOWER_TL: [8, 3],
  TOWER_TM: [9, 3],
  TOWER_TR: [10, 3],
  TOWER_ML: [8, 4],
  TOWER_MM: [9, 4],
  TOWER_MR: [10, 4],
  TOWER_BL: [8, 5],
  TOWER_BM: [9, 5],
  TOWER_BR: [10, 5],
  POLE_TOP: [11, 3],
  POLE_MID: [11, 4],
  POLE_BASE: [11, 5],

  // Doors
  DOOR_WOOD: [0, 7],
  DOOR_WOOD_SINGLE: [1, 7],
  DOOR_WOOD_PLAIN: [2, 7],
  DOOR_WOOD_ALT: [3, 7],
  DOOR_STONE: [4, 7],
  DOOR_STONE_SINGLE: [5, 7],
  DOOR_STONE_PLAIN: [6, 7],
  DOOR_STONE_ALT: [7, 7],

  // Furniture / sanctuary anchors
  BENCH: [8, 6],
  TABLE: [9, 6],
  TABLE_ALT: [10, 6],
  SIGNPOST: [11, 6],
  WELL: [8, 7],

  // Fences
  FENCE_RAIL: [3, 8],
  FENCE_RAIL_ALT: [4, 8],
  FENCE_GATE: [5, 8],
  FENCE_POST: [6, 8],
  SHELF: [7, 8],

  // Floors
  FLOOR_STONE: [0, 8],
  FLOOR_STONE_ALT: [1, 8],
  FLOOR_STONE_EDGE: [2, 8],
  FLOOR_STONE_BORDER: [0, 9],
  FLOOR_STONE_BORDER_BOTTOM: [0, 10],

  // Gate arches — torii/milestone gate substitute
  ARCH_RIBBED_L: [3, 9],
  ARCH_RIBBED_R: [4, 9],
  ARCH_DARK_L: [5, 9],
  ARCH_DARK_R: [6, 9],
  GATE_DOORWAY_L: [3, 10],
  GATE_DOORWAY_R: [4, 10],
  WINDOW_STONE: [5, 10],
  WALL_STONE_BLOCK: [6, 10],

  // Items / treasure decor
  GOLD_INGOT: [9, 7],
  GOLD_POT: [10, 7],
  EMBLEM_RED: [11, 7],
  SHOVEL: [9, 8],
  GOLD_POUCH: [10, 8],
  BASKET: [11, 8],
  PICKAXE: [7, 9],
  HOE: [8, 9],
  KEY_GOLD: [9, 9],
  PICKAXE_ALT: [10, 9],
  ARROW: [11, 9],
  HAMMER_LIGHT: [7, 10],
  HAMMER: [8, 10],
  AXE: [9, 10],
  CHEST: [10, 10],
  BARREL_WATER: [11, 10],

  // Wanderer
  CHARACTER: [8, 8],
} as const satisfies Record<string, TileCoord>;

export type TileName = keyof typeof T;
