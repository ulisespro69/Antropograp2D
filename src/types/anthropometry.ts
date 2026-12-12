export type LandmarkId =
  | 'N'
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J'
  | 'M_L'
  | 'M_R'
  | 'K'
  | 'L';

export interface Point2D {
  x: number;
  y: number;
}

export interface BodyDepths {
  torsoDepth: number;
  headDepth: number;
  limbThickness: number;
}

export interface BodyDimensions {
  totalHeight: number;
  headDiameter: number;
  headHeight: number;
  shoulderWidth: number;
  torsoHeight: number;
  pelvisWidth: number;
  upperArmLength: number;
  forearmLength: number;
  thighLength: number;
  shinLength: number;
  footLength: number;
  torsoDepth: number;
  headDepth: number;
  limbThickness: number;
}

export interface IsakProfile {
  athleteName: string;
  evaluationNumber: string;
  evaluatorName: string;
  sport: string;
  measurementDate: string;
  birthDate: string;
  bodyMass: number;
  stature: number;
  sittingHeight: number;
  sittingHeightEstimated?: boolean;
  sittingShoulderHeight: number;
  benchHeight: number;
  legLength: number;
  armSpan: number;
  age: number;
  sex: 'M' | 'F';
  triceps: number;
  subscapular: number;
  biceps: number;
  pectoral: number;
  axillary: number;
  iliacCrest: number;
  supraspinale: number;
  abdominal: number;
  frontThigh: number;
  medialCalf: number;
  headGirth: number;
  neckGirth: number;
  armRelaxedGirth: number;
  armFlexedGirth: number;
  forearmGirth: number;
  wristGirth: number;
  chestGirth: number;
  waistGirth: number;
  hipGirth: number;
  thighGlutealGirth: number;
  thighMidGirth: number;
  calfGirth: number;
  ankleGirth: number;
  acromialeRadiale: number;
  radialeStylion: number;
  midstylionDactylion: number;
  iliospinaleHeight: number;
  trochantericHeight: number;
  trochTibialeLat: number;
  tibialeLatHeight: number;
  tibMedSphyrionTib: number;
  ilioTibialeMed: number;
  biacromial: number;
  apAbdominal: number;
  biiliocristal: number;
  footLength: number;
  transverseChest: number;
  apChest: number;
  humeral: number;
  biestyloid: number;
  femoral: number;
  ankleBreadth: number;
  handBreadth: number;
  bitrochanteric: number;
}

export interface AnthropometricPreset {
  id: string;
  name: string;
  category: string;
  description: string;
  height: number;
  landmarks: Record<LandmarkId, Point2D>;
  depths: BodyDepths;
  isakProfile?: Partial<IsakProfile>;
}

export interface SportProfile {
  id: string;
  name: string;
  category: string;
  sex: 'M' | 'F' | 'Ambos';
  targetEndo: number;
  targetMeso: number;
  targetEcto: number;
  referenceStature?: number;
  origin?: 'mexico';
  notes?: string;
}

export type EthnicityType = 'caucasian' | 'african' | 'asian';
export type SlaughterEthnicity = 'white' | 'black';
export type SlaughterMaturationStage = 'auto' | 'prepuber' | 'puber' | 'pospuber';

export interface SomatotypeResult {
  endo: number;
  meso: number;
  ecto: number;
  x: number;
  y: number;
  category: string;
  hwr: number;
  isValid: boolean;
  missingFields: string[];
}

export interface FourComponentResult {
  fatPercent: number;
  fatMassKg: number;
  boneMassKg: number;
  bonePercent: number;
  residualMassKg: number;
  residualPercent: number;
  muscleMassKg: number;
  musclePercent: number;
  leanMassKg: number;
  leanPercent: number;
  sum6Skinfolds: number;
  sum8Skinfolds: number;
  isValid: boolean;
  missingFields: string[];
}

export interface FiveComponentResult {
  adiposeKg: number;
  adiposePercent: number;
  muscleKg: number;
  musclePercent: number;
  boneKg: number;
  boneHeadKg: number;
  boneBodyKg: number;
  bonePercent: number;
  residualKg: number;
  residualPercent: number;
  skinKg: number;
  skinPercent: number;
  structuredMassKg: number;
  diffKg: number;
  diffPercent: number;
  imo: number;
  ima: number;
  sum6Skinfolds: number;
  assumedAdultSkinCsa?: boolean;
  isValid: boolean;
  missingFields: string[];
}

export interface PhvResult {
  maturityOffset: number;
  predictedPhvAge: number;
  maturityStatus: 'Pre-PHV' | 'Circa-PHV' | 'Post-PHV';
  statusBadge: string;
  statusColor: string;
  statusDescription: string;
  terms: Record<string, number>;
  legLength: number;
  sittingHeight: number;
  stature: number;
  bodyMass: number;
  age: number;
  sex: 'M' | 'F';
  standardErrorYears: number;
  isValid: boolean;
  isAgeOutOfRange?: boolean;
  errorMessage?: string;
  missingFields?: string[];
}
