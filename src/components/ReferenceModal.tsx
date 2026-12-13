import React from 'react';
import { X } from 'lucide-react';

interface ReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

export const ReferenceModal: React.FC<ReferenceModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reference-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#232A38] dark:bg-[#131720]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="reference-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-50"
            >
              Physical LEGO Logo Reference Models
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Compare your stud mosaic against the White Studio and Black Showcase reference builds.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reference modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2430] dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-[#232A38] dark:bg-[#0D1017]">
            <img
              src="/assets/aistudio/1797121104027_1304b5ed.jpg"
              alt="White Studio LEGO Logo Build"
              referrerPolicy="no-referrer"
              className="aspect-square w-full object-cover"
            />
            <div className="px-4 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
              White Studio Backdrop · High-Key Contrast
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-[#232A38] dark:bg-[#0D1017]">
            <img
              src="/assets/aistudio/1797120972774_25bf6200.jpg"
              alt="Black Showcase LEGO Logo Build"
              referrerPolicy="no-referrer"
              className="aspect-square w-full object-cover"
            />
            <div className="px-4 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
              Black Showcase Backdrop · Saturated Contrast
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
