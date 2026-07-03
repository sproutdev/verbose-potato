import { load, save } from "./save";
import type { Company } from "./save";
import { TILE_SIZE } from "./tiles";
import { CHUNK_SIZE, PATH_COL, PATH_ROW, isWalkable } from "./chunk";
import { loadSheet, drawGround, drawDecor, drawTile, type Drawable } from "./render";
import { Wanderer } from "./wanderer";
import { refreshWorldDecor } from "./companies";
import { wireQuickAdd } from "./quickadd";
import { renderListView, wireListViewSorting } from "./listview";
import { World, neighborCoord, type ChunkCoord, type Direction } from "./world";

const current = load();
current.data.meta.lastOpened = new Date().toISOString();
save(current);

const canvas = document.getElementById("world") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
ctx.imageSmoothingEnabled = false;

const world = new World(current.data.meta.settings.chunkUnlockRate);
let currentCoord: ChunkCoord = { cx: 0, cy: 0 };
let chunk = world.getChunk(currentCoord);
const wanderer = new Wanderer(6, 9);

function totalApplications(): number {
  return current.data.companies.length;
}

const fogStatus = document.getElementById("fog-status") as HTMLDivElement;

function refreshWorld(): void {
  const unlocked = world.unlockedCoords(totalApplications());
  refreshWorldDecor(world, unlocked, current.data.companies);
  const rate = current.data.meta.settings.chunkUnlockRate;
  const toNext = rate - (totalApplications() % rate);
  const gardens = unlocked.length === 1 ? "1 garden" : `${unlocked.length} gardens`;
  fogStatus.textContent = `${gardens} explored · ${toNext} more application${toNext === 1 ? "" : "s"} to unlock the next`;
}

function persistAndRefreshWorld(): void {
  save(current);
  refreshWorld();
}

function refreshListView(): void {
  renderListView(current.data.companies, () => {
    persistAndRefreshWorld();
  });
}

wireQuickAdd((company: Company) => {
  current.data.companies.push(company);
  persistAndRefreshWorld();
  refreshListView();
});

wireListViewSorting(refreshListView);

persistAndRefreshWorld();
refreshListView();

const chrome = document.getElementById("chrome") as HTMLDivElement;
const tabWorld = document.getElementById("tab-world") as HTMLButtonElement;
const tabList = document.getElementById("tab-list") as HTMLButtonElement;
const worldView = document.getElementById("world-view") as HTMLDivElement;
const listView = document.getElementById("list-view") as HTMLDivElement;

tabWorld.addEventListener("click", () => {
  tabWorld.classList.add("active");
  tabList.classList.remove("active");
  worldView.classList.remove("hidden");
  listView.classList.add("hidden");
  resize();
});

tabList.addEventListener("click", () => {
  tabList.classList.add("active");
  tabWorld.classList.remove("active");
  listView.classList.remove("hidden");
  worldView.classList.add("hidden");
});

const TOP_MARGIN_TILES = 2; // room for trees whose tops extend above row 0
const dpad = document.getElementById("dpad") as HTMLDivElement;

let scale = 3;
let originX = 0;
let originY = 0;

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  const chromeRect = chrome.getBoundingClientRect();
  const chromeSpace = chromeRect.height + 16;
  const dpadSpace = dpad.getBoundingClientRect().height + 16;
  // Exact measured width, not a guessed fudge factor — canvas.style.width must
  // never exceed this, or CSS `max-width:100%` squishes it horizontally only
  // (height is set explicitly too), distorting tiles and throwing off tap math.
  const maxCssWidth = chromeRect.width;
  const maxCssHeight = viewportHeight - chromeSpace - dpadSpace - 32;
  const gridWidthTiles = CHUNK_SIZE;
  const gridHeightTiles = CHUNK_SIZE + TOP_MARGIN_TILES;

  scale = Math.max(
    1,
    Math.min(
      6,
      Math.floor(Math.min(maxCssWidth / (gridWidthTiles * TILE_SIZE), maxCssHeight / (gridHeightTiles * TILE_SIZE)))
    )
  );

  const cssWidth = gridWidthTiles * TILE_SIZE * scale;
  const cssHeight = gridHeightTiles * TILE_SIZE * scale;

  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  canvas.width = cssWidth * dpr;
  canvas.height = cssHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  originX = 0;
  originY = TOP_MARGIN_TILES * TILE_SIZE * scale;
}

function tileFromEvent(clientX: number, clientY: number): { col: number; row: number } {
  const rect = canvas.getBoundingClientRect();
  const cssX = clientX - rect.left;
  const cssY = clientY - rect.top;
  const col = Math.floor((cssX - originX) / (TILE_SIZE * scale));
  const row = Math.floor((cssY - originY) / (TILE_SIZE * scale));
  return { col, row };
}

// The one path tile at each edge doubles as a gate into that neighboring chunk.
const GATE_CELLS: Record<Direction, { col: number; row: number }> = {
  N: { col: PATH_COL, row: 0 },
  S: { col: PATH_COL, row: CHUNK_SIZE - 1 },
  W: { col: 0, row: PATH_ROW },
  E: { col: CHUNK_SIZE - 1, row: PATH_ROW },
};

// Where the wanderer reappears on the far side after crossing.
const ENTRY_CELLS: Record<Direction, { col: number; row: number }> = {
  N: { col: PATH_COL, row: CHUNK_SIZE - 1 },
  S: { col: PATH_COL, row: 0 },
  W: { col: CHUNK_SIZE - 1, row: PATH_ROW },
  E: { col: 0, row: PATH_ROW },
};

function gateDirectionAt(col: number, row: number): Direction | null {
  for (const dir of Object.keys(GATE_CELLS) as Direction[]) {
    const cell = GATE_CELLS[dir];
    if (cell.col === col && cell.row === row) return dir;
  }
  return null;
}

function tryEnterNeighbor(dir: Direction): boolean {
  const neighbor = neighborCoord(currentCoord, dir);
  if (!world.isUnlocked(neighbor, totalApplications())) return false;
  currentCoord = neighbor;
  chunk = world.getChunk(currentCoord);
  const entry = ENTRY_CELLS[dir];
  wanderer.col = entry.col;
  wanderer.row = entry.row;
  return true;
}

canvas.addEventListener("pointerdown", (e) => {
  const { col, row } = tileFromEvent(e.clientX, e.clientY);
  const dir = gateDirectionAt(col, row);
  if (dir && world.isUnlocked(neighborCoord(currentCoord, dir), totalApplications())) {
    tryEnterNeighbor(dir);
    return;
  }
  if (isWalkable(chunk, col, row)) {
    wanderer.goTo(chunk, col, row);
  }
});

function moveStep(dCol: number, dRow: number): void {
  const col = Math.round(wanderer.col) + dCol;
  const row = Math.round(wanderer.row) + dRow;
  if (isWalkable(chunk, col, row)) {
    wanderer.goTo(chunk, col, row);
  }
}

document.getElementById("dpad-up")!.addEventListener("click", () => moveStep(0, -1));
document.getElementById("dpad-down")!.addEventListener("click", () => moveStep(0, 1));
document.getElementById("dpad-left")!.addEventListener("click", () => moveStep(-1, 0));
document.getElementById("dpad-right")!.addEventListener("click", () => moveStep(1, 0));

let sheet: HTMLImageElement | null = null;
let lastTime = performance.now();

// Locked neighbors show as soft mist with a gate marking the edge — the
// fog never shrinks, it only reveals more of the spiral as apps come in.
function drawBoundaryFog(): void {
  const total = totalApplications();
  const milestoneReached = total >= 25;
  (Object.keys(GATE_CELLS) as Direction[]).forEach((dir) => {
    const neighbor = neighborCoord(currentCoord, dir);
    if (world.isUnlocked(neighbor, total)) return;
    const cell = GATE_CELLS[dir];
    const x = originX + cell.col * TILE_SIZE * scale;
    const y = originY + cell.row * TILE_SIZE * scale;
    drawTile(ctx, sheet!, milestoneReached ? "GATE_DOORWAY_L" : "FENCE_GATE", x, y, scale);
    ctx.fillStyle = "rgba(201, 212, 210, 0.55)";
    ctx.fillRect(x, y, TILE_SIZE * scale, TILE_SIZE * scale);
  });
}

function frame(now: number): void {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  wanderer.update(dt, now, chunk);

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (sheet) {
    drawGround(ctx, sheet, chunk, originX, originY, scale);

    const decorDrawables = drawDecor(ctx, sheet, chunk, originX, originY, scale);
    const wandererDrawable: Drawable = {
      row: wanderer.row,
      draw: () => {
        drawTile(
          ctx, sheet!, "CHARACTER",
          originX + wanderer.col * TILE_SIZE * scale,
          originY + wanderer.row * TILE_SIZE * scale,
          scale
        );
      },
    };

    [...decorDrawables, wandererDrawable]
      .sort((a, b) => a.row - b.row)
      .forEach((d) => d.draw());

    drawBoundaryFog();
  }

  requestAnimationFrame(frame);
}

window.addEventListener("resize", resize);
resize();

loadSheet().then((img) => {
  sheet = img;
  requestAnimationFrame(frame);
});
