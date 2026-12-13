import React from 'react';
import { Eye, EyeOff, Moon, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import type { BuildMode, GridSize, StudioTheme } from '../types/mosaic';

interface WorkspaceToolbarProps {
  mode: BuildMode;
  gridSize: GridSize;
  theme: StudioTheme;
  showGhost: boolean;
  soundEnabled: boolean;
  onModeChange: (mode: BuildMode) => void;
  onGridSizeChange: (size: GridSize) => void;
  onToggleTheme: () => void;
  onToggleGhost: () => void;
  onToggleSound: () => void;
  onResetBoard: () => void;
  onExportCsv: () => void;
  onExportPng: () => void;
  onOpenReference: () => void;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  mode,
  gridSize,
  theme,
  showGhost,
  soundEnabled,
  onModeChange,
  onGridSizeChange,
  onToggleTheme,
  onToggleGhost,
  onToggleSound,
  onResetBoard,
  onExportCsv,
  onExportPng,
  onOpenReference,
}) => {
  return (
    <div className="w-full border-b border-slate-200/80 bg-[#F8F9FB] dark:border-[#232A38] dark:bg-[#0D1017] transition-colors">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-6 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          {/* Build Mode Segmented Control */}
          <div
            role="group"
            aria-label="Build Mode"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-[#232A38] dark:bg-[#131720]"
          >
            <button
              type="button"
              onClick={() => onModeChange('guided')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'guided'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232A38] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Guided Build
            </button>
            <button
              type="button"
              onClick={() => onModeChange('free')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'free'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232A38] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Free Mosaic
            </button>
          </div>

          {/* Grid Resolution Segmented Control */}
          <div
            role="group"
            aria-label="Baseplate Grid Size"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-[#232A38] dark:bg-[#131720]"
          >
            <button
              type="button"
              onClick={() => onGridSizeChange(32)}
              className={`font-mono-num rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gridSize === 32
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232A38] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              32×32 Studs
            </button>
            <button
              type="button"
              onClick={() => onGridSizeChange(48)}
              className={`font-mono-num rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gridSize === 48
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232A38] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              48×48 Studs
            </button>
          </div>
        </div>

        {/* Studio Utility Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleGhost}
            aria-pressed={showGhost}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showGhost
                ? 'border-[#0055BF]/30 bg-[#0055BF]/10 text-[#0055BF] dark:border-[#36AEBF]/40 dark:bg-[#36AEBF]/15 dark:text-[#36AEBF]'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-[#232A38] dark:bg-[#131720] dark:text-slate-300'
            }`}
          >
            {showGhost ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            Blueprint
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              soundEnabled
                ? 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-[#232A38] dark:bg-[#131720] dark:text-slate-100'
                : 'border-slate-200 bg-white text-slate-400 dark:border-[#232A38] dark:bg-[#131720] dark:text-slate-500'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-300 dark:border-[#232A38] dark:bg-[#131720] dark:text-slate-100 dark:hover:border-slate-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5" />
                Black Showcase
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5" />
                White Studio
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetBoard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-red-300 hover:text-red-600 dark:border-[#232A38] dark:bg-[#131720] dark:text-slate-300 dark:hover:border-red-500/40 dark:hover:text-red-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          {/* Mobile quick actions for items hidden in header nav on small screens */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={onOpenReference}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-[#232A38] dark:bg-[#131720] dark:text-slate-200 whitespace-nowrap shrink-0"
            >
              Reference
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-[#232A38] dark:bg-[#131720] dark:text-slate-200 whitespace-nowrap shrink-0"
            >
              CSV
            </button>
            <button
              type="button"
              onClick={onExportPng}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-[#232A38] dark:bg-[#131720] dark:text-slate-200 whitespace-nowrap shrink-0"
            >
              PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
