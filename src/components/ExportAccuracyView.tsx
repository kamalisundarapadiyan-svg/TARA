import React, { useMemo, useState } from 'react';
import { Download, CheckCircle2, FileCode2, FileSpreadsheet } from 'lucide-react';
import type { DetectionFinding, IncidentSector, MapNode } from '../types/tara';
import { buildDetectionsCsv, buildGeoJson, triggerDownload } from '../utils/statusHelpers';

interface ExportAccuracyViewProps {
  sector: IncidentSector;
  findings: DetectionFinding[];
  nodes: MapNode[];
}

export const ExportAccuracyView: React.FC<ExportAccuracyViewProps> = ({
  sector,
  findings,
  nodes,
}) => {
  const [previewFormat, setPreviewFormat] = useState<'geojson' | 'csv'>('geojson');

  const geoJsonStr = useMemo(
    () => buildGeoJson(sector, findings, nodes),
    [sector, findings, nodes]
  );

  const csvStr = useMemo(() => buildDetectionsCsv(findings), [findings]);

  // Measured geolocation error metrics against 10-metre target
  const accuracyStats = useMemo(() => {
    const errors = sector.gcps.map((g) => g.totalErrorM);
    const meanSq = errors.reduce((acc, v) => acc + v * v, 0) / Math.max(1, errors.length);
    const rmse = Math.sqrt(meanSq);
    const maxError = Math.max(...errors, 0);
    const meanError = errors.reduce((acc, v) => acc + v, 0) / Math.max(1, errors.length);
    const meetsTarget = maxError <= 10 && rmse <= 10;

    return {
      rmse,
      meanError,
      maxError,
      meetsTarget,
      count: errors.length,
    };
  }, [sector.gcps]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#243040] pb-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-100">
            Geospatial Export & Positional Accuracy
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {sector.name} · Export verified detections and verify orthorectified error against the 10-metre target.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                `tara_${sector.id}_detections.geojson`,
                geoJsonStr,
                'application/geo+json'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download GeoJSON</span>
          </button>

          <button
            type="button"
            onClick={() =>
              triggerDownload(`tara_${sector.id}_detections.csv`, csvStr, 'text/csv')
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#161E29] hover:bg-[#1E2937] border border-[#2B394D] text-xs font-semibold text-slate-100 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Accuracy Panel */}
        <section className="lg:col-span-7 bg-[#121A24] border border-[#243040] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#243040] bg-[#141D28] flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Measured Geolocation Error (Test Reference Points)
            </h2>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 tabular-nums">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {accuracyStats.meetsTarget
                  ? 'Meets ≤ 10.0 m Challenge Target'
                  : 'Exceeds 10.0 m Target'}
              </span>
            </div>
          </div>

          {/* Summary Metrics Strip */}
          <div className="grid grid-cols-3 divide-x divide-[#243040] border-b border-[#243040] bg-[#0E151E] tabular-nums">
            <div className="p-4">
              <div className="text-xs text-slate-400">Horizontal RMSE</div>
              <div className="font-mono text-xl font-semibold text-slate-100 mt-1">
                {accuracyStats.rmse.toFixed(2)} m
              </div>
              <div className="text-[11px] text-emerald-400 mt-0.5">Target ≤ 10.0 m</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-400">Mean Radial Error</div>
              <div className="font-mono text-xl font-semibold text-slate-100 mt-1">
                {accuracyStats.meanError.toFixed(2)} m
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Across {accuracyStats.count} GCPs
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-400">Max Observed Error</div>
              <div className="font-mono text-xl font-semibold text-slate-100 mt-1">
                {accuracyStats.maxError.toFixed(2)} m
              </div>
              <div className="text-[11px] text-emerald-400 mt-0.5">
                Margin {(10 - accuracyStats.maxError).toFixed(1)} m below cap
              </div>
            </div>
          </div>

          {/* Ground Control Point Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#243040] text-slate-400 bg-[#101720]">
                  <th className="py-2.5 px-4 font-medium">Reference Point</th>
                  <th className="py-2.5 px-3 font-medium">Sensor</th>
                  <th className="py-2.5 px-3 font-medium text-right">East Offset</th>
                  <th className="py-2.5 px-3 font-medium text-right">North Offset</th>
                  <th className="py-2.5 px-4 font-medium text-right">Total Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2937]">
                {sector.gcps.map((gcp) => (
                  <tr key={gcp.id} className="hover:bg-[#141D28]">
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-100">{gcp.label}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Ref {gcp.refLat.toFixed(5)}°N, {gcp.refLon.toFixed(5)}°E
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">{gcp.sensor}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                      {gcp.offsetEastM >= 0 ? '+' : ''}
                      {gcp.offsetEastM.toFixed(1)} m
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                      {gcp.offsetNorthM >= 0 ? '+' : ''}
                      {gcp.offsetNorthM.toFixed(1)} m
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-400">
                      {gcp.totalErrorM.toFixed(1)} m
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Export Payload Preview */}
        <section className="lg:col-span-5 bg-[#121A24] border border-[#243040] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#243040] bg-[#141D28] flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Export Payload Preview
            </h2>
            <div className="flex items-center gap-1 bg-[#0B1117] p-0.5 rounded border border-[#243040]">
              <button
                type="button"
                onClick={() => setPreviewFormat('geojson')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium ${
                  previewFormat === 'geojson'
                    ? 'bg-[#1D2838] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>GeoJSON</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewFormat('csv')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium ${
                  previewFormat === 'csv'
                    ? 'bg-[#1D2838] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          <pre className="p-4 text-[11px] font-mono text-slate-300 bg-[#0B1117] overflow-x-auto max-h-[420px] leading-relaxed">
            {previewFormat === 'geojson' ? geoJsonStr : csvStr}
          </pre>
        </section>
      </div>
    </div>
  );
};
