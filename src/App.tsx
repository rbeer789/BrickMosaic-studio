import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BomStepsPanel } from './components/BomStepsPanel';
import { ColorTrayPanel } from './components/ColorTrayPanel';
import { HeaderBar } from './components/HeaderBar';
import { MosaicStage } from './components/MosaicStage';
import { ReferenceModal } from './components/ReferenceModal';
import { VictoryModal } from './components/VictoryModal';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { COLOR_MAP, LEGO_COLORS } from './data/legoColors';
import type {
  BoardMatrix,
  BrushSelection,
  BuildMode,
  ColorId,
  GridSession,
  GridSize,
  PersistedStudioState,
} from './types/mosaic';
import { cloneBoard, createEmptyBoard, getBlueprint } from './utils/blueprint';
import { exportBrickLinkCsv, exportStudioPng } from './utils/export';
import {
  playBrickClick,
  playErrorBump,
  playStepChime,
  playVictoryFanfare,
} from './utils/sound';
import {
  createInitialSession,
  loadStudioState,
  saveStudioState,
} from './utils/storage';

interface HistoryStack {
  past: BoardMatrix[];
  future: BoardMatrix[];
}

function boardsEqual(a: BoardMatrix, b: BoardMatrix): boolean {
  if (a.length !== b.length) return false;
  for (let y = 0; y < a.length; y++) {
    for (let x = 0; x < a[y].length; x++) {
      if (a[y][x] !== b[y][x]) return false;
    }
  }
  return true;
}

function findNextStepAndColor(
  board: BoardMatrix,
  gridSize: GridSize,
  startStep: number
): { nextStep: number; nextColor: ColorId | null; allDone: boolean } {
  const bp = getBlueprint(gridSize);
  for (let offset = 0; offset < 8; offset++) {
    const step = ((startStep - 1 + offset) % 8) + 1;
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const cell = bp.cells[y][x];
        if (cell && cell.step === step && board[y][x] !== cell.colorId) {
          return { nextStep: step, nextColor: cell.colorId, allDone: false };
        }
      }
    }
  }
  return { nextStep: 8, nextColor: null, allDone: true };
}

export default function App() {
  const [studio, setStudio] = useState<PersistedStudioState>(() => loadStudioState());
  const [selectedBrush, setSelectedBrush] = useState<BrushSelection>('red');
  const [dragColor, setDragColor] = useState<ColorId | null>(null);
  const [isAutoBuilding, setIsAutoBuilding] = useState(false);
  const [celebrationTick, setCelebrationTick] = useState(0);
  const [lastPlacedCell, setLastPlacedCell] = useState<{
    x: number;
    y: number;
    tick: number;
  } | null>(null);
  const [victoryOpen, setVictoryOpen] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const historyRef = useRef<Record<GridSize, HistoryStack>>({
    32: { past: [], future: [] },
    48: { past: [], future: [] },
  });
  const [historyVersion, setHistoryVersion] = useState(0);
  const pendingStrokeRef = useRef<BoardMatrix | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const lastErrorFeedbackRef = useRef<number>(0);

  const activeSession = studio.sessions[studio.gridSize];
  const blueprint = useMemo(() => getBlueprint(studio.gridSize), [studio.gridSize]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  const clearAutoTimers = useCallback(() => {
    autoTimersRef.current.forEach((id) => window.clearTimeout(id));
    autoTimersRef.current = [];
    setIsAutoBuilding(false);
  }, []);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', studio.theme === 'dark');
  }, [studio.theme]);

  // Auto-save studio state to localStorage
  useEffect(() => {
    saveStudioState(studio);
  }, [studio]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      clearAutoTimers();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [clearAutoTimers]);

  // Initial brush sync to current step's needed color
  useEffect(() => {
    const { nextColor } = findNextStepAndColor(
      activeSession.board,
      studio.gridSize,
      activeSession.currentStep
    );
    if (nextColor) {
      setSelectedBrush(nextColor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio.gridSize]);

  // Live stats derived from active board
  const { matchedStuds, totalPlacedStuds, placedCounts, stepColors } = useMemo(() => {
    let matched = 0;
    let totalPlaced = 0;
    const counts = LEGO_COLORS.reduce(
      (acc, c) => {
        acc[c.id] = 0;
        return acc;
      },
      {} as Record<ColorId, number>
    );
    const activeColors = new Set<ColorId>();

    for (let y = 0; y < studio.gridSize; y++) {
      for (let x = 0; x < studio.gridSize; x++) {
        const placed = activeSession.board[y]?.[x] ?? null;
        const bp = blueprint.cells[y]?.[x] ?? null;
        if (placed) {
          totalPlaced += 1;
          counts[placed] += 1;
        }
        if (bp && placed === bp.colorId) {
          matched += 1;
        }
        if (bp && bp.step === activeSession.currentStep) {
          activeColors.add(bp.colorId);
        }
      }
    }

    return {
      matchedStuds: matched,
      totalPlacedStuds: totalPlaced,
      placedCounts: counts,
      stepColors: activeColors,
    };
  }, [activeSession.board, activeSession.currentStep, blueprint, studio.gridSize]);

  // Timer tick (runs when building has begun and isn't completed/paused)
  useEffect(() => {
    const hasStarted = totalPlacedStuds > 0 || activeSession.elapsedSeconds > 0;
    if (!hasStarted || activeSession.completed || isAutoBuilding || referenceOpen) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setStudio((prev) => {
        const g = prev.gridSize;
        const sess = prev.sessions[g];
        if (sess.completed) return prev;
        return {
          ...prev,
          sessions: {
            ...prev.sessions,
            [g]: {
              ...sess,
              elapsedSeconds: sess.elapsedSeconds + 1,
            },
          },
        };
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [
    totalPlacedStuds,
    activeSession.elapsedSeconds,
    activeSession.completed,
    isAutoBuilding,
    referenceOpen,
  ]);

  const pushHistorySnapshot = useCallback((gridSize: GridSize, snapshot: BoardMatrix) => {
    const stack = historyRef.current[gridSize];
    stack.past.push(snapshot);
    if (stack.past.length > 50) {
      stack.past.shift();
    }
    stack.future = [];
    setHistoryVersion((v) => v + 1);
  }, []);

  const handleStrokeStart = useCallback(() => {
    pendingStrokeRef.current = cloneBoard(studio.sessions[studio.gridSize].board);
  }, [studio.gridSize, studio.sessions]);

  const handleStrokeEnd = useCallback(() => {
    const snapshot = pendingStrokeRef.current;
    pendingStrokeRef.current = null;
    if (!snapshot) return;

    const currentBoard = studio.sessions[studio.gridSize].board;
    if (!boardsEqual(snapshot, currentBoard)) {
      pushHistorySnapshot(studio.gridSize, snapshot);
    }
  }, [pushHistorySnapshot, studio.gridSize, studio.sessions]);

  const applyCompletionCheck = useCallback(
    (
      nextSession: GridSession,
      gridSize: GridSize,
      prevBestRecords: PersistedStudioState['bestRecords'],
      soundOn: boolean,
      usedAuto = false
    ): {
      updatedSession: GridSession;
      updatedBestRecords: PersistedStudioState['bestRecords'];
      completedNow: boolean;
      newBestNow: boolean;
    } => {
      const bp = getBlueprint(gridSize);
      const { nextStep, nextColor, allDone } = findNextStepAndColor(
        nextSession.board,
        gridSize,
        nextSession.currentStep
      );

      let updatedSession = { ...nextSession };
      let updatedBestRecords = prevBestRecords;
      let completedNow = false;
      let newBestNow = false;

      if (allDone && !nextSession.completed) {
        completedNow = true;
        // Time bonus in guided mode
        const timeBonus = Math.max(0, 1500 - nextSession.elapsedSeconds * 3);
        const finalScore = nextSession.score + (usedAuto ? 0 : timeBonus);
        updatedSession = {
          ...updatedSession,
          currentStep: 8,
          score: finalScore,
          completed: true,
        };

        const prevBest = prevBestRecords[gridSize];
        if (!usedAuto && (!prevBest || finalScore > prevBest.bestScore)) {
          newBestNow = true;
          updatedBestRecords = {
            ...prevBestRecords,
            [gridSize]: {
              bestScore: finalScore,
              bestTimeSeconds: nextSession.elapsedSeconds,
              achievedAt: new Date().toISOString(),
            },
          };
        }
        playVictoryFanfare(soundOn);
      } else if (!allDone && nextStep !== nextSession.currentStep && studio.mode === 'guided') {
        // Step completed! Check if the old step has 0 remaining
        let oldStepRemaining = 0;
        for (let y = 0; y < gridSize; y++) {
          for (let x = 0; x < gridSize; x++) {
            const c = bp.cells[y][x];
            if (c && c.step === nextSession.currentStep && nextSession.board[y][x] !== c.colorId) {
              oldStepRemaining++;
            }
          }
        }
        if (oldStepRemaining === 0) {
          playStepChime(soundOn);
          updatedSession.currentStep = nextStep;
          if (nextColor) setSelectedBrush(nextColor);
          showToast(`Step ${nextSession.currentStep} complete — moving to Step ${nextStep}`);
        }
      }

      return { updatedSession, updatedBestRecords, completedNow, newBestNow };
    },
    [showToast, studio.mode]
  );

  const handleCellInteract = useCallback(
    (x: number, y: number, isErase: boolean) => {
      if (isAutoBuilding) return;
      if (x < 0 || x >= studio.gridSize || y < 0 || y >= studio.gridSize) return;

      const eraseMode = isErase || selectedBrush === 'eraser';

      if (eraseMode) {
        setStudio((prev) => {
          const g = prev.gridSize;
          const sess = prev.sessions[g];
          if (sess.board[y][x] === null) return prev;
          const nextBoard = cloneBoard(sess.board);
          nextBoard[y][x] = null;
          playBrickClick(prev.soundEnabled, 310);
          return {
            ...prev,
            sessions: {
              ...prev.sessions,
              [g]: {
                ...sess,
                board: nextBoard,
                completed: false,
              },
            },
          };
        });
        return;
      }

      const brushColor = selectedBrush;

      setStudio((prev) => {
        const g = prev.gridSize;
        const sess = prev.sessions[g];
        const bp = getBlueprint(g);
        const bpCell = bp.cells[y][x];

        if (prev.mode === 'guided') {
          if (!bpCell) {
            const now = Date.now();
            if (now - lastErrorFeedbackRef.current > 900) {
              lastErrorFeedbackRef.current = now;
              showToast('Empty baseplate stud — switch to Free Mosaic to place anywhere');
            }
            return prev;
          }
          if (bpCell.colorId !== brushColor) {
            const now = Date.now();
            if (now - lastErrorFeedbackRef.current > 650) {
              lastErrorFeedbackRef.current = now;
              playErrorBump(prev.soundEnabled);
              showToast(`This stud requires ${COLOR_MAP[bpCell.colorId].name}`);
              return {
                ...prev,
                sessions: {
                  ...prev.sessions,
                  [g]: {
                    ...sess,
                    streak: 0,
                    mistakes: sess.mistakes + 1,
                  },
                },
              };
            }
            return prev;
          }
        }

        if (sess.board[y][x] === brushColor) return prev;

        const nextBoard = cloneBoard(sess.board);
        nextBoard[y][x] = brushColor;

        const isCorrectGuided = bpCell?.colorId === brushColor;
        const nextStreak = isCorrectGuided ? sess.streak + 1 : sess.streak;
        const pointsEarned = isCorrectGuided ? 100 + Math.min(nextStreak, 12) * 15 : 25;

        playBrickClick(prev.soundEnabled, 530 + Math.random() * 85);
        setLastPlacedCell({ x, y, tick: performance.now() });

        const draftSession: GridSession = {
          ...sess,
          board: nextBoard,
          score: sess.score + pointsEarned,
          streak: nextStreak,
          correctPlacements: sess.correctPlacements + 1,
        };

        const { updatedSession, updatedBestRecords, completedNow, newBestNow } =
          applyCompletionCheck(draftSession, g, prev.bestRecords, prev.soundEnabled, false);

        if (completedNow) {
          setCelebrationTick((t) => t + 1);
          setIsNewBest(newBestNow);
          window.setTimeout(() => setVictoryOpen(true), 650);
        }

        return {
          ...prev,
          sessions: {
            ...prev.sessions,
            [g]: updatedSession,
          },
          bestRecords: updatedBestRecords,
        };
      });
    },
    [applyCompletionCheck, isAutoBuilding, selectedBrush, showToast, studio.gridSize]
  );

  const handleDropColorCluster = useCallback(
    (x: number, y: number, colorId: ColorId) => {
      if (isAutoBuilding) return;
      setSelectedBrush(colorId);

      setStudio((prev) => {
        const g = prev.gridSize;
        const sess = prev.sessions[g];
        const bp = getBlueprint(g);
        const nextBoard = cloneBoard(sess.board);
        let placedAny = false;
        let nextStreak = sess.streak;
        let addedScore = 0;

        for (let dy = 0; dy <= 1; dy++) {
          for (let dx = 0; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < g && ny >= 0 && ny < g) {
              const bpCell = bp.cells[ny][nx];
              if (prev.mode === 'free' || (bpCell && bpCell.colorId === colorId)) {
                if (nextBoard[ny][nx] !== colorId) {
                  nextBoard[ny][nx] = colorId;
                  placedAny = true;
                  nextStreak += 1;
                  addedScore += 100 + Math.min(nextStreak, 12) * 15;
                  setLastPlacedCell({ x: nx, y: ny, tick: performance.now() });
                }
              }
            }
          }
        }

        if (!placedAny) {
          playErrorBump(prev.soundEnabled);
          showToast(`No matching ${COLOR_MAP[colorId].name} studs at that drop target`);
          return prev;
        }

        playBrickClick(prev.soundEnabled, 580);

        const draftSession: GridSession = {
          ...sess,
          board: nextBoard,
          score: sess.score + addedScore,
          streak: nextStreak,
          correctPlacements: sess.correctPlacements + 1,
        };

        const { updatedSession, updatedBestRecords, completedNow, newBestNow } =
          applyCompletionCheck(draftSession, g, prev.bestRecords, prev.soundEnabled, false);

        if (completedNow) {
          setCelebrationTick((t) => t + 1);
          setIsNewBest(newBestNow);
          window.setTimeout(() => setVictoryOpen(true), 650);
        }

        return {
          ...prev,
          sessions: {
            ...prev.sessions,
            [g]: updatedSession,
          },
          bestRecords: updatedBestRecords,
        };
      });
    },
    [applyCompletionCheck, isAutoBuilding, showToast]
  );

  const handleUndo = useCallback(() => {
    const g = studio.gridSize;
    const stack = historyRef.current[g];
    if (stack.past.length === 0 || isAutoBuilding) return;

    const previous = stack.past.pop()!;
    stack.future.push(cloneBoard(studio.sessions[g].board));
    setHistoryVersion((v) => v + 1);

    setStudio((prev) => ({
      ...prev,
      sessions: {
        ...prev.sessions,
        [g]: {
          ...prev.sessions[g],
          board: previous,
          completed: false,
        },
      },
    }));
    playBrickClick(studio.soundEnabled, 380);
  }, [isAutoBuilding, studio.gridSize, studio.sessions, studio.soundEnabled]);

  const handleRedo = useCallback(() => {
    const g = studio.gridSize;
    const stack = historyRef.current[g];
    if (stack.future.length === 0 || isAutoBuilding) return;

    const next = stack.future.pop()!;
    stack.past.push(cloneBoard(studio.sessions[g].board));
    setHistoryVersion((v) => v + 1);

    setStudio((prev) => ({
      ...prev,
      sessions: {
        ...prev.sessions,
        [g]: {
          ...prev.sessions[g],
          board: next,
        },
      },
    }));
    playBrickClick(studio.soundEnabled, 520);
  }, [isAutoBuilding, studio.gridSize, studio.sessions, studio.soundEnabled]);

  const handleAutoBuildStep = useCallback(() => {
    if (isAutoBuilding) return;
    const g = studio.gridSize;
    const sess = studio.sessions[g];
    const bp = getBlueprint(g);

    const targets: { x: number; y: number; colorId: ColorId }[] = [];
    for (let y = 0; y < g; y++) {
      for (let x = 0; x < g; x++) {
        const cell = bp.cells[y][x];
        if (
          cell &&
          (studio.mode === 'free' || cell.step === sess.currentStep) &&
          sess.board[y][x] !== cell.colorId
        ) {
          targets.push({ x, y, colorId: cell.colorId });
        }
      }
    }

    if (targets.length === 0) {
      showToast('All studs for this step are already placed');
      return;
    }

    pushHistorySnapshot(g, cloneBoard(sess.board));
    setIsAutoBuilding(true);
    const delayPerStud = g === 48 ? 6 : 12;

    targets.forEach((target, idx) => {
      const id = window.setTimeout(() => {
        setStudio((prev) => {
          const currentSess = prev.sessions[g];
          const nextBoard = cloneBoard(currentSess.board);
          nextBoard[target.y][target.x] = target.colorId;
          setLastPlacedCell({ x: target.x, y: target.y, tick: performance.now() });

          if (idx % 3 === 0) {
            playBrickClick(prev.soundEnabled, 500 + (idx % 10) * 24);
          }

          let updatedSess: GridSession = {
            ...currentSess,
            board: nextBoard,
          };
          let updatedBest = prev.bestRecords;

          if (idx === targets.length - 1) {
            const check = applyCompletionCheck(
              updatedSess,
              g,
              prev.bestRecords,
              prev.soundEnabled,
              true
            );
            updatedSess = check.updatedSession;
            updatedBest = check.updatedBestRecords;
            if (check.completedNow) {
              setCelebrationTick((t) => t + 1);
              setIsNewBest(false);
              window.setTimeout(() => setVictoryOpen(true), 600);
            }
          }

          return {
            ...prev,
            sessions: {
              ...prev.sessions,
              [g]: updatedSess,
            },
            bestRecords: updatedBest,
          };
        });

        if (idx === targets.length - 1) {
          setIsAutoBuilding(false);
        }
      }, idx * delayPerStud);
      autoTimersRef.current.push(id);
    });
  }, [
    applyCompletionCheck,
    isAutoBuilding,
    pushHistorySnapshot,
    showToast,
    studio.gridSize,
    studio.mode,
    studio.sessions,
  ]);

  const handleAutoComplete = useCallback(() => {
    if (isAutoBuilding) return;
    const g = studio.gridSize;
    const sess = studio.sessions[g];
    const bp = getBlueprint(g);

    const targets: { x: number; y: number; colorId: ColorId; step: number }[] = [];
    for (let s = 1; s <= 8; s++) {
      for (let y = 0; y < g; y++) {
        for (let x = 0; x < g; x++) {
          const cell = bp.cells[y][x];
          if (cell && cell.step === s && sess.board[y][x] !== cell.colorId) {
            targets.push({ x, y, colorId: cell.colorId, step: s });
          }
        }
      }
    }

    if (targets.length === 0) {
      showToast('Mosaic is already 100% complete');
      return;
    }

    pushHistorySnapshot(g, cloneBoard(sess.board));
    setIsAutoBuilding(true);
    const delayPerStud = g === 48 ? 2.5 : 4.5;

    targets.forEach((target, idx) => {
      const id = window.setTimeout(() => {
        setStudio((prev) => {
          const currentSess = prev.sessions[g];
          const nextBoard = cloneBoard(currentSess.board);
          nextBoard[target.y][target.x] = target.colorId;
          setLastPlacedCell({ x: target.x, y: target.y, tick: performance.now() });

          if (idx % 7 === 0) {
            playBrickClick(prev.soundEnabled, 480 + (idx % 12) * 20);
          }

          let updatedSess: GridSession = {
            ...currentSess,
            board: nextBoard,
            currentStep: target.step,
          };
          let updatedBest = prev.bestRecords;

          if (idx === targets.length - 1) {
            const check = applyCompletionCheck(
              updatedSess,
              g,
              prev.bestRecords,
              prev.soundEnabled,
              true
            );
            updatedSess = check.updatedSession;
            updatedBest = check.updatedBestRecords;
            if (check.completedNow) {
              setCelebrationTick((t) => t + 1);
              setIsNewBest(false);
              window.setTimeout(() => setVictoryOpen(true), 600);
            }
          }

          return {
            ...prev,
            sessions: {
              ...prev.sessions,
              [g]: updatedSess,
            },
            bestRecords: updatedBest,
          };
        });

        if (idx === targets.length - 1) {
          setIsAutoBuilding(false);
        }
      }, idx * delayPerStud);
      autoTimersRef.current.push(id);
    });
  }, [
    applyCompletionCheck,
    isAutoBuilding,
    pushHistorySnapshot,
    showToast,
    studio.gridSize,
    studio.sessions,
  ]);

  const handleResetBoard = useCallback(() => {
    clearAutoTimers();
    const g = studio.gridSize;
    if (totalPlacedStuds > 0) {
      pushHistorySnapshot(g, cloneBoard(studio.sessions[g].board));
    }
    setVictoryOpen(false);
    setStudio((prev) => ({
      ...prev,
      sessions: {
        ...prev.sessions,
        [g]: {
          ...createInitialSession(g),
          board: createEmptyBoard(g),
        },
      },
    }));
    const { nextColor } = findNextStepAndColor(createEmptyBoard(g), g, 1);
    if (nextColor) setSelectedBrush(nextColor);
    showToast(`Cleared ${g}×${g} baseplate`);
  }, [clearAutoTimers, pushHistorySnapshot, showToast, studio.gridSize, studio.sessions, totalPlacedStuds]);

  const handleModeChange = useCallback(
    (mode: BuildMode) => {
      clearAutoTimers();
      setStudio((prev) => ({ ...prev, mode }));
    },
    [clearAutoTimers]
  );

  const handleGridSizeChange = useCallback(
    (gridSize: GridSize) => {
      if (gridSize === studio.gridSize) return;
      clearAutoTimers();
      setVictoryOpen(false);
      setStudio((prev) => ({ ...prev, gridSize }));
      showToast(`Switched to ${gridSize}×${gridSize} baseplate`);
    },
    [clearAutoTimers, showToast, studio.gridSize]
  );

  const handleSelectStep = useCallback(
    (stepId: number) => {
      clearAutoTimers();
      setStudio((prev) => ({
        ...prev,
        mode: 'guided',
        sessions: {
          ...prev.sessions,
          [prev.gridSize]: {
            ...prev.sessions[prev.gridSize],
            currentStep: stepId,
          },
        },
      }));
      const { nextColor } = findNextStepAndColor(
        studio.sessions[studio.gridSize].board,
        studio.gridSize,
        stepId
      );
      if (nextColor) setSelectedBrush(nextColor);
    },
    [clearAutoTimers, studio.gridSize, studio.sessions]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key.toLowerCase() === 'e') {
        setSelectedBrush('eraser');
        return;
      }

      const matchedColor = LEGO_COLORS.find((c) => c.shortcut === e.key);
      if (matchedColor) {
        setSelectedBrush(matchedColor.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo]);

  const handleExportCsv = useCallback(() => {
    exportBrickLinkCsv(activeSession.board, blueprint, studio.gridSize);
    showToast(`Exported BrickLink CSV (${studio.gridSize}×${studio.gridSize})`);
  }, [activeSession.board, blueprint, showToast, studio.gridSize]);

  const handleExportPng = useCallback(() => {
    exportStudioPng(activeSession.board, studio.gridSize, studio.theme);
    showToast(`Saved ${studio.theme === 'dark' ? 'Black Showcase' : 'White Studio'} PNG`);
  }, [activeSession.board, showToast, studio.gridSize, studio.theme]);

  // Trigger re-read of history lengths cleanly using historyVersion
  const canUndo = useMemo(
    () => historyRef.current[studio.gridSize].past.length > 0 && !isAutoBuilding,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [studio.gridSize, isAutoBuilding, historyVersion]
  );
  const canRedo = useMemo(
    () => historyRef.current[studio.gridSize].future.length > 0 && !isAutoBuilding,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [studio.gridSize, isAutoBuilding, historyVersion]
  );

  const totalAttempts = activeSession.correctPlacements + activeSession.mistakes;
  const accuracyPercent =
    totalAttempts > 0
      ? Math.round((activeSession.correctPlacements / totalAttempts) * 100)
      : 100;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#111827] dark:bg-[#090B10] dark:text-[#F8FAFC] transition-colors">
      <HeaderBar
        onOpenReference={() => setReferenceOpen(true)}
        onExportCsv={handleExportCsv}
        onExportPng={handleExportPng}
        onAutoComplete={handleAutoComplete}
        isAutoBuilding={isAutoBuilding}
      />

      <WorkspaceToolbar
        mode={studio.mode}
        gridSize={studio.gridSize}
        theme={studio.theme}
        showGhost={studio.showGhost}
        soundEnabled={studio.soundEnabled}
        onModeChange={handleModeChange}
        onGridSizeChange={handleGridSizeChange}
        onToggleTheme={() =>
          setStudio((prev) => ({
            ...prev,
            theme: prev.theme === 'light' ? 'dark' : 'light',
          }))
        }
        onToggleGhost={() =>
          setStudio((prev) => ({ ...prev, showGhost: !prev.showGhost }))
        }
        onToggleSound={() =>
          setStudio((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
        onResetBoard={handleResetBoard}
        onExportCsv={handleExportCsv}
        onExportPng={handleExportPng}
        onOpenReference={() => setReferenceOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1480px] flex-1 px-6 py-6">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_1fr_300px]">
          <ColorTrayPanel
            selectedBrush={selectedBrush}
            mode={studio.mode}
            stepColors={stepColors}
            placedCounts={placedCounts}
            targetCounts={blueprint.targetCounts}
            onSelectBrush={setSelectedBrush}
            onDragStartColor={setDragColor}
            onDragEndColor={() => setDragColor(null)}
          />

          <MosaicStage
            gridSize={studio.gridSize}
            mode={studio.mode}
            theme={studio.theme}
            showGhost={studio.showGhost}
            currentStep={activeSession.currentStep}
            board={activeSession.board}
            blueprint={blueprint}
            selectedBrush={selectedBrush}
            dragColor={dragColor}
            elapsedSeconds={activeSession.elapsedSeconds}
            score={activeSession.score}
            streak={activeSession.streak}
            canUndo={canUndo}
            canRedo={canRedo}
            isAutoBuilding={isAutoBuilding}
            celebrationTick={celebrationTick}
            lastPlacedCell={lastPlacedCell}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onStrokeStart={handleStrokeStart}
            onStrokeEnd={handleStrokeEnd}
            onCellInteract={handleCellInteract}
            onDropColorCluster={handleDropColorCluster}
            onAutoBuildStep={handleAutoBuildStep}
          />

          <BomStepsPanel
            gridSize={studio.gridSize}
            mode={studio.mode}
            theme={studio.theme}
            currentStep={activeSession.currentStep}
            board={activeSession.board}
            blueprint={blueprint}
            matchedStuds={matchedStuds}
            totalPlacedStuds={totalPlacedStuds}
            placedCounts={placedCounts}
            bestRecord={studio.bestRecords[studio.gridSize]}
            onSelectStep={handleSelectStep}
            onExportCsv={handleExportCsv}
            onOpenReference={() => setReferenceOpen(true)}
          />
        </div>
      </main>

      <VictoryModal
        open={victoryOpen}
        gridSize={studio.gridSize}
        score={activeSession.score}
        elapsedSeconds={activeSession.elapsedSeconds}
        accuracyPercent={accuracyPercent}
        isNewBest={isNewBest}
        onPlayAgain={handleResetBoard}
        onContinueFreeMode={() => {
          setVictoryOpen(false);
          handleModeChange('free');
        }}
        onClose={() => setVictoryOpen(false)}
      />

      <ReferenceModal
        open={referenceOpen}
        onClose={() => setReferenceOpen(false)}
      />

      {/* Non-intrusive Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xl transition-all duration-200 dark:bg-slate-100 dark:text-slate-900 ${
          toastMsg ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        {toastMsg}
      </div>
    </div>
  );
}
