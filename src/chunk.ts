import type { TileName } from "./tiles";

export const CHUNK_SIZE = 12;

export type DecorKind =
  | "tree_green"
  | "tree_autumn"
  | "tree_gold"
  | "pine_dark"
  | "pine_light"
  | "bush"
  | "mushroom"
  | "vine"
  | "well"
  | "bench"
  | "signpost";

export interface DecorSprite {
  top?: TileName;
  mid?: TileName;
  base: TileName;
  blocking: boolean;
}

export const DECOR_SPRITES: Record<DecorKind, DecorSprite> = {
  tree_green: { top: "TREE_GREEN_TOP", mid: "TREE_GREEN_MID", base: "TREE_GREEN_BASE", blocking: true },
  tree_autumn: { top: "TREE_AUTUMN_TOP", mid: "TREE_AUTUMN_MID", base: "TREE_AUTUMN_BASE", blocking: true },
  tree_gold: { top: "TREE_GOLD_TOP", mid: "TREE_GOLD_MID", base: "TREE_GOLD_BASE", blocking: true },
  pine_dark: { top: "PINE_DARK_TOP", mid: "PINE_DARK_MID", base: "PINE_DARK_BASE", blocking: true },
  pine_light: { top: "PINE_LIGHT_TOP", mid: "PINE_LIGHT_MID", base: "PINE_LIGHT_BASE", blocking: true },
  bush: { top: "BUSH_TOP", mid: "BUSH_MID", base: "BUSH_BASE", blocking: true },
  mushroom: { base: "MUSHROOM_RED", blocking: false },
  vine: { base: "VINE", blocking: false },
  well: { base: "WELL", blocking: true },
  bench: { base: "BENCH", blocking: false },
  signpost: { base: "SIGNPOST", blocking: true },
};

export interface DecorPlacement {
  col: number;
  row: number;
  kind: DecorKind;
}

export interface SlotCoord {
  col: number;
  row: number;
}

export interface Chunk {
  id: string;
  template: "garden" | "street" | "pond" | "hill";
  ground: TileName[][];
  decor: DecorPlacement[];
  slots: {
    lot: SlotCoord[];
    bed: SlotCoord[];
    decor: SlotCoord[];
    sanctuary: SlotCoord[];
  };
}

const GROUND_LEGEND: Record<string, TileName> = {
  ".": "GRASS",
  ",": "GRASS_FLOWER",
  "*": "GRASS_SPARKLE",
  "=": "PATH_STONE",
};

const DECOR_LEGEND: Record<string, DecorKind> = {
  T: "tree_green",
  A: "tree_autumn",
  G: "tree_gold",
  P: "pine_dark",
  p: "pine_light",
  B: "bush",
  m: "mushroom",
  v: "vine",
  W: "well",
  b: "bench",
  s: "signpost",
};

function parseGround(rows: string[]): TileName[][] {
  return rows.map((row) =>
    row.split("").map((ch) => GROUND_LEGEND[ch] ?? "GRASS")
  );
}

function parseDecor(rows: string[]): DecorPlacement[] {
  const placements: DecorPlacement[] = [];
  rows.forEach((row, r) => {
    row.split("").forEach((ch, c) => {
      const kind = DECOR_LEGEND[ch];
      if (kind) placements.push({ col: c, row: r, kind });
    });
  });
  return placements;
}

// Hand-designed for Phase 1. A path enters at the west edge (row 5),
// bends south at col 5, and exits east (row 8) — ready to continue into
// a neighboring chunk once cross-chunk stamping arrives in Phase 3.
const GARDEN_GROUND = [
  "............",
  ".,..........",
  "............",
  "......*.....",
  "............",
  "======......",
  ".....=......",
  ".....=..,...",
  ".....=======",
  "............",
  "..*.......,.",
  "............",
];

const GARDEN_DECOR = [
  "T  A  p  G  ",
  " B        B ",
  "            ",
  "      m     ",
  "T          T",
  "        p  T",
  "  W      T  ",
  "  b      s  ",
  " v m        ",
  "    A  P    ",
  "         B  ",
  " p   T   A  ",
];

export function createGardenChunk(id: string): Chunk {
  return {
    id,
    template: "garden",
    ground: parseGround(GARDEN_GROUND),
    decor: parseDecor(GARDEN_DECOR),
    slots: {
      lot: [],
      bed: [],
      decor: [],
      sanctuary: [{ col: 2, row: 6 }],
    },
  };
}

export function isWalkable(chunk: Chunk, col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= CHUNK_SIZE || row >= CHUNK_SIZE) return false;
  const blocker = chunk.decor.find(
    (d) => d.col === col && d.row === row && DECOR_SPRITES[d.kind].blocking
  );
  return !blocker;
}
