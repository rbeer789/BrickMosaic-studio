import React from 'react';
import { Award, RotateCcw, X } from 'lucide-react';
import type { GridSize } from '../types/mosaic';

interface VictoryModalProps {
  open: boolean;
  gridSize: GridSize;
  score: number;
  elapsedSeconds: number;
  accuracyPercent: number;
  isNewBest: boolean;
  onPlayAgain: () => void;
  onContinueFreeMode: () => void;
  onClose: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  open,
  gridSize,
  score,
  elapsedSeconds,
  accuracyPercent,
  isNewBest,
  onPlayAgain,
  onContinueFreeMode,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#232A38] dark:bg-[#131720]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close summary"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2430] dark:hover:text-slate-200 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {gridSize}×{gridSize} Logo Mosaic Completed
              {isNewBest ? ' · New Personal Best' : ''}
            </p>
            <h2
              id="victory-title"
              className="font-display text-xl font-bold text-slate-900 dark:text-slate-50"
            >
              Build Complete
            </h2>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-slate-200/80 py-4 dark:border-[#232A38]">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Final Score</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-50">
              {score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Elapsed Time</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-50">
              {formatDuration(elapsedSeconds)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {accuracyPercent}%
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0055BF] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#004499] dark:bg-[#36AEBF] dark:text-[#090B10] dark:hover:bg-[#4bc2d3] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onContinueFreeMode}
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-[#232A38] dark:text-slate-200 dark:hover:bg-[#1E2430] whitespace-nowrap cursor-pointer"
          >
            Free Mosaic Mode
          </button>
        </div>
      </div>
    </div>
  );
};
