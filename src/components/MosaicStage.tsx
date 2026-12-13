import React, { useEffect, useRef, useState } from 'react';
import {
  Hand,
  Maximize2,
  Redo2,
  Sparkles,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BUILD_STEPS, COLOR_MAP, LEGO_COLORS } from '../data/legoColors';
import type {
  BlueprintData,
  BoardMatrix,
  BrushSelection,
  BuildMode,
  ColorId,
  GridSize,
  StudioTheme,
} from '../types/mosaic';
import { drawLegoBrick } from '../utils/brickRenderer';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

interface MosaicStageProps {
  gridSize: GridSize;
  mode: BuildMode;
  theme: StudioTheme;
  showGhost: boolean;
  currentStep: number;
  board: BoardMatrix;
  blueprint: BlueprintData;
  selectedBrush: BrushSelection;
  dragColor: ColorId | null;
  elapsedSeconds: number;
  score: number;
  streak: number;
  canUndo: boolean;
  canRedo: boolean;
  isAutoBuilding: boolean;
  celebrationTick: number;
  lastPlacedCell: { x: number; y: number; tick: number } | null;
  onUndo: () => void;
  onRedo: () => void;
  onStrokeStart: () => void;
  onStrokeEnd: () => void;
  onCellInteract: (x: number, y: number, isErase: boolean) => void;
  onDropColorCluster: (x: number, y: number, colorId: ColorId) => void;
  onAutoBuildStep: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const CANVAS_PX = 768; // Divisible cleanly by 32 (24px) and 48 (16px)

export const MosaicStage: React.FC<MosaicStageProps> = ({
  gridSize,
  mode,
  theme,
  showGhost,
  currentStep,
  board,
  blueprint,
  selectedBrush,
  dragColor,
  elapsedSeconds,
  score,
  streak,
  canUndo,
  canRedo,
  isAutoBuilding,
  celebrationTick,
  lastPlacedCell,
  onUndo,
  onRedo,
  onStrokeStart,
  onStrokeEnd,
  onCellInteract,
  onDropColorCluster,
  onAutoBuildStep,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animTimersRef = useRef<number[][]>(
    Array.from({ length: 48 }, () => Array<number>(48).fill(0))
  );
  const confettiRef = useRef<ConfettiParticle[]>([]);
  const hoverCellRef = useRef<{ x: number; y: number } | null>(null);
  const isPointerDownRef = useRef(false);
  const pointerButtonRef = useRef(0);
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number }>({
    x: 0,
    y: 0,
    origX: 0,
    origY: 0,
  });

  const [zoom, setZoom] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [panToolActive, setPanToolActive] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);

  // Sync spacebar for temporary pan mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Trigger brick drop-in animation timestamp
  useEffect(() => {
    if (lastPlacedCell) {
      const { x, y } = lastPlacedCell;
      if (y >= 0 && y < 48 && x >= 0 && x < 48) {
        animTimersRef.current[y][x] = performance.now();
      }
    }
  }, [lastPlacedCell]);

  // Trigger confetti celebration burst
  useEffect(() => {
    if (celebrationTick === 0) return;
    const particles: ConfettiParticle[] = [];
    for (let i = 0; i < 130; i++) {
      const c = LEGO_COLORS[Math.floor(Math.random() * LEGO_COLORS.length)].hex;
      particles.push({
        x: CANVAS_PX / 2 + (Math.random() - 0.5) * 300,
        y: CANVAS_PX / 2 + (Math.random() - 0.5) * 140,
        vx: (Math.random() - 0.5) * 12,
        vy: -Math.random() * 11 - 2.5,
        size: 7 + Math.random() * 6,
        color: c,
        life: 95 + Math.random() * 60,
      });
    }
    confettiRef.current = particles;
  }, [celebrationTick]);

  // Reset zoom/pan when grid size switches
  useEffect(() => {
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
  }, [gridSize]);

  // Keep latest props in ref for smooth 60fps canvas loop
  const renderStateRef = useRef({
    gridSize,
    mode,
    theme,
    showGhost,
    currentStep,
    board,
    blueprint,
    selectedBrush,
  });
  renderStateRef.current = {
    gridSize,
    mode,
    theme,
    showGhost,
    currentStep,
    board,
    blueprint,
    selectedBrush,
  };

  useEffect(() => {
    let rafId = 0;
    const drawFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const {
        gridSize: gSize,
        mode: activeMode,
        theme: activeTheme,
        showGhost: ghostOn,
        currentStep: stepNow,
        board: boardNow,
        blueprint: bpNow,
        selectedBrush: brushNow,
      } = renderStateRef.current;

      const isDark = activeTheme === 'dark';
      const cell = CANVAS_PX / gSize;
      const pulse = 0.32 + 0.24 * Math.sin(now / 260);

      ctx.clearRect(0, 0, CANVAS_PX, CANVAS_PX);
      ctx.fillStyle = isDark ? '#111318' : '#FFFFFF';
      ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);

      for (let y = 0; y < gSize; y++) {
        for (let x = 0; x < gSize; x++) {
          const px = x * cell;
          const py = y * cell;
          const cx = px + cell / 2;
          const cy = py + cell / 2;

          // Baseplate grid line & empty stud
          ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.05)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, cell, cell);

          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.23, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? '#1C212B' : '#EEF2F7';
          ctx.fill();

          const bpCell = bpNow.cells[y]?.[x] ?? null;
          const placed = boardNow[y]?.[x] ?? null;

          // Blueprint ghost hint
          if (!placed && bpCell && ghostOn) {
            const hex = COLOR_MAP[bpCell.colorId].hex;
            if (activeMode === 'guided' && bpCell.step === stepNow) {
              ctx.fillStyle = hex;
              ctx.globalAlpha = 0.24 + pulse * 0.25;
              ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
              ctx.globalAlpha = 0.85;
              ctx.strokeStyle = hex;
              ctx.lineWidth = Math.max(1.2, cell * 0.08);
              ctx.strokeRect(px + 1.2, py + 1.2, cell - 2.4, cell - 2.4);
              ctx.globalAlpha = 1;
            } else if (activeMode === 'free' || bpCell.step < stepNow) {
              ctx.fillStyle = hex;
              ctx.globalAlpha = 0.16;
              ctx.fillRect(px + 1.5, py + 1.5, cell - 3, cell - 3);
              ctx.globalAlpha = 1;
            } else {
              ctx.fillStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.045)';
              ctx.fillRect(px + 2.5, py + 2.5, cell - 5, cell - 5);
            }
          }

          // Placed LEGO stud
          if (placed) {
            let scale = 1;
            const age = now - (animTimersRef.current[y]?.[x] ?? 0);
            if (age > 0 && age < 170) {
              const t = age / 170;
              scale = 1.26 - 0.26 * t;
            }
            drawLegoBrick(ctx, x, y, cell, COLOR_MAP[placed].hex, scale, 1);

            if (activeMode === 'guided' && (!bpCell || bpCell.colorId !== placed)) {
              ctx.strokeStyle = '#EF4444';
              ctx.lineWidth = 2;
              ctx.strokeRect(px + 1.5, py + 1.5, cell - 3, cell - 3);
            }
          }
        }
      }

      // Hover preview
      const hover = hoverCellRef.current;
      if (hover && hover.x >= 0 && hover.x < gSize && hover.y >= 0 && hover.y < gSize) {
        if (brushNow === 'eraser') {
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.strokeRect(hover.x * cell + 1, hover.y * cell + 1, cell - 2, cell - 2);
        } else if (!boardNow[hover.y]?.[hover.x]) {
          drawLegoBrick(ctx, hover.x, hover.y, cell, COLOR_MAP[brushNow].hex, 1, 0.55);
        }
      }

      // Confetti particles
      const particles = confettiRef.current;
      if (particles.length > 0) {
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.19;
          p.life -= 1;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
          if (p.life <= 0 || p.y > CANVAS_PX + 24) {
            particles.splice(i, 1);
          }
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const getCellFromEvent = (e: React.MouseEvent<HTMLCanvasElement> | React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: -1, y: -1 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_PX / rect.width;
    const scaleY = CANVAS_PX / rect.height;
    const cellPx = CANVAS_PX / gridSize;
    const x = Math.floor(((e.clientX - rect.left) * scaleX) / cellPx);
    const y = Math.floor(((e.clientY - rect.top) * scaleY) / cellPx);
    return { x, y };
  };

  const isPanningMode = panToolActive || spacePressed;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    if (isPanningMode || e.button === 1) {
      isPanningRef.current = true;
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        origX: panOffset.x,
        origY: panOffset.y,
      };
      return;
    }

    isPointerDownRef.current = true;
    pointerButtonRef.current = e.button;
    onStrokeStart();
    const cell = getCellFromEvent(e);
    hoverCellRef.current = cell;
    onCellInteract(cell.x, cell.y, e.button === 2);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPanningRef.current) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      const limit = Math.max(0, (zoom - 1) * 280);
      setPanOffset({
        x: Math.max(-limit, Math.min(limit, panStartRef.current.origX + dx)),
        y: Math.max(-limit, Math.min(limit, panStartRef.current.origY + dy)),
      });
      return;
    }

    const cell = getCellFromEvent(e);
    hoverCellRef.current = cell;
    if (isPointerDownRef.current) {
      onCellInteract(cell.x, cell.y, pointerButtonRef.current === 2);
    }
  };

  const handlePointerUp = () => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }
    if (isPointerDownRef.current) {
      isPointerDownRef.current = false;
      onStrokeEnd();
    }
  };

  const handleZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.min(2.5, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next === 1) setPanOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const resetZoomPan = () => {
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
    setPanToolActive(false);
  };

  const stepInfo = BUILD_STEPS[currentStep - 1];

  return (
    <section className="flex flex-col items-center gap-4">
      {/* Step Banner & Live HUD Strip */}
      <div className="w-full max-w-[660px] rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#232A38] dark:bg-[#131720] transition-colors">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{mode === 'guided' ? `Step ${currentStep} of 8` : 'Creative Studio'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{gridSize}×{gridSize} Grid</span>
            </div>
            <h2 className="font-display mt-0.5 text-base font-bold text-slate-900 dark:text-slate-50">
              {mode === 'guided' ? stepInfo.title : 'Free Mosaic Canvas'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {mode === 'guided'
                ? stepInfo.description
                : 'Place any official LEGO brick freely on the baseplate or trace the faint blueprint.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onAutoBuildStep}
            disabled={isAutoBuilding}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0055BF] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#004499] disabled:opacity-50 dark:bg-[#36AEBF] dark:text-[#090B10] dark:hover:bg-[#4bc2d3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {mode === 'guided' ? 'Auto Step' : 'Fill Blueprint'}
          </button>
        </div>

        {/* Compact HUD Strip: Timer, Score, Streak + Undo/Redo & Zoom */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3 dark:border-[#232A38]">
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Time </span>
              <span className="font-mono-num font-bold text-slate-900 dark:text-slate-100">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              |
            </span>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Score </span>
              <span className="font-mono-num font-bold text-slate-900 dark:text-slate-100">
                {score.toLocaleString()}
              </span>
            </div>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              |
            </span>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Streak </span>
              <span className="font-mono-num font-bold text-[#0055BF] dark:text-[#36AEBF]">
                {streak}×
              </span>
            </div>
          </div>

          {/* Canvas Tools: Undo, Redo, Zoom, Pan */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="rounded-md border border-slate-200 p-1.5 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-[#232A38] dark:text-slate-300 dark:hover:bg-[#1E2430] cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="rounded-md border border-slate-200 p-1.5 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-[#232A38] dark:text-slate-300 dark:hover:bg-[#1E2430] cursor-pointer"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-slate-200 dark:bg-[#232A38]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => handleZoom(-0.25)}
              disabled={zoom <= 1}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="rounded-md border border-slate-200 p-1.5 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-[#232A38] dark:text-slate-300 dark:hover:bg-[#1E2430] cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-num min-w-[44px] text-center text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => handleZoom(0.25)}
              disabled={zoom >= 2.5}
              title="Zoom In"
              aria-label="Zoom In"
              className="rounded-md border border-slate-200 p-1.5 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-[#232A38] dark:text-slate-300 dark:hover:bg-[#1E2430] cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPanToolActive((p) => !p)}
              title="Pan Canvas (or hold Space)"
              aria-label="Toggle Pan Tool"
              aria-pressed={panToolActive}
              className={`rounded-md border p-1.5 transition-colors cursor-pointer ${
                isPanningMode
                  ? 'border-[#0055BF] bg-[#0055BF]/10 text-[#0055BF] dark:border-[#36AEBF] dark:bg-[#36AEBF]/15 dark:text-[#36AEBF]'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-[#232A38] dark:text-slate-300 dark:hover:bg-[#1E2430]'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={resetZoomPan}
                title="Reset View"
                aria-label="Reset Zoom"
                className="rounded-md border border-slate-200 p-1.5 text-slate-700 transition-colors hover:bg-slate-100 dark:border-[#232A38] dark:text-slate-300 dark:hover:bg-[#1E2430] cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Physical Baseplate Frame */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-4 transition-all ${
          theme === 'dark'
            ? 'border-[#232A38] bg-[#111318] shadow-[0_20px_50px_rgba(0,0,0,0.65)]'
            : 'border-slate-200 bg-white shadow-[0_18px_42px_rgba(15,23,42,0.10)]'
        }`}
      >
        <div className="overflow-hidden rounded-lg">
          <canvas
            ref={canvasRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => {
              hoverCellRef.current = null;
              handlePointerUp();
            }}
            onDragOver={(e) => {
              e.preventDefault();
              hoverCellRef.current = getCellFromEvent(e);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragColor) {
                const cell = getCellFromEvent(e);
                onStrokeStart();
                onDropColorCluster(cell.x, cell.y, dragColor);
                onStrokeEnd();
              }
            }}
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
              cursor: isPanningMode ? 'grab' : 'crosshair',
            }}
            className="block h-[min(78vw,580px)] w-[min(78vw,580px)] touch-none select-none transition-transform duration-75"
          />
        </div>
      </div>
    </section>
  );
};
