import type { TileName } from "./tiles";
import { mulberry32 } from "./rng";

export const CHUNK_SIZE = 12;
// The crossroads position is fixed for every chunk (see World architecture doc)
// so adjacent chunks' paths always line up, regardless of template or seed.
export const PATH_COL = 5;
export const PATH_ROW = 6;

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

// `kind` is a static hand-authored decoration; `sprite` is a raw sprite for
// dynamic placements (e.g. a company's building) that don't have a fixed name.
export interface DecorPlacement {
  col: number;
  row: number;
  kind?: DecorKind;
  sprite?: DecorSprite;
}

export function spriteFor(placement: DecorPlacement): DecorSprite {
  return placement.kind ? DECOR_SPRITES[placement.kind] : placement.sprite!;
}

export interface SlotCoord {
  col: number;
  row: number;
}

export interface Chunk {
  id: string;
  template: "garden" | "street" | "pond" | "hill";
  ground: TileName[][];
  // The hand-authored decoration, never touched after creation.
  baseDecor: DecorPlacement[];
  // baseDecor + whatever companies currently occupy the lot/bed slots.
  // Rebuilt whenever company data changes (see companies.ts).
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

// Base pattern for every chunk template (confirmed after Phase 2): a
// crossroads at col 5 / row 6 that exits all four edges, so any neighboring
// chunk stamped in Phase 3 lines up regardless of which direction the town
// grows. The four quadrants it carves out (NW/NE/SW/SE) each read as their
// own small garden room instead of one scattered field.
const GARDEN_GROUND = [
  ".....=......",
  ".....=...*..",
  ".....=......",
  ".....=......",
  "..,..=......",
  ".....=......",
  "============",
  ".....=......",
  ".....=......",
  ".,...=....*.",
  ".....=......",
  ".....=......",
];

const GARDEN_DECOR = [
  " T A   p G  ",
  "            ",
  "T  m       p",
  "        W   ",
  "        b   ",
  "            ",
  "            ",
  "            ",
  "            ",
  "B      s v A",
  "            ",
  " p  T  A T  ",
];

// Open cells not used by the crossroads or hand-placed decor, two per
// quadrant-ish — reserved for companies to fill in as they're logged
// (see companies.ts).
const LOT_SLOTS: SlotCoord[] = [
  { col: 2, row: 1 }, { col: 3, row: 4 },   // NW
  { col: 10, row: 1 }, { col: 9, row: 2 },  // NE
  { col: 2, row: 8 },                       // SW
  { col: 9, row: 8 },                       // SE
];

const BED_SLOTS: SlotCoord[] = [
  { col: 1, row: 3 },   // NW
  { col: 10, row: 3 },  // NE
  { col: 3, row: 9 },   // SW
  { col: 8, row: 10 },  // SE
];

export function createGardenChunk(id: string): Chunk {
  const baseDecor = parseDecor(GARDEN_DECOR);
  return {
    id,
    template: "garden",
    ground: parseGround(GARDEN_GROUND),
    baseDecor,
    decor: baseDecor,
    slots: {
      lot: LOT_SLOTS,
      bed: BED_SLOTS,
      decor: [],
      sanctuary: [{ col: 8, row: 3 }],
    },
  };
}

const TREE_KINDS: DecorKind[] = ["tree_green", "tree_autumn", "tree_gold", "pine_dark", "pine_light", "bush"];
const ACCENT_KINDS: DecorKind[] = ["mushroom", "vine"];

// Border cells available for seeded trees, skipping the crossroads exit on each edge.
const BORDER_CELLS: SlotCoord[] = [
  ...[0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11].map((col) => ({ col, row: 0 })),
  ...[0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11].map((col) => ({ col, row: CHUNK_SIZE - 1 })),
  ...[1, 2, 3, 4, 5, 7, 8, 9, 10].map((row) => ({ col: 0, row })),
  ...[1, 2, 3, 4, 5, 7, 8, 9, 10].map((row) => ({ col: CHUNK_SIZE - 1, row })),
];

function coordKey(c: SlotCoord): string {
  return `${c.col},${c.row}`;
}

// A stamped garden chunk for anywhere other than home (0,0): same crossroads,
// same lot/bed slot positions (so cross-chunk continuity and company placement
// both just work), but seeded grass variety, border trees, and accents so
// repeated stamps don't look identical. This is the "anti-repetition trick"
// from the architecture doc.
export function generateGardenChunk(id: string, seed: number): Chunk {
  const rand = mulberry32(seed);
  const occupied = new Set([...LOT_SLOTS, ...BED_SLOTS].map(coordKey));

  const ground: TileName[][] = [];
  for (let row = 0; row < CHUNK_SIZE; row++) {
    const rowTiles: TileName[] = [];
    for (let col = 0; col < CHUNK_SIZE; col++) {
      if (col === PATH_COL || row === PATH_ROW) {
        rowTiles.push("PATH_STONE");
        continue;
      }
      const roll = rand();
      if (roll < 0.06) rowTiles.push("GRASS_FLOWER");
      else if (roll < 0.1) rowTiles.push("GRASS_SPARKLE");
      else rowTiles.push("GRASS");
    }
    ground.push(rowTiles);
  }

  const decor: DecorPlacement[] = [];
  for (const cell of BORDER_CELLS) {
    if (occupied.has(coordKey(cell))) continue;
    if (rand() < 0.5) {
      const kind = TREE_KINDS[Math.floor(rand() * TREE_KINDS.length)];
      decor.push({ col: cell.col, row: cell.row, kind });
    }
  }
  for (let row = 1; row < CHUNK_SIZE - 1; row++) {
    for (let col = 1; col < CHUNK_SIZE - 1; col++) {
      if (col === PATH_COL || row === PATH_ROW) continue;
      const cell = { col, row };
      if (occupied.has(coordKey(cell))) continue;
      if (rand() < 0.02) {
        const kind = ACCENT_KINDS[Math.floor(rand() * ACCENT_KINDS.length)];
        decor.push({ col, row, kind });
      }
    }
  }

  return {
    id,
    template: "garden",
    ground,
    baseDecor: decor,
    decor,
    slots: {
      lot: LOT_SLOTS,
      bed: BED_SLOTS,
      decor: [],
      sanctuary: [],
    },
  };
}

export function isWalkable(chunk: Chunk, col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= CHUNK_SIZE || row >= CHUNK_SIZE) return false;
  const blocker = chunk.decor.find(
    (d) => d.col === col && d.row === row && spriteFor(d).blocking
  );
  return !blocker;
}
