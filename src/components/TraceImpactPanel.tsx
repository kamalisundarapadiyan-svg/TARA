import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  GitBranch,
  SlidersHorizontal,
  ShieldCheck,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  DetectionFinding,
  ResponseOption,
  VerificationStatus,
} from '../types/tara';
import { getStatusLabel, getStatusTextClass } from '../utils/statusHelpers';

export type InspectorTab = 'chain' | 'evidence' | 'options';

interface TraceImpactPanelProps {
  finding: DetectionFinding | undefined;
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  isTracing: boolean;
  onToggleTrace: () => void;
  activeChainStepIndex: number;
  onSelectChainStep: (stepIndex: number) => void;
  onVerifyFinding: (
    findingId: string,
    status: VerificationStatus,
    operator: string,
    note: string
  ) => void;
  previewOptionId: string | null;
  onSelectPreviewOption: (option: ResponseOption | null) => void;
  onStageOptionTask: (finding: DetectionFinding, option: ResponseOption) => void;
  stagedOptionIds: Set<string>;
  onNavigateToResources: () => void;
}

const OPERATORS = [
  'A. Sharma (Ops Lead)',
  'M. Patel (Bridge Engineer)',
  'R. Gurung (Field Scout)',
];

export const TraceImpactPanel: React.FC<TraceImpactPanelProps> = ({
  finding,
  activeTab,
  onChangeTab,
  isTracing,
  onToggleTrace,
  activeChainStepIndex,
  onSelectChainStep,
  onVerifyFinding,
  previewOptionId,
  onSelectPreviewOption,
  onStageOptionTask,
  stagedOptionIds,
  onNavigateToResources,
}) => {
  const [showBBox, setShowBBox] = useState(true);
  const [compareMode, setCompareMode] = useState<'current' | 'split'>('current');
  const [compareSlider, setCompareSlider] = useState(50);
  const [operator, setOperator] = useState(OPERATORS[0]);
  const [verifyNote, setVerifyNote] = useState('');
  const [imgError, setImgError] = useState(false);

  if (!finding) {
    return (
      <div className="bg-[#121A24] border border-[#243040] rounded-lg p-6 text-sm text-slate-400">
        No active detections at this timeline snapshot. Advance the Incident Timeline to inspect detections.
      </div>
    );
  }

  const handleVerify = (status: VerificationStatus) => {
    const defaultNotes: Record<VerificationStatus, string> = {
      confirmed: 'Verified blockage from aerial imagery & ground check.',
      needs_review: 'Flagged for secondary UAV low-altitude pass.',
      rejected: 'False positive upon operator visual inspection.',
      ai_suspected: 'Reset to AI-suspected.',
      unverified: 'Marked unverified.',
    };
    onVerifyFinding(
      finding.id,
      status,
      operator,
      verifyNote.trim() || defaultNotes[status]
    );
    setVerifyNote('');
  };

  return (
    <aside className="flex flex-col bg-[#121A24] border border-[#243040] rounded-lg overflow-hidden">
      {/* Selected Finding Header */}
      <div className="p-4 border-b border-[#243040] bg-[#141D28]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
              <span className={`font-semibold ${getStatusTextClass(finding.verificationStatus)}`}>
                {getStatusLabel(finding.verificationStatus)}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono text-slate-400">{finding.capturedAt}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono text-slate-400">
                {finding.lat.toFixed(4)}°N, {finding.lon.toFixed(4)}°E
              </span>
            </div>
            <h2 className="font-display text-base font-semibold text-slate-100 mt-1 leading-snug">
              {finding.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{finding.locationLabel}</p>
          </div>

          <button
            type="button"
            onClick={onToggleTrace}
            className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isTracing
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-[#1D2838] text-slate-200 border border-[#334155] hover:bg-[#253449]'
            }`}
          >
            {isTracing ? 'Tracing Chain' : 'Trace This Risk'}
          </button>
        </div>

        {/* Segmented Inspector Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1 p-1 bg-[#0B1117] rounded-md border border-[#243040]">
          <button
            type="button"
            onClick={() => onChangeTab('chain')}
            className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'chain'
                ? 'bg-[#1D2838] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5 shrink-0" />
            <span>Impact Chain</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('evidence')}
            className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'evidence'
                ? 'bg-[#1D2838] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Evidence & Verify</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('options')}
            className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'options'
                ? 'bg-[#1D2838] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Options ({finding.responseOptions.length})</span>
          </button>
        </div>
      </div>

      {/* Tab Body */}
      <div className="p-4 space-y-4 overflow-y-auto max-h-[680px]">
        {/* TAB 1: "What Could Fail Next?" 5-Step Causal Chain */}
        {activeTab === 'chain' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-300">
                What Could Fail Next? — Click any step to inspect on map
              </h3>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                5 linked steps
              </span>
            </div>

            <div className="space-y-2.5">
              {finding.impactChain.map((step) => {
                const isSelected = step.stepIndex === activeChainStepIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onSelectChainStep(step.stepIndex)}
                    className={`w-full text-left p-3 rounded-md border transition-colors ${
                      isSelected
                        ? 'bg-[#192434] border-amber-500/70'
                        : 'bg-[#0F1720] border-[#243040] hover:border-[#364861]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`inline-flex items-center justify-center w-5 h-5 rounded font-mono text-[11px] font-bold ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-[#1E293B] text-slate-300'
                          }`}
                        >
                          {step.stepIndex}
                        </span>
                        <span className="font-semibold text-amber-300">{step.label}</span>
                      </div>
                      <span className="text-xs font-mono text-slate-300 tabular-nums">
                        {step.confidence}% conf.
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-slate-100 mt-2">
                      {step.title}
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {step.summary}
                    </p>

                    {isSelected && (
                      <div className="mt-3 pt-2.5 border-t border-[#263447] space-y-2">
                        <div>
                          <div className="text-[11px] font-semibold text-slate-400">
                            Supporting Evidence
                          </div>
                          <ul className="mt-1 space-y-1">
                            {step.evidence.map((ev, i) => (
                              <li key={i} className="text-xs text-slate-200 flex items-start gap-1.5">
                                <span className="text-blue-400 mt-0.5" aria-hidden="true">•</span>
                                <span>{ev}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold text-slate-400">
                            Model Assumptions
                          </div>
                          <ul className="mt-1 space-y-1">
                            {step.assumptions.map((asmp, i) => (
                              <li key={i} className="text-xs text-slate-300 flex items-start gap-1.5">
                                <span className="text-amber-400 mt-0.5" aria-hidden="true">•</span>
                                <span>{asmp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-1 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onChangeTab('evidence')}
                className="px-3 py-2 rounded border border-[#2B394D] bg-[#0E151E] text-xs font-medium text-slate-200 hover:bg-[#182332]"
              >
                Inspect Source Image
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('options')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
              >
                <span>Compare Response Options</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: Evidence Viewer & Human Verification Workflow */}
        {activeTab === 'evidence' && (
          <div className="space-y-4">
            {/* Imagery Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300 tabular-nums">
                {finding.sensorSource} · {finding.capturedAt}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowBBox((v) => !v)}
                  className={`px-2.5 py-1 rounded text-xs font-medium border ${
                    showBBox
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-200'
                      : 'bg-[#0E151E] border-[#2B394D] text-slate-400'
                  }`}
                >
                  {showBBox ? 'Detection Box On' : 'Detection Box Off'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCompareMode((m) => (m === 'current' ? 'split' : 'current'))
                  }
                  className={`px-2.5 py-1 rounded text-xs font-medium border ${
                    compareMode === 'split'
                      ? 'bg-blue-600/20 border-blue-500/60 text-blue-200'
                      : 'bg-[#0E151E] border-[#2B394D] text-slate-300'
                  }`}
                >
                  {compareMode === 'split' ? 'Comparing T-6h' : 'Compare Earlier'}
                </button>
              </div>
            </div>

            {/* Evidence Frame with Bounding Box & Before/After Compare */}
            <div className="relative w-full aspect-[4/3] rounded-md overflow-hidden border border-[#243040] bg-[#0B1117]">
              {!imgError ? (
                <>
                  <img
                    src={finding.imageUrl}
                    alt={`${finding.title} aerial source frame`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />

                  {/* Earlier Baseline Wipe Comparison */}
                  {compareMode === 'split' && (
                    <div
                      className="absolute inset-0 overflow-hidden border-r-2 border-blue-400"
                      style={{ width: `${compareSlider}%` }}
                    >
                      <img
                        src={finding.earlierImageUrl}
                        alt={`Earlier baseline ${finding.earlierCapturedAt}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover max-w-none"
                        style={{ width: '100%', height: '100%' }}
                      />
                      <div className="absolute top-2 left-2 bg-[#0B1117]/90 border border-[#2B394D] px-2 py-0.5 rounded text-[11px] font-mono text-slate-200">
                        Earlier · {finding.earlierCapturedAt}
                      </div>
                    </div>
                  )}

                  {/* AI Detection Bounding Box */}
                  {showBBox && compareMode === 'current' && (
                    <div
                      className="absolute border-2 border-amber-400 bg-amber-400/10 pointer-events-none"
                      style={{
                        left: `${finding.bbox.xPct}%`,
                        top: `${finding.bbox.yPct}%`,
                        width: `${finding.bbox.wPct}%`,
                        height: `${finding.bbox.hPct}%`,
                      }}
                    >
                      <div className="absolute -top-6 left-0 bg-amber-500 text-slate-950 px-1.5 py-0.5 text-[11px] font-mono font-semibold whitespace-nowrap">
                        {finding.bbox.label}
                      </div>
                    </div>
                  )}

                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 py-2 flex items-center justify-between text-[11px] font-mono text-slate-200">
                    <span>
                      {finding.lat.toFixed(5)}°N, {finding.lon.toFixed(5)}°E
                    </span>
                    <span>{finding.capturedAt}</span>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#111923] to-[#0B1117]">
                  <ImageIcon className="w-8 h-8 text-slate-500 mb-2" />
                  <div className="text-xs font-medium text-slate-300">{finding.sensorSource}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{finding.locationLabel}</div>
                </div>
              )}
            </div>

            {compareMode === 'split' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>Baseline ({finding.earlierCapturedAt})</span>
                  <span>Current ({finding.capturedAt})</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={90}
                  value={compareSlider}
                  onChange={(e) => setCompareSlider(Number(e.target.value))}
                  aria-label="Compare earlier and newer imagery"
                  className="w-full accent-blue-500"
                />
                <p className="text-xs text-slate-300">{finding.earlierSummary}</p>
              </div>
            )}

            {/* Preserved Original AI Result (Immutable for Traceability) */}
            <div className="p-3 rounded-md bg-[#0E151E] border border-[#243040] space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">
                  Original AI Detection (Preserved)
                </span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {finding.aiOriginal.confidence}% confidence
                </span>
              </div>
              <div className="text-xs font-medium text-slate-100">
                {finding.aiOriginal.classification} ·{' '}
                <span className="font-mono text-slate-400">{finding.aiOriginal.modelName}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {finding.aiOriginal.rationale}
              </p>
            </div>

            {/* Human Verification Workflow */}
            <div className="p-3 rounded-md bg-[#141E2B] border border-[#2B394D] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <ShieldCheck className="w-4 h-4 text-blue-400" />
                  <span>Human Verification Workflow</span>
                </div>
                <span className={`text-xs font-semibold ${getStatusTextClass(finding.verificationStatus)}`}>
                  Current: {getStatusLabel(finding.verificationStatus)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value)}
                  aria-label="Authorized reviewer"
                  className="bg-[#0B1117] border border-[#2B394D] rounded px-2.5 py-1.5 text-xs text-slate-200"
                >
                  {OPERATORS.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="Optional inspection note (e.g., scout visual check, water depth)..."
                  className="bg-[#0B1117] border border-[#2B394D] rounded px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleVerify('confirmed')}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded bg-red-600/90 hover:bg-red-500 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify('needs_review')}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded bg-amber-600/90 hover:bg-amber-500 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Needs Review</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify('rejected')}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded bg-[#1E293B] hover:bg-[#2B3A52] border border-[#334155] text-xs font-semibold text-slate-200 whitespace-nowrap"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </div>

              {/* Traceable History */}
              <div className="pt-2 border-t border-[#243040] space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-400">
                  Verification Audit Trail
                </div>
                {finding.verificationHistory
                  .slice()
                  .reverse()
                  .map((entry, idx) => (
                    <div key={idx} className="text-[11px] text-slate-300 leading-snug">
                      <span className={`font-semibold ${getStatusTextClass(entry.status)}`}>
                        {getStatusLabel(entry.status)}
                      </span>{' '}
                      <span className="text-slate-400">by {entry.operator}</span>{' '}
                      <span className="font-mono text-slate-500">({entry.timestamp})</span>
                      <div className="text-slate-400">{entry.note}</div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Response Option Simulator */}
        {activeTab === 'options' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-300">
                Compare Practical Options (All projections labeled as estimates)
              </h3>
              {previewOptionId && (
                <button
                  type="button"
                  onClick={() => onSelectPreviewOption(null)}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  Clear Map Preview
                </button>
              )}
            </div>

            <div className="space-y-3">
              {finding.responseOptions.map((option) => {
                const isPreviewing = previewOptionId === option.id;
                const isStaged = stagedOptionIds.has(option.id);
                return (
                  <div
                    key={option.id}
                    className={`p-3.5 rounded-md border transition-colors ${
                      isPreviewing
                        ? 'bg-[#172436] border-sky-500/80'
                        : 'bg-[#0F1720] border-[#243040]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-semibold text-slate-100 leading-snug">
                        {option.title}
                      </div>
                      <span className="text-[11px] font-mono text-amber-300 whitespace-nowrap shrink-0">
                        Estimate
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs tabular-nums">
                      <div className="bg-[#0B1117] border border-[#1E2937] rounded px-2.5 py-1.5">
                        <div className="text-[11px] text-slate-400">Est. Travel Impact</div>
                        <div className="font-medium text-slate-100 mt-0.5">
                          {option.estTravelSummary}
                        </div>
                      </div>
                      <div className="bg-[#0B1117] border border-[#1E2937] rounded px-2.5 py-1.5">
                        <div className="text-[11px] text-slate-400">Est. People / Sites Helped</div>
                        <div className="font-medium text-emerald-300 mt-0.5">
                          ~{option.estPeopleHelped} people · {option.estFacilitiesHelped.length} sites
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 text-xs text-slate-300 space-y-1">
                      <div>
                        <span className="text-slate-400">Facilities:</span>{' '}
                        {option.estFacilitiesHelped.join(', ')}
                      </div>
                      <div>
                        <span className="text-slate-400">Required:</span>{' '}
                        {option.resourceRequirement}
                      </div>
                      <div>
                        <span className="text-slate-400">Tradeoff:</span> {option.tradeoff}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectPreviewOption(isPreviewing ? null : option)
                        }
                        className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors whitespace-nowrap ${
                          isPreviewing
                            ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                            : 'bg-[#161E29] border-[#2B394D] text-slate-200 hover:bg-[#1E2937]'
                        }`}
                      >
                        {isPreviewing ? 'Previewing on Map' : 'Preview Corridor'}
                      </button>

                      {!isStaged ? (
                        <button
                          type="button"
                          onClick={() => onStageOptionTask(finding, option)}
                          className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap"
                        >
                          Stage to Resource Board
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onNavigateToResources}
                          className="px-3 py-1.5 rounded bg-emerald-700/80 hover:bg-emerald-600 text-xs font-semibold text-white whitespace-nowrap"
                        >
                          Staged · View Resource Board →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
