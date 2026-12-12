import {
  EthnicityType,
  FiveComponentResult,
  FourComponentResult,
  IsakProfile,
  LandmarkId,
  Point2D,
  SlaughterEthnicity,
  SlaughterMaturationStage,
  SomatotypeResult,
  SportProfile,
} from '../types/anthropometry';
import { MEXICO_SPORT_PROFILES, ExtendedSportProfile } from './mexicoSportsData';

export interface LeeMuscleMassResult {
  isAvailable: boolean;
  muscleMassKg: number;
  muscleMassPercent: number;
  cag: number;
  ctg: number;
  ccg: number;
  statureM: number;
  ethnicity: EthnicityType;
  ethnicityValue: number;
  missingFields: string[];
}

export interface PoortmansMuscleMassResult {
  isAvailable: boolean;
  muscleMassKg: number;
  muscleMassPercent: number;
  pbc: number;
  pmc: number;
  ppc: number;
  statureM: number;
  sexCode: 0 | 1;
  ageYears: number;
  missingFields: string[];
}

export interface FourComponentCalcResult {
  fatMassKg: number;
  fatMassPercent: number;
  muscleMassKg: number;
  muscleMassPercent: number;
  boneMassKg: number;
  boneMassPercent: number;
  residualMassKg: number;
  residualMassPercent: number;
  totalKg: number;
  sumThreeSkinfolds: number;
  sumSixSkinfolds: number;
  sumEightSkinfolds: number;
  method: string;
  leeResult: LeeMuscleMassResult;
  useLeeFormula: boolean;
  poortmansResult?: PoortmansMuscleMassResult;
  isPediatricSlaughterMode?: boolean;
  boneFormulaLabel?: string;
  muscleFormulaLabel?: string;
  residualFormulaLabel?: string;
  missingFields4C?: string[];
}

export interface FiveComponentCalcResult {
  adiposeMassKg: number;
  adiposeMassPercent: number;
  muscleMassKg: number;
  muscleMassPercent: number;
  boneMassKg: number;
  boneMassPercent: number;
  residualMassKg: number;
  residualMassPercent: number;
  skinMassKg: number;
  skinMassPercent: number;
  rawAdiposeKg: number;
  rawMuscleKg: number;
  rawBoneKg: number;
  rawResidualKg: number;
  rawSkinKg: number;
  rawTotalKg: number;
  muscleToBoneRatio: number;
  adiposeToMuscleRatio: number;
  muscleToAdiposeRatio: number;
  bodySurfaceArea: number;
  differenceKg: number;
  skinThickness?: number;
  csaConstant?: number;
  zAdipose?: number;
  zMuscle?: number;
  zBone?: number;
  zResidual?: number;
  zBoneHead?: number;
  zBoneBody?: number;
  rawHeadBoneKg?: number;
  rawBodyBoneKg?: number;
  headBoneMassKg?: number;
  bodyBoneMassKg?: number;
  sAdip?: number;
  sMus?: number;
  sBoneBody?: number;
  sRes?: number;
  muscleCeiling?: number;
  maxPotentialMuscleKg?: number;
  isComplete?: boolean;
  missingFields?: string[];
}

export interface SomatotypeCalcResult {
  endomorphy: number;
  mesomorphy: number;
  ectomorphy: number;
  x: number;
  y: number;
  classification: string;
  hwr: number;
  spc?: number;
  sum3Skinfolds?: number;
  bc?: number;
  pnc?: number;
  dh?: number;
  df?: number;
  ipCondition?: string;
  isComplete?: boolean;
  missingFields?: string[];
}

export interface SlaughterFormulaMeta {
  sum2: number;
  ethnicity: SlaughterEthnicity;
  stage: 'prepuber' | 'puber' | 'pospuber';
  stageLabel: string;
  tannerLabel: string;
  intercept?: number;
  isAbove35: boolean;
  ageOutOfRange?: boolean;
  hasExplicitAge: boolean;
}

export interface FatFormulaResult {
  id: string;
  name: string;
  equationType: string;
  population: string;
  caliper: string;
  notes: string;
  applicable: boolean;
  reasonNotApplicable?: string;
  bodyDensity?: number;
  fatPercent: number;
  fatKg: number;
  skinfoldsRequired: string[];
  isAvailable: boolean;
  missingSkinfolds: string[];
  slaughterMeta?: SlaughterFormulaMeta;
}

/**
 * Perfil inicial vacío/en cero para ingreso manual del usuario
 */
export const DEFAULT_ISAK_PROFILE: IsakProfile = {
  athleteName: "",
  evaluationNumber: "",
  evaluatorName: "",
  sport: "",
  measurementDate: "",
  birthDate: "",
  bodyMass: 0,
  stature: 0,
  sittingHeight: 0,
  sittingShoulderHeight: 0,
  benchHeight: 0,
  legLength: 0,
  armSpan: 0,
  age: 0,
  sex: "M",
  triceps: 0,
  subscapular: 0,
  biceps: 0,
  pectoral: 0,
  axillary: 0,
  iliacCrest: 0,
  supraspinale: 0,
  abdominal: 0,
  frontThigh: 0,
  medialCalf: 0,
  headGirth: 0,
  neckGirth: 0,
  armRelaxedGirth: 0,
  armFlexedGirth: 0,
  forearmGirth: 0,
  wristGirth: 0,
  chestGirth: 0,
  waistGirth: 0,
  hipGirth: 0,
  thighGlutealGirth: 0,
  thighMidGirth: 0,
  calfGirth: 0,
  ankleGirth: 0,
  acromialeRadiale: 0,
  radialeStylion: 0,
  midstylionDactylion: 0,
  iliospinaleHeight: 0,
  trochantericHeight: 0,
  trochTibialeLat: 0,
  tibialeLatHeight: 0,
  tibMedSphyrionTib: 0,
  ilioTibialeMed: 0,
  biacromial: 0,
  apAbdominal: 0,
  biiliocristal: 0,
  footLength: 0,
  transverseChest: 0,
  apChest: 0,
  humeral: 0,
  biestyloid: 0,
  femoral: 0,
  ankleBreadth: 0,
  handBreadth: 0,
  bitrochanteric: 0
};
/**
* Ecuación Antropométrica de Lee et al. (2000) para Masa Muscular Esquelética (MME):
* MME (kg) = H * (0.00744 * CAG^2 + 0.00088 * CTG^2 + 0.00441 * CCG^2) + 2.4 * sexo - 0.048 * edad + raza + 7.8
*
* Donde:
* - H = Altura / Estatura en metros (m)
* - Sexo: 0 para mujeres; 1 para hombres
* - CAG = Brazo relajado (cm) - (pi * pliegue tríceps (mm)) / 10
* - CTG = Circunferencia de muslo (cm) - (pi * pliegue muslo (mm)) / 10
* - CCG = Pantorrilla máxima (cm) - (pi * pliegue pantorrilla (mm)) / 10
* - Raza / Etnia (Modelo 1):
*     Caucásico: 0
*     Afrodescendiente: +1.1
*     Asiático: -2.0
*/
export function getEffectiveChronologicalAge(p: IsakProfile): number {
  if (p.age && p.age > 0) return p.age;
  if (p.measurementDate && p.birthDate) {
    const m = new Date(p.measurementDate);
    const b = new Date(p.birthDate);
    if (!isNaN(m.getTime()) && !isNaN(b.getTime())) {
      const diffMs = m.getTime() - b.getTime();
      if (diffMs >= 0) return Math.round(diffMs / 315576e5 * 10) / 10;
    }
  }
  return 0;
}

export function computeLeeMuscleMass(
  p: IsakProfile,
  ethnicity: EthnicityType = "caucasian",
  customThighGirth?: number
): LeeMuscleMassResult {
  const missing: string[] = [];
  const stature = p.stature || 0;
  if (stature <= 0) missing.push("Estatura");
  const armGirth = p.armRelaxedGirth || 0;
  const triceps = p.triceps || 0;
  if (armGirth <= 0) missing.push("Brazo relajado (Circunf./Perím.)");
  if (triceps <= 0) missing.push("Pliegue tríceps");
  const thighGirth = customThighGirth !== void 0 && customThighGirth > 0 ? customThighGirth : p.thighMidGirth || 0;
  const frontThigh = p.frontThigh || 0;
  if (thighGirth <= 0) missing.push("Circunferencia / Perímetro de muslo medio");
  if (frontThigh <= 0) missing.push("Pliegue muslo frontal");
  const calfGirth = p.calfGirth || 0;
  const medialCalf = p.medialCalf || 0;
  if (calfGirth <= 0) missing.push("Pantorrilla / Pierna máxima (Circunf./Perím.)");
  if (medialCalf <= 0) missing.push("Pliegue pantorrilla (pierna) medial");
  const effectiveAge = getEffectiveChronologicalAge(p);
  if (effectiveAge <= 0) missing.push("Edad");
  const pi = Math.PI;
  const H = stature / 100;
  const CAG = Math.max(0, armGirth - pi * triceps / 10);
  const CTG = Math.max(0, thighGirth - pi * frontThigh / 10);
  const CCG = Math.max(0, calfGirth - pi * medialCalf / 10);
  const sexoVal = p.sex === "M" ? 1 : 0;
  const edadVal = effectiveAge;
  let razaVal = 0;
  if (ethnicity === "african") razaVal = 1.1;else if (ethnicity === "asian") razaVal = -2;else razaVal = 0;
  if (missing.length > 0 || H <= 0) return {
    isAvailable: false,
    muscleMassKg: 0,
    muscleMassPercent: 0,
    cag: Number(CAG.toFixed(2)),
    ctg: Number(CTG.toFixed(2)),
    ccg: Number(CCG.toFixed(2)),
    statureM: Number(H.toFixed(2)),
    ethnicity,
    ethnicityValue: razaVal,
    missingFields: missing
  };
  const termCAG = .00744 * Math.pow(CAG, 2);
  const termCTG = 88e-5 * Math.pow(CTG, 2);
  const termCCG = .00441 * Math.pow(CCG, 2);
  const mme = H * (termCAG + termCTG + termCCG) + 2.4 * sexoVal - .048 * edadVal + razaVal + 7.8;
  const muscleMassKg = Math.max(0, Number(mme.toFixed(2)));
  return {
    isAvailable: true,
    muscleMassKg,
    muscleMassPercent: p.bodyMass > 0 ? Number((muscleMassKg / p.bodyMass * 100).toFixed(1)) : 0,
    cag: Number(CAG.toFixed(2)),
    ctg: Number(CTG.toFixed(2)),
    ccg: Number(CCG.toFixed(2)),
    statureM: Number(H.toFixed(2)),
    ethnicity,
    ethnicityValue: razaVal,
    missingFields: []
  };
}
/**
 * Ecuación de Poortmans et al. (2005) para Masa Muscular Esquelética:
 * MM (kg) = Estatura (m) * [(0.0064 * PBC^2) + (0.0032 * PMC^2) + (0.0015 * PPC^2)] + (2.56 * S) + (0.136 * Edad)
 * Donde S = Sexo (0 = niña, 1 = niño)
 */
export function computePoortmansMuscleMass(
  p: IsakProfile,
  customThighGirth?: number
): PoortmansMuscleMassResult {
  const missing: string[] = [];
  const stature = p.stature || 0;
  if (stature <= 0) missing.push("Estatura");
  const armGirth = p.armRelaxedGirth || 0;
  const triceps = p.triceps || 0;
  if (armGirth <= 0) missing.push("Perímetro / Circunferencia brazo relajado");
  if (triceps <= 0) missing.push("Pliegue tríceps");
  const thighGirth = customThighGirth !== void 0 && customThighGirth > 0 ? customThighGirth : p.thighMidGirth || 0;
  const frontThigh = p.frontThigh || 0;
  if (thighGirth <= 0) missing.push("Perímetro / Circunferencia muslo medio");
  if (frontThigh <= 0) missing.push("Pliegue muslo frontal (anterior)");
  const calfGirth = p.calfGirth || 0;
  const medialCalf = p.medialCalf || 0;
  if (calfGirth <= 0) missing.push("Perímetro / Circunferencia pantorrilla (pierna máxima)");
  if (medialCalf <= 0) missing.push("Pliegue pantorrilla (pierna) medial");
  const effectiveAge = getEffectiveChronologicalAge(p);
  if (effectiveAge <= 0) missing.push("Edad");
  const pi = Math.PI;
  const H = stature / 100;
  const PBC = Math.max(0, armGirth - pi * triceps / 10);
  const PMC = Math.max(0, thighGirth - pi * frontThigh / 10);
  const PPC = Math.max(0, calfGirth - pi * medialCalf / 10);
  const sexCode: 0 | 1 = p.sex === "M" ? 1 : 0;
  if (missing.length > 0 || H <= 0) {
    return {
      isAvailable: false,
      muscleMassKg: 0,
      muscleMassPercent: 0,
      pbc: Number(PBC.toFixed(2)),
      pmc: Number(PMC.toFixed(2)),
      ppc: Number(PPC.toFixed(2)),
      statureM: Number(H.toFixed(2)),
      sexCode,
      ageYears: effectiveAge,
      missingFields: missing
    };
  }
  const mmKgRaw = H * (.0064 * Math.pow(PBC, 2) + .0032 * Math.pow(PMC, 2) + .0015 * Math.pow(PPC, 2)) + 2.56 * sexCode + .136 * effectiveAge;
  const muscleMassKg = Math.max(0, Number(mmKgRaw.toFixed(2)));
  return {
    isAvailable: true,
    muscleMassKg,
    muscleMassPercent: p.bodyMass > 0 ? Number((muscleMassKg / p.bodyMass * 100).toFixed(1)) : 0,
    pbc: Number(PBC.toFixed(2)),
    pmc: Number(PMC.toFixed(2)),
    ppc: Number(PPC.toFixed(2)),
    statureM: Number(H.toFixed(2)),
    sexCode,
    ageYears: effectiveAge,
    missingFields: []
  };
}
/**
 * Intercepto I de Slaughter et al. (1988) para varones con Σ(Tríceps + Subescapular) ≤ 35 mm
 */
export function computeSlaughterIntercept(
  ethnicity: SlaughterEthnicity = "white",
  ageYears = 0,
  maturationOverride: SlaughterMaturationStage = "auto"
): {
  stage: 'prepuber' | 'puber' | 'pospuber';
  stageLabel: string;
  tannerLabel: string;
  intercept: number;
} {
  let stage: 'prepuber' | 'puber' | 'pospuber' = "pospuber";
  if (maturationOverride !== "auto") {
    stage = maturationOverride;
  } else if (ageYears > 0 && ageYears < 12) {
    stage = "prepuber";
  } else if (ageYears >= 12 && ageYears < 14) {
    stage = "puber";
  } else {
    stage = "pospuber";
  }
  const whiteMap = {
    prepuber: {
      stageLabel: "Prepúber (< 12 años)",
      tannerLabel: "Tanner 1 y 2",
      intercept: 1.7
    },
    puber: {
      stageLabel: "Púber (12–13.9 años)",
      tannerLabel: "Tanner 3",
      intercept: 3.4
    },
    pospuber: {
      stageLabel: "Pospúber (≥ 14 años)",
      tannerLabel: "Tanner 4 y 5",
      intercept: 5.5
    }
  };
  const blackMap = {
    prepuber: {
      stageLabel: "Prepúber (< 12 años)",
      tannerLabel: "Tanner 1 y 2",
      intercept: 3.2
    },
    puber: {
      stageLabel: "Púber (12–13.9 años)",
      tannerLabel: "Tanner 3",
      intercept: 5.2
    },
    pospuber: {
      stageLabel: "Pospúber (≥ 14 años)",
      tannerLabel: "Tanner 4 y 5",
      intercept: 6.8
    }
  };
  const selected = (ethnicity === "black" ? blackMap : whiteMap)[stage];
  return {
    stage,
    ...selected
  };
}
/**
* Cálculo del Modelo de 4 Componentes (4C)
* - Modo estándar: Grasa seleccionada · Rocha (Óseo) · Würch (Residual) · Sustracción 4C o Lee (2000)
* - Modo Slaughter (8–18 años): Slaughter (Grasa) · Poortmans et al. (2005) (Muscular) · Von Döbeln mod. Rocha (1975) (Óseo) · Por Diferencia (Residual)
*/
export function computeFourComponent(
  p: IsakProfile,
  customFatPercent?: number,
  customMethodName?: string,
  useLeeFormula = false,
  ethnicityLee: EthnicityType = "caucasian",
  customThighGirth?: number,
  useSlaughterMode = false,
  requireCustomFat = false,
  customMissingFields: string[] = []
): FourComponentCalcResult {
  const leeResult = computeLeeMuscleMass(p, ethnicityLee, customThighGirth);
  const poortmansResult = useSlaughterMode ? computePoortmansMuscleMass(p, customThighGirth) : void 0;
  if (!p.bodyMass || !p.stature || p.bodyMass <= 0 || p.stature <= 0) return {
    fatMassKg: 0,
    fatMassPercent: 0,
    muscleMassKg: 0,
    muscleMassPercent: 0,
    boneMassKg: 0,
    boneMassPercent: 0,
    residualMassKg: 0,
    residualMassPercent: 0,
    totalKg: p.bodyMass || 0,
    sumThreeSkinfolds: 0,
    sumSixSkinfolds: 0,
    sumEightSkinfolds: 0,
    method: customMethodName || "4C",
    leeResult,
    useLeeFormula: useSlaughterMode ? false : useLeeFormula,
    poortmansResult,
    isPediatricSlaughterMode: useSlaughterMode
  };
  const sumThree = (p.subscapular || 0) + (p.supraspinale || 0) + (p.abdominal || 0);
  const sum4 = p.triceps + p.subscapular + p.supraspinale + p.abdominal;
  const sumSix = p.triceps + p.subscapular + p.supraspinale + p.abdominal + p.frontThigh + p.medialCalf;
  const sumEight = sumSix + p.biceps + p.iliacCrest;
  const missingFields4C: string[] = [];
  let fatPercent = 0;
  let methodLabel = customMethodName || (useSlaughterMode
    ? "Slaughter (1988) · Poortmans (2005) · Von Döbeln-Rocha (1975) · Residual (Por Diferencia)"
    : "Grasa seleccionada · Rocha (Óseo) · Residual (H 24%, M 21%)");
  if (customFatPercent !== void 0 && customFatPercent > 0) {
    fatPercent = Math.max(3, Math.min(55, customFatPercent));
  } else if (useSlaughterMode) {
    if (p.triceps <= 0) missingFields4C.push("Pliegue Tríceps");
    if (p.subscapular <= 0) missingFields4C.push("Pliegue Subescapular");
    fatPercent = 0;
  } else if (requireCustomFat) {
    customMissingFields.forEach(mf => {
      if (!missingFields4C.includes(mf)) missingFields4C.push(mf);
    });
    fatPercent = 0;
  } else {
    if (p.triceps <= 0) missingFields4C.push("Pliegue Tríceps");
    if (p.subscapular <= 0) missingFields4C.push("Pliegue Subescapular");
    if (p.supraspinale <= 0) missingFields4C.push("Pliegue Supraespinal");
    if (p.abdominal <= 0) missingFields4C.push("Pliegue Abdominal");
    const hasAllFaulkner4 = p.triceps > 0 && p.subscapular > 0 && p.supraspinale > 0 && p.abdominal > 0;
    if (hasAllFaulkner4 && sum4 > 0) {
      if (p.sex === "M") fatPercent = sum4 * .153 + 5.783;else fatPercent = sum4 * .213 + 7.9;
      fatPercent = Math.max(3, Math.min(55, fatPercent));
    } else fatPercent = 0;
  }
  const fatMassKg = p.bodyMass * fatPercent / 100;
  const statureM = (p.stature || 0) / 100;
  const femM = (p.femoral || 0) / 100;
  const biestM = (p.biestyloid || 0) / 100;
  if (femM <= 0) missingFields4C.push("Diámetro Femoral");
  if (biestM <= 0) missingFields4C.push("Diámetro Biestiloideo");
  const boneFactor = Math.pow(statureM, 2) * biestM * femM * 400;
  let boneMassKg = 0;
  if (statureM > 0 && femM > 0 && biestM > 0) boneMassKg = Math.pow(Math.max(0, boneFactor), .712) * 3.02;
  const boneMassPercent = p.bodyMass > 0 ? boneMassKg / p.bodyMass * 100 : 0;
  if (useSlaughterMode) {
    if (poortmansResult && !poortmansResult.isAvailable) {
      poortmansResult.missingFields.forEach(mf => {
        if (!missingFields4C.includes(mf)) missingFields4C.push(mf);
      });
    }
    const muscleMassKg = poortmansResult?.isAvailable ? poortmansResult.muscleMassKg : 0;
    const muscleMassPercent = poortmansResult?.isAvailable ? poortmansResult.muscleMassPercent : 0;
    let residualMassKg = 0;
    let residualMassPercent = 0;
    if (fatMassKg > 0 && muscleMassKg > 0 && boneMassKg > 0 && p.bodyMass > 0) {
      residualMassKg = Math.max(0, p.bodyMass - (fatMassKg + muscleMassKg + boneMassKg));
      residualMassPercent = residualMassKg / p.bodyMass * 100;
    }
    return {
      fatMassKg: Number(fatMassKg.toFixed(2)),
      fatMassPercent: Number(fatPercent.toFixed(1)),
      muscleMassKg: Number(muscleMassKg.toFixed(2)),
      muscleMassPercent: Number(muscleMassPercent.toFixed(1)),
      boneMassKg: Number(boneMassKg.toFixed(2)),
      boneMassPercent: Number(boneMassPercent.toFixed(1)),
      residualMassKg: Number(residualMassKg.toFixed(2)),
      residualMassPercent: Number(residualMassPercent.toFixed(1)),
      totalKg: p.bodyMass,
      sumThreeSkinfolds: Number(sumThree.toFixed(1)),
      sumSixSkinfolds: Number(sumSix.toFixed(1)),
      sumEightSkinfolds: Number(sumEight.toFixed(1)),
      method: methodLabel,
      leeResult,
      useLeeFormula: false,
      poortmansResult,
      isPediatricSlaughterMode: true,
      boneFormulaLabel: "Von Döbeln (modificada por Rocha, 1975)",
      muscleFormulaLabel: "Poortmans et al. (2005)",
      residualFormulaLabel: "Por Diferencia",
      missingFields4C
    };
  }
  const residualPercent = p.sex === "M" ? 24 : 21;
  const residualMassKg = p.bodyMass > 0 ? p.bodyMass * residualPercent / 100 : 0;
  const residualMassPercent = residualPercent;
  let muscleMassKg = 0;
  let muscleMassPercent = 0;
  if (useLeeFormula && leeResult.isAvailable) {
    muscleMassKg = leeResult.muscleMassKg;
    muscleMassPercent = leeResult.muscleMassPercent;
    methodLabel += " · MME Lee (2000)";
  } else if (fatPercent > 0 && boneMassPercent > 0) {
    muscleMassPercent = Math.max(0, 100 - (fatPercent + boneMassPercent + residualMassPercent));
    muscleMassKg = p.bodyMass > 0 ? p.bodyMass * muscleMassPercent / 100 : 0;
  }
  return {
    fatMassKg: Number(fatMassKg.toFixed(2)),
    fatMassPercent: Number(fatPercent.toFixed(1)),
    muscleMassKg: Number(muscleMassKg.toFixed(2)),
    muscleMassPercent: Number(muscleMassPercent.toFixed(1)),
    boneMassKg: Number(boneMassKg.toFixed(2)),
    boneMassPercent: Number(boneMassPercent.toFixed(1)),
    residualMassKg: Number(residualMassKg.toFixed(2)),
    residualMassPercent: Number(residualMassPercent.toFixed(1)),
    totalKg: p.bodyMass,
    sumThreeSkinfolds: Number(sumThree.toFixed(1)),
    sumSixSkinfolds: Number(sumSix.toFixed(1)),
    sumEightSkinfolds: Number(sumEight.toFixed(1)),
    method: methodLabel,
    leeResult,
    useLeeFormula,
    isPediatricSlaughterMode: false,
    boneFormulaLabel: "Ecuación de Rocha",
    muscleFormulaLabel: useLeeFormula && leeResult.isAvailable ? "Fórmula de Lee (2000)" : "Sustracción 4C",
    residualFormulaLabel: `Constante de Würch (${p.sex === "F" ? "21%" : "24%"})`,
    missingFields4C
  };
}
/**
* Constantes y cálculo de Fraccionamiento de 5 Componentes de Kerr (1988)
* Basado en el Phantom unisex de Ross & Drinkwater (1974 / 1988)
*/
export function computeFiveComponent(p: IsakProfile): FiveComponentCalcResult {
  if (!p.bodyMass || !p.stature || p.bodyMass <= 0 || p.stature <= 0) return {
    adiposeMassKg: 0,
    adiposeMassPercent: 0,
    muscleMassKg: 0,
    muscleMassPercent: 0,
    boneMassKg: 0,
    boneMassPercent: 0,
    residualMassKg: 0,
    residualMassPercent: 0,
    skinMassKg: 0,
    skinMassPercent: 0,
    rawAdiposeKg: 0,
    rawMuscleKg: 0,
    rawBoneKg: 0,
    rawResidualKg: 0,
    rawSkinKg: 0,
    rawTotalKg: 0,
    muscleToBoneRatio: 0,
    adiposeToMuscleRatio: 0,
    muscleToAdiposeRatio: 0,
    bodySurfaceArea: 0,
    differenceKg: 0
  };
  const heightRatio = 170.18 / p.stature;
  const sAdip = (p.triceps || 0) + (p.subscapular || 0) + (p.supraspinale || 0) + (p.abdominal || 0) + (p.frontThigh || 0) + (p.medialCalf || 0);
  const zAdipose = (sAdip * heightRatio - 116.41) / 34.79;
  const rawAdiposeKg = Math.max(.5, (zAdipose * 5.85 + 25.6) / Math.pow(heightRatio, 3));
  const kerrMissing: string[] = [];
  if (!p.triceps) kerrMissing.push("Tríceps");
  if (!p.subscapular) kerrMissing.push("Subescapular");
  if (!p.supraspinale) kerrMissing.push("Supraespinal");
  if (!p.abdominal) kerrMissing.push("Abdominal");
  if (!p.frontThigh) kerrMissing.push("Muslo frontal");
  if (!p.medialCalf) kerrMissing.push("Pantorrilla medial");
  if (!p.headGirth) kerrMissing.push("Perímetro Cabeza");
  if (!p.armRelaxedGirth) kerrMissing.push("Perímetro Brazo relajado");
  if (!p.forearmGirth) kerrMissing.push("Perímetro Antebrazo");
  if (!p.thighGlutealGirth && !p.thighMidGirth) kerrMissing.push("Perímetro Muslo (1 cm glúteo)");
  if (!p.calfGirth) kerrMissing.push("Perímetro Pantorrilla");
  if (!p.chestGirth) kerrMissing.push("Perímetro Tórax");
  if (!p.waistGirth) kerrMissing.push("Perímetro Cintura");
  if (!p.biacromial) kerrMissing.push("Diámetro Biacromial");
  if (!p.biiliocristal) kerrMissing.push("Diámetro Biiliocristal");
  if (!p.humeral) kerrMissing.push("Diámetro Humeral");
  if (!p.femoral) kerrMissing.push("Diámetro Femoral");
  if (!p.transverseChest) kerrMissing.push("Diámetro Tórax transverso");
  if (!p.apChest) kerrMissing.push("Diámetro Tórax A-P");
  if (!p.sittingHeight) kerrMissing.push("Estatura Sentado (estimada al 52% si falta)");
  const pi = Math.PI;
  const pArc = (p.armRelaxedGirth || 0) - pi * (p.triceps || 0) / 10;
  const pFa = p.forearmGirth || 0;
  const pThc = (p.thighGlutealGirth && p.thighGlutealGirth > 0 ? p.thighGlutealGirth : p.thighMidGirth || 0) - pi * (p.frontThigh || 0) / 10;
  const pMcc = (p.calfGirth || 0) - pi * (p.medialCalf || 0) / 10;
  const pChc = (p.chestGirth || 0) - pi * (p.subscapular || 0) / 10;
  const sMus = pArc + pFa + pThc + pMcc + pChc;
  const zMuscle = (sMus * heightRatio - 207.21) / 13.74;
  const rawMuscleKg = Math.max(1, (zMuscle * 5.4 + 24.5) / Math.pow(heightRatio, 3));
  const zBoneHead = (p.headGirth - 56) / 1.44;
  const rawHeadBoneKg = Math.max(.1, zBoneHead * .18 + 1.2);
  const sBoneBody = p.biacromial + p.biiliocristal + 2 * p.humeral + 2 * p.femoral;
  const zBoneBody = (sBoneBody * heightRatio - 98.88) / 5.33;
  const rawBodyBoneKg = Math.max(.3, (zBoneBody * 1.34 + 6.7) / Math.pow(heightRatio, 3));
  const rawBoneKg = Math.max(.5, rawHeadBoneKg + rawBodyBoneKg);
  const zBone = zBoneBody;
  const sittingRatio = 89.92 / (p.sittingHeight && p.sittingHeight > 0 ? p.sittingHeight : Number((p.stature * .52).toFixed(1)));
  const dApch = p.apChest || 0;
  const dTrch = p.transverseChest || 0;
  const pWc = (p.waistGirth || 0) - pi * (p.abdominal || 0) / 10;
  const sRes = dApch + dTrch + pWc;
  const zResidual = (sRes * sittingRatio - 109.35) / 7.08;
  const rawResidualKg = Math.max(.5, (zResidual * 1.24 + 6.1) / Math.pow(sittingRatio, 3));
  const effectiveAge = getEffectiveChronologicalAge(p);
  const age = effectiveAge > 0 ? effectiveAge : 25;
  let csa = 70.691;
  if (age >= 12) csa = p.sex === "M" ? 68.308 : 73.704;else csa = 70.691;
  const sa = csa * Math.pow(p.bodyMass, .425) * Math.pow(p.stature, .725) / 1e4;
  const tsk = p.sex === "M" ? 2.07 : 1.96;
  const rawSkinKg = Math.max(.1, sa * tsk * 1.05);
  const rawTotalKg = rawAdiposeKg + rawMuscleKg + rawBoneKg + rawResidualKg + rawSkinKg;
  const factor = p.bodyMass / rawTotalKg;
  const adiposeMassKg = rawAdiposeKg * factor;
  const muscleMassKg = rawMuscleKg * factor;
  const boneMassKg = rawBoneKg * factor;
  const residualMassKg = rawResidualKg * factor;
  const skinMassKg = rawSkinKg * factor;
  const muscleToBoneRatio = boneMassKg > 0 ? muscleMassKg / boneMassKg : 0;
  const adiposeToMuscleRatio = muscleMassKg > 0 ? adiposeMassKg / muscleMassKg : 0;
  const muscleToAdiposeRatio = adiposeMassKg > 0 ? muscleMassKg / adiposeMassKg : 0;
  const muscleCeiling = p.sex === "F" ? 4.7 : 5.2;
  const maxPotentialMuscleKg = boneMassKg > 0 ? Number((boneMassKg * muscleCeiling).toFixed(2)) : 0;
  return {
    adiposeMassKg: Number(adiposeMassKg.toFixed(2)),
    adiposeMassPercent: Number((adiposeMassKg / p.bodyMass * 100).toFixed(1)),
    muscleMassKg: Number(muscleMassKg.toFixed(2)),
    muscleMassPercent: Number((muscleMassKg / p.bodyMass * 100).toFixed(1)),
    boneMassKg: Number(boneMassKg.toFixed(2)),
    boneMassPercent: Number((boneMassKg / p.bodyMass * 100).toFixed(1)),
    residualMassKg: Number(residualMassKg.toFixed(2)),
    residualMassPercent: Number((residualMassKg / p.bodyMass * 100).toFixed(1)),
    skinMassKg: Number(skinMassKg.toFixed(2)),
    skinMassPercent: Number((skinMassKg / p.bodyMass * 100).toFixed(1)),
    rawAdiposeKg: Number(rawAdiposeKg.toFixed(2)),
    rawMuscleKg: Number(rawMuscleKg.toFixed(2)),
    rawBoneKg: Number(rawBoneKg.toFixed(2)),
    rawResidualKg: Number(rawResidualKg.toFixed(2)),
    rawSkinKg: Number(rawSkinKg.toFixed(2)),
    rawTotalKg: Number(rawTotalKg.toFixed(2)),
    muscleToBoneRatio: Number(muscleToBoneRatio.toFixed(2)),
    adiposeToMuscleRatio: Number(adiposeToMuscleRatio.toFixed(2)),
    muscleToAdiposeRatio: Number(muscleToAdiposeRatio.toFixed(2)),
    bodySurfaceArea: Number(sa.toFixed(3)),
    differenceKg: Number((rawTotalKg - p.bodyMass).toFixed(2)),
    skinThickness: tsk,
    csaConstant: csa,
    zAdipose: Number(zAdipose.toFixed(2)),
    zMuscle: Number(zMuscle.toFixed(2)),
    zBone: Number(zBone.toFixed(2)),
    zResidual: Number(zResidual.toFixed(2)),
    zBoneHead: Number(zBoneHead.toFixed(2)),
    zBoneBody: Number(zBoneBody.toFixed(2)),
    rawHeadBoneKg: Number(rawHeadBoneKg.toFixed(2)),
    rawBodyBoneKg: Number(rawBodyBoneKg.toFixed(2)),
    headBoneMassKg: Number((rawHeadBoneKg * factor).toFixed(2)),
    bodyBoneMassKg: Number((rawBodyBoneKg * factor).toFixed(2)),
    sAdip: Number(sAdip.toFixed(1)),
    sMus: Number(sMus.toFixed(1)),
    sBoneBody: Number(sBoneBody.toFixed(1)),
    sRes: Number(sRes.toFixed(1)),
    muscleCeiling,
    maxPotentialMuscleKg,
    isComplete: kerrMissing.length === 0,
    missingFields: kerrMissing
  };
}
/**
* Cálculo del Somatotipo Heath-Carter
* - Endomorfia (Adiposidad)
* - Mesomorfia (Desarrollo músculo-esquelético)
* - Ectomorfia (Linealidad relativa / HWR)
*/
export function computeSomatotype(p: IsakProfile): SomatotypeCalcResult {
  const missing: string[] = [];
  if (!p.bodyMass || p.bodyMass <= 0) missing.push("Masa Corporal");
  if (!p.stature || p.stature <= 0) missing.push("Estatura");
  if (!p.triceps || p.triceps <= 0) missing.push("Pliegue Tríceps");
  if (!p.subscapular || p.subscapular <= 0) missing.push("Pliegue Subescapular");
  if (!p.supraspinale || p.supraspinale <= 0) missing.push("Pliegue Supraespinal");
  if (!p.medialCalf || p.medialCalf <= 0) missing.push("Pliegue Pantorrilla Medial");
  if (!p.armFlexedGirth || p.armFlexedGirth <= 0) missing.push("Perímetro Brazo Contraído");
  if (!p.calfGirth || p.calfGirth <= 0) missing.push("Perímetro Pantorrilla Máxima");
  if (!p.humeral || p.humeral <= 0) missing.push("Diámetro Humeral");
  if (!p.femoral || p.femoral <= 0) missing.push("Diámetro Femoral");
  if (missing.length > 0) return {
    endomorphy: 0,
    mesomorphy: 0,
    ectomorphy: 0,
    x: 0,
    y: 0,
    classification: "Esperando datos",
    hwr: 0,
    isComplete: false,
    missingFields: missing
  };
  const triceps = p.triceps || 0;
  const subscapular = p.subscapular || 0;
  const supraspinale = p.supraspinale || 0;
  const sum3 = triceps + subscapular + supraspinale;
  const spc = sum3 * (170.18 / p.stature);
  let endo = -.7182 + .1451 * spc - 68e-5 * Math.pow(spc, 2) + 14e-7 * Math.pow(spc, 3);
  endo = Math.max(.1, endo);
  const dh = p.humeral || 0;
  const df = p.femoral || 0;
  const armFlexed = p.armFlexedGirth || 0;
  const calfGirth = p.calfGirth || 0;
  const medialCalf = p.medialCalf || 0;
  const bc = Math.max(0, armFlexed - triceps / 10);
  const pnc = Math.max(0, calfGirth - medialCalf / 10);
  const stature = p.stature || 0;
  let meso = .858 * dh + .601 * df + .188 * bc + .161 * pnc - stature * .131 + 4.5;
  meso = Math.max(.1, meso);
  const hwr = stature / Math.cbrt(p.bodyMass);
  let ecto = .1;
  let ipCondition = "< 38.28";
  if (hwr >= 40.75) {
    ecto = hwr * .732 - 28.58;
    ipCondition = ">= 40.75";
  } else if (hwr >= 38.28) {
    ecto = hwr * .463 - 17.63;
    ipCondition = "38.28 - 40.75";
  } else {
    ecto = .1;
    ipCondition = "< 38.28";
  }
  ecto = Math.max(.1, ecto);
  const x = ecto - endo;
  const y = 2 * meso - (endo + ecto);
  const endomorphy = Number(endo.toFixed(1));
  const mesomorphy = Number(meso.toFixed(1));
  const ectomorphy = Number(ecto.toFixed(1));
  const endoT = Math.round(endomorphy * 10);
  const mesoT = Math.round(mesomorphy * 10);
  const ectoT = Math.round(ectomorphy * 10);
  const maxT = Math.max(endoT, mesoT, ectoT);
  const minT = Math.min(endoT, mesoT, ectoT);
  let classification = "Central";
  if (maxT - minT <= 5) classification = "Central";else if (Math.abs(endoT - mesoT) <= 5 && ectoT < endoT && ectoT < mesoT) classification = "Endomorfo – Mesomorfo";else if (Math.abs(ectoT - mesoT) <= 5 && endoT < ectoT && endoT < mesoT) classification = "Mesomorfo – Ectomorfo";else if (Math.abs(endoT - ectoT) <= 5 && mesoT < endoT && mesoT < ectoT) classification = "Endomorfo – Ectomorfo";else if (mesoT > endoT && mesoT > ectoT) {
    if (Math.abs(endoT - ectoT) <= 5) classification = "Mesomorfo balanceado";else if (endoT > ectoT) classification = "Endo-Mesomorfo";else classification = "Ecto-Mesomorfo";
  } else if (endoT > mesoT && endoT > ectoT) {
    if (Math.abs(mesoT - ectoT) <= 5) classification = "Endomorfo balanceado";else if (mesoT > ectoT) classification = "Meso-Endomorfo";else classification = "Ecto-Endomorfo";
  } else if (ectoT > endoT && ectoT > mesoT) {
    if (Math.abs(mesoT - endoT) <= 5) classification = "Ectomorfo balanceado";else if (mesoT > endoT) classification = "Meso-Ectomorfo";else classification = "Endo-Ectomorfo";
  }
  return {
    endomorphy,
    mesomorphy,
    ectomorphy,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    classification,
    hwr: Number(hwr.toFixed(2)),
    spc: Number(spc.toFixed(2)),
    sum3Skinfolds: Number(sum3.toFixed(1)),
    bc: Number(bc.toFixed(2)),
    pnc: Number(pnc.toFixed(2)),
    dh: Number(dh.toFixed(2)),
    df: Number(df.toFixed(2)),
    ipCondition,
    isComplete: true,
    missingFields: []
  };
}
export function getSomatotypeLevelKey(value: number): 'bajo' | 'moderado' | 'alto' | 'muy_alto' {
  const halfUnits = Math.round(Math.max(0, value || 0) * 2) / 2;
  if (halfUnits <= 2.5) return "bajo";
  if (halfUnits <= 5) return "moderado";
  if (halfUnits <= 7) return "alto";
  return "muy_alto";
}
/**
* Clasificación por componente según tabla de referencia (Endomorfia, Mesomorfia, Ectomorfia)
*/
export function classifySomatotypeComponents(endomorphy: number, mesomorphy: number, ectomorphy: number) {
  const endoKey = getSomatotypeLevelKey(endomorphy);
  const mesoKey = getSomatotypeLevelKey(mesomorphy);
  const ectoKey = getSomatotypeLevelKey(ectomorphy);
  return {
    endomorphy: {
      bajo: {
        level: "Bajo",
        range: "0,5 a 2,5",
        description: "Poca grasa subcutánea. Contornos musculares y óseos visibles."
      },
      moderado: {
        level: "Moderado",
        range: "3,0 a 5,0",
        description: "Moderada adiposidad relativa. Apariencia más blanda."
      },
      alto: {
        level: "Alto",
        range: "5,5 a 7,0",
        description: "Alta adiposidad relativa. Grasa subcutánea abundante. Acumulación de grasa en el abdomen."
      },
      muy_alto: {
        level: "Muy alto",
        range: "≥ 7,5",
        description: "Adiposidad relativa muy alta. Clara acumulación de grasa subcutánea, especialmente en abdomen."
      }
    }[endoKey],
    mesomorphy: {
      bajo: {
        level: "Bajo",
        range: "0,5 a 2,5",
        description: "Bajo desarrollo muscular. Diámetros óseos y musculares pequeños."
      },
      moderado: {
        level: "Moderado",
        range: "3,0 a 5,0",
        description: "Desarrollo músculo esquelético relativo moderado. Mayor volumen de músculos y huesos."
      },
      alto: {
        level: "Alto",
        range: "5,5 a 7,0",
        description: "Alto desarrollo músculo esquelético relativo. Diámetros óseos y musculares grandes."
      },
      muy_alto: {
        level: "Muy alto",
        range: "≥ 7,5",
        description: "Muy alto desarrollo músculo esquelético relativo. Músculos y esqueleto muy grandes."
      }
    }[mesoKey],
    ectomorphy: {
      bajo: {
        level: "Bajo",
        range: "0,5 a 2,5",
        description: "Linealidad relativa de gran volumen por unidad de altura. Extremidades relativamente voluminosas."
      },
      moderado: {
        level: "Moderado",
        range: "3,0 a 5,0",
        description: "Linealidad relativa moderada. Menos volumen por unidad de altura."
      },
      alto: {
        level: "Alto",
        range: "5,5 a 7,0",
        description: "Linealidad relativa alta. Poco volumen por unidad de altura."
      },
      muy_alto: {
        level: "Muy alto",
        range: "≥ 7,5",
        description: "Linealidad relativa muy alta. Volumen muy pequeño por unidad de altura. Individuos muy delgados."
      }
    }[ectoKey]
  };
}
/**
 * Genera la descripción narrativa del individuo/atleta conforme a Somatotipo.pdf y Ajuste N1/N2
 */
export function buildAthleteSomatotypeDescription(params: {
  sex?: 'M' | 'F';
  ageYears?: number;
  bodyMass?: number;
  statureCm?: number;
  endomorphy: number;
  mesomorphy: number;
  ectomorphy: number;
}): string {
  const sexLabel = params.sex === "F" ? "Mujer" : "Hombre";
  const ageVal = Number(params.ageYears || 0);
  const agePart = ageVal > 0 ? ` de ${ageVal} años de edad` : "";
  const massVal = Number(params.bodyMass || 0);
  const statureM = ((params.statureCm || 0) / 100).toFixed(2);
  const endoKey = getSomatotypeLevelKey(params.endomorphy);
  const mesoKey = getSomatotypeLevelKey(params.mesomorphy);
  const ectoKey = getSomatotypeLevelKey(params.ectomorphy);
  const endoPhrase: Record<'bajo' | 'moderado' | 'alto' | 'muy_alto', string> = {
    bajo: "poca grasa subcutánea",
    moderado: "moderada adiposidad relativa",
    alto: "alta adiposidad relativa",
    muy_alto: "extremadamente alta adiposidad relativa"
  };
  const mesoPhrase: Record<'bajo' | 'moderado' | 'alto' | 'muy_alto', string> = {
    bajo: "bajo desarrollo musculo-esquelético",
    moderado: "moderado desarrollo musculo-esquelético",
    alto: "alto desarrollo musculo-esquelético",
    muy_alto: "desarrollo musculo-esquelético extremadamente alto"
  };
  const ectoPhrase: Record<'bajo' | 'moderado' | 'alto' | 'muy_alto', string> = {
    bajo: "baja linealidad relativa",
    moderado: "moderada linealidad relativa",
    alto: "alta linealidad relativa",
    muy_alto: "extremadamente alta linealidad relativa"
  };
  return `${sexLabel}${agePart} con un peso de ${massVal} kg y una estatura de ${statureM} m. Presenta ${endoPhrase[endoKey]}, con un ${mesoPhrase[mesoKey]} y ${ectoPhrase[ectoKey]}.`;
}
/**
 * Formatea el nombre del deporte objetivo agregando "(Mexicano)" para perfiles de Deporte/México
 */
export function formatTargetSportDisplayName(
  sport: Pick<ExtendedSportProfile, 'name' | 'origin'>,
  options?: { sentenceCase?: boolean }
): string {
  const cleaned = (sport?.name || "").replace(/\s*\([MF]\)$/i, "").trim();
  if (!cleaned) return "";
  let baseName = cleaned;
  if (options?.sentenceCase) {
    const lower = cleaned.toLowerCase();
    baseName = lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  if (sport?.origin === "mexico" && !/\(mexicano\)$/i.test(baseName)) {
    return `${baseName} (Mexicano)`;
  }
  return baseName;
}
/**
* Perfiles Deportivos de Referencia ISAK
* Para cotejar la morfología del atleta contra las exigencias del deporte
*/
export const SPORT_PROFILES: ExtendedSportProfile[] = [{
  id: "soccer",
  name: "Fútbol Profesional",
  sport: "Fútbol (Campo)",
  targetEndo: 2.3,
  targetMeso: 4.8,
  targetEcto: 2.7,
  targetFatMin: 8.5,
  targetFatMax: 11.5,
  targetImoMin: 4.3,
  targetImoMax: 5.2,
  description: "Mesomorfia dominante, bajo porcentaje graso para aceleración y agilidad, alto IMO para potencia en sprint y resistencia intermitente.",
  morphologicalKeys: ["Bajo pliegue abdominal (<10 mm)", "IMO > 4.4 para potencia de piernas", "Mesomorfia balanceada (~4.8)"]
}, {
  id: "basketball",
  name: "Baloncesto",
  sport: "Baloncesto",
  targetEndo: 2.1,
  targetMeso: 4.2,
  targetEcto: 3.8,
  targetFatMin: 9,
  targetFatMax: 12.5,
  targetImoMin: 4.1,
  targetImoMax: 4.9,
  description: "Elevada estatura y envergadura (envergadura > estatura + 5 cm), linealidad ecto-mesomórfica para alcance aéreo y desplazamientos rápidos.",
  morphologicalKeys: ["Envergadura amplia superior a la talla", "Ectomorfia moderada-alta (>3.5)", "Excelente altura de banco y salto"]
}, {
  id: "swimming",
  name: "Natación Competitiva",
  sport: "Natación",
  targetEndo: 2.4,
  targetMeso: 4.9,
  targetEcto: 3.1,
  targetFatMin: 8,
  targetFatMax: 12,
  targetImoMin: 4.2,
  targetImoMax: 5,
  description: "Ancho biacromial muy amplio, tronco largo (estatura sentado alta) y pies largos para máxima propulsión hidrodinámica.",
  morphologicalKeys: ["Diámetro biacromial prominente (>41 cm)", "Gran longitud de pie (>27 cm)", "Mesomorfia torácica y escapular"]
}, {
  id: "sprint",
  name: "Atletismo Velocidad (100m-200m)",
  sport: "Velocidad",
  targetEndo: 1.8,
  targetMeso: 5.4,
  targetEcto: 2.3,
  targetFatMin: 6.5,
  targetFatMax: 9.5,
  targetImoMin: 4.8,
  targetImoMax: 5.8,
  description: "Mesomorfia extrema y mínima masa adiposa. Máxima relación potencia/peso para fase de aceleración y velocidad punta.",
  morphologicalKeys: ["Adiposidad mínima (<8% grasa)", "Índice M/O muy elevado (>4.8)", "Gran circunferencia de muslo y pantorrilla"]
}, {
  id: "marathon",
  name: "Atletismo Fondo / Maratón",
  sport: "Resistencia / Maratón",
  targetEndo: 1.5,
  targetMeso: 3.2,
  targetEcto: 4.6,
  targetFatMin: 6,
  targetFatMax: 8.5,
  targetImoMin: 3.8,
  targetImoMax: 4.4,
  description: "Ectomorfia marcada, bajo peso corporal total y masa ósea delgada para economizar energía y disipar calor en esfuerzos prolongados.",
  morphologicalKeys: ["HWR alto (>44) y cuerpo estilizado", "Mínimo peso corporal (<62 kg)", "Suma de pliegues sumamente baja"]
}, {
  id: "weightlifting",
  name: "Halterofilia / Levantamiento",
  sport: "Halterofilia",
  targetEndo: 3.2,
  targetMeso: 7.2,
  targetEcto: 1,
  targetFatMin: 10,
  targetFatMax: 16,
  targetImoMin: 5,
  targetImoMax: 6.2,
  description: "Mesomorfia colosal, huesos gruesos (diámetros femoral y humeral grandes) y palancas óseas cortas para máxima aplicación de fuerza.",
  morphologicalKeys: ["Diámetros óseos muy anchos", "Mesomorfia > 6.5", "Brazos y fémures proporcionalmente compactos"]
}, {
  id: "gymnastics",
  name: "Gimnasia Artística",
  sport: "Gimnasia",
  targetEndo: 1.6,
  targetMeso: 5.6,
  targetEcto: 2.2,
  targetFatMin: 6,
  targetFatMax: 9,
  targetImoMin: 4.6,
  targetImoMax: 5.6,
  description: "Baja estatura, centro de gravedad óptimo, torso y hombros hiperdesarrollados para rotaciones acrobáticas de alta precisión.",
  morphologicalKeys: ["Estatura compacta (~160-168 cm)", "Relación fuerza-peso máxima", "Masa adiposa ultra-baja"]
}, {
  id: "cycling",
  name: "Ciclismo de Ruta",
  sport: "Ciclismo",
  targetEndo: 2,
  targetMeso: 4.2,
  targetEcto: 3.6,
  targetFatMin: 7.5,
  targetFatMax: 10.5,
  targetImoMin: 4.2,
  targetImoMax: 4.8,
  description: "Tren superior estilizado para menor resistencia aerodinámica, masa muscular concentrada en cuádriceps y pantorrillas.",
  morphologicalKeys: ["Tren superior liviano", "Muslos potentes y baja grasa", "Excelente relación vatios/kg"]
}, {
  id: "m_atletismo_maraton",
  name: "ATLETISMO Maratón (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.7,
  targetMeso: 4.2,
  targetEcto: 3.6,
  targetFatMin: 6,
  targetFatMax: 8.5,
  targetImoMin: 3.8,
  targetImoMax: 4.4,
  description: "Referencia masculina — Atletismo Maratón (Endo 1.7 / Meso 4.2 / Ecto 3.6).",
  morphologicalKeys: ["Endo: 1.7", "Meso: 4.2", "Ecto: 3.6"]
}, {
  id: "m_atletismo_fondo_10000",
  name: "ATLETISMO Fondo 10.000 m. (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.8,
  targetMeso: 4.3,
  targetEcto: 3.4,
  targetFatMin: 6,
  targetFatMax: 9,
  targetImoMin: 3.8,
  targetImoMax: 4.5,
  description: "Referencia masculina — Atletismo Fondo 10.000 m. (Endo 1.8 / Meso 4.3 / Ecto 3.4).",
  morphologicalKeys: ["Endo: 1.8", "Meso: 4.3", "Ecto: 3.4"]
}, {
  id: "m_atletismo_fondo_5000",
  name: "ATLETISMO Fondo 5.000 m. (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.5,
  targetMeso: 4.1,
  targetEcto: 3.7,
  targetFatMin: 6,
  targetFatMax: 8.5,
  targetImoMin: 3.8,
  targetImoMax: 4.4,
  description: "Referencia masculina — Atletismo Fondo 5.000 m. (Endo 1.5 / Meso 4.1 / Ecto 3.7).",
  morphologicalKeys: ["Endo: 1.5", "Meso: 4.1", "Ecto: 3.7"]
}, {
  id: "m_atletismo_fondo_3000_obst",
  name: "ATLETISMO Fondo 3.000 m. Obstáculos (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.6,
  targetMeso: 4.5,
  targetEcto: 3.4,
  targetFatMin: 6.5,
  targetFatMax: 9,
  targetImoMin: 3.9,
  targetImoMax: 4.6,
  description: "Referencia masculina — Atletismo Fondo 3.000 m. Obstáculos (Endo 1.6 / Meso 4.5 / Ecto 3.4).",
  morphologicalKeys: ["Endo: 1.6", "Meso: 4.5", "Ecto: 3.4"]
}, {
  id: "m_atletismo_medio_fondo_800",
  name: "ATLETISMO Medio Fondo 800 m. (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.8,
  targetMeso: 4.1,
  targetEcto: 3.6,
  targetFatMin: 6.5,
  targetFatMax: 9.5,
  targetImoMin: 4,
  targetImoMax: 4.6,
  description: "Referencia masculina — Atletismo Medio Fondo 800 m. (Endo 1.8 / Meso 4.1 / Ecto 3.6).",
  morphologicalKeys: ["Endo: 1.8", "Meso: 4.1", "Ecto: 3.6"]
}, {
  id: "m_atletismo_medio_fondo_1500",
  name: "ATLETISMO Medio Fondo 1.500 m. (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.6,
  targetMeso: 3.7,
  targetEcto: 3.7,
  targetFatMin: 6,
  targetFatMax: 9,
  targetImoMin: 3.9,
  targetImoMax: 4.5,
  description: "Referencia masculina — Atletismo Medio Fondo 1.500 m. (Endo 1.6 / Meso 3.7 / Ecto 3.7).",
  morphologicalKeys: ["Endo: 1.6", "Meso: 3.7", "Ecto: 3.7"]
}, {
  id: "m_atletismo_velocidad_corta",
  name: "ATLETISMO Velocidad: 60 / 100 / 110 v (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.8,
  targetMeso: 5.2,
  targetEcto: 2.7,
  targetFatMin: 6.5,
  targetFatMax: 9.5,
  targetImoMin: 4.6,
  targetImoMax: 5.4,
  description: "Referencia masculina — Atletismo Velocidad 60 / 100 / 110 v (Endo 1.8 / Meso 5.2 / Ecto 2.7).",
  morphologicalKeys: ["Endo: 1.8", "Meso: 5.2", "Ecto: 2.7"]
}, {
  id: "m_atletismo_velocidad_prolongada",
  name: "ATLETISMO Velocidad: 200 / 400 m. / 400 v (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.7,
  targetMeso: 4.5,
  targetEcto: 3.2,
  targetFatMin: 6.5,
  targetFatMax: 9.5,
  targetImoMin: 4.4,
  targetImoMax: 5.1,
  description: "Referencia masculina — Atletismo Velocidad 200 / 400 m. / 400 v (Endo 1.7 / Meso 4.5 / Ecto 3.2).",
  morphologicalKeys: ["Endo: 1.7", "Meso: 4.5", "Ecto: 3.2"]
}, {
  id: "m_atletismo_salto_altura",
  name: "ATLETISMO Salto Altura (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.6,
  targetMeso: 3.7,
  targetEcto: 4.2,
  targetFatMin: 6.5,
  targetFatMax: 9.5,
  targetImoMin: 3.9,
  targetImoMax: 4.5,
  description: "Referencia masculina — Atletismo Salto Altura (Endo 1.6 / Meso 3.7 / Ecto 4.2).",
  morphologicalKeys: ["Endo: 1.6", "Meso: 3.7", "Ecto: 4.2"]
}, {
  id: "m_atletismo_salto_longitud_triple",
  name: "ATLETISMO Salto Longitud y Triple Salto (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.7,
  targetMeso: 4.3,
  targetEcto: 3.5,
  targetFatMin: 6.5,
  targetFatMax: 9.5,
  targetImoMin: 4.3,
  targetImoMax: 5,
  description: "Referencia masculina — Atletismo Salto Longitud y Triple Salto (Endo 1.7 / Meso 4.3 / Ecto 3.5).",
  morphologicalKeys: ["Endo: 1.7", "Meso: 4.3", "Ecto: 3.5"]
}, {
  id: "m_atletismo_salto_pertiga",
  name: "ATLETISMO Salto de Pértiga (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 1.7,
  targetMeso: 4.8,
  targetEcto: 3,
  targetFatMin: 6.5,
  targetFatMax: 9.5,
  targetImoMin: 4.4,
  targetImoMax: 5.1,
  description: "Referencia masculina — Atletismo Salto de Pértiga (Endo 1.7 / Meso 4.8 / Ecto 3.0).",
  morphologicalKeys: ["Endo: 1.7", "Meso: 4.8", "Ecto: 3.0"]
}, {
  id: "m_atletismo_lanzamiento_martillo",
  name: "ATLETISMO Lanzamiento Martillo (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 4.4,
  targetMeso: 7.2,
  targetEcto: .5,
  targetFatMin: 12,
  targetFatMax: 18,
  targetImoMin: 4.8,
  targetImoMax: 5.8,
  description: "Referencia masculina — Atletismo Lanzamiento Martillo (Endo 4.4 / Meso 7.2 / Ecto 0.5).",
  morphologicalKeys: ["Endo: 4.4", "Meso: 7.2", "Ecto: 0.5"]
}, {
  id: "m_atletismo_pruebas_combinadas",
  name: "ATLETISMO Pruebas Combinadas (M)",
  sport: "Atletismo",
  sex: "M",
  targetEndo: 2.1,
  targetMeso: 5.3,
  targetEcto: 2.4,
  targetFatMin: 7,
  targetFatMax: 10.5,
  targetImoMin: 4.5,
  targetImoMax: 5.2,
  description: "Referencia masculina — Atletismo Pruebas Combinadas (Endo 2.1 / Meso 5.3 / Ecto 2.4).",
  morphologicalKeys: ["Endo: 2.1", "Meso: 5.3", "Ecto: 2.4"]
}, {
  id: "m_baloncesto_base",
  name: "BALONCESTO Base (M)",
  sport: "Baloncesto",
  sex: "M",
  targetEndo: 2.4,
  targetMeso: 5,
  targetEcto: 3,
  targetFatMin: 8.5,
  targetFatMax: 12,
  targetImoMin: 4.2,
  targetImoMax: 5,
  description: "Referencia masculina — Baloncesto Base (Endo 2.4 / Meso 5.0 / Ecto 3.0).",
  morphologicalKeys: ["Endo: 2.4", "Meso: 5.0", "Ecto: 3.0"]
}, {
  id: "m_baloncesto_escolta",
  name: "BALONCESTO Escolta (M)",
  sport: "Baloncesto",
  sex: "M",
  targetEndo: 2.1,
  targetMeso: 4.4,
  targetEcto: 3.5,
  targetFatMin: 8.5,
  targetFatMax: 12,
  targetImoMin: 4.1,
  targetImoMax: 4.9,
  description: "Referencia masculina — Baloncesto Escolta (Endo 2.1 / Meso 4.4 / Ecto 3.5).",
  morphologicalKeys: ["Endo: 2.1", "Meso: 4.4", "Ecto: 3.5"]
}, {
  id: "m_baloncesto_alero",
  name: "BALONCESTO Alero (M)",
  sport: "Baloncesto",
  sex: "M",
  targetEndo: 2.2,
  targetMeso: 4.7,
  targetEcto: 3.3,
  targetFatMin: 8.5,
  targetFatMax: 12,
  targetImoMin: 4.2,
  targetImoMax: 4.9,
  description: "Referencia masculina — Baloncesto Alero (Endo 2.2 / Meso 4.7 / Ecto 3.3).",
  morphologicalKeys: ["Endo: 2.2", "Meso: 4.7", "Ecto: 3.3"]
}, {
  id: "m_baloncesto_alapivot_pivot",
  name: "BALONCESTO Ala-pivot / Pivot (M)",
  sport: "Baloncesto",
  sex: "M",
  targetEndo: 2.8,
  targetMeso: 3.9,
  targetEcto: 3.7,
  targetFatMin: 9.5,
  targetFatMax: 13,
  targetImoMin: 4.1,
  targetImoMax: 4.8,
  description: "Referencia masculina — Baloncesto Ala-pivot / Pivot (Endo 2.8 / Meso 3.9 / Ecto 3.7).",
  morphologicalKeys: ["Endo: 2.8", "Meso: 3.9", "Ecto: 3.7"]
}, {
  id: "m_ciclismo",
  name: "CICLISMO (M)",
  sport: "Ciclismo",
  sex: "M",
  targetEndo: 1.9,
  targetMeso: 4.7,
  targetEcto: 2.9,
  targetFatMin: 7.5,
  targetFatMax: 10.5,
  targetImoMin: 4.2,
  targetImoMax: 4.9,
  description: "Referencia masculina — Ciclismo (Endo 1.9 / Meso 4.7 / Ecto 2.9).",
  morphologicalKeys: ["Endo: 1.9", "Meso: 4.7", "Ecto: 2.9"]
}, {
  id: "m_futbol_portero",
  name: "FÚTBOL Portero (M)",
  sport: "Fútbol",
  sex: "M",
  targetEndo: 2.5,
  targetMeso: 5.2,
  targetEcto: 2.4,
  targetFatMin: 9,
  targetFatMax: 12.5,
  targetImoMin: 4.4,
  targetImoMax: 5.1,
  description: "Referencia masculina — Fútbol Portero (Endo 2.5 / Meso 5.2 / Ecto 2.4).",
  morphologicalKeys: ["Endo: 2.5", "Meso: 5.2", "Ecto: 2.4"]
}, {
  id: "m_futbol_defensa",
  name: "FÚTBOL Defensa (M)",
  sport: "Fútbol",
  sex: "M",
  targetEndo: 2.2,
  targetMeso: 5.2,
  targetEcto: 2.5,
  targetFatMin: 8.5,
  targetFatMax: 11.5,
  targetImoMin: 4.4,
  targetImoMax: 5.1,
  description: "Referencia masculina — Fútbol Defensa (Endo 2.2 / Meso 5.2 / Ecto 2.5).",
  morphologicalKeys: ["Endo: 2.2", "Meso: 5.2", "Ecto: 2.5"]
}, {
  id: "m_futbol_medio",
  name: "FÚTBOL Medio (M)",
  sport: "Fútbol",
  sex: "M",
  targetEndo: 2.5,
  targetMeso: 5,
  targetEcto: 2.5,
  targetFatMin: 8.5,
  targetFatMax: 11.5,
  targetImoMin: 4.3,
  targetImoMax: 5.1,
  description: "Referencia masculina — Fútbol Medio (Endo 2.5 / Meso 5.0 / Ecto 2.5).",
  morphologicalKeys: ["Endo: 2.5", "Meso: 5.0", "Ecto: 2.5"]
}, {
  id: "m_futbol_delantero",
  name: "FÚTBOL Delantero (M)",
  sport: "Fútbol",
  sex: "M",
  targetEndo: 2.1,
  targetMeso: 4.9,
  targetEcto: 2.7,
  targetFatMin: 8,
  targetFatMax: 11,
  targetImoMin: 4.3,
  targetImoMax: 5.1,
  description: "Referencia masculina — Fútbol Delantero (Endo 2.1 / Meso 4.9 / Ecto 2.7).",
  morphologicalKeys: ["Endo: 2.1", "Meso: 4.9", "Ecto: 2.7"]
}, {
  id: "m_judo_60_65",
  name: "JUDO 60-65 Kg. (M)",
  sport: "Judo",
  sex: "M",
  targetEndo: 2.1,
  targetMeso: 5.9,
  targetEcto: 1.9,
  targetFatMin: 7.5,
  targetFatMax: 10.5,
  targetImoMin: 4.6,
  targetImoMax: 5.4,
  description: "Referencia masculina — Judo 60-65 Kg. (Endo 2.1 / Meso 5.9 / Ecto 1.9).",
  morphologicalKeys: ["Endo: 2.1", "Meso: 5.9", "Ecto: 1.9"]
}, {
  id: "m_judo_71_78",
  name: "JUDO 71-78 Kg. (M)",
  sport: "Judo",
  sex: "M",
  targetEndo: 2.3,
  targetMeso: 6.7,
  targetEcto: 1.6,
  targetFatMin: 8,
  targetFatMax: 11.5,
  targetImoMin: 4.8,
  targetImoMax: 5.6,
  description: "Referencia masculina — Judo 71-78 Kg. (Endo 2.3 / Meso 6.7 / Ecto 1.6).",
  morphologicalKeys: ["Endo: 2.3", "Meso: 6.7", "Ecto: 1.6"]
}, {
  id: "m_judo_86_95",
  name: "JUDO 86-95 Kg. (M)",
  sport: "Judo",
  sex: "M",
  targetEndo: 2.5,
  targetMeso: 6.3,
  targetEcto: 1.9,
  targetFatMin: 9,
  targetFatMax: 12.5,
  targetImoMin: 4.8,
  targetImoMax: 5.6,
  description: "Referencia masculina — Judo 86-95 Kg. (Endo 2.5 / Meso 6.3 / Ecto 1.9).",
  morphologicalKeys: ["Endo: 2.5", "Meso: 6.3", "Ecto: 1.9"]
}, {
  id: "m_natacion",
  name: "NATACIÓN (M)",
  sport: "Natación",
  sex: "M",
  targetEndo: 2.3,
  targetMeso: 4.9,
  targetEcto: 3,
  targetFatMin: 8,
  targetFatMax: 12,
  targetImoMin: 4.2,
  targetImoMax: 5,
  description: "Referencia masculina — Natación (Endo 2.3 / Meso 4.9 / Ecto 3.0).",
  morphologicalKeys: ["Endo: 2.3", "Meso: 4.9", "Ecto: 3.0"]
}, {
  id: "m_piraguismo",
  name: "PIRAGÜISMO (M)",
  sport: "Piragüismo",
  sex: "M",
  targetEndo: 2.2,
  targetMeso: 6.1,
  targetEcto: 2,
  targetFatMin: 8,
  targetFatMax: 11.5,
  targetImoMin: 4.6,
  targetImoMax: 5.4,
  description: "Referencia masculina — Piragüismo (Endo 2.2 / Meso 6.1 / Ecto 2.0).",
  morphologicalKeys: ["Endo: 2.2", "Meso: 6.1", "Ecto: 2.0"]
}, {
  id: "m_remo",
  name: "REMO (M)",
  sport: "Remo",
  sex: "M",
  targetEndo: 1.9,
  targetMeso: 5.4,
  targetEcto: 2.5,
  targetFatMin: 7.5,
  targetFatMax: 11,
  targetImoMin: 4.4,
  targetImoMax: 5.2,
  description: "Referencia masculina — Remo (Endo 1.9 / Meso 5.4 / Ecto 2.5).",
  morphologicalKeys: ["Endo: 1.9", "Meso: 5.4", "Ecto: 2.5"]
}, {
  id: "m_tiro_olimpico",
  name: "TIRO OLÍMPICO (M)",
  sport: "Tiro Olímpico",
  sex: "M",
  targetEndo: 4.9,
  targetMeso: 5.8,
  targetEcto: 1.6,
  targetFatMin: 12,
  targetFatMax: 18,
  targetImoMin: 4.2,
  targetImoMax: 5,
  description: "Referencia masculina — Tiro Olímpico (Endo 4.9 / Meso 5.8 / Ecto 1.6).",
  morphologicalKeys: ["Endo: 4.9", "Meso: 5.8", "Ecto: 1.6"]
}, {
  id: "m_voleibol",
  name: "VOLEIBOL (M)",
  sport: "Voleibol",
  sex: "M",
  targetEndo: 2,
  targetMeso: 3.8,
  targetEcto: 3.7,
  targetFatMin: 8,
  targetFatMax: 11.5,
  targetImoMin: 4,
  targetImoMax: 4.8,
  description: "Referencia masculina — Voleibol (Endo 2.0 / Meso 3.8 / Ecto 3.7).",
  morphologicalKeys: ["Endo: 2.0", "Meso: 3.8", "Ecto: 3.7"]
}, {
  id: "m_badminton",
  name: "BÁDMINTON (M)",
  sport: "Bádminton",
  sex: "M",
  targetEndo: 2.6,
  targetMeso: 4.1,
  targetEcto: 3.4,
  targetFatMin: 8.5,
  targetFatMax: 12,
  targetImoMin: 4.1,
  targetImoMax: 4.8,
  description: "Referencia masculina — Bádminton (Centeno, Naranjo & Guerra) (Endo 2.6 / Meso 4.1 / Ecto 3.4).",
  morphologicalKeys: ["Endo: 2.6", "Meso: 4.1", "Ecto: 3.4"]
}, {
  id: "f_atletismo_maraton",
  name: "ATLETISMO Maratón (F)",
  sport: "Atletismo",
  sex: "F",
  targetEndo: 2,
  targetMeso: 3.3,
  targetEcto: 3.9,
  targetFatMin: 11,
  targetFatMax: 15,
  targetImoMin: 3.5,
  targetImoMax: 4.2,
  description: "Referencia femenina — Atletismo Maratón (Endo 2.0 / Meso 3.3 / Ecto 3.9).",
  morphologicalKeys: ["Endo: 2.0", "Meso: 3.3", "Ecto: 3.9"]
}, {
  id: "f_atletismo_fondo",
  name: "ATLETISMO Fondo (F)",
  sport: "Atletismo",
  sex: "F",
  targetEndo: 2.1,
  targetMeso: 3.2,
  targetEcto: 3.5,
  targetFatMin: 11.5,
  targetFatMax: 15.5,
  targetImoMin: 3.5,
  targetImoMax: 4.2,
  description: "Referencia femenina — Atletismo Fondo (Endo 2.1 / Meso 3.2 / Ecto 3.5).",
  morphologicalKeys: ["Endo: 2.1", "Meso: 3.2", "Ecto: 3.5"]
}, {
  id: "f_atletismo_medio_fondo",
  name: "ATLETISMO Medio Fondo (F)",
  sport: "Atletismo",
  sex: "F",
  targetEndo: 2.6,
  targetMeso: 3.1,
  targetEcto: 3.5,
  targetFatMin: 12,
  targetFatMax: 16,
  targetImoMin: 3.6,
  targetImoMax: 4.3,
  description: "Referencia femenina — Atletismo Medio Fondo (Endo 2.6 / Meso 3.1 / Ecto 3.5).",
  morphologicalKeys: ["Endo: 2.6", "Meso: 3.1", "Ecto: 3.5"]
}, {
  id: "f_atletismo_velocidad",
  name: "ATLETISMO Velocidad (F)",
  sport: "Atletismo",
  sex: "F",
  targetEndo: 2.4,
  targetMeso: 3.3,
  targetEcto: 3.3,
  targetFatMin: 11.5,
  targetFatMax: 15.5,
  targetImoMin: 3.8,
  targetImoMax: 4.5,
  description: "Referencia femenina — Atletismo Velocidad (Endo 2.4 / Meso 3.3 / Ecto 3.3).",
  morphologicalKeys: ["Endo: 2.4", "Meso: 3.3", "Ecto: 3.3"]
}, {
  id: "f_atletismo_salto_altura",
  name: "ATLETISMO Salto Altura (F)",
  sport: "Atletismo",
  sex: "F",
  targetEndo: 2.3,
  targetMeso: 2.2,
  targetEcto: 4.6,
  targetFatMin: 11.5,
  targetFatMax: 15.5,
  targetImoMin: 3.4,
  targetImoMax: 4.1,
  description: "Referencia femenina — Atletismo Salto Altura (Endo 2.3 / Meso 2.2 / Ecto 4.6).",
  morphologicalKeys: ["Endo: 2.3", "Meso: 2.2", "Ecto: 4.6"]
}, {
  id: "f_atletismo_salto_longitud_triple",
  name: "ATLETISMO Salto Longitud y Triple Salto (F)",
  sport: "Atletismo",
  sex: "F",
  targetEndo: 2.3,
  targetMeso: 3.8,
  targetEcto: 3.1,
  targetFatMin: 11.5,
  targetFatMax: 15.5,
  targetImoMin: 3.8,
  targetImoMax: 4.5,
  description: "Referencia femenina — Atletismo Salto Longitud y Triple Salto (Endo 2.3 / Meso 3.8 / Ecto 3.1).",
  morphologicalKeys: ["Endo: 2.3", "Meso: 3.8", "Ecto: 3.1"]
}, {
  id: "f_atletismo_pruebas_combinadas",
  name: "ATLETISMO Pruebas Combinadas (F)",
  sport: "Atletismo",
  sex: "F",
  targetEndo: 2.5,
  targetMeso: 3.5,
  targetEcto: 3.5,
  targetFatMin: 12,
  targetFatMax: 16,
  targetImoMin: 3.8,
  targetImoMax: 4.5,
  description: "Referencia femenina — Atletismo Pruebas Combinadas (Endo 2.5 / Meso 3.5 / Ecto 3.5).",
  morphologicalKeys: ["Endo: 2.5", "Meso: 3.5", "Ecto: 3.5"]
}, {
  id: "f_esgrima",
  name: "ESGRIMA (F)",
  sport: "Esgrima",
  sex: "F",
  targetEndo: 3,
  targetMeso: 3.4,
  targetEcto: 3.5,
  targetFatMin: 14,
  targetFatMax: 18,
  targetImoMin: 3.7,
  targetImoMax: 4.4,
  description: "Referencia femenina — Esgrima (Endo 3.0 / Meso 3.4 / Ecto 3.5).",
  morphologicalKeys: ["Endo: 3.0", "Meso: 3.4", "Ecto: 3.5"]
}, {
  id: "f_gimnasia_artistica",
  name: "GIMNASIA ARTÍSTICA (F)",
  sport: "Gimnasia Artística",
  sex: "F",
  targetEndo: 1.9,
  targetMeso: 4.6,
  targetEcto: 2.9,
  targetFatMin: 10,
  targetFatMax: 14,
  targetImoMin: 4,
  targetImoMax: 4.7,
  description: "Referencia femenina — Gimnasia Artística (Endo 1.9 / Meso 4.6 / Ecto 2.9).",
  morphologicalKeys: ["Endo: 1.9", "Meso: 4.6", "Ecto: 2.9"]
}, {
  id: "f_gimnasia_ritmica",
  name: "GIMNASIA RÍTMICA (F)",
  sport: "Gimnasia Rítmica",
  sex: "F",
  targetEndo: 1.9,
  targetMeso: 2.4,
  targetEcto: 5,
  targetFatMin: 9.5,
  targetFatMax: 13.5,
  targetImoMin: 3.4,
  targetImoMax: 4.1,
  description: "Referencia femenina — Gimnasia Rítmica (Endo 1.9 / Meso 2.4 / Ecto 5.0).",
  morphologicalKeys: ["Endo: 1.9", "Meso: 2.4", "Ecto: 5.0"]
}, {
  id: "f_hockey",
  name: "HOCKEY (F)",
  sport: "Hockey",
  sex: "F",
  targetEndo: 3.6,
  targetMeso: 4.1,
  targetEcto: 2.2,
  targetFatMin: 14,
  targetFatMax: 19,
  targetImoMin: 3.9,
  targetImoMax: 4.6,
  description: "Referencia femenina — Hockey (Endo 3.6 / Meso 4.1 / Ecto 2.2).",
  morphologicalKeys: ["Endo: 3.6", "Meso: 4.1", "Ecto: 2.2"]
}, {
  id: "f_judo_48_52",
  name: "JUDO < 48-52 Kg. (F)",
  sport: "Judo",
  sex: "F",
  targetEndo: 3.5,
  targetMeso: 5,
  targetEcto: 1.9,
  targetFatMin: 13,
  targetFatMax: 17.5,
  targetImoMin: 4.1,
  targetImoMax: 4.7,
  description: "Referencia femenina — Judo < 48-52 Kg. (Endo 3.5 / Meso 5.0 / Ecto 1.9).",
  morphologicalKeys: ["Endo: 3.5", "Meso: 5.0", "Ecto: 1.9"]
}, {
  id: "f_judo_56_61",
  name: "JUDO < 56-61 Kg. (F)",
  sport: "Judo",
  sex: "F",
  targetEndo: 3.8,
  targetMeso: 5.2,
  targetEcto: 1.6,
  targetFatMin: 14,
  targetFatMax: 18.5,
  targetImoMin: 4.1,
  targetImoMax: 4.7,
  description: "Referencia femenina — Judo < 56-61 Kg. (Endo 3.8 / Meso 5.2 / Ecto 1.6).",
  morphologicalKeys: ["Endo: 3.8", "Meso: 5.2", "Ecto: 1.6"]
}, {
  id: "f_judo_66_72",
  name: "JUDO < 66-72 Kg. (F)",
  sport: "Judo",
  sex: "F",
  targetEndo: 3.3,
  targetMeso: 4.4,
  targetEcto: 2.3,
  targetFatMin: 13.5,
  targetFatMax: 18,
  targetImoMin: 4,
  targetImoMax: 4.7,
  description: "Referencia femenina — Judo < 66-72 Kg. (Endo 3.3 / Meso 4.4 / Ecto 2.3).",
  morphologicalKeys: ["Endo: 3.3", "Meso: 4.4", "Ecto: 2.3"]
}, {
  id: "f_natacion",
  name: "NATACIÓN (F)",
  sport: "Natación",
  sex: "F",
  targetEndo: 3.5,
  targetMeso: 3.8,
  targetEcto: 3,
  targetFatMin: 13.5,
  targetFatMax: 18,
  targetImoMin: 3.8,
  targetImoMax: 4.5,
  description: "Referencia femenina — Natación (Endo 3.5 / Meso 3.8 / Ecto 3.0).",
  morphologicalKeys: ["Endo: 3.5", "Meso: 3.8", "Ecto: 3.0"]
}, {
  id: "f_piraguismo",
  name: "PIRAGÜISMO (F)",
  sport: "Piragüismo",
  sex: "F",
  targetEndo: 2.7,
  targetMeso: 5.2,
  targetEcto: 2,
  targetFatMin: 12.5,
  targetFatMax: 16.5,
  targetImoMin: 4.1,
  targetImoMax: 4.7,
  description: "Referencia femenina — Piragüismo (Endo 2.7 / Meso 5.2 / Ecto 2.0).",
  morphologicalKeys: ["Endo: 2.7", "Meso: 5.2", "Ecto: 2.0"]
}, {
  id: "f_tiro_olimpico",
  name: "TIRO OLÍMPICO (F)",
  sport: "Tiro Olímpico",
  sex: "F",
  targetEndo: 4.9,
  targetMeso: 4.3,
  targetEcto: 2.4,
  targetFatMin: 16,
  targetFatMax: 22,
  targetImoMin: 3.8,
  targetImoMax: 4.5,
  description: "Referencia femenina — Tiro Olímpico (Endo 4.9 / Meso 4.3 / Ecto 2.4).",
  morphologicalKeys: ["Endo: 4.9", "Meso: 4.3", "Ecto: 2.4"]
}, {
  id: "f_triatlon",
  name: "TRIATLÓN (F)",
  sport: "Triatlón",
  sex: "F",
  targetEndo: 2.6,
  targetMeso: 3.8,
  targetEcto: 3,
  targetFatMin: 12,
  targetFatMax: 16,
  targetImoMin: 3.8,
  targetImoMax: 4.5,
  description: "Referencia femenina — Triatlón (Endo 2.6 / Meso 3.8 / Ecto 3.0).",
  morphologicalKeys: ["Endo: 2.6", "Meso: 3.8", "Ecto: 3.0"]
}, {
  id: "f_badminton",
  name: "BÁDMINTON (F)",
  sport: "Bádminton",
  sex: "F",
  targetEndo: 4.5,
  targetMeso: 3.4,
  targetEcto: 2.1,
  targetFatMin: 15,
  targetFatMax: 20,
  targetImoMin: 3.7,
  targetImoMax: 4.4,
  description: "Referencia femenina — Bádminton (Centeno, Naranjo & Guerra) (Endo 4.5 / Meso 3.4 / Ecto 2.1).",
  morphologicalKeys: ["Endo: 4.5", "Meso: 3.4", "Ecto: 2.1"]
}, ...MEXICO_SPORT_PROFILES];
/**
* Convierte un perfil ISAK en las posiciones de los 15 puntos anatómicos (A-N) de la grilla 2D.
* Esto conecta de forma directa las medidas científicas con la representación visual en papel milimetrado.
*/
export function syncLandmarksFromIsak(p: IsakProfile): Record<LandmarkId, Point2D> {
  const stature = p.stature || 0;
  if (stature < 100) return {
    N: {
      x: 0,
      y: Number(stature.toFixed(1))
    },
    A: {
      x: -19,
      y: 0
    },
    B: {
      x: 19,
      y: 0
    },
    C: {
      x: -14.4,
      y: 0
    },
    D: {
      x: 14.4,
      y: 0
    },
    E: {
      x: -29,
      y: 0
    },
    F: {
      x: 29,
      y: 0
    },
    G: {
      x: -39,
      y: 0
    },
    H: {
      x: 39,
      y: 0
    },
    I: {
      x: -13,
      y: 0
    },
    J: {
      x: 13,
      y: 0
    },
    M_L: {
      x: -13,
      y: 0
    },
    M_R: {
      x: 13,
      y: 0
    },
    K: {
      x: -28,
      y: 0
    },
    L: {
      x: 28,
      y: 0
    }
  };
  const kneeY = p.tibialeLatHeight && p.tibialeLatHeight > 15 ? p.tibialeLatHeight : Number((stature * .285).toFixed(1));
  const hipY = kneeY + (p.trochTibialeLat && p.trochTibialeLat > 15 ? p.trochTibialeLat : p.trochantericHeight && p.trochantericHeight > 40 ? p.trochantericHeight - kneeY : Number((stature * .245).toFixed(1)));
  const halfHip = (p.biiliocristal && p.biiliocristal > 10 ? p.biiliocristal : 28.84) / 2;
  const rawShoulderY = hipY + (p.sittingShoulderHeight && p.sittingShoulderHeight > 20 ? p.sittingShoulderHeight : p.sittingHeight && p.sittingHeight > 40 ? Math.max(30, p.sittingHeight - 32) : Number((stature * .33).toFixed(1)));
  const shoulderY = Math.min(stature - 14, rawShoulderY);
  const halfShoulder = (p.biacromial && p.biacromial > 15 ? p.biacromial : 38.04) / 2;
  const armLen = p.acromialeRadiale && p.acromialeRadiale > 15 ? p.acromialeRadiale : Number((stature * .191).toFixed(1));
  const armSin = .31;
  const armCos = Math.sqrt(1 - armSin * armSin);
  const elbowX = halfShoulder + armLen * armSin;
  const elbowY = shoulderY - armLen * armCos;
  const totalForearmHand = (p.radialeStylion && p.radialeStylion > 12 ? p.radialeStylion : Number((stature * .145).toFixed(1))) + (p.midstylionDactylion && p.midstylionDactylion > 8 ? p.midstylionDactylion : Number((stature * .11).toFixed(1)));
  const foreSin = .28;
  const foreCos = Math.sqrt(1 - foreSin * foreSin);
  const handX = elbowX + totalForearmHand * foreSin;
  const handY = elbowY - totalForearmHand * foreCos;
  const kneeX = Math.max(11, halfHip * .9);
  const ankleX = kneeX;
  const ankleY = Math.max(6, Math.min(10, kneeY * .2));
  const footReachX = ankleX + (p.footLength && p.footLength > 12 ? p.footLength : 25.5) * .6;
  return {
    N: {
      x: 0,
      y: Number(stature.toFixed(1))
    },
    A: {
      x: Number((-halfShoulder).toFixed(1)),
      y: Number(shoulderY.toFixed(1))
    },
    B: {
      x: Number(halfShoulder.toFixed(1)),
      y: Number(shoulderY.toFixed(1))
    },
    C: {
      x: Number((-halfHip).toFixed(1)),
      y: Number(hipY.toFixed(1))
    },
    D: {
      x: Number(halfHip.toFixed(1)),
      y: Number(hipY.toFixed(1))
    },
    E: {
      x: Number((-elbowX).toFixed(1)),
      y: Number(elbowY.toFixed(1))
    },
    F: {
      x: Number(elbowX.toFixed(1)),
      y: Number(elbowY.toFixed(1))
    },
    G: {
      x: Number((-handX).toFixed(1)),
      y: Number(handY.toFixed(1))
    },
    H: {
      x: Number(handX.toFixed(1)),
      y: Number(handY.toFixed(1))
    },
    I: {
      x: Number((-kneeX).toFixed(1)),
      y: Number(kneeY.toFixed(1))
    },
    J: {
      x: Number(kneeX.toFixed(1)),
      y: Number(kneeY.toFixed(1))
    },
    M_L: {
      x: Number((-ankleX).toFixed(1)),
      y: Number(ankleY.toFixed(1))
    },
    M_R: {
      x: Number(ankleX.toFixed(1)),
      y: Number(ankleY.toFixed(1))
    },
    K: {
      x: Number((-footReachX).toFixed(1)),
      y: .5
    },
    L: {
      x: Number(footReachX.toFixed(1)),
      y: .5
    }
  };
}
/**
* Cálculo de las 9 Fórmulas de Masa Grasa Antropométricas:
* 1. Durnin & Womersley (1974) [Σ4 Siri]
* 2. Sloan, Burt & Blyth (1962/1967) [Brozek]
* 3. Wilmore & Behnke (1969/1970) [Siri]
* 4. Jackson & Pollock (1978/1980) [Siri]
* 5. Lewis (1978) [Siri - Sólo mujeres]
* 6. Thorland (1984) [Siri - Requiere definir Sexo]
* 7. Forsyth (1973) [Siri - Sólo hombres]
* 8. Yuhasz (1962 / Carter) [Requiere definir Sexo]
* 9. Slaughter et al. (1988) (8 años-18 años) [Σ2 Tríceps + Subescapular]
*/
export function computeFatFormulas(
  p: IsakProfile,
  slaughterEthnicity: SlaughterEthnicity = "white",
  slaughterMaturation: SlaughterMaturationStage = "auto"
): FatFormulaResult[] {
  const mass = p.bodyMass > 0 ? p.bodyMass : 0;
  const effectiveAge = getEffectiveChronologicalAge(p);
  const age = effectiveAge > 0 ? effectiveAge : 25;
  const hasExplicitAge = effectiveAge > 0;
  const isMale = p.sex === "M";
  const iliacCrestVal = p.iliacCrest || 0;
  const durninSkinfolds = [{
    name: "Tríceps",
    val: p.triceps
  }, {
    name: "Bíceps",
    val: p.biceps
  }, {
    name: "Subescapular",
    val: p.subscapular
  }, {
    name: "Cresta ilíaca",
    val: iliacCrestVal
  }];
  const durninAvailable = durninSkinfolds.every(s => s.val > 0) && mass > 0;
  let durninDensity = 0;
  let durninPercent = 0;
  let durninKg = 0;
  if (durninAvailable) {
    const sum4 = p.triceps + p.biceps + p.subscapular + iliacCrestVal;
    const logSum = Math.log10(Math.max(1, sum4));
    let c = 1.1631;
    let m = .0632;
    if (isMale) {
      if (age < 20) {
        c = 1.162;
        m = .063;
      } else if (age < 30) {
        c = 1.1631;
        m = .0632;
      } else if (age < 40) {
        c = 1.1422;
        m = .0544;
      } else if (age < 50) {
        c = 1.162;
        m = .07;
      } else {
        c = 1.1715;
        m = .0779;
      }
    } else if (age < 20) {
      c = 1.1549;
      m = .0678;
    } else if (age < 30) {
      c = 1.1599;
      m = .0717;
    } else if (age < 40) {
      c = 1.1423;
      m = .0632;
    } else if (age < 50) {
      c = 1.1333;
      m = .0612;
    } else {
      c = 1.1339;
      m = .0645;
    }
    durninDensity = c - m * logSum;
    durninPercent = 495 / durninDensity - 450;
    durninPercent = Math.max(3, Math.min(55, durninPercent));
    durninKg = mass * durninPercent / 100;
  }
  const sloanSkinfolds = isMale ? [{
    name: "Muslo anterior",
    val: p.frontThigh
  }, {
    name: "Subescapular",
    val: p.subscapular
  }] : [{
    name: "Cresta ilíaca",
    val: iliacCrestVal
  }, {
    name: "Tríceps",
    val: p.triceps
  }];
  const sloanAvailable = sloanSkinfolds.every(s => s.val > 0) && mass > 0;
  let sloanDensity = 0;
  let sloanPercent = 0;
  let sloanKg = 0;
  if (sloanAvailable) {
    if (isMale) sloanDensity = 1.1043 - .001327 * p.frontThigh - .00131 * p.subscapular;else sloanDensity = 1.0764 - 81e-5 * iliacCrestVal - 88e-5 * p.triceps;
    sloanPercent = 457 / sloanDensity - 414.2;
    sloanPercent = Math.max(3, Math.min(55, sloanPercent));
    sloanKg = mass * sloanPercent / 100;
  }
  const wilmoreSkinfolds = isMale ? [{
    name: "Abdominal",
    val: p.abdominal
  }, {
    name: "Muslo anterior",
    val: p.frontThigh
  }] : [{
    name: "Subescapular",
    val: p.subscapular
  }, {
    name: "Tríceps",
    val: p.triceps
  }, {
    name: "Muslo anterior",
    val: p.frontThigh
  }];
  const wilmoreAvailable = wilmoreSkinfolds.every(s => s.val > 0) && mass > 0;
  let wilmoreDensity = 0;
  let wilmorePercent = 0;
  let wilmoreKg = 0;
  if (wilmoreAvailable) {
    if (isMale) wilmoreDensity = 1.08543 - 886e-6 * p.abdominal - 4e-4 * p.frontThigh;else wilmoreDensity = 1.06234 - 68e-5 * p.subscapular - 39e-5 * p.triceps - 25e-5 * p.frontThigh;
    wilmorePercent = 495 / wilmoreDensity - 450;
    wilmorePercent = Math.max(3, Math.min(55, wilmorePercent));
    wilmoreKg = mass * wilmorePercent / 100;
  }
  const jpSkinfolds = isMale ? [{
    name: "Pectoral",
    val: p.pectoral
  }, {
    name: "Abdominal",
    val: p.abdominal
  }, {
    name: "Muslo anterior",
    val: p.frontThigh
  }] : [{
    name: "Tríceps",
    val: p.triceps
  }, {
    name: "Cresta ilíaca",
    val: iliacCrestVal
  }, {
    name: "Muslo anterior",
    val: p.frontThigh
  }];
  const jpAvailable = jpSkinfolds.every(s => s.val > 0) && mass > 0;
  let jpDensity = 0;
  let jpPercent = 0;
  let jpKg = 0;
  if (jpAvailable) {
    if (isMale) {
      const sum3 = p.pectoral + p.abdominal + p.frontThigh;
      jpDensity = 1.10938 - 8267e-7 * sum3 + 16e-7 * Math.pow(sum3, 2) - 2574e-7 * age;
    } else {
      const sum3 = p.triceps + iliacCrestVal + p.frontThigh;
      jpDensity = 1.0994921 - 9929e-7 * sum3 + 23e-7 * Math.pow(sum3, 2) - 1392e-7 * age;
    }
    jpPercent = 495 / jpDensity - 450;
    jpPercent = Math.max(3, Math.min(55, jpPercent));
    jpKg = mass * jpPercent / 100;
  }
  const lewisApplicable = !isMale;
  const lewisSkinfolds = [{
    name: "Tríceps",
    val: p.triceps
  }, {
    name: "Subescapular",
    val: p.subscapular
  }];
  const lewisAvailable = lewisApplicable && lewisSkinfolds.every(s => s.val > 0) && mass > 0;
  let lewisDensity = 0;
  let lewisPercent = 0;
  let lewisKg = 0;
  if (lewisAvailable) {
    lewisDensity = 1.087 - 89e-5 * p.triceps - 57e-5 * p.subscapular;
    lewisPercent = 495 / lewisDensity - 450;
    lewisPercent = Math.max(3, Math.min(55, lewisPercent));
    lewisKg = mass * lewisPercent / 100;
  }
  const thorlandSkinfolds = isMale ? [{
    name: "Tríceps",
    val: p.triceps
  }, {
    name: "Subescapular",
    val: p.subscapular
  }, {
    name: "Axilar",
    val: p.axillary
  }] : [{
    name: "Tríceps",
    val: p.triceps
  }, {
    name: "Subescapular",
    val: p.subscapular
  }, {
    name: "Cresta ilíaca",
    val: iliacCrestVal
  }];
  const thorlandAvailable = thorlandSkinfolds.every(s => s.val > 0) && mass > 0;
  let thorlandDensity = 0;
  let thorlandPercent = 0;
  let thorlandKg = 0;
  if (thorlandAvailable) {
    if (isMale) {
      const sum3 = p.triceps + p.subscapular + p.axillary;
      thorlandDensity = 1.1136 - .00154 * sum3 + 516e-8 * Math.pow(sum3, 2);
    } else {
      const sum3 = p.triceps + p.subscapular + iliacCrestVal;
      thorlandDensity = 1.0987 - .00122 * sum3 + 263e-8 * Math.pow(sum3, 2);
    }
    thorlandPercent = 495 / thorlandDensity - 450;
    thorlandPercent = Math.max(3, Math.min(55, thorlandPercent));
    thorlandKg = mass * thorlandPercent / 100;
  }
  const forsythApplicable = isMale;
  const forsythSkinfolds = [{
    name: "Subescapular",
    val: p.subscapular
  }, {
    name: "Abdominal",
    val: p.abdominal
  }];
  const forsythAvailable = forsythApplicable && forsythSkinfolds.every(s => s.val > 0) && mass > 0;
  let forsythDensity = 0;
  let forsythPercent = 0;
  let forsythKg = 0;
  if (forsythAvailable) {
    forsythDensity = 1.103 - .00168 * p.subscapular - .00127 * p.abdominal;
    forsythPercent = 495 / forsythDensity - 450;
    forsythPercent = Math.max(3, Math.min(55, forsythPercent));
    forsythKg = mass * forsythPercent / 100;
  }
  const yuhaszSkinfolds = [{
    name: "Tríceps",
    val: p.triceps
  }, {
    name: "Subescapular",
    val: p.subscapular
  }, {
    name: "Supraespinal",
    val: p.supraspinale
  }, {
    name: "Abdominal",
    val: p.abdominal
  }, {
    name: "Muslo anterior",
    val: p.frontThigh
  }, {
    name: "Pantorrilla medial",
    val: p.medialCalf
  }];
  const yuhaszAvailable = yuhaszSkinfolds.every(s => s.val > 0) && mass > 0;
  let yuhaszPercent = 0;
  let yuhaszKg = 0;
  if (yuhaszAvailable) {
    const sum6 = p.triceps + p.subscapular + p.supraspinale + p.abdominal + p.frontThigh + p.medialCalf;
    if (isMale) yuhaszPercent = .1051 * sum6 + 2.585;else yuhaszPercent = .1548 * sum6 + 3.58;
    yuhaszPercent = Math.max(3, Math.min(55, yuhaszPercent));
    yuhaszKg = mass * yuhaszPercent / 100;
  }
  const slaughterSkinfolds = [{
    name: "Tríceps",
    val: p.triceps
  }, {
    name: "Subescapular",
    val: p.subscapular
  }];
  const slaughterAvailable = slaughterSkinfolds.every(s => s.val > 0) && mass > 0;
  const sum2Slaughter = (p.triceps || 0) + (p.subscapular || 0);
  const slaughterIsAbove35 = sum2Slaughter > 35;
  const slaughterInterceptInfo = computeSlaughterIntercept(slaughterEthnicity, effectiveAge, slaughterMaturation);
  const slaughterAgeOutOfRange = hasExplicitAge && (effectiveAge < 8 || effectiveAge > 18);
  let slaughterPercent = 0;
  let slaughterKg = 0;
  if (slaughterAvailable) {
    if (slaughterIsAbove35) {
      slaughterPercent = isMale ? .783 * sum2Slaughter + 1.6 : .546 * sum2Slaughter + 9.7;
    } else if (isMale) {
      slaughterPercent = 1.21 * sum2Slaughter - .008 * Math.pow(sum2Slaughter, 2) - slaughterInterceptInfo.intercept;
    } else {
      slaughterPercent = 1.33 * sum2Slaughter - .013 * Math.pow(sum2Slaughter, 2) - 2.5;
    }
    slaughterPercent = Math.max(3, Math.min(55, slaughterPercent));
    slaughterKg = mass * slaughterPercent / 100;
  }
  const slaughterEthnicityLabel = slaughterEthnicity === "black" ? "Etnia Negra" : "Etnia Blanca";
  let slaughterNotes = `Σ2 (Tríceps + Subescapular): ${Number(sum2Slaughter.toFixed(1))} mm (${slaughterIsAbove35 ? "> 35 mm" : "≤ 35 mm"})`;
  if (!slaughterIsAbove35 && isMale) {
    slaughterNotes += ` · ${slaughterEthnicityLabel} · ${slaughterInterceptInfo.stageLabel} (${slaughterInterceptInfo.tannerLabel}) · I = ${slaughterInterceptInfo.intercept}`;
  }
  if (!hasExplicitAge) slaughterNotes += " (Edad ref.: ≥ 14 a.)";
  else if (slaughterAgeOutOfRange) slaughterNotes += " (Rango ref.: 8–18 años)";
  return [{
    id: "durnin",
    name: "Durnin & Womersley",
    equationType: "Σ4 (Siri)",
    population: "Población general británica (16-72 años, sedentarios y activos, n=481)",
    caliper: "Harpenden",
    notes: hasExplicitAge ? "Σ4: Tríceps, Bíceps, Subescapular, Cresta ilíaca" : "Σ4: Tríceps, Bíceps, Subescapular, Cresta ilíaca (Edad ref.: 25 a.)",
    applicable: true,
    bodyDensity: durninDensity > 0 ? Number(durninDensity.toFixed(4)) : void 0,
    fatPercent: Number(durninPercent.toFixed(1)),
    fatKg: Number(durninKg.toFixed(2)),
    skinfoldsRequired: ["Tríceps", "Bíceps", "Subescapular", "Cresta ilíaca"],
    isAvailable: durninAvailable,
    missingSkinfolds: durninSkinfolds.filter(s => s.val <= 0).map(s => s.name)
  }, {
    id: "sloan",
    name: "Sloan, Burt & Blyth",
    equationType: "Brozek",
    population: "Jóvenes universitarios (varones 18-26 a., mujeres 17-25 a.)",
    caliper: "Harpenden",
    notes: isMale ? "Varones: Muslo anterior + Subescapular" : "Mujeres: Cresta ilíaca + Tríceps",
    applicable: true,
    bodyDensity: sloanDensity > 0 ? Number(sloanDensity.toFixed(4)) : void 0,
    fatPercent: Number(sloanPercent.toFixed(1)),
    fatKg: Number(sloanKg.toFixed(2)),
    skinfoldsRequired: isMale ? ["Muslo anterior", "Subescapular"] : ["Cresta ilíaca", "Tríceps"],
    isAvailable: sloanAvailable,
    missingSkinfolds: sloanSkinfolds.filter(s => s.val <= 0).map(s => s.name)
  }, {
    id: "wilmore",
    name: "Wilmore & Behnke",
    equationType: "Siri",
    population: "Adultos jóvenes estadounidenses (varones 18-29 a., mujeres 17-38 a.)",
    caliper: "Lange",
    notes: isMale ? "Varones: Abdominal + Muslo anterior" : "Mujeres: Subescapular + Tríceps + Muslo anterior",
    applicable: true,
    bodyDensity: wilmoreDensity > 0 ? Number(wilmoreDensity.toFixed(4)) : void 0,
    fatPercent: Number(wilmorePercent.toFixed(1)),
    fatKg: Number(wilmoreKg.toFixed(2)),
    skinfoldsRequired: isMale ? ["Abdominal", "Muslo anterior"] : ["Subescapular", "Tríceps", "Muslo anterior"],
    isAvailable: wilmoreAvailable,
    missingSkinfolds: wilmoreSkinfolds.filter(s => s.val <= 0).map(s => s.name)
  }, {
    id: "jackson",
    name: "Jackson & Pollock",
    equationType: "Siri",
    population: "Adultos caucásicos generales y físicamente activos (18-61 años)",
    caliper: "Lange (validado con Harpenden)",
    notes: (isMale ? "Varones: Pectoral + Abdominal + Muslo anterior" : "Mujeres: Tríceps + Cresta ilíaca + Muslo anterior") + (hasExplicitAge ? "" : " (Edad ref.: 25 a.)"),
    applicable: true,
    bodyDensity: jpDensity > 0 ? Number(jpDensity.toFixed(4)) : void 0,
    fatPercent: Number(jpPercent.toFixed(1)),
    fatKg: Number(jpKg.toFixed(2)),
    skinfoldsRequired: isMale ? ["Pectoral", "Abdominal", "Muslo anterior"] : ["Tríceps", "Cresta ilíaca", "Muslo anterior"],
    isAvailable: jpAvailable,
    missingSkinfolds: jpSkinfolds.filter(s => s.val <= 0).map(s => s.name)
  }, {
    id: "lewis",
    name: "Lewis",
    equationType: "Siri",
    population: "Mujeres jóvenes universitarias y deportistas activas (18-35 años)",
    caliper: "Lange",
    notes: "Sólo aplica en mujeres",
    applicable: lewisApplicable,
    reasonNotApplicable: "Sólo aplica en mujeres",
    bodyDensity: lewisDensity > 0 ? Number(lewisDensity.toFixed(4)) : void 0,
    fatPercent: Number(lewisPercent.toFixed(1)),
    fatKg: Number(lewisKg.toFixed(2)),
    skinfoldsRequired: ["Tríceps", "Subescapular"],
    isAvailable: lewisAvailable,
    missingSkinfolds: lewisSkinfolds.filter(s => s.val <= 0).map(s => s.name)
  }, {
    id: "thorland",
    name: "Thorland",
    equationType: "Siri",
    population: "Atletas adolescentes y jóvenes de competencia y élite (14-22 años)",
    caliper: "Lange",
    notes: isMale ? "Varones Σ3: Tríceps + Subescapular + Axilar" : "Mujeres Σ3: Tríceps + Subescapular + Cresta ilíaca",
    applicable: true,
    bodyDensity: thorlandDensity > 0 ? Number(thorlandDensity.toFixed(4)) : void 0,
    fatPercent: Number(thorlandPercent.toFixed(1)),
    fatKg: Number(thorlandKg.toFixed(2)),
    skinfoldsRequired: isMale ? ["Tríceps", "Subescapular", "Axilar"] : ["Tríceps", "Subescapular", "Cresta ilíaca"],
    isAvailable: thorlandAvailable,
    missingSkinfolds: thorlandSkinfolds.filter(s => s.val <= 0).map(s => s.name)
  }, {
    id: "forsyth",
    name: "Forsyth",
    equationType: "Siri",
    population: "Atletas masculinos universitarios (lucha, contacto y atletismo)",
    caliper: "Lange",
    notes: "Sólo aplica en hombres",
    applicable: forsythApplicable,
    reasonNotApplicable: "Sólo aplica en hombres",
    bodyDensity: forsythDensity > 0 ? Number(forsythDensity.toFixed(4)) : void 0,
    fatPercent: Number(forsythPercent.toFixed(1)),
    fatKg: Number(forsythKg.toFixed(2)),
    skinfoldsRequired: ["Subescapular", "Abdominal"],
    isAvailable: forsythAvailable,
    missingSkinfolds: forsythSkinfolds.filter(s => s.val <= 0).map(s => s.name)
  }, {
    id: "yuhasz",
    name: "Yuhasz",
    equationType: "Carter",
    population: "Atletas universitarios (adaptado por Carter)",
    caliper: "Harpenden / Lange",
    notes: "Requiere definir Sexo",
    applicable: true,
    fatPercent: Number(yuhaszPercent.toFixed(1)),
    fatKg: Number(yuhaszKg.toFixed(2)),
    skinfoldsRequired: ["Tríceps", "Subescapular", "Supraespinal", "Abdominal", "Muslo anterior", "Pantorrilla medial"],
    isAvailable: yuhaszAvailable,
    missingSkinfolds: yuhaszSkinfolds.filter(s => s.val <= 0).map(s => s.name)
  }, {
    id: "slaughter",
    name: "Slaughter et al. (1988) (8 años-18 años)",
    equationType: slaughterIsAbove35
      ? "Σ2 > 35 mm"
      : isMale
        ? `Σ2 ≤ 35 mm · ${slaughterEthnicityLabel}`
        : "Σ2 ≤ 35 mm",
    population: "Niños y adolescentes (8-18 años)",
    caliper: "Lange / Harpenden",
    notes: slaughterNotes,
    applicable: true,
    fatPercent: Number(slaughterPercent.toFixed(1)),
    fatKg: Number(slaughterKg.toFixed(2)),
    skinfoldsRequired: ["Tríceps", "Subescapular"],
    isAvailable: slaughterAvailable,
    missingSkinfolds: slaughterSkinfolds.filter(s => s.val <= 0).map(s => s.name),
    slaughterMeta: {
      sum2: Number(sum2Slaughter.toFixed(1)),
      ethnicity: slaughterEthnicity,
      stage: slaughterInterceptInfo.stage,
      stageLabel: slaughterInterceptInfo.stageLabel,
      tannerLabel: slaughterInterceptInfo.tannerLabel,
      intercept: !slaughterIsAbove35 && isMale ? slaughterInterceptInfo.intercept : void 0,
      isAbove35: slaughterIsAbove35,
      ageOutOfRange: slaughterAgeOutOfRange,
      hasExplicitAge
    }
  }];
}
