import { useEffect, useMemo, useState } from 'react';
import {
  INITIAL_DETECTIONS,
  INITIAL_RESOURCES,
  INITIAL_TASKS,
  MAP_NODES,
  MAP_SEGMENTS,
  SECTORS,
} from './data/incidentData';
import type {
  AppView,
  DetectionFinding,
  ResourceItem,
  ResponseOption,
  ResponseTask,
  VerificationStatus,
} from './types/tara';
import { TopBar } from './components/TopBar';
import { IncidentToolbar } from './components/IncidentToolbar';
import { InteractiveRiskMap } from './components/InteractiveRiskMap';
import { TraceImpactPanel, type InspectorTab } from './components/TraceImpactPanel';
import { ResourceBoardView } from './components/ResourceBoardView';
import { ExportAccuracyView } from './components/ExportAccuracyView';
import { FieldView } from './components/FieldView';

const CACHE_KEY = 'tara_cached_incident_v1';

interface CachedState {
  findings: DetectionFinding[];
  resources: ResourceItem[];
  tasks: ResponseTask[];
  cachedAt: string;
}

function loadCachedState(): CachedState | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedState;
    if (Array.isArray(parsed.findings) && Array.isArray(parsed.resources) && Array.isArray(parsed.tasks)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function App() {
  const initialCache = useMemo(() => loadCachedState(), []);

  const [activeView, setActiveView] = useState<AppView>('command');
  const [activeSectorId, setActiveSectorId] = useState<string>(SECTORS[0].id);
  const [timelineIndex, setTimelineIndex] = useState<number>(3);
  const [isReplaying, setIsReplaying] = useState<boolean>(false);

  const [findings, setFindings] = useState<DetectionFinding[]>(
    () => initialCache?.findings ?? INITIAL_DETECTIONS
  );
  const [resources, setResources] = useState<ResourceItem[]>(
    () => initialCache?.resources ?? INITIAL_RESOURCES
  );
  const [tasks, setTasks] = useState<ResponseTask[]>(
    () => initialCache?.tasks ?? INITIAL_TASKS
  );

  const [selectedFindingId, setSelectedFindingId] = useState<string>('det-riverview-bridge');
  const [isTracing, setIsTracing] = useState<boolean>(true);
  const [activeChainStepIndex, setActiveChainStepIndex] = useState<number>(1);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('chain');
  const [previewOption, setPreviewOption] = useState<ResponseOption | null>(null);
  const [stagedOptionIds, setStagedOptionIds] = useState<Set<string>>(() => new Set());

  const [isOfflineSimulated, setIsOfflineSimulated] = useState<boolean>(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string>(
    () => initialCache?.cachedAt ?? '20:15 UTC'
  );

  const activeSector = useMemo(
    () => SECTORS.find((s) => s.id === activeSectorId) ?? SECTORS[0],
    [activeSectorId]
  );

  // Persist incident state to localStorage for low-bandwidth / offline field access
  const saveSnapshotToCache = (
    nextFindings: DetectionFinding[],
    nextResources: ResourceItem[],
    nextTasks: ResponseTask[]
  ) => {
    const now = new Date();
    const utcLabel = `${String(now.getUTCHours()).padStart(2, '0')}:${String(
      now.getUTCMinutes()
    ).padStart(2, '0')} UTC`;
    const payload: CachedState = {
      findings: nextFindings,
      resources: nextResources,
      tasks: nextTasks,
      cachedAt: utcLabel,
    };
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      setLastSyncedLabel(utcLabel);
    } catch {
      // Ignore storage quota issues
    }
  };

  useEffect(() => {
    if (!isOfflineSimulated) {
      saveSnapshotToCache(findings, resources, tasks);
    }
  }, [findings, resources, tasks, isOfflineSimulated]);

  // Incident Timeline Replay timer
  useEffect(() => {
    if (!isReplaying) return;
    const timer = window.setInterval(() => {
      setTimelineIndex((prev) => {
        const maxIdx = activeSector.timeline.length - 1;
        if (prev >= maxIdx) {
          setIsReplaying(false);
          return maxIdx;
        }
        return prev + 1;
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isReplaying, activeSector.timeline.length]);

  const sectorNodes = useMemo(
    () => MAP_NODES.filter((n) => n.sectorId === activeSector.id),
    [activeSector.id]
  );

  const sectorSegments = useMemo(
    () => MAP_SEGMENTS.filter((s) => s.sectorId === activeSector.id),
    [activeSector.id]
  );

  // Detections visible at the selected timeline step
  const visibleFindings = useMemo(
    () =>
      findings.filter(
        (f) => f.sectorId === activeSector.id && f.introducedAtTimelineIdx <= timelineIndex
      ),
    [findings, activeSector.id, timelineIndex]
  );

  const sectorResources = useMemo(
    () => resources.filter((r) => r.sectorId === activeSector.id),
    [resources, activeSector.id]
  );

  const sectorTasks = useMemo(
    () => tasks.filter((t) => t.sectorId === activeSector.id),
    [tasks, activeSector.id]
  );

  // Keep selectedFindingId valid when switching sectors or scrubbing timeline
  const selectedFinding = useMemo(
    () =>
      visibleFindings.find((f) => f.id === selectedFindingId) ?? visibleFindings[0],
    [visibleFindings, selectedFindingId]
  );

  const counts = useMemo(() => {
    const active = visibleFindings.filter((f) => f.verificationStatus !== 'rejected');
    const confirmed = active.filter((f) => f.verificationStatus === 'confirmed').length;
    const suspected = active.filter(
      (f) =>
        f.verificationStatus === 'ai_suspected' ||
        f.verificationStatus === 'unverified' ||
        f.verificationStatus === 'needs_review'
    ).length;
    const uncovered = sectorTasks.filter(
      (t) => t.status !== 'completed' && t.assignedResourceIds.length < t.neededUnits
    ).length;

    return {
      activeAlerts: active.length,
      confirmed,
      suspected,
      uncovered,
    };
  }, [visibleFindings, sectorTasks]);

  const handleSelectSector = (sectorId: string) => {
    setActiveSectorId(sectorId);
    setTimelineIndex(3);
    setIsReplaying(false);
    setPreviewOption(null);
    const firstInSector = findings.find((f) => f.sectorId === sectorId);
    if (firstInSector) {
      setSelectedFindingId(firstInSector.id);
      setActiveChainStepIndex(1);
    }
  };

  const handleSelectFinding = (findingId: string, activateTrace = true) => {
    setSelectedFindingId(findingId);
    setPreviewOption(null);
    setActiveChainStepIndex(1);
    if (activateTrace) {
      setIsTracing(true);
    }
  };

  const handleToggleTracePriority = () => {
    if (activeView !== 'command') {
      setActiveView('command');
      setIsTracing(true);
      setInspectorTab('chain');
      return;
    }
    if (!isTracing) {
      const priority =
        visibleFindings.find((f) => f.verificationStatus === 'ai_suspected') ??
        visibleFindings[0];
      if (priority) setSelectedFindingId(priority.id);
      setIsTracing(true);
      setInspectorTab('chain');
      setActiveChainStepIndex(1);
    } else {
      setIsTracing(false);
    }
  };

  const handleSelectChainStep = (stepIndex: number) => {
    setActiveChainStepIndex(stepIndex);
    setIsTracing(true);
    setInspectorTab('chain');
  };

  const handleVerifyFinding = (
    findingId: string,
    status: VerificationStatus,
    operator: string,
    note: string
  ) => {
    const now = new Date();
    const timestamp = `${String(now.getUTCHours()).padStart(2, '0')}:${String(
      now.getUTCMinutes()
    ).padStart(2, '0')} UTC`;

    setFindings((prev) =>
      prev.map((f) => {
        if (f.id !== findingId) return f;
        return {
          ...f,
          verificationStatus: status,
          verificationHistory: [
            ...f.verificationHistory,
            {
              status,
              operator,
              timestamp,
              note,
            },
          ],
        };
      })
    );
  };

  const handleStageOptionTask = (finding: DetectionFinding, option: ResponseOption) => {
    const newTaskId = `task-${option.id}-${Date.now()}`;
    const targetNode = sectorNodes.find((n) => n.id === option.targetNodeId);
    const newTask: ResponseTask = {
      id: newTaskId,
      sectorId: finding.sectorId,
      findingId: finding.id,
      title: option.title,
      priority: finding.severity === 'critical' ? 'immediate' : 'high',
      requiredCategory: option.requiredResourceType,
      neededUnits: 1,
      assignedResourceIds: [],
      targetLocation: targetNode?.name ?? finding.locationLabel,
      sourceLabel: `Option Simulator · ${finding.shortTitle}`,
      status: 'uncovered',
    };

    setTasks((prev) => [newTask, ...prev]);
    setStagedOptionIds((prev) => new Set(prev).add(option.id));
  };

  const handleAssignResource = (taskId: string, resourceId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId || t.assignedResourceIds.includes(resourceId)) return t;
        const nextAssigned = [...t.assignedResourceIds, resourceId];
        return {
          ...t,
          assignedResourceIds: nextAssigned,
          status: nextAssigned.length >= t.neededUnits ? 'covered' : 'partial',
        };
      })
    );
    setResources((prev) =>
      prev.map((r) =>
        r.id === resourceId ? { ...r, status: 'assigned', assignedTaskId: taskId } : r
      )
    );
  };

  const handleUnassignResource = (taskId: string, resourceId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextAssigned = t.assignedResourceIds.filter((id) => id !== resourceId);
        return {
          ...t,
          assignedResourceIds: nextAssigned,
          status:
            nextAssigned.length === 0
              ? 'uncovered'
              : nextAssigned.length >= t.neededUnits
              ? 'covered'
              : 'partial',
        };
      })
    );
    setResources((prev) =>
      prev.map((r) =>
        r.id === resourceId ? { ...r, status: 'available', assignedTaskId: undefined } : r
      )
    );
  };

  const handleToggleTaskComplete = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus =
          t.status === 'completed'
            ? t.assignedResourceIds.length >= t.neededUnits
              ? 'covered'
              : t.assignedResourceIds.length > 0
              ? 'partial'
              : 'uncovered'
            : 'completed';
        return { ...t, status: nextStatus };
      })
    );
  };

  const handleToggleReplay = () => {
    if (isReplaying) {
      setIsReplaying(false);
    } else {
      if (timelineIndex >= activeSector.timeline.length - 1) {
        setTimelineIndex(0);
      }
      setIsReplaying(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1117] text-[#F1F5F9]">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        isTracing={isTracing}
        onToggleTracePriority={handleToggleTracePriority}
      />

      <IncidentToolbar
        sectors={SECTORS}
        activeSector={activeSector}
        onSelectSector={handleSelectSector}
        timelineIndex={timelineIndex}
        onChangeTimeline={(idx) => {
          setIsReplaying(false);
          setTimelineIndex(idx);
        }}
        isReplaying={isReplaying}
        onToggleReplay={handleToggleReplay}
        activeAlertsCount={counts.activeAlerts}
        suspectedCount={counts.suspected}
        confirmedCount={counts.confirmed}
        uncoveredTasksCount={counts.uncovered}
        lastSyncedLabel={lastSyncedLabel}
        isOfflineSimulated={isOfflineSimulated}
        onToggleOffline={() => setIsOfflineSimulated((v) => !v)}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 py-5">
        {activeView === 'command' && (
          <div className="space-y-4">
            {/* Operational Briefing Header */}
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <h1 className="font-display text-lg font-semibold text-slate-100">
                  TARA turns a suspected blockage into an explainable response decision
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  {activeSector.summary}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-400 tabular-nums">
                <span>
                  Facilities monitored:{' '}
                  <strong className="font-mono text-slate-200">
                    {sectorNodes.filter((n) => n.type === 'clinic' || n.type === 'shelter').length}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Ready units:{' '}
                  <strong className="font-mono text-emerald-400">
                    {sectorResources.filter((r) => r.status === 'available').length}
                  </strong>
                </span>
              </div>
            </div>

            {/* Primary 2-Column Command Room Workspace */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-7">
                <InteractiveRiskMap
                  sector={activeSector}
                  nodes={sectorNodes}
                  segments={sectorSegments}
                  findings={visibleFindings}
                  selectedFindingId={selectedFinding?.id ?? ''}
                  onSelectFinding={handleSelectFinding}
                  isTracing={isTracing}
                  onToggleTrace={() => setIsTracing((v) => !v)}
                  activeChainStepIndex={activeChainStepIndex}
                  onSelectChainStep={handleSelectChainStep}
                  previewOption={previewOption}
                />
              </div>

              <div className="xl:col-span-5">
                <TraceImpactPanel
                  finding={selectedFinding}
                  activeTab={inspectorTab}
                  onChangeTab={setInspectorTab}
                  isTracing={isTracing}
                  onToggleTrace={() => setIsTracing((v) => !v)}
                  activeChainStepIndex={activeChainStepIndex}
                  onSelectChainStep={handleSelectChainStep}
                  onVerifyFinding={handleVerifyFinding}
                  previewOptionId={previewOption?.id ?? null}
                  onSelectPreviewOption={setPreviewOption}
                  onStageOptionTask={handleStageOptionTask}
                  stagedOptionIds={stagedOptionIds}
                  onNavigateToResources={() => setActiveView('resources')}
                />
              </div>
            </div>
          </div>
        )}

        {activeView === 'resources' && (
          <ResourceBoardView
            sectorName={activeSector.name}
            resources={sectorResources}
            tasks={sectorTasks}
            onAssignResource={handleAssignResource}
            onUnassignResource={handleUnassignResource}
            onToggleTaskComplete={handleToggleTaskComplete}
            onJumpToFinding={(findingId) => {
              setSelectedFindingId(findingId);
              setIsTracing(true);
              setInspectorTab('chain');
              setActiveView('command');
            }}
          />
        )}

        {activeView === 'export' && (
          <ExportAccuracyView
            sector={activeSector}
            findings={visibleFindings}
            nodes={sectorNodes}
          />
        )}

        {activeView === 'field' && (
          <FieldView
            sector={activeSector}
            findings={visibleFindings}
            nodes={sectorNodes}
            segments={sectorSegments}
            lastSyncedLabel={lastSyncedLabel}
            isOfflineSimulated={isOfflineSimulated}
            onSyncNow={() => saveSnapshotToCache(findings, resources, tasks)}
            onQuickVerify={handleVerifyFinding}
            onOpenInCommandRoom={(findingId) => {
              setSelectedFindingId(findingId);
              setIsTracing(true);
              setInspectorTab('chain');
              setActiveView('command');
            }}
          />
        )}
      </main>
    </div>
  );
}

export default App;
