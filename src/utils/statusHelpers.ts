import type { DetectionFinding, IncidentSector, MapNode, VerificationStatus } from '../types/tara';

export function getStatusLabel(status: VerificationStatus): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmed';
    case 'ai_suspected':
      return 'AI-Suspected';
    case 'unverified':
      return 'Unverified';
    case 'needs_review':
      return 'Needs Review';
    case 'rejected':
      return 'Rejected';
  }
}

export function getStatusTextClass(status: VerificationStatus): string {
  switch (status) {
    case 'confirmed':
      return 'text-red-400';
    case 'ai_suspected':
      return 'text-amber-400';
    case 'unverified':
      return 'text-sky-400';
    case 'needs_review':
      return 'text-orange-300';
    case 'rejected':
      return 'text-slate-400 line-through';
  }
}

export function getStatusStrokeHex(status: VerificationStatus): string {
  switch (status) {
    case 'confirmed':
      return '#EF4444';
    case 'ai_suspected':
      return '#F59E0B';
    case 'unverified':
      return '#38BDF8';
    case 'needs_review':
      return '#FB923C';
    case 'rejected':
      return '#64748B';
  }
}

export function buildGeoJson(
  sector: IncidentSector,
  findings: DetectionFinding[],
  nodes: MapNode[]
): string {
  const features = [
    ...findings.map((f) => ({
      type: 'Feature',
      properties: {
        id: f.id,
        feature_kind: 'detection',
        title: f.title,
        location: f.locationLabel,
        verification_status: f.verificationStatus,
        ai_original_classification: f.aiOriginal.classification,
        ai_confidence_pct: f.aiOriginal.confidence,
        sensor_source: f.sensorSource,
        captured_at: f.capturedAt,
        severity: f.severity,
        segment_id: f.segmentId,
      },
      geometry: {
        type: 'Point',
        coordinates: [f.lon, f.lat],
      },
    })),
    ...nodes.map((n) => ({
      type: 'Feature',
      properties: {
        id: n.id,
        feature_kind: 'facility',
        name: n.name,
        facility_type: n.type,
        capacity_note: n.populationOrCapacity,
      },
      geometry: {
        type: 'Point',
        coordinates: [n.lon, n.lat],
      },
    })),
  ];

  return JSON.stringify(
    {
      type: 'FeatureCollection',
      name: `tara_${sector.id}`,
      generated_at: new Date().toISOString(),
      crs_note: 'EPSG:4326 (WGS84)',
      features,
    },
    null,
    2
  );
}

export function buildDetectionsCsv(findings: DetectionFinding[]): string {
  const headers = [
    'id',
    'title',
    'location',
    'latitude',
    'longitude',
    'verification_status',
    'ai_classification',
    'ai_confidence_pct',
    'sensor_source',
    'captured_at',
    'severity',
    'latest_operator',
    'latest_note',
  ];

  const escape = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = findings.map((f) => {
    const lastEntry = f.verificationHistory[f.verificationHistory.length - 1];
    return [
      f.id,
      f.title,
      f.locationLabel,
      f.lat.toFixed(5),
      f.lon.toFixed(5),
      f.verificationStatus,
      f.aiOriginal.classification,
      f.aiOriginal.confidence,
      f.sensorSource,
      f.capturedAt,
      f.severity,
      lastEntry?.operator ?? '',
      lastEntry?.note ?? '',
    ]
      .map(escape)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
