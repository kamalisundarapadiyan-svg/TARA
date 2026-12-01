import React, { useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import type {
  DetectionFinding,
  IncidentSector,
  MapNode,
  MapSegment,
  VerificationStatus,
} from '../types/tara';
import { getStatusLabel, getStatusTextClass } from '../utils/statusHelpers';

interface FieldViewProps {
  sector: IncidentSector;
  findings: DetectionFinding[];
  nodes: MapNode[];
  segments: MapSegment[];
  lastSyncedLabel: string;
  isOfflineSimulated: boolean;
  onSyncNow: () => void;
  onQuickVerify: (
    findingId: string,
    status: VerificationStatus,
    operator: string,
    note: string
  ) => void;
  onOpenInCommandRoom: (findingId: string) => void;
}

export const FieldView: React.FC<FieldViewProps> = ({
  sector,
  findings,
  nodes,
  segments,
  lastSyncedLabel,
  isOfflineSimulated,
  onSyncNow,
  onQuickVerify,
  onOpenInCommandRoom,
}) => {
  const [loadedImageIds, setLoadedImageIds] = useState<Set<string>>(new Set());

  const toggleImage = (id: string) => {
    setLoadedImageIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Low-Bandwidth Banner */}
      <div className="p-4 rounded-lg bg-[#121A24] border border-[#243040] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-300 tabular-nums">
            <span className="font-semibold text-emerald-400">Low-Bandwidth Field Mode</span>
            <span aria-hidden="true">·</span>
            <span>Payload &lt; 18 KB (imagery deferred)</span>
          </div>
          <h1 className="font-display text-lg font-semibold text-slate-100 mt-0.5">
            {sector.name}
          </h1>
          <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
            Local cache saved: {lastSyncedLabel}
            {isOfflineSimulated && ' · Viewing offline cached snapshot'}
          </div>
        </div>

        <button
          type="button"
          onClick={onSyncNow}
          disabled={isOfflineSimulated}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-semibold whitespace-nowrap ${
            isOfflineSimulated
              ? 'bg-[#1E293B] text-slate-500 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500 text-white'
          }`}
        >
          {isOfflineSimulated ? <WifiOff className="w-3.5 h-3.5" /> : <RefreshCw className="w-3.5 h-3.5" />}
          <span>{isOfflineSimulated ? 'Offline Mode Active' : 'Refresh Local Cache'}</span>
        </button>
      </div>

      {/* Simplified Vector Schematic Map (Zero Imagery Bandwidth) */}
      <section className="bg-[#0E151E] border border-[#243040] rounded-lg p-3">
        <div className="flex items-center justify-between mb-2 text-xs text-slate-400">
          <span className="font-medium text-slate-200">
            Simplified Vector Schematic (Works Offline)
          </span>
          <span className="font-mono tabular-nums">Vector only · 0 MB imagery</span>
        </div>

        <svg
          viewBox="0 0 1000 562"
          className="w-full h-auto max-h-[300px] bg-[#0B1117] rounded border border-[#1E2937]"
          role="img"
          aria-label="Simplified low-bandwidth vector map"
        >
          {segments.map((seg) => {
            const linked = findings.find(
              (f) => f.segmentId === seg.id && f.verificationStatus !== 'rejected'
            );
            const color = linked
              ? linked.verificationStatus === 'confirmed'
                ? '#EF4444'
                : '#F59E0B'
              : '#475569';
            return (
              <path
                key={seg.id}
                d={seg.pathD}
                fill="none"
                stroke={color}
                strokeWidth={linked ? 7 : 4}
                strokeDasharray={
                  linked?.verificationStatus === 'ai_suspected' ? '10 6' : undefined
                }
                strokeLinecap="round"
              />
            );
          })}

          {nodes.map((node) => (
            <g key={node.id} transform={`translate(${node.pos.x}, ${node.pos.y})`}>
              <circle r="7" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
              <text
                y="-11"
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="12"
                fontWeight="600"
              >
                {node.name}
              </text>
            </g>
          ))}

          {findings.map((f) => (
            <g key={f.id} transform={`translate(${f.pos.x}, ${f.pos.y})`}>
              <circle
                r="13"
                fill={f.verificationStatus === 'confirmed' ? '#991B1B' : '#78350F'}
                stroke={f.verificationStatus === 'confirmed' ? '#EF4444' : '#F59E0B'}
                strokeWidth="2.5"
              />
              <text y="4" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                !
              </text>
            </g>
          ))}
        </svg>
      </section>

      {/* Essential Field Alerts List */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-semibold text-slate-200">
          Essential Field Alerts ({findings.length})
        </h2>

        {findings.map((f) => {
          const firstStep = f.impactChain[3] ?? f.impactChain[2];
          const topOption = f.responseOptions[0];
          const showImg = loadedImageIds.has(f.id);

          return (
            <article
              key={f.id}
              className="p-4 rounded-lg bg-[#121A24] border border-[#243040] space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span className={`font-semibold ${getStatusTextClass(f.verificationStatus)}`}>
                      {getStatusLabel(f.verificationStatus)}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono text-slate-400">
                      {f.lat.toFixed(4)}°N, {f.lon.toFixed(4)}°E
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono text-slate-400">AI {f.aiOriginal.confidence}%</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-100 mt-1">{f.title}</h3>
                  <div className="text-xs text-slate-400">{f.locationLabel}</div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenInCommandRoom(f.id)}
                  className="px-3 py-1.5 rounded border border-[#2B394D] bg-[#0E151E] text-xs font-medium text-blue-300 hover:text-white whitespace-nowrap"
                >
                  Full Trace View
                </button>
              </div>

              <div className="text-xs text-slate-300 space-y-1 bg-[#0E151E] border border-[#1E2937] rounded p-3">
                <div>
                  <span className="font-semibold text-amber-300">Downstream Impact:</span>{' '}
                  {firstStep?.title}
                </div>
                {topOption && (
                  <div>
                    <span className="font-semibold text-sky-300">Suggested Action:</span>{' '}
                    {topOption.title} ({topOption.estTravelSummary} · Estimate)
                  </div>
                )}
              </div>

              {/* Tap-to-load image for low bandwidth */}
              {showImg && (
                <div className="w-full max-w-md aspect-[4/3] rounded overflow-hidden border border-[#243040]">
                  <img
                    src={f.imageUrl}
                    alt={f.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => toggleImage(f.id)}
                  className="px-3 py-2 rounded border border-[#2B394D] bg-[#0E151E] text-xs font-medium text-slate-300 hover:text-white"
                >
                  {showImg ? 'Hide Thumbnail' : 'Load Source Frame (~45 KB)'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onQuickVerify(
                        f.id,
                        'confirmed',
                        'Field Unit (Mobile)',
                        'Confirmed blockage via low-bandwidth field check.'
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onQuickVerify(
                        f.id,
                        'needs_review',
                        'Field Unit (Mobile)',
                        'Flagged from field for secondary check.'
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded bg-[#1E293B] hover:bg-[#2B3A52] border border-[#334155] text-xs font-semibold text-slate-200"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Flag Review</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
