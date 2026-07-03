import type { Company } from "./save";
import { DECOR_SPRITES, type DecorPlacement, type DecorSprite } from "./chunk";
import type { ChunkCoord, World } from "./world";

// Corporate: a small building that rises as the application progresses.
const FOUNDATION: DecorSprite = { base: "WALL_STONE_PLAIN", blocking: true };
const HALF_BUILT: DecorSprite = { mid: "WALL_STONE_PLAIN", base: "DOOR_STONE", blocking: true };
const COMPLETE_TOWER: DecorSprite = { top: "ROOF_GABLE_BLUE", mid: "WALL_STONE_PLAIN", base: "DOOR_STONE", blocking: true };

// Startup: a plant that grows in its garden bed.
const SEEDLING: DecorSprite = { base: "VINE", blocking: false };
const BUDDING: DecorSprite = { mid: "BUSH_MID", base: "BUSH_BASE", blocking: true };
const FULL_BLOOM: DecorSprite = { top: "TREE_GOLD_TOP", mid: "TREE_GOLD_MID", base: "TREE_GOLD_BASE", blocking: true };

// Rejections never remove anything — the lot becomes parkland instead.
// Picked deterministically per company so a reload never shuffles the view.
const PARK_KINDS = ["tree_green", "tree_autumn", "bush", "mushroom"] as const;

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

function parkSprite(company: Company): DecorSprite {
  const kind = PARK_KINDS[hashString(company.id) % PARK_KINDS.length];
  return DECOR_SPRITES[kind];
}

export function spriteForCompany(company: Company): DecorSprite {
  if (company.status === "closed") return parkSprite(company);

  // Ghosted stays at its last visible stage — still alive, still yours.
  const stage = company.status === "ghosted" ? "interview" : company.status;

  if (company.size === "corporate") {
    switch (stage) {
      case "applied": return FOUNDATION;
      case "interview": return HALF_BUILT;
      case "offer": return COMPLETE_TOWER;
      default: return FOUNDATION;
    }
  }
  switch (stage) {
    case "applied": return SEEDLING;
    case "interview": return BUDDING;
    case "offer": return FULL_BLOOM;
    default: return SEEDLING;
  }
}

// Deterministic, seeded by data (not stored positions): sorted by when the
// company was applied to, then by id as a stable tiebreaker.
function sortedByAppliedDate(companies: Company[]): Company[] {
  return [...companies].sort(
    (a, b) => a.dates.applied.localeCompare(b.dates.applied) || a.id.localeCompare(b.id)
  );
}

// Fills lot/bed slots across every currently-unlocked chunk, in unlock order —
// the home chunk's slots fill first, then overflow spills into the next
// unlocked chunk, and so on. Slots are still finite in total; companies
// beyond current capacity stay fully present in the data and list view, just
// without a lot yet, until fog unlock reveals more room. Nothing is lost.
export function refreshWorldDecor(world: World, unlocked: ChunkCoord[], companies: Company[]): void {
  const sorted = sortedByAppliedDate(companies);
  const corporate = sorted.filter((c) => c.size === "corporate");
  const startup = sorted.filter((c) => c.size === "startup");

  let corpIndex = 0;
  let startupIndex = 0;

  for (const coord of unlocked) {
    const chunk = world.getChunk(coord);

    const lots: DecorPlacement[] = [];
    for (const slot of chunk.slots.lot) {
      const company = corporate[corpIndex];
      if (!company) break;
      lots.push({ col: slot.col, row: slot.row, sprite: spriteForCompany(company) });
      corpIndex++;
    }

    const beds: DecorPlacement[] = [];
    for (const slot of chunk.slots.bed) {
      const company = startup[startupIndex];
      if (!company) break;
      beds.push({ col: slot.col, row: slot.row, sprite: spriteForCompany(company) });
      startupIndex++;
    }

    chunk.decor = [...chunk.baseDecor, ...lots, ...beds];
  }
}
