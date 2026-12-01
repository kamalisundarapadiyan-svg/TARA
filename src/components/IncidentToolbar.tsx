import React from 'react';
import { Play, Pause, RotateCcw, Wifi, WifiOff } from 'lucide-react';
import type { IncidentSector } from '../types/tara';

interface IncidentToolbarProps {
  sectors: IncidentSector[];
  activeSector: IncidentSector;
  onSelectSector: (sectorId: string) => void;
  timelineIndex: number;
  onChangeTimeline: (idx: number) => void;
  isReplaying: boolean;
  onToggleReplay: () => void;
  activeAlertsCount: number;
  suspectedCount: number;
  confirmedCount: number;
  uncoveredTasksCount: number;
  lastSyncedLabel: string;
  isOfflineSimulated: boolean;
  onToggleOffline: () => void;
}

export const IncidentToolbar: React.FC<IncidentToolbarProps> = ({
  sectors,
  activeSector,
  onSelectSector,
  timelineIndex,
  onChangeTimeline,
  isReplaying,
  onToggleReplay,
  activeAlertsCount,
  suspectedCount,
  confirmedCount,
  uncoveredTasksCount,
  lastSyncedLabel,
  isOfflineSimulated,
  onToggleOffline,
}) => {
  const currentSnapshot = activeSector.timeline[timelineIndex] ?? activeSector.timeline[0];

  return (
    <div className="w-full border-b border-[#243040] bg-[#111923] px-6 py-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Disaster Area Selector + Situation Summary */}
        <div className="flex flex-wrap items-center gap-4 min-w-0">
          <div className="flex items-center gap-2">
            <label htmlFor="sector-select" className="text-xs font-medium text-slate-400 whitespace-nowrap">
              Incident Area
            </label>
            <select
              id="sector-select"
              value={activeSector.id}
              onChange={(e) => onSelectSector(e.target.value)}
              className="bg-[#161E29] border border-[#2B394D] text-slate-100 text-xs font-medium rounded-md px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400 tabular-nums">
            <span>{activeSector.hazardType}</span>
            <span aria-hidden="true">·</span>
            <span>River Stage {currentSnapshot.waterLevelM.toFixed(1)} m</span>
            <span aria-hidden="true">·</span>
            <span>{currentSnapshot.imageryPass}</span>
          </div>
        </div>

        {/* Operational Counters (Zero-Pill unboxed text with tabular numerals) */}
        <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Active Alerts</span>
            <span className="font-mono font-semibold text-slate-100">{activeAlertsCount}</span>
          </div>
          <span className="text-slate-600" aria-hidden="true">/</span>
          <div className="flex items-center gap-1.5">
            <span className="text-red-400 font-medium">Confirmed</span>
            <span className="font-mono font-semibold text-red-300">{confirmedCount}</span>
          </div>
          <span className="text-slate-600" aria-hidden="true">/</span>
          <div className="flex items-center gap-1.5">
            <span className="text-amber-400 font-medium">AI-Suspected</span>
            <span className="font-mono font-semibold text-amber-300">{suspectedCount}</span>
          </div>
          <span className="text-slate-600" aria-hidden="true">/</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Uncovered Needs</span>
            <span
              className={`font-mono font-semibold ${
                uncoveredTasksCount > 0 ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              {uncoveredTasksCount}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleOffline}
            title="Toggle simulated offline cache mode"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              isOfflineSimulated
                ? 'bg-amber-950/50 border-amber-700/70 text-amber-300'
                : 'bg-[#161E29] border-[#2B394D] text-slate-300 hover:border-slate-500'
            }`}
          >
            {isOfflineSimulated ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5 text-emerald-400" />}
            <span>{isOfflineSimulated ? 'Offline Cache' : `Cached ${lastSyncedLabel}`}</span>
          </button>
        </div>
      </div>

      {/* Incident Timeline Scrubber */}
      <div className="mt-3 pt-2.5 border-t border-[#1D2735] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
            Incident Timeline
          </span>
          <button
            type="button"
            onClick={onToggleReplay}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#161E29] border border-[#2B394D] text-xs font-medium text-slate-200 hover:bg-[#1E2937] whitespace-nowrap shrink-0"
          >
            {isReplaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isReplaying ? 'Pause' : 'Replay'}</span>
          </button>
          {timelineIndex < activeSector.timeline.length - 1 && (
            <button
              type="button"
              onClick={() => onChangeTimeline(activeSector.timeline.length - 1)}
              className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Jump to Now</span>
            </button>
          )}
        </div>

        {/* Segmented Chronological Steps */}
        <div className="flex items-center gap-1 bg-[#0E151E] p-1 rounded-md border border-[#243040] overflow-x-auto">
          {activeSector.timeline.map((snap, idx) => {
            const selected = idx === timelineIndex;
            return (
              <button
                key={snap.id}
                type="button"
                onClick={() => onChangeTimeline(idx)}
                className={`px-3 py-1 rounded text-xs font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                  selected
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#161E29]'
                }`}
              >
                {snap.offsetLabel} · {snap.timestamp}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-300 truncate max-w-md" title={currentSnapshot.headline}>
          {currentSnapshot.headline}
        </p>
      </div>
    </div>
  );
};
