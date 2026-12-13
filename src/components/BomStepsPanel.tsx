import React from 'react';
import { Check, Download, ExternalLink } from 'lucide-react';
import { BUILD_STEPS, LEGO_COLORS } from '../data/legoColors';
import type {
  BestRecord,
  BlueprintData,
  BoardMatrix,
  BuildMode,
  ColorId,
  GridSize,
  StudioTheme,
} from '../types/mosaic';

interface BomStepsPanelProps {
  gridSize: GridSize;
  mode: BuildMode;
  theme: StudioTheme;
  currentStep: number;
  board: BoardMatrix;
  blueprint: BlueprintData;
  matchedStuds: number;
  totalPlacedStuds: number;
  placedCounts: Record<ColorId, number>;
  bestRecord?: BestRecord;
  onSelectStep: (stepId: number) => void;
  onExportCsv: () => void;
  onOpenReference: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const BomStepsPanel: React.FC<BomStepsPanelProps> = ({
  gridSize,
  mode,
  theme,
  currentStep,
  board,
  blueprint,
  matchedStuds,
  totalPlacedStuds,
  placedCounts,
  bestRecord,
  onSelectStep,
  onExportCsv,
  onOpenReference,
}) => {
  const pct =
    blueprint.totalStuds > 0 ? Math.round((matchedStuds / blueprint.totalStuds) * 100) : 0;

  const isStepCompleted = (stepId: number): boolean => {
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const bp = blueprint.cells[y][x];
        if (bp && bp.step === stepId && board[y][x] !== bp.colorId) {
          return false;
        }
      }
    }
    return true;
  };

  const refImageSrc =
    theme === 'dark'
      ? '/assets/aistudio/1797120972774_25bf6200.jpg'
      : '/assets/aistudio/1797121104027_1304b5ed.jpg';

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#232A38] dark:bg-[#131720] transition-colors">
      {/* Progress Summary */}
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
          Live BOM & Progress
        </h2>
        <span className="font-mono-num text-xs font-semibold text-slate-700 dark:text-slate-300">
          {pct}%
        </span>
      </div>

      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1E2430]">
        <div
          className="h-full transition-all duration-200"
          style={{
            width: `${pct}%`,
            background:
              'linear-gradient(90deg, #D01012, #FE8A18, #F2CD37, #237841, #36AEBF, #0055BF)',
          }}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
        <span>Blueprint Matched</span>
        <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
          {matchedStuds} / {blueprint.totalStuds} studs
        </span>
      </div>

      <div className="mt-1 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
        <span>Total Bricks on Plate</span>
        <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
          {totalPlacedStuds} studs
        </span>
      </div>

      {bestRecord && (
        <div className="mt-1 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>Best ({gridSize}×{gridSize})</span>
          <span className="font-mono-num font-semibold text-[#0055BF] dark:text-[#36AEBF]">
            {bestRecord.bestScore.toLocaleString()} pts · {formatDuration(bestRecord.bestTimeSeconds)}
          </span>
        </div>
      )}

      {/* 8-Step Interactive Navigator */}
      <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-[#232A38]">
        <h3 className="font-display text-xs font-bold text-slate-900 dark:text-slate-100">
          Build Steps (1–8)
        </h3>
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {BUILD_STEPS.map((step) => {
            const done = isStepCompleted(step.id);
            const active = mode === 'guided' && currentStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onSelectStep(step.id)}
                title={step.title}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#0055BF] bg-[#0055BF] text-white dark:border-[#36AEBF] dark:bg-[#36AEBF] dark:text-[#090B10]'
                    : done
                    ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-slate-200 bg-transparent text-slate-700 hover:border-slate-300 dark:border-[#232A38] dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {done && <Check className="h-3 w-3 shrink-0" />}
                <span>S{step.id}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact BrickLink Parts Breakdown */}
      <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-[#232A38]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xs font-bold text-slate-900 dark:text-slate-100">
            BrickLink Parts (1×1 #3024)
          </h3>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0055BF] hover:underline dark:text-[#36AEBF] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3 w-3" />
            Export CSV
          </button>
        </div>

        <div className="mt-2.5 max-h-[168px] space-y-1.5 overflow-y-auto pr-1">
          {LEGO_COLORS.map((color) => {
            const placed = placedCounts[color.id] || 0;
            const target = blueprint.targetCounts[color.id] || 0;
            return (
              <div
                key={color.id}
                className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: color.hex }}
                  />
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {color.bricklinkName}
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-400 dark:text-slate-500">
                    #{color.bricklinkId}
                  </span>
                </div>
                <span className="font-mono-num shrink-0 font-medium text-slate-700 dark:text-slate-300">
                  {placed}/{target}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Physical Sculpture Reference Thumbnail */}
      <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-[#232A38]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xs font-bold text-slate-900 dark:text-slate-100">
            Reference Sculpture
          </h3>
          <button
            type="button"
            onClick={onOpenReference}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0055BF] hover:underline dark:text-[#36AEBF] whitespace-nowrap cursor-pointer"
          >
            Inspect
            <ExternalLink className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenReference}
          className="group relative mt-2.5 block w-full overflow-hidden rounded-xl border border-slate-200 dark:border-[#232A38] cursor-pointer"
        >
          <img
            src={refImageSrc}
            alt={`Physical LEGO logo sculpture in ${theme === 'dark' ? 'Black Showcase' : 'White Studio'} lighting`}
            referrerPolicy="no-referrer"
            className="aspect-square w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 py-2 text-left">
            <span className="text-[11px] font-semibold text-white">
              {theme === 'dark' ? 'Black Showcase Reference' : 'White Studio Reference'}
            </span>
          </div>
        </button>
      </div>
    </aside>
  );
};
