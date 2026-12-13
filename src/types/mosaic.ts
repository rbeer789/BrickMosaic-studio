export type GridSize = 32 | 48;

export type BuildMode = 'guided' | 'free';

export type StudioTheme = 'light' | 'dark';

export type ColorId =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'azure'
  | 'blue'
  | 'purple'
  | 'violet'
  | 'pink';

export type BrushSelection = ColorId | 'eraser';

export interface LegoColor {
  id: ColorId;
  name: string;
  hex: string;
  bricklinkId: number;
  bricklinkName: string;
  shortcut: string;
}

export interface BlueprintCell {
  colorId: ColorId;
  step: number;
}

export interface BuildStepInfo {
  id: number;
  title: string;
  shortLabel: string;
  description: string;
  colors: ColorId[];
}

export type BoardMatrix = (ColorId | null)[][];

export interface BlueprintData {
  gridSize: GridSize;
  cells: (BlueprintCell | null)[][];
  targetCounts: Record<ColorId, number>;
  totalStuds: number;
  stepTotals: Record<number, number>;
}

export interface BestRecord {
  bestScore: number;
  bestTimeSeconds: number;
  achievedAt: string;
}

export interface GridSession {
  board: BoardMatrix;
  currentStep: number;
  elapsedSeconds: number;
  score: number;
  streak: number;
  mistakes: number;
  correctPlacements: number;
  completed: boolean;
}

export interface PersistedStudioState {
  version: number;
  gridSize: GridSize;
  mode: BuildMode;
  theme: StudioTheme;
  showGhost: boolean;
  soundEnabled: boolean;
  sessions: Record<GridSize, GridSession>;
  bestRecords: Partial<Record<GridSize, BestRecord>>;
}
