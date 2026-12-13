import React from 'react';
import { Eraser } from 'lucide-react';
import { COLOR_MAP, LEGO_COLORS } from '../data/legoColors';
import type { BrushSelection, BuildMode, ColorId } from '../types/mosaic';

interface ColorTrayPanelProps {
  selectedBrush: BrushSelection;
  mode: BuildMode;
  stepColors: Set<ColorId>;
  placedCounts: Record<ColorId, number>;
  targetCounts: Record<ColorId, number>;
  onSelectBrush: (brush: BrushSelection) => void;
  onDragStartColor: (colorId: ColorId) => void;
  onDragEndColor: () => void;
}

export const ColorTrayPanel: React.FC<ColorTrayPanelProps> = ({
  selectedBrush,
  mode,
  stepColors,
  placedCounts,
  targetCounts,
  onSelectBrush,
  onDragStartColor,
  onDragEndColor,
}) => {
  const activeLabel =
    selectedBrush === 'eraser' ? 'Eraser Tool' : COLOR_MAP[selectedBrush].name;

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#232A38] dark:bg-[#131720] transition-colors">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
          LEGO Brick Palette
        </h2>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
          {activeLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {LEGO_COLORS.map((color) => {
          const isSelected = selectedBrush === color.id;
          const isStepActive = mode === 'free' || stepColors.has(color.id);
          const placed = placedCounts[color.id] || 0;
          const target = targetCounts[color.id] || 0;

          return (
            <button
              key={color.id}
              type="button"
              draggable
              onClick={() => onSelectBrush(color.id)}
              onDragStart={() => {
                onSelectBrush(color.id);
                onDragStartColor(color.id);
              }}
              onDragEnd={onDragEndColor}
              title={`${color.name} (BrickLink ID ${color.bricklinkId}) · Key ${color.shortcut}`}
              className={`group relative flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0055BF] ${
                isSelected
                  ? 'border-[#0055BF] bg-[#0055BF]/8 dark:border-[#36AEBF] dark:bg-[#36AEBF]/12'
                  : 'border-slate-200 bg-transparent hover:border-slate-300 dark:border-[#232A38] dark:hover:border-slate-600'
              } ${!isStepActive && !isSelected ? 'opacity-45 hover:opacity-80' : 'opacity-100'}`}
            >
              {/* Physical 3D Brick Swatch */}
              <div
                className="relative h-7 w-7 shrink-0 rounded-md shadow-xs"
                style={{
                  backgroundColor: color.hex,
                  boxShadow:
                    'inset 0 -2px 0 rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.28)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.22)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.32)',
                  }}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {color.name}
                  </span>
                </div>
                <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                  {placed}/{target}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Eraser Button */}
      <button
        type="button"
        onClick={() => onSelectBrush('eraser')}
        className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          selectedBrush === 'eraser'
            ? 'border-red-500 bg-red-50 text-red-700 dark:border-red-400 dark:bg-red-500/15 dark:text-red-300'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-[#232A38] dark:bg-[#0D1017] dark:text-slate-300 dark:hover:border-slate-600'
        }`}
      >
        <Eraser className="h-3.5 w-3.5" />
        Eraser Tool (Right-Click / Key E)
      </button>

      {/* Clean unboxed builder guide */}
      <div className="mt-5 border-t border-slate-200/80 pt-4 text-xs leading-relaxed text-slate-600 dark:border-[#232A38] dark:text-slate-400">
        <p className="font-semibold text-slate-900 dark:text-slate-200">Builder Controls</p>
        <ul className="mt-1.5 space-y-1">
          <li>Click or drag across studs to place bricks.</li>
          <li>Drag any brick swatch directly onto the board.</li>
          <li>Right-click to remove studs · Keys 1–0 select colors.</li>
          <li>Hold Space + drag (or Pan button) when zoomed in.</li>
        </ul>
      </div>
    </aside>
  );
};
