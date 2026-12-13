import { COLOR_MAP } from '../data/legoColors';
import type {
  BoardMatrix,
  ColorId,
  GridSession,
  GridSize,
  PersistedStudioState,
} from '../types/mosaic';
import { createEmptyBoard } from './blueprint';

const STORAGE_KEY = 'brickmosaic_studio_v1';

export function createInitialSession(gridSize: GridSize): GridSession {
  return {
    board: createEmptyBoard(gridSize),
    currentStep: 1,
    elapsedSeconds: 0,
    score: 0,
    streak: 0,
    mistakes: 0,
    correctPlacements: 0,
    completed: false,
  };
}

export function createDefaultState(): PersistedStudioState {
  return {
    version: 1,
    gridSize: 32,
    mode: 'guided',
    theme: 'light', // White Studio default
    showGhost: true,
    soundEnabled: true,
    sessions: {
      32: createInitialSession(32),
      48: createInitialSession(48),
    },
    bestRecords: {},
  };
}

function sanitizeBoard(raw: unknown, gridSize: GridSize): BoardMatrix {
  if (!Array.isArray(raw) || raw.length !== gridSize) {
    return createEmptyBoard(gridSize);
  }
  return raw.map((row) => {
    if (!Array.isArray(row) || row.length !== gridSize) {
      return Array<ColorId | null>(gridSize).fill(null);
    }
    return row.map((cell) =>
      typeof cell === 'string' && cell in COLOR_MAP ? (cell as ColorId) : null
    );
  });
}

function sanitizeSession(raw: unknown, gridSize: GridSize): GridSession {
  if (!raw || typeof raw !== 'object') {
    return createInitialSession(gridSize);
  }
  const obj = raw as Partial<GridSession>;
  return {
    board: sanitizeBoard(obj.board, gridSize),
    currentStep:
      typeof obj.currentStep === 'number' && obj.currentStep >= 1 && obj.currentStep <= 8
        ? obj.currentStep
        : 1,
    elapsedSeconds:
      typeof obj.elapsedSeconds === 'number' && obj.elapsedSeconds >= 0 ? obj.elapsedSeconds : 0,
    score: typeof obj.score === 'number' && obj.score >= 0 ? obj.score : 0,
    streak: typeof obj.streak === 'number' && obj.streak >= 0 ? obj.streak : 0,
    mistakes: typeof obj.mistakes === 'number' && obj.mistakes >= 0 ? obj.mistakes : 0,
    correctPlacements:
      typeof obj.correctPlacements === 'number' && obj.correctPlacements >= 0
        ? obj.correctPlacements
        : 0,
    completed: Boolean(obj.completed),
  };
}

export function loadStudioState(): PersistedStudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    const defaults = createDefaultState();

    return {
      version: 1,
      gridSize: parsed.gridSize === 48 ? 48 : 32,
      mode: parsed.mode === 'free' ? 'free' : 'guided',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      showGhost: typeof parsed.showGhost === 'boolean' ? parsed.showGhost : defaults.showGhost,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : defaults.soundEnabled,
      sessions: {
        32: sanitizeSession(parsed.sessions?.[32], 32),
        48: sanitizeSession(parsed.sessions?.[48], 48),
      },
      bestRecords: parsed.bestRecords ?? {},
    };
  } catch {
    return createDefaultState();
  }
}

export function saveStudioState(state: PersistedStudioState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
