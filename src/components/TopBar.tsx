import React from 'react';
import type { AppView } from '../types/tara';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  isTracing: boolean;
  onToggleTracePriority: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'command', label: 'Command Room' },
  { id: 'resources', label: 'Resource Board' },
  { id: 'export', label: 'Export & Accuracy' },
  { id: 'field', label: 'Field View' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onChangeView,
  isTracing,
  onToggleTracePriority,
}) => {
  return (
    <header className="w-full border-b border-[#243040] bg-[#0E151E] px-6 h-14 flex items-center justify-between gap-8">
      {/* Zone 1: Brand wordmark only */}
      <button
        type="button"
        onClick={() => onChangeView('command')}
        className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500"
      >
        TARA
      </button>

      {/* Zone 2: 4 single-line navigation links */}
      <nav aria-label="Primary Workspace" className="flex items-center gap-6 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                active
                  ? 'text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onToggleTracePriority}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
            isTracing
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'bg-blue-600 text-white hover:bg-blue-500'
          }`}
        >
          {isTracing ? 'Tracing Active Risk' : 'Trace This Risk'}
        </button>
      </div>
    </header>
  );
};
