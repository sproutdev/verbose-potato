import { CHUNK_SIZE, isWalkable, type Chunk } from "./chunk";

interface Node {
  col: number;
  row: number;
}

function key(n: Node): string {
  return `${n.col},${n.row}`;
}

function neighbors(n: Node): Node[] {
  return [
    { col: n.col + 1, row: n.row },
    { col: n.col - 1, row: n.row },
    { col: n.col, row: n.row + 1 },
    { col: n.col, row: n.row - 1 },
  ];
}

// Small grid (12x12) — plain A* with an array-scanned open set is plenty fast.
export function findPath(chunk: Chunk, start: Node, goal: Node): Node[] | null {
  if (!isWalkable(chunk, goal.col, goal.row)) return null;

  const startKey = key(start);
  const goalKey = key(goal);
  const open = new Map<string, Node>([[startKey, start]]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startKey, 0]]);
  const heuristic = (n: Node) => Math.abs(n.col - goal.col) + Math.abs(n.row - goal.row);
  const fScore = new Map<string, number>([[startKey, heuristic(start)]]);

  while (open.size > 0) {
    let currentKey = "";
    let currentF = Infinity;
    for (const [k, v] of open) {
      const f = fScore.get(k) ?? Infinity;
      if (f < currentF) {
        currentF = f;
        currentKey = k;
      }
      void v;
    }
    if (currentKey === goalKey) {
      const path: Node[] = [];
      let k: string | undefined = currentKey;
      while (k && k !== startKey) {
        const [col, row] = k.split(",").map(Number);
        path.unshift({ col, row });
        k = cameFrom.get(k);
      }
      return path;
    }

    const current = open.get(currentKey)!;
    open.delete(currentKey);

    for (const n of neighbors(current)) {
      if (!isWalkable(chunk, n.col, n.row)) continue;
      const nk = key(n);
      const tentativeG = (gScore.get(currentKey) ?? Infinity) + 1;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, currentKey);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + heuristic(n));
        if (!open.has(nk)) open.set(nk, n);
      }
    }
  }
  return null;
}

const SPEED = 2.2; // tiles per second
const PAUSE_MIN = 1500;
const PAUSE_MAX = 4000;

export class Wanderer {
  col: number;
  row: number;
  private path: Node[] = [];
  private pauseUntil = 0;
  private facing: "up" | "down" | "left" | "right" = "down";

  constructor(startCol: number, startRow: number) {
    this.col = startCol;
    this.row = startRow;
  }

  private tileCol(): number {
    return Math.round(this.col);
  }
  private tileRow(): number {
    return Math.round(this.row);
  }

  goTo(chunk: Chunk, col: number, row: number): boolean {
    const path = findPath(chunk, { col: this.tileCol(), row: this.tileRow() }, { col, row });
    if (!path || path.length === 0) return false;
    this.path = path;
    this.pauseUntil = 0;
    return true;
  }

  private pickRandomTarget(chunk: Chunk): Node {
    let tries = 0;
    while (tries < 50) {
      const col = Math.floor(Math.random() * CHUNK_SIZE);
      const row = Math.floor(Math.random() * CHUNK_SIZE);
      if (isWalkable(chunk, col, row) && (col !== this.tileCol() || row !== this.tileRow())) {
        return { col, row };
      }
      tries++;
    }
    return { col: this.tileCol(), row: this.tileRow() };
  }

  update(dt: number, now: number, chunk: Chunk): void {
    if (this.path.length === 0) {
      if (now >= this.pauseUntil) {
        const target = this.pickRandomTarget(chunk);
        const path = findPath(chunk, { col: this.tileCol(), row: this.tileRow() }, target);
        if (path && path.length > 0) {
          this.path = path;
        } else {
          this.pauseUntil = now + PAUSE_MIN;
        }
      }
      return;
    }

    const next = this.path[0];
    const dx = next.col - this.col;
    const dy = next.row - this.row;
    const dist = Math.hypot(dx, dy);
    const step = SPEED * dt;

    if (dist <= step) {
      this.col = next.col;
      this.row = next.row;
      this.path.shift();
      if (this.path.length === 0) {
        this.pauseUntil = now + PAUSE_MIN + Math.random() * (PAUSE_MAX - PAUSE_MIN);
      }
    } else {
      this.col += (dx / dist) * step;
      this.row += (dy / dist) * step;
      if (Math.abs(dx) > Math.abs(dy)) {
        this.facing = dx > 0 ? "right" : "left";
      } else {
        this.facing = dy > 0 ? "down" : "up";
      }
    }
  }

  getFacing(): string {
    return this.facing;
  }
}
