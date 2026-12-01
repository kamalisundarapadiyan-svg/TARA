import React, { useMemo, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Layers,
  Crosshair,
  Eye,
  EyeOff,
} from 'lucide-react';
import type {
  DetectionFinding,
  IncidentSector,
  MapNode,
  MapSegment,
  ResponseOption,
} from '../types/tara';
import { getStatusLabel, getStatusStrokeHex } from '../utils/statusHelpers';

interface InteractiveRiskMapProps {
  sector: IncidentSector;
  nodes: MapNode[];
  segments: MapSegment[];
  findings: DetectionFinding[];
  selectedFindingId: string;
  onSelectFinding: (findingId: string, activateTrace?: boolean) => void;
  isTracing: boolean;
  onToggleTrace: () => void;
  activeChainStepIndex: number;
  onSelectChainStep: (stepIndex: number) => void;
  previewOption: ResponseOption | null;
}

export const InteractiveRiskMap: React.FC<InteractiveRiskMapProps> = ({
  sector,
  nodes,
  segments,
  findings,
  selectedFindingId,
  onSelectFinding,
  isTracing,
  onToggleTrace,
  activeChainStepIndex,
  onSelectChainStep,
  previewOption,
}) => {
  const [showSatellite, setShowSatellite] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<MapNode | null>(null);

  const selectedFinding = useMemo(
    () => findings.find((f) => f.id === selectedFindingId) ?? findings[0],
    [findings, selectedFindingId]
  );

  const activeStep = useMemo(() => {
    if (!selectedFinding || !isTracing) return null;
    return (
      selectedFinding.impactChain.find((s) => s.stepIndex === activeChainStepIndex) ??
      selectedFinding.impactChain[0]
    );
  }, [selectedFinding, isTracing, activeChainStepIndex]);

  // Map segment statuses based on active findings
  const segmentStatusMap = useMemo(() => {
    const map = new Map<string, DetectionFinding>();
    findings.forEach((f) => {
      if (f.verificationStatus !== 'rejected') {
        const existing = map.get(f.segmentId);
        if (!existing || f.verificationStatus === 'confirmed') {
          map.set(f.segmentId, f);
        }
      }
    });
    return map;
  }, [findings]);

  const handleZoomIn = () => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.25).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const maxOffset = (zoom - 1) * 280;
    const nextX = Math.max(-maxOffset, Math.min(maxOffset, e.clientX - dragStart.x));
    const nextY = Math.max(-maxOffset, Math.min(maxOffset, e.clientY - dragStart.y));
    setPan({ x: nextX, y: nextY });
  };

  const handleMouseUp = () => setIsDragging(false);

  const affectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (isTracing && selectedFinding) {
      selectedFinding.affectedFacilityIds.forEach((id) => set.add(id));
    }
    activeStep?.highlightNodeIds?.forEach((id) => set.add(id));
    return set;
  }, [isTracing, selectedFinding, activeStep]);

  return (
    <div className="flex flex-col bg-[#121A24] border border-[#243040] rounded-lg overflow-hidden">
      {/* Map Header Controls */}
      <div className="px-4 py-2.5 border-b border-[#243040] bg-[#141D28] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-sm font-semibold text-slate-100">
            Operational Risk Map
          </h2>
          <span className="text-xs text-slate-400 tabular-nums hidden sm:inline">
            WGS84 {sector.basemapBounds.south.toFixed(3)}°N – {sector.basemapBounds.north.toFixed(3)}°N
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSatellite((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              showSatellite
                ? 'bg-blue-600/20 border-blue-500/60 text-blue-200'
                : 'bg-[#0E151E] border-[#2B394D] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Satellite</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              showLabels
                ? 'bg-[#1D2838] border-[#334155] text-slate-200'
                : 'bg-[#0E151E] border-[#2B394D] text-slate-400 hover:text-slate-200'
            }`}
          >
            {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Labels</span>
          </button>

          <button
            type="button"
            onClick={onToggleTrace}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              isTracing
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                : 'bg-[#0E151E] border-[#2B394D] text-slate-300 hover:text-white'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{isTracing ? 'Trace Overlay On' : 'Trace Risk'}</span>
          </button>

          <div className="flex items-center border border-[#2B394D] rounded bg-[#0E151E] ml-1">
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out"
              className="p-1.5 text-slate-300 hover:text-white hover:bg-[#1B2636]"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono text-slate-300 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in"
              className="p-1.5 text-slate-300 hover:text-white hover:bg-[#1B2636]"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset map view"
              className="p-1.5 border-l border-[#2B394D] text-slate-300 hover:text-white hover:bg-[#1B2636]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Map Canvas */}
      <div
        className={`relative w-full aspect-[16/9] bg-[#0B1117] overflow-hidden select-none ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          className="w-full h-full transition-transform duration-150 ease-out origin-center"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* Satellite Orthophoto Layer */}
          {showSatellite ? (
            <img
              src={sector.basemapUrl}
              alt={`${sector.name} satellite orthophoto`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-75 brightness-90 contrast-105 pointer-events-none"
            />
          ) : (
            <div
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(36,48,64,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(36,48,64,0.35) 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />
          )}

          {/* Contrast scrim for legible vector GIS overlays */}
          <div
            className={`absolute inset-0 pointer-events-none ${
              showSatellite ? 'bg-[#0B1117]/35' : 'bg-transparent'
            }`}
          />

          {/* Interactive GIS SVG Overlay */}
          <svg
            viewBox="0 0 1000 562"
            className="relative z-10 w-full h-full"
            role="img"
            aria-label="Interactive disaster risk map"
          >
            <defs>
              <marker
                id="trace-arrow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
              </marker>
              <marker
                id="response-arrow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
              </marker>
            </defs>

            {/* Vector river highlight when satellite basemap is toggled off */}
            {!showSatellite && (
              <path
                d="M 452 0 C 370 65, 290 120, 305 160 C 325 210, 410 245, 452 304 C 495 360, 520 400, 560 360 C 600 320, 610 230, 675 215 C 745 200, 770 295, 845 280 C 910 265, 960 190, 1000 160"
                fill="none"
                stroke="#1E3A5F"
                strokeWidth="22"
                strokeLinecap="round"
                opacity="0.7"
              />
            )}

            {/* Road Network Segments */}
            {segments.map((seg) => {
              const linkedFinding = segmentStatusMap.get(seg.id);
              const isHighlightedStep = activeStep?.highlightSegmentIds?.includes(seg.id);
              const isPreviewRoute = previewOption?.previewSegmentIds.includes(seg.id);

              let strokeColor = '#64748B';
              let strokeWidth = seg.roadClass === 'arterial' ? 5.5 : 3.5;
              let dashArray = seg.roadClass === 'bypass' ? '6 4' : undefined;

              if (linkedFinding) {
                strokeColor = getStatusStrokeHex(linkedFinding.verificationStatus);
                strokeWidth = 6.5;
                if (linkedFinding.verificationStatus === 'ai_suspected') {
                  dashArray = '10 5';
                } else if (linkedFinding.verificationStatus === 'unverified') {
                  dashArray = '4 5';
                }
              }

              if (isPreviewRoute) {
                strokeColor = '#38BDF8';
                strokeWidth = 6.5;
                dashArray = '8 4';
              }

              return (
                <g key={seg.id}>
                  {/* Dark casing for crisp separation over satellite */}
                  <path
                    d={seg.pathD}
                    fill="none"
                    stroke="#090D12"
                    strokeWidth={strokeWidth + 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.85"
                  />
                  {/* Highlight glow when active in Trace Chain or Option Preview */}
                  {(isHighlightedStep || isPreviewRoute) && (
                    <path
                      d={seg.pathD}
                      fill="none"
                      stroke={isPreviewRoute ? '#38BDF8' : '#F59E0B'}
                      strokeWidth={strokeWidth + 8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.28"
                    />
                  )}
                  <path
                    d={seg.pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={dashArray}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {showLabels && (
                    <g transform={`translate(${seg.labelPos.x}, ${seg.labelPos.y})`}>
                      <rect
                        x="-58"
                        y="-10"
                        width="116"
                        height="18"
                        rx="3"
                        fill="#0B1117"
                        fillOpacity="0.82"
                        stroke="#243040"
                        strokeWidth="0.8"
                      />
                      <text
                        textAnchor="middle"
                        y="2.5"
                        fill="#CBD5E1"
                        fontSize="8.5"
                        fontWeight="500"
                      >
                        {seg.name.length > 23 ? `${seg.name.slice(0, 22)}…` : seg.name}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* "Trace This Risk" Visual Causal Chain Overlay */}
            {isTracing && selectedFinding && (
              <g>
                {/* Capture cone from UAV/Satellite capture point to detection */}
                <line
                  x1={selectedFinding.capturePos.x}
                  y1={selectedFinding.capturePos.y}
                  x2={selectedFinding.pos.x}
                  y2={selectedFinding.pos.y}
                  stroke="#F59E0B"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  markerEnd="url(#trace-arrow)"
                />

                {/* Chain connector lines from Blockage -> Affected Facilities */}
                {selectedFinding.affectedFacilityIds.map((facId) => {
                  const facNode = nodes.find((n) => n.id === facId);
                  if (!facNode) return null;
                  return (
                    <path
                      key={`trace-link-${facId}`}
                      d={`M ${selectedFinding.pos.x} ${selectedFinding.pos.y} Q ${
                        (selectedFinding.pos.x + facNode.pos.x) / 2
                      } ${Math.min(selectedFinding.pos.y, facNode.pos.y) - 45} ${facNode.pos.x} ${
                        facNode.pos.y
                      }`}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      markerEnd="url(#trace-arrow)"
                      opacity="0.92"
                    />
                  );
                })}

                {/* Clickable Numbered Step Nodes (1..5) along the Trace Chain */}
                {selectedFinding.impactChain.map((step) => {
                  const isCurrent = step.stepIndex === activeChainStepIndex;
                  return (
                    <g
                      key={step.id}
                      transform={`translate(${step.focusPos.x}, ${step.focusPos.y})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectChainStep(step.stepIndex);
                      }}
                      className="cursor-pointer"
                    >
                      {isCurrent && (
                        <circle
                          r="18"
                          fill="none"
                          stroke="#FBBF24"
                          strokeWidth="2"
                          opacity="0.85"
                        />
                      )}
                      <circle
                        r="11"
                        fill={isCurrent ? '#F59E0B' : '#0E151E'}
                        stroke="#F59E0B"
                        strokeWidth="2"
                      />
                      <text
                        textAnchor="middle"
                        y="3.5"
                        fill={isCurrent ? '#0B1117' : '#FBBF24'}
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {step.stepIndex}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Facilities, Bridges, Communities, Depots */}
            {nodes.map((node) => {
              const isAtRisk = affectedNodeIds.has(node.id);
              const isFocused = activeStep?.highlightNodeIds?.includes(node.id);

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.pos.x}, ${node.pos.y})`}
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                  className="cursor-pointer"
                >
                  {(isAtRisk || isFocused) && (
                    <circle
                      r="19"
                      fill="rgba(239, 68, 68, 0.16)"
                      stroke="#EF4444"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                    />
                  )}

                  {/* Distinct marker glyph per facility type */}
                  {node.type === 'clinic' && (
                    <g>
                      <rect
                        x="-10"
                        y="-10"
                        width="20"
                        height="20"
                        rx="4"
                        fill="#0F172A"
                        stroke={isAtRisk ? '#EF4444' : '#10B981'}
                        strokeWidth="2"
                      />
                      <path
                        d="M -4 0 H 4 M 0 -4 V 4"
                        stroke={isAtRisk ? '#FCA5A5' : '#34D399'}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {node.type === 'shelter' && (
                    <g>
                      <polygon
                        points="0,-11 11,-2 8,10 -8,10 -11,-2"
                        fill="#0F172A"
                        stroke={isAtRisk ? '#EF4444' : '#38BDF8'}
                        strokeWidth="2"
                      />
                      <path d="M -4 3 L 0 -3 L 4 3" fill="none" stroke="#E2E8F0" strokeWidth="1.8" />
                    </g>
                  )}

                  {node.type === 'community' && (
                    <g>
                      <circle
                        r="9"
                        fill="#0F172A"
                        stroke={isAtRisk ? '#F59E0B' : '#94A3B8'}
                        strokeWidth="2"
                      />
                      <circle cx="-2.5" cy="-1" r="2" fill="#E2E8F0" />
                      <circle cx="2.5" cy="1.5" r="2" fill="#CBD5E1" />
                    </g>
                  )}

                  {node.type === 'depot' && (
                    <g>
                      <rect
                        x="-9"
                        y="-9"
                        width="18"
                        height="18"
                        rx="2"
                        fill="#1E293B"
                        stroke="#60A5FA"
                        strokeWidth="2"
                      />
                      <rect x="-3.5" y="-3.5" width="7" height="7" fill="#60A5FA" />
                    </g>
                  )}

                  {node.type === 'bridge' && (
                    <g>
                      <rect
                        x="-11"
                        y="-6"
                        width="22"
                        height="12"
                        rx="2"
                        fill="#0F172A"
                        stroke="#94A3B8"
                        strokeWidth="1.6"
                      />
                      <line x1="-7" y1="-2" x2="7" y2="-2" stroke="#CBD5E1" strokeWidth="1.5" />
                      <line x1="-5" y1="-2" x2="-5" y2="3" stroke="#CBD5E1" strokeWidth="1.5" />
                      <line x1="5" y1="-2" x2="5" y2="3" stroke="#CBD5E1" strokeWidth="1.5" />
                    </g>
                  )}

                  {showLabels && (
                    <g transform="translate(0, 21)">
                      <rect
                        x="-56"
                        y="-8"
                        width="112"
                        height="16"
                        rx="3"
                        fill="#0B1117"
                        fillOpacity="0.88"
                        stroke={isAtRisk ? '#EF4444' : '#243040'}
                        strokeWidth="0.9"
                      />
                      <text
                        textAnchor="middle"
                        y="3"
                        fill={isAtRisk ? '#FCA5A5' : '#F1F5F9'}
                        fontSize="9"
                        fontWeight="600"
                      >
                        {node.name.length > 20 ? `${node.name.slice(0, 19)}…` : node.name}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Drone & Satellite Detection Markers */}
            {findings.map((finding) => {
              const isSelected = finding.id === selectedFinding?.id;
              const stroke = getStatusStrokeHex(finding.verificationStatus);
              const isDimmed = finding.verificationStatus === 'rejected';

              return (
                <g
                  key={finding.id}
                  transform={`translate(${finding.pos.x}, ${finding.pos.y})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectFinding(finding.id, true);
                  }}
                  className="cursor-pointer"
                  opacity={isDimmed ? 0.45 : 1}
                >
                  {isSelected && (
                    <circle
                      r="22"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.75"
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* Distinct marker shapes per verification status */}
                  {finding.verificationStatus === 'confirmed' && (
                    <g>
                      <polygon
                        points="0,-14 14,0 0,14 -14,0"
                        fill="#7F1D1D"
                        stroke="#EF4444"
                        strokeWidth="2.2"
                      />
                      <path
                        d="M -4 -4 L 4 4 M 4 -4 L -4 4"
                        stroke="#FECACA"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {finding.verificationStatus === 'ai_suspected' && (
                    <g>
                      <circle
                        r="16"
                        fill="rgba(245, 158, 11, 0.14)"
                        stroke="#F59E0B"
                        strokeWidth="1.2"
                        strokeDasharray="3 2"
                      />
                      <polygon
                        points="0,-13 13,10 -13,10"
                        fill="#451A03"
                        stroke="#F59E0B"
                        strokeWidth="2.2"
                      />
                      <text
                        textAnchor="middle"
                        y="6"
                        fill="#FDE68A"
                        fontSize="11"
                        fontWeight="700"
                      >
                        !
                      </text>
                    </g>
                  )}

                  {finding.verificationStatus === 'unverified' && (
                    <g>
                      <circle
                        r="12"
                        fill="#0C2233"
                        stroke="#38BDF8"
                        strokeWidth="2"
                        strokeDasharray="4 2"
                      />
                      <text
                        textAnchor="middle"
                        y="4"
                        fill="#BAE6FD"
                        fontSize="11"
                        fontWeight="700"
                      >
                        ?
                      </text>
                    </g>
                  )}

                  {finding.verificationStatus === 'needs_review' && (
                    <g>
                      <rect
                        x="-11"
                        y="-11"
                        width="22"
                        height="22"
                        rx="3"
                        fill="#431407"
                        stroke="#FB923C"
                        strokeWidth="2"
                      />
                      <text
                        textAnchor="middle"
                        y="4"
                        fill="#FED7AA"
                        fontSize="11"
                        fontWeight="700"
                      >
                        !
                      </text>
                    </g>
                  )}

                  {finding.verificationStatus === 'rejected' && (
                    <circle
                      r="10"
                      fill="#1E293B"
                      stroke={stroke}
                      strokeWidth="1.8"
                      strokeDasharray="2 2"
                    />
                  )}

                  {/* Explicit status + title label */}
                  <g transform="translate(0, -24)">
                    <rect
                      x="-64"
                      y="-11"
                      width="128"
                      height="18"
                      rx="3"
                      fill={isSelected ? '#0F172A' : '#0B1117'}
                      fillOpacity="0.94"
                      stroke={isSelected ? '#FFFFFF' : stroke}
                      strokeWidth={isSelected ? '1.3' : '1'}
                    />
                    <text
                      textAnchor="middle"
                      y="1"
                      fill="#F8FAFC"
                      fontSize="8.5"
                      fontWeight="600"
                    >
                      {getStatusLabel(finding.verificationStatus)} · {finding.shortTitle}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Hover Node Callout */}
        {hoveredNode && (
          <div className="absolute top-3 left-3 z-20 max-w-xs bg-[#0E151E]/95 border border-[#2B394D] rounded-md px-3 py-2 pointer-events-none">
            <div className="text-xs font-semibold text-slate-100">{hoveredNode.name}</div>
            <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
              {hoveredNode.type.toUpperCase()} · {hoveredNode.populationOrCapacity}
            </div>
            <div className="text-[11px] text-slate-300 mt-1 leading-snug">{hoveredNode.detail}</div>
          </div>
        )}

        {/* Map Legend Overlay */}
        <div className="absolute bottom-3 left-3 z-20 bg-[#0B1117]/92 border border-[#243040] rounded-md px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rotate-45 bg-red-800 border border-red-400" />
            <span>Confirmed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[9px] border-b-amber-400" />
            <span>AI-Suspected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full border border-dashed border-sky-400 bg-sky-950" />
            <span>Unverified</span>
          </div>
          <span className="text-slate-600" aria-hidden="true">|</span>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm border border-emerald-400 bg-slate-900" />
            <span>Clinic</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm border border-sky-400 bg-slate-900" />
            <span>Shelter</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-sky-400" />
            <span>Alt Corridor</span>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Alert Strip for Quick Selection & "Trace This Risk" */}
      <div className="border-t border-[#243040] bg-[#101720] px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-400">
            Active Corridor Detections ({findings.length}) — Click any finding to trace its impact chain
          </span>
          {previewOption && (
            <span className="text-xs text-sky-300 tabular-nums">
              Previewing route: {previewOption.title}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {findings.map((f) => {
            const active = f.id === selectedFinding?.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectFinding(f.id, true)}
                className={`text-left px-3 py-2.5 rounded-md border transition-colors ${
                  active
                    ? 'bg-[#1A2535] border-blue-500/80'
                    : 'bg-[#141D28] border-[#243040] hover:border-[#364861]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                  <span
                    className={`font-semibold ${
                      f.verificationStatus === 'confirmed'
                        ? 'text-red-400'
                        : f.verificationStatus === 'ai_suspected'
                        ? 'text-amber-400'
                        : f.verificationStatus === 'unverified'
                        ? 'text-sky-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {getStatusLabel(f.verificationStatus)}
                  </span>
                  <span className="font-mono text-slate-400">
                    AI {f.aiOriginal.confidence}%
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-100 mt-1 truncate">
                  {f.shortTitle}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {f.locationLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
