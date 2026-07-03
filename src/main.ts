import { load, save } from "./save";
import { TILE_SIZE } from "./tiles";
import { CHUNK_SIZE, isWalkable, createGardenChunk } from "./chunk";
import { loadSheet, drawGround, drawDecor, drawTile, type Drawable } from "./render";
import { Wanderer } from "./wanderer";

const current = load();
current.data.meta.lastOpened = new Date().toISOString();
save(current);

const canvas = document.getElementById("world") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
ctx.imageSmoothingEnabled = false;

const chunk = createGardenChunk("garden-0");
const wanderer = new Wanderer(6, 9);

const TOP_MARGIN_TILES = 2; // room for trees whose tops extend above row 0
const dpad = document.getElementById("dpad") as HTMLDivElement;

let scale = 3;
let originX = 0;
let originY = 0;

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  const dpadSpace = dpad.getBoundingClientRect().height + 44; // + #app gap/padding
  const maxCssWidth = window.innerWidth * 0.95;
  const maxCssHeight = viewportHeight - dpadSpace;
  const gridWidthTiles = CHUNK_SIZE;
  const gridHeightTiles = CHUNK_SIZE + TOP_MARGIN_TILES;

  scale = Math.max(
    2,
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

canvas.addEventListener("pointerdown", (e) => {
  const { col, row } = tileFromEvent(e.clientX, e.clientY);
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
  }

  requestAnimationFrame(frame);
}

window.addEventListener("resize", resize);
resize();

loadSheet().then((img) => {
  sheet = img;
  requestAnimationFrame(frame);
});
