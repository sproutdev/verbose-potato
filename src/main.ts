import { load, save } from "./save";

const current = load();
current.data.meta.lastOpened = new Date().toISOString();
save(current);

const canvas = document.getElementById("world") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;

function resize(): void {
  const size = Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.9);
  canvas.width = size;
  canvas.height = size;
  draw();
}

function draw(): void {
  // Phase 0: the ugly green rectangle. Real tiles arrive in Phase 1.
  ctx.fillStyle = "#7A9E7E";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

window.addEventListener("resize", resize);
resize();
