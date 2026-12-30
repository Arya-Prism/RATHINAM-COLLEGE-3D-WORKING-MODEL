export type CampusZone = 'learn' | 'work' | 'live' | 'play';

export type WeatherMode = 'clear' | 'cloudy' | 'rain' | 'mist';

export type DetailMode = 'auto' | 'high' | 'low';

export type TourViewMode = 'overview' | 'walk' | 'tour';

export interface SkyState {
  hour: number; // 0..24
  weather: WeatherMode;
  detail: DetailMode;
}

export interface ProjectedLabel {
  id: string;
  shortName: string;
  zone: CampusZone;
  x: number;
  y: number;
  visible: boolean;
}

export type BuildingCategory =
  | 'all'
  | 'entrance'
  | 'academic'
  | 'labs'
  | 'amenities'
  | 'sports'
  | 'hostels'
  | 'itpark';

export type BuildingStyle =
  | 'gate'
  | 'college-gate'
  | 'admin'
  | 'eng-block-a'
  | 'eng-block-b'
  | 'library'
  | 'idea-lab'
  | 'nous'
  | 'augusta'
  | 'bently'
  | 'cube-it'
  | 'india-land'
  | 'aic-raise'
  | 'it-park'
  | 'workshop'
  | 'auditorium'
  | 'canteen'
  | 'sports'
  | 'hostel-boys'
  | 'hostel-girls'
  | 'grand-hall'
  | 'parking';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BuildingTransform {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotationY?: number;
}

export interface CampusBuilding {
  id: string;
  name: string;
  shortName: string;
  zone: CampusZone;
  category: Exclude<BuildingCategory, 'all'>;
  categoryLabel: string;
  style: BuildingStyle;
  floors: number;
  description: string;
  departments?: string[];
  facilities: string[];
  transform: BuildingTransform;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    glass: string;
  };
  cameraOffset: Vec3;
  navNodeId: string;
  image?: string;
  imageCaption?: string;
  hasInteriorPreview?: boolean;
  interiorLabel?: string;
  approximationNote: string;
  isClickableLandmark?: boolean;
}

export interface NavNode {
  id: string;
  x: number;
  z: number;
  label?: string;
  landmarkBuildingId?: string;
  isRoad?: boolean;
}

export interface NavEdge {
  from: string;
  to: string;
  type: 'road' | 'walkway';
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  landmark?: string;
  nodeId: string;
}

export interface ComputedRoute {
  fromId: string;
  toId: string;
  nodeIds: string[];
  points: { x: number; z: number }[];
  totalDistanceMeters: number;
  estimatedWalkMinutes: number;
  landmarks: string[];
  steps: RouteStep[];
}

export interface TourStop {
  id: string;
  buildingId: string;
  title: string;
  narration: string;
  cameraPosition: Vec3;
  cameraTarget: Vec3;
  image?: string;
}

export interface CampusEvent {
  id: string;
  buildingId: string;
  title: string;
  category: string;
  schedule: string;
  summary: string;
}

export type CameraMode = 'orbit' | 'aerial' | 'entrance' | 'walk';

export type LightingMode = 'day' | 'night';

export interface CameraTelemetry {
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetZ: number;
  azimuthRad: number;
}
