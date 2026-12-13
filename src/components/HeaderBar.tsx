import React from 'react';

interface HeaderBarProps {
  onOpenReference: () => void;
  onExportCsv: () => void;
  onExportPng: () => void;
  onAutoComplete: () => void;
  isAutoBuilding: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onOpenReference,
  onExportCsv,
  onExportPng,
  onAutoComplete,
  isAutoBuilding,
}) => {
  return (
    <header className="w-full border-b border-slate-200 bg-white dark:border-[#232A38] dark:bg-[#131720] transition-colors">
      <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-8 px-6 py-3.5">
        <a
          href="#top"
          onClick={(e) => e.preventDefault()}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
        >
          BrickMosaic Studio
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={onOpenReference}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reference Photos
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            BrickLink CSV
          </button>
          <button
            type="button"
            onClick={onExportPng}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export PNG
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onAutoComplete}
            disabled={isAutoBuilding}
            className="rounded-lg bg-[#0055BF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#004499] disabled:opacity-50 dark:bg-[#36AEBF] dark:text-[#090B10] dark:hover:bg-[#4bc2d3] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0055BF]"
          >
            {isAutoBuilding ? 'Building...' : 'Auto Complete'}
          </button>
        </div>
      </div>
    </header>
  );
};
