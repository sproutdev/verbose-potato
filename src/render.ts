import { SHEET_SRC, TILE_SIZE, T, type TileName } from "./tiles";
import { CHUNK_SIZE, DECOR_SPRITES, type Chunk } from "./chunk";

export function loadSheet(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `${import.meta.env.BASE_URL}${SHEET_SRC}`;
  });
}

export function drawTile(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  name: TileName,
  x: number,
  y: number,
  scale: number
): void {
  const [col, row] = T[name];
  ctx.drawImage(
    sheet,
    col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE,
    x, y, TILE_SIZE * scale, TILE_SIZE * scale
  );
}

export function drawGround(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  chunk: Chunk,
  originX: number,
  originY: number,
  scale: number
): void {
  for (let row = 0; row < CHUNK_SIZE; row++) {
    for (let col = 0; col < CHUNK_SIZE; col++) {
      drawTile(
        ctx, sheet, chunk.ground[row][col],
        originX + col * TILE_SIZE * scale,
        originY + row * TILE_SIZE * scale,
        scale
      );
    }
  }
}

export interface Drawable {
  row: number; // sort key: lower on screen draws later (on top)
  draw: () => void;
}

export function drawDecor(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  chunk: Chunk,
  originX: number,
  originY: number,
  scale: number
): Drawable[] {
  return chunk.decor.map((d) => {
    const sprite = DECOR_SPRITES[d.kind];
    const x = originX + d.col * TILE_SIZE * scale;
    const baseY = originY + d.row * TILE_SIZE * scale;
    return {
      row: d.row,
      draw: () => {
        if (sprite.top) drawTile(ctx, sheet, sprite.top, x, baseY - 2 * TILE_SIZE * scale, scale);
        if (sprite.mid) drawTile(ctx, sheet, sprite.mid, x, baseY - 1 * TILE_SIZE * scale, scale);
        drawTile(ctx, sheet, sprite.base, x, baseY, scale);
      },
    };
  });
}
