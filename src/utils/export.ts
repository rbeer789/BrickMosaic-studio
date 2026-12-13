import { COLOR_MAP, LEGO_COLORS } from '../data/legoColors';
import type { BlueprintData, BoardMatrix, ColorId, GridSize, StudioTheme } from '../types/mosaic';
import { drawLegoBrick } from './brickRenderer';

function escapeCsvField(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportBrickLinkCsv(
  board: BoardMatrix,
  blueprint: BlueprintData,
  gridSize: GridSize
): void {
  const placedCounts = LEGO_COLORS.reduce(
    (acc, c) => {
      acc[c.id] = 0;
      return acc;
    },
    {} as Record<ColorId, number>
  );

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const c = board[y][x];
      if (c) placedCounts[c] += 1;
    }
  }

  const headers = [
    'Part Number (1x1 Plate)',
    'Part Name',
    'BrickLink Color ID',
    'BrickLink Color Name',
    'LEGO Color Name',
    'Hex Code',
    'Placed Qty',
    'Blueprint Target Qty',
    'Remaining Needed',
  ];

  const rows = LEGO_COLORS.map((c) => {
    const placed = placedCounts[c.id];
    const target = blueprint.targetCounts[c.id];
    const remaining = Math.max(0, target - placed);
    return [
      '3024',
      'Plate 1 x 1',
      c.bricklinkId,
      c.bricklinkName,
      c.name,
      c.hex,
      placed,
      target,
      remaining,
    ]
      .map(escapeCsvField)
      .join(',');
  });

  // Baseplate row
  const baseplatePart = gridSize === 32 ? '3811' : '4186';
  const baseplateRow = [
    baseplatePart,
    `Baseplate ${gridSize} x ${gridSize}`,
    '1 / 11',
    'White / Black',
    'Studio Baseplate',
    '#FFFFFF / #111318',
    1,
    1,
    0,
  ]
    .map(escapeCsvField)
    .join(',');

  const csvContent = [headers.map(escapeCsvField).join(','), ...rows, baseplateRow].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `brickmosaic-${gridSize}x${gridSize}-bricklink-bom.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStudioPng(
  board: BoardMatrix,
  gridSize: GridSize,
  theme: StudioTheme
): void {
  const size = 1152; // Cleanly divisible by both 32 (36px/cell) and 48 (24px/cell)
  const offscreen = document.createElement('canvas');
  offscreen.width = size;
  offscreen.height = size;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return;

  const isDark = theme === 'dark';
  ctx.fillStyle = isDark ? '#111318' : '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  const cellSize = size / gridSize;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const px = x * cellSize;
      const py = y * cellSize;
      const cx = px + cellSize / 2;
      const cy = py + cellSize / 2;

      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.045)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, cellSize, cellSize);

      ctx.beginPath();
      ctx.arc(cx, cy, cellSize * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#1C212B' : '#EEF2F7';
      ctx.fill();

      const placed = board[y][x];
      if (placed) {
        drawLegoBrick(ctx, x, y, cellSize, COLOR_MAP[placed].hex, 1, 1);
      }
    }
  }

  const link = document.createElement('a');
  link.download = `brickmosaic-${gridSize}x${gridSize}-${isDark ? 'black-showcase' : 'white-studio'}.png`;
  link.href = offscreen.toDataURL('image/png');
  link.click();
}
