export function shadeHex(hex: string, delta: number): string {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + delta));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + delta));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + delta));
  return `rgb(${r}, ${g}, ${b})`;
}

export function drawLegoBrick(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cellSize: number,
  hex: string,
  scale = 1,
  alpha = 1
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const cx = (x + 0.5) * cellSize;
  const cy = (y + 0.5) * cellSize;

  if (scale !== 1) {
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
  }

  const px = x * cellSize;
  const py = y * cellSize;
  const pad = Math.max(0.45, cellSize * 0.03);
  const w = cellSize - pad * 2;
  const bevel = Math.max(1.2, cellSize * 0.1);

  // Brick tile base
  ctx.fillStyle = hex;
  ctx.fillRect(px + pad, py + pad, w, w);

  // Top & left highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillRect(px + pad, py + pad, w, bevel);
  ctx.fillRect(px + pad, py + pad, bevel, w);

  // Bottom & right shadow bevel
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.fillRect(px + pad, py + pad + w - bevel * 1.1, w, bevel * 1.1);
  ctx.fillRect(px + pad + w - bevel, py + pad, bevel, w);

  // Circular stud shadow
  const r = cellSize * 0.28;
  ctx.beginPath();
  ctx.arc(cx + cellSize * 0.035, cy + cellSize * 0.065, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fill();

  // Stud body
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = shadeHex(hex, 12);
  ctx.fill();

  // Stud specular rim highlight
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1, r - 0.5), -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = Math.max(0.8, cellSize * 0.055);
  ctx.stroke();

  ctx.restore();
}
