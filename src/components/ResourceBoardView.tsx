import React, { useMemo, useState } from 'react';
import { Users, Truck, Package, CheckCircle2, AlertCircle } from 'lucide-react';
import type { ResourceItem, ResponseTask } from '../types/tara';

interface ResourceBoardViewProps {
  sectorName: string;
  resources: ResourceItem[];
  tasks: ResponseTask[];
  onAssignResource: (taskId: string, resourceId: string) => void;
  onUnassignResource: (taskId: string, resourceId: string) => void;
  onToggleTaskComplete: (taskId: string) => void;
  onJumpToFinding: (findingId: string) => void;
}

export const ResourceBoardView: React.FC<ResourceBoardViewProps> = ({
  sectorName,
  resources,
  tasks,
  onAssignResource,
  onUnassignResource,
  onToggleTaskComplete,
  onJumpToFinding,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'team' | 'vehicle' | 'supply'>('all');
  const [selectedTaskForAssign, setSelectedTaskForAssign] = useState<string>(
    tasks.find((t) => t.status === 'uncovered' || t.status === 'partial')?.id ?? tasks[0]?.id ?? ''
  );

  const uncoveredTasks = useMemo(
    () => tasks.filter((t) => t.assignedResourceIds.length < t.neededUnits && t.status !== 'completed'),
    [tasks]
  );

  const filteredResources = useMemo(
    () =>
      categoryFilter === 'all'
        ? resources
        : resources.filter((r) => r.category === categoryFilter),
    [resources, categoryFilter]
  );

  const availableResources = useMemo(
    () => resources.filter((r) => r.status === 'available'),
    [resources]
  );

  const categoryIcon = (cat: ResourceItem['category']) => {
    switch (cat) {
      case 'team':
        return <Users className="w-4 h-4 text-blue-400 shrink-0" />;
      case 'vehicle':
        return <Truck className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'supply':
        return <Package className="w-4 h-4 text-emerald-400 shrink-0" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#243040] pb-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-100">
            Resource & Dispatch Board
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {sectorName} · Assign available teams, vehicles, and supplies to uncovered incident needs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs tabular-nums">
          <div>
            <span className="text-slate-400">Available Units: </span>
            <span className="font-mono font-semibold text-emerald-400">
              {availableResources.length} / {resources.length}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Uncovered Tasks: </span>
            <span
              className={`font-mono font-semibold ${
                uncoveredTasks.length > 0 ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              {uncoveredTasks.length}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Suggested & Active Tasks */}
        <section className="lg:col-span-7 bg-[#121A24] border border-[#243040] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#243040] bg-[#141D28] flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Response Tasks & Uncovered Needs
            </h2>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {uncoveredTasks.length} uncovered
            </span>
          </div>

          <div className="divide-y divide-[#1E2937]">
            {tasks.map((task) => {
              const assignedItems = resources.filter((r) =>
                task.assignedResourceIds.includes(r.id)
              );
              const remainingNeed = Math.max(0, task.neededUnits - assignedItems.length);
              const isSelected = selectedTaskForAssign === task.id;
              const isCompleted = task.status === 'completed';

              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTaskForAssign(task.id)}
                  className={`p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#172231]' : 'hover:bg-[#141D28]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                        <span
                          className={`font-semibold ${
                            isCompleted
                              ? 'text-emerald-400'
                              : remainingNeed > 0
                              ? 'text-amber-400'
                              : 'text-blue-400'
                          }`}
                        >
                          {isCompleted
                            ? 'Completed'
                            : remainingNeed > 0
                            ? `Uncovered (${remainingNeed} needed)`
                            : 'Fully Covered'}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-400 capitalize">{task.priority} priority</span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-400">{task.sourceLabel}</span>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-100 mt-1">
                        {task.title}
                      </h3>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Target: {task.targetLocation} · Needs {task.neededUnits}{' '}
                        {task.requiredCategory}(s)
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToFinding(task.findingId);
                        }}
                        className="px-2.5 py-1 rounded border border-[#2B394D] bg-[#0E151E] text-xs text-slate-300 hover:text-white"
                      >
                        View Risk Chain
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleTaskComplete(task.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border ${
                          isCompleted
                            ? 'bg-emerald-950/50 border-emerald-600/60 text-emerald-300'
                            : 'bg-[#161E29] border-[#2B394D] text-slate-300 hover:text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isCompleted ? 'Reopen' : 'Mark Done'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Assigned Units List */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {assignedItems.length === 0 ? (
                      <div className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>No resource assigned yet — select an available unit from the right panel</span>
                      </div>
                    ) : (
                      assignedItems.map((res) => (
                        <div
                          key={res.id}
                          className="inline-flex items-center gap-2 bg-[#0E151E] border border-[#2B394D] rounded px-2.5 py-1 text-xs text-slate-200"
                        >
                          {categoryIcon(res.category)}
                          <span>{res.name}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUnassignResource(task.id, res.id);
                            }}
                            className="text-slate-400 hover:text-red-400 ml-1"
                            title="Unassign resource"
                          >
                            ×
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Available Teams, Vehicles & Supplies */}
        <section className="lg:col-span-5 bg-[#121A24] border border-[#243040] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#243040] bg-[#141D28] space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Available Teams, Vehicles & Supplies
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {availableResources.length} ready
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 bg-[#0B1117] rounded border border-[#243040]">
              {(['all', 'team', 'vehicle', 'supply'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`py-1 rounded text-xs font-medium capitalize transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#1D2838] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat === 'all' ? 'All' : `${cat}s`}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#1E2937] max-h-[600px] overflow-y-auto">
            {filteredResources.map((res) => {
              const isAvailable = res.status === 'available';
              const targetTask = tasks.find((t) => t.id === selectedTaskForAssign);

              return (
                <div key={res.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {categoryIcon(res.category)}
                      <span className="text-sm font-medium text-slate-100 truncate">
                        {res.name}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {res.location} · {res.capacityNote}
                    </div>
                    <div className="text-[11px] mt-1 tabular-nums">
                      <span
                        className={`font-semibold ${
                          isAvailable ? 'text-emerald-400' : 'text-blue-400'
                        }`}
                      >
                        {isAvailable ? 'Available' : 'Assigned'}
                      </span>
                    </div>
                  </div>

                  {isAvailable && targetTask ? (
                    <button
                      type="button"
                      onClick={() => onAssignResource(targetTask.id, res.id)}
                      className="px-2.5 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                    >
                      Assign to Selected
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                      Deployed
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
