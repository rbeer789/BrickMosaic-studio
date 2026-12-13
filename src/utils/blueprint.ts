import { LEGO_COLORS } from '../data/legoColors';
import type {
  BlueprintCell,
  BlueprintData,
  BoardMatrix,
  ColorId,
  GridSize,
} from '../types/mosaic';

type Point = [number, number];

function pointInConvexQuad(px: number, py: number, quad: Point[]): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    const cross = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]);
    if (Math.abs(cross) < 1e-6) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

const LEFT_TOP_ARM: Point[] = [
  [1.0, 14.2],
  [15.5, 6.2],
  [20.0, 8.3],
  [9.0, 14.0],
];

const LEFT_BOT_ARM: Point[] = [
  [1.0, 14.2],
  [9.0, 14.0],
  [18.0, 18.8],
  [13.5, 20.8],
];

const rot180 = ([x, y]: Point): Point => [32 - x, 32 - y];
const RIGHT_BOT_ARM: Point[] = LEFT_TOP_ARM.map(rot180);
const RIGHT_TOP_ARM: Point[] = LEFT_BOT_ARM.map(rot180);

export function createEmptyBoard(gridSize: GridSize): BoardMatrix {
  return Array.from({ length: gridSize }, () => Array<ColorId | null>(gridSize).fill(null));
}

export function cloneBoard(board: BoardMatrix): BoardMatrix {
  return board.map((row) => [...row]);
}

export function generateBlueprint(gridSize: GridSize): BlueprintData {
  const cells: (BlueprintCell | null)[][] = Array.from({ length: gridSize }, () =>
    Array<BlueprintCell | null>(gridSize).fill(null)
  );
  const targetCounts = LEGO_COLORS.reduce(
    (acc, c) => {
      acc[c.id] = 0;
      return acc;
    },
    {} as Record<ColorId, number>
  );
  const stepTotals: Record<number, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
    8: 0,
  };
  let totalStuds = 0;

  // Map grid cell centers to canonical [0..32] coordinate space
  const scale = 32 / gridSize;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const px = (x + 0.5) * scale;
      const py = (y + 0.5) * scale;

      const inLT = pointInConvexQuad(px, py, LEFT_TOP_ARM);
      const inLB = pointInConvexQuad(px, py, LEFT_BOT_ARM);
      const inRT = pointInConvexQuad(px, py, RIGHT_TOP_ARM);
      const inRB = pointInConvexQuad(px, py, RIGHT_BOT_ARM);

      let cell: BlueprintCell | null = null;

      if (inLT) {
        let colorId: ColorId = 'red';
        if (px < 6.2) colorId = 'violet';
        else if (px < 11.4) colorId = 'pink';
        cell = { colorId, step: 5 };
      } else if (inLB) {
        let colorId: ColorId = 'blue';
        if (px < 8.5) colorId = 'violet';
        else if (px < 12.2) colorId = 'purple';
        cell = { colorId, step: 6 };
      } else if (inRT) {
        const colorId: ColorId = px < 22.0 ? 'lime' : 'yellow';
        cell = { colorId, step: 7 };
      } else if (inRB) {
        let colorId: ColorId = 'yellow';
        if (px < 17.5) colorId = 'blue';
        else if (px < 21.5) colorId = 'azure';
        else if (px < 24.5) colorId = 'green';
        else if (px < 27.6) colorId = 'lime';
        cell = { colorId, step: 8 };
      } else {
        const dx = px - 16;
        const dy = py - 16;
        const dist = Math.hypot(dx, dy);
        if (dist >= 12.0 && dist <= 14.85) {
          let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
          if (deg < 0) deg += 360;

          let colorId: ColorId = 'red';
          let step = 1;
          if (deg < 18 || deg >= 342) {
            colorId = 'red';
            step = 1;
          } else if (deg < 68) {
            colorId = 'orange';
            step = 1;
          } else if (deg < 110) {
            colorId = 'yellow';
            step = 2;
          } else if (deg < 156) {
            colorId = 'green';
            step = 2;
          } else if (deg < 194) {
            colorId = 'azure';
            step = 3;
          } else if (deg < 235) {
            colorId = 'blue';
            step = 3;
          } else if (deg < 275) {
            colorId = 'purple';
            step = 4;
          } else {
            colorId = 'pink';
            step = 4;
          }

          cell = { colorId, step };
        }
      }

      cells[y][x] = cell;
      if (cell) {
        targetCounts[cell.colorId] += 1;
        stepTotals[cell.step] += 1;
        totalStuds += 1;
      }
    }
  }

  return {
    gridSize,
    cells,
    targetCounts,
    totalStuds,
    stepTotals,
  };
}

const BLUEPRINT_CACHE: Partial<Record<GridSize, BlueprintData>> = {};

export function getBlueprint(gridSize: GridSize): BlueprintData {
  if (!BLUEPRINT_CACHE[gridSize]) {
    BLUEPRINT_CACHE[gridSize] = generateBlueprint(gridSize);
  }
  return BLUEPRINT_CACHE[gridSize]!;
}
