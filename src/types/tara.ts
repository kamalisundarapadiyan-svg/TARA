export type AppView = 'command' | 'resources' | 'export' | 'field';

export type VerificationStatus =
  | 'confirmed'
  | 'ai_suspected'
  | 'unverified'
  | 'rejected'
  | 'needs_review';

export type ChainStepType =
  | 'image_evidence'
  | 'possible_blockage'
  | 'route_impact'
  | 'affected_facility'
  | 'response_option';

export type FacilityType = 'clinic' | 'shelter' | 'community' | 'depot' | 'bridge';

export interface MapPoint {
  x: number;
  y: number;
}

export interface MapNode {
  id: string;
  sectorId: string;
  name: string;
  type: FacilityType;
  pos: MapPoint;
  lat: number;
  lon: number;
  populationOrCapacity: string;
  detail: string;
}

export interface MapSegment {
  id: string;
  sectorId: string;
  name: string;
  roadClass: 'arterial' | 'secondary' | 'bridge' | 'bypass';
  pathD: string;
  labelPos: MapPoint;
  baseTravelMin: number;
  isBridge?: boolean;
}

export interface DetectionBBox {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  label: string;
}

export interface VerificationEntry {
  status: VerificationStatus;
  operator: string;
  timestamp: string;
  note: string;
}

export interface ImpactChainStep {
  id: string;
  stepIndex: number;
  type: ChainStepType;
  label: string;
  title: string;
  summary: string;
  confidence: number;
  evidence: string[];
  assumptions: string[];
  focusPos: MapPoint;
  highlightSegmentIds?: string[];
  highlightNodeIds?: string[];
}

export interface ResponseOption {
  id: string;
  title: string;
  actionType: 'inspect_clear' | 'reroute' | 'stage_supplies';
  estTravelDeltaMin: number;
  estTravelSummary: string;
  estPeopleHelped: number;
  estFacilitiesHelped: string[];
  resourceRequirement: string;
  requiredResourceType: 'team' | 'vehicle' | 'supply';
  tradeoff: string;
  previewSegmentIds: string[];
  targetNodeId: string;
  isEstimate: true;
}

export interface DetectionFinding {
  id: string;
  sectorId: string;
  title: string;
  shortTitle: string;
  locationLabel: string;
  lat: number;
  lon: number;
  pos: MapPoint;
  capturePos: MapPoint;
  severity: 'critical' | 'high' | 'moderate';
  segmentId: string;
  affectedFacilityIds: string[];
  sensorSource: string;
  capturedAt: string;
  imageUrl: string;
  earlierImageUrl: string;
  earlierCapturedAt: string;
  earlierSummary: string;
  bbox: DetectionBBox;
  introducedAtTimelineIdx: number;
  aiOriginal: {
    classification: string;
    confidence: number;
    rationale: string;
    modelName: string;
  };
  verificationStatus: VerificationStatus;
  verificationHistory: VerificationEntry[];
  impactChain: ImpactChainStep[];
  responseOptions: ResponseOption[];
}

export interface TimelineSnapshot {
  id: string;
  index: number;
  offsetLabel: string;
  timestamp: string;
  headline: string;
  detail: string;
  waterLevelM: number;
  imageryPass: string;
}

export interface ResourceItem {
  id: string;
  sectorId: string;
  name: string;
  category: 'team' | 'vehicle' | 'supply';
  status: 'available' | 'assigned' | 'en_route';
  location: string;
  capacityNote: string;
  assignedTaskId?: string;
}

export interface ResponseTask {
  id: string;
  sectorId: string;
  findingId: string;
  title: string;
  priority: 'immediate' | 'high' | 'standard';
  requiredCategory: 'team' | 'vehicle' | 'supply';
  neededUnits: number;
  assignedResourceIds: string[];
  targetLocation: string;
  sourceLabel: string;
  status: 'uncovered' | 'partial' | 'covered' | 'completed';
}

export interface GroundControlPoint {
  id: string;
  label: string;
  featureType: string;
  refLat: number;
  refLon: number;
  measuredLat: number;
  measuredLon: number;
  offsetEastM: number;
  offsetNorthM: number;
  totalErrorM: number;
  sensor: string;
}

export interface IncidentSector {
  id: string;
  name: string;
  region: string;
  hazardType: string;
  updatedAt: string;
  basemapUrl: string;
  basemapBounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  summary: string;
  timeline: TimelineSnapshot[];
  gcps: GroundControlPoint[];
}
