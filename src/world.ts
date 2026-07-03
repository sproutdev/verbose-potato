import { createGardenChunk, generateGardenChunk, type Chunk } from "./chunk";
import { hashCoord } from "./rng";

export interface ChunkCoord {
  cx: number;
  cy: number;
}

export type Direction = "N" | "E" | "S" | "W";

function key(c: ChunkCoord): string {
  return `${c.cx},${c.cy}`;
}

export function neighborCoord(coord: ChunkCoord, dir: Direction): ChunkCoord {
  switch (dir) {
    case "N": return { cx: coord.cx, cy: coord.cy - 1 };
    case "S": return { cx: coord.cx, cy: coord.cy + 1 };
    case "E": return { cx: coord.cx + 1, cy: coord.cy };
    case "W": return { cx: coord.cx - 1, cy: coord.cy };
  }
}

// Classic square spiral outward from the home chunk: right, down, left, up,
// expanding by one step every two legs. Deterministic unlock order — fog
// never shrinks, it only reveals more of this same sequence.
export function spiralCoords(n: number): ChunkCoord[] {
  const coords: ChunkCoord[] = [{ cx: 0, cy: 0 }];
  let cx = 0;
  let cy = 0;
  let steps = 1;
  let dir = 0;
  const dx = [1, 0, -1, 0];
  const dy = [0, 1, 0, -1];
  while (coords.length < n) {
    for (let leg = 0; leg < 2 && coords.length < n; leg++) {
      for (let s = 0; s < steps && coords.length < n; s++) {
        cx += dx[dir];
        cy += dy[dir];
        coords.push({ cx, cy });
      }
      dir = (dir + 1) % 4;
    }
    steps++;
  }
  return coords;
}

export class World {
  private chunks = new Map<string, Chunk>();
  private cachedOrder: ChunkCoord[] = [{ cx: 0, cy: 0 }];

  constructor(private unlockRate: number) {}

  setUnlockRate(rate: number): void {
    this.unlockRate = Math.max(1, rate);
  }

  unlockedCount(totalApplications: number): number {
    return 1 + Math.floor(totalApplications / this.unlockRate);
  }

  unlockedCoords(totalApplications: number): ChunkCoord[] {
    const count = this.unlockedCount(totalApplications);
    if (this.cachedOrder.length < count) this.cachedOrder = spiralCoords(count);
    return this.cachedOrder.slice(0, count);
  }

  isUnlocked(coord: ChunkCoord, totalApplications: number): boolean {
    return this.unlockedCoords(totalApplications).some((c) => c.cx === coord.cx && c.cy === coord.cy);
  }

  getChunk(coord: ChunkCoord): Chunk {
    const k = key(coord);
    let chunk = this.chunks.get(k);
    if (!chunk) {
      chunk = coord.cx === 0 && coord.cy === 0
        ? createGardenChunk(k)
        : generateGardenChunk(k, hashCoord(coord.cx, coord.cy));
      this.chunks.set(k, chunk);
    }
    return chunk;
  }
}
