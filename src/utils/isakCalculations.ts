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

/**
 * Objeto centralizado de constantes antropométricas con sus fuentes bibliográficas.
 */
export const CONSTANTES = {
  // Modelo Phantom unisex — Ross & Wilson (1974); Ross & Marfell-Jones (1991); Kerr (1988)
  PHANTOM: {
    ESTATURA_CM: 170.18, // Ross & Wilson (1974)
    TALLA_SENTADO_CM: 89.92, // Ross & Wilson (1974)
    RATIO_ESTIMACION_TALLA_SENTADO: 0.52, // Proporción referencial usada únicamente bajo botón explícito
  },
  // Modelo de Fraccionamiento en 5 Componentes — Deborah A. Kerr (1988), M.Sc. Thesis, Simon Fraser University
  KERR_1988: {
    ADIPOSA: {
      PHANTOM_MEDIA: 116.41, // Kerr (1988), Cap. 4 — Σ6 pliegues (mm)
      PHANTOM_DE: 34.79, // Kerr (1988), Cap. 4
      PENDIENTE_MASA: 5.85, // Kerr (1988), Cap. 4
      INTERCEPTO_MASA: 25.6, // Kerr (1988), Cap. 4
    },
    MUSCULAR: {
      PHANTOM_MEDIA: 207.21, // Kerr (1988), Cap. 4 — suma 5 perímetros corregidos (cm)
      PHANTOM_DE: 13.74, // Kerr (1988), Cap. 4
      PENDIENTE_MASA: 5.4, // Kerr (1988), Cap. 4
      INTERCEPTO_MASA: 24.5, // Kerr (1988), Cap. 4
    },
    OSEA_CABEZA: {
      PHANTOM_MEDIA: 56.0, // Kerr (1988), Cap. 4 — perímetro cefálico (cm), d = 0 (sin escalar por estatura)
      PHANTOM_DE: 1.44, // Kerr (1988), Cap. 4
      PENDIENTE_MASA: 0.18, // Kerr (1988), Cap. 4
      INTERCEPTO_MASA: 1.2, // Kerr (1988), Cap. 4
    },
    OSEA_CUERPO: {
      PHANTOM_MEDIA: 98.88, // Kerr (1988), Cap. 4 — biacromial + biiliocristal + 2*húmero + 2*fémur (cm)
      PHANTOM_DE: 5.33, // Kerr (1988), Cap. 4
      PENDIENTE_MASA: 1.34, // Kerr (1988), Cap. 4
      INTERCEPTO_MASA: 6.7, // Kerr (1988), Cap. 4
    },
    RESIDUAL: {
      PHANTOM_MEDIA: 109.35, // Kerr (1988), Cap. 4 — tórax AP + tórax transv. + cintura corregida (escalado por talla sentado)
      PHANTOM_DE: 7.08, // Kerr (1988), Cap. 4
      PENDIENTE_MASA: 1.24, // Kerr (1988), Cap. 4
      INTERCEPTO_MASA: 6.1, // Kerr (1988), Cap. 4
    },
    PIEL: {
      CSA_HOMBRE_MAYOR_12: 68.308, // Kerr (1988), tesis SFU — varones > 12 años
      CSA_MUJER_MAYOR_12: 73.074, // Kerr (1988), tesis SFU — mujeres > 12 años (media con 68.308 = 70.691 exacto; corrige el error común 73.704)
      CSA_MENOR_12: 70.691, // Kerr (1988), tesis SFU — ambos sexos < 12 años: (68.308 + 73.074) / 2
      EDAD_CORTE_CSA: 12, // Kerr (1988)
      EXP_PESO_BSA: 0.425, // Du Bois & Du Bois (1916) / Kerr (1988)
      EXP_ESTATURA_BSA: 0.725, // Du Bois & Du Bois (1916) / Kerr (1988)
      DIVISOR_BSA: 10000, // Conversión cm² a m²
      ESPESOR_HOMBRE_MM: 2.07, // Kerr (1988) — espesor medio piel en varones (mm)
      ESPESOR_MUJER_MM: 1.96, // Kerr (1988) — espesor medio piel en mujeres (mm)
      DENSIDAD_PIEL: 1.05, // Kerr (1988) — densidad cutánea (g/cm³)
    },
    LIMITE_ERROR_CIERRE_PORC: 5, // ±5 % criterio estándar de aceptación de cierre anatómico en 5C
  },
  // Techo fisiológico del Índice Músculo-Óseo (IMO) — Francis Holway (cineantropometría aplicada) / Ross & Kerr
  IMO_HOLWAY: {
    TECHO_HOMBRES: 5.2, // Holway — límite superior de referencia en varones (kg músculo / kg hueso)
    TECHO_MUJERES: 4.7, // Holway — límite superior de referencia en mujeres (kg músculo / kg hueso)
  },
  // Modelo de 4 Componentes (4C)
  MODELO_4C: {
    FAULKNER_1968: {
      PENDIENTE_H: 0.153, // Faulkner (1968) — varones Σ4 pliegues
      INTERCEPTO_H: 5.783, // Faulkner (1968)
      PENDIENTE_M: 0.213, // Faulkner (1968) — mujeres Σ4 pliegues
      INTERCEPTO_M: 7.9, // Faulkner (1968)
    },
    ROCHA_1975: {
      MULTIPLICADOR: 400, // Von Döbeln (1964) modificada por Rocha (1975): (H² × biest × fem × 400)^0.712 × 3.02
      EXPONENTE: 0.712, // Rocha (1975)
      ESCALA: 3.02, // Rocha (1975)
    },
    WURCH_1974: {
      RESIDUAL_HOMBRES_PORC: 24.1, // Würch (1974) — constante residual masculina (%)
      RESIDUAL_MUJERES_PORC: 20.9, // Würch (1974) — constante residual femenina (%)
    },
    LIMITE_SIN_EXPLICAR_PORC: 3, // ±3 % umbral de advertencia cuando masa muscular proviene de Lee o Poortmans
    GRASA_MIN_PORC: 3,
    GRASA_MAX_PORC: 55,
  },
  // Ecuación de Masa Muscular Esquelética — Lee et al. (2000), Am J Clin Nutr 72:796-803 (Modelo 1, solo adultos ≥ 18 años)
  LEE_2000: {
    EDAD_MINIMA_ADULTOS: 18, // Lee et al. (2000) — validado en adultos (≥ 18 años)
    COEF_CAG2: 0.00744, // Lee et al. (2000), Modelo 1
    COEF_CTG2: 0.00088, // Lee et al. (2000), Modelo 1
    COEF_CCG2: 0.00441, // Lee et al. (2000), Modelo 1
    COEF_SEXO: 2.4, // Lee et al. (2000), Modelo 1 (1 = hombre, 0 = mujer)
    COEF_EDAD: -0.048, // Lee et al. (2000), Modelo 1
    INTERCEPTO: 7.8, // Lee et al. (2000), Modelo 1
    ETNIA: {
      caucasian: 0, // Lee et al. (2000), Modelo 1
      african: 1.1, // Lee et al. (2000), Modelo 1 (+1.1 afrodescendiente)
      asian: -2.0, // Lee et al. (2000), Modelo 1 (-2.0 asiático)
    },
  },
  // Ecuación de Masa Muscular Esquelética — Poortmans et al. (2005), Med Sci Sports Exerc 37(2):316-322 (solo niños/adolescentes ≤ 18 años)
  POORTMANS_2005: {
    EDAD_MAXIMA_PEDIATRICA: 18, // Poortmans et al. (2005) — población infantil y adolescente (≤ 18 años)
    COEF_PBC2: 0.0064, // Poortmans et al. (2005)
    COEF_PMC2: 0.0032, // Poortmans et al. (2005)
    COEF_PPC2: 0.0015, // Poortmans et al. (2005)
    COEF_SEXO: 2.56, // Poortmans et al. (2005) (1 = niño, 0 = niña)
    COEF_EDAD: 0.136, // Poortmans et al. (2005)
  },
  // Rangos de aplicabilidad de ecuaciones de % grasa corporal
  ECUACIONES_GRASA: {
    DURNIN_WOMERSLEY_1974: { EDAD_MIN: 16, EDAD_MAX: 72 }, // Durnin & Womersley (1974), Br J Nutr 32:77-97
    SLOAN_1962_1967: { HOMBRES_MIN: 18, HOMBRES_MAX: 26, MUJERES_MIN: 17, MUJERES_MAX: 25 }, // Sloan (1967) varones; Sloan, Burt & Blyth (1962) mujeres
    WILMORE_BEHNKE_1969_1970: { HOMBRES_MIN: 18, HOMBRES_MAX: 29, MUJERES_MIN: 17, MUJERES_MAX: 38 }, // Wilmore & Behnke (1969, 1970)
    JACKSON_POLLOCK_1978_1980: { EDAD_MIN: 18, EDAD_MAX: 61 }, // Jackson & Pollock (1978) varones; Jackson, Pollock & Ward (1980) mujeres
    THORLAND_1984: { EDAD_MIN: 14, EDAD_MAX: 22 }, // Thorland et al. (1984), Med Sci Sports Exerc
    SLAUGHTER_1988: { EDAD_MIN: 8, EDAD_MAX: 18 }, // Slaughter et al. (1988), Hum Biol 60:709-723
    UMBRAL_MIN_FISIOLOGICO_PORC: 3, // Grasa esencial mínima referencial (%) para advertencia sin recortar resultado
  },
  // Somatotipo de Heath-Carter — Carter & Heath (1990)
  SOMATOTIPO: {
    TOLERANCIA_CENTRAL: 1.0, // Ningún componente difiere en más de 1.0 unidad de los otros dos (Carter & Heath, 1990)
    TOLERANCIA_CATEGORIAS: 0.5, // Tolerancia de 1/2 unidad para categorías balanceadas y codominantes
    UMBRAL_ECTO_ALTO_HWR: 40.75, // Carter & Heath (1990)
    UMBRAL_ECTO_BAJO_HWR: 38.25, // Carter & Heath (1990): HWR >= 38.25 -> 0.463*HWR - 17.63; < 38.25 -> 0.1
  },
  // Velocidad Pico de Crecimiento (VPC / Maturity Offset) — Mirwald et al. (2002), Med Sci Sports Exerc 34(4):689-694
  MIRWALD_2002: {
    EDAD_MIN: 8, // Rango válido de aplicación (8–18 años)
    EDAD_MAX: 18, // Rango válido de aplicación (8–18 años)
    ERROR_ESTANDAR_ANOS: 0.57, // Error estándar de estimación (SEE) del método Mirwald et al. (2002)
  },
  // Índices de salud / proporcionalidad — OMS
  INDICES_ANTROPOMETRICOS: {
    IMC_CORTES: { BAJO_PESO: 18.5, NORMAL_MAX: 24.9, SOBREPESO_MAX: 29.9, OBESIDAD_I_MAX: 34.9, OBESIDAD_II_MAX: 39.9 }, // OMS (WHO, 1995/2000)
    ICC_RIESGO: { HOMBRES_ALTO: 0.90, MUJERES_ALTO: 0.85 }, // OMS (WHO, 2008) — riesgo cardiometabólico elevado
  },
  // Rangos plausibles para validación de entradas antropométricas
  VALIDACION: {
    PLIEGUES_MM: { MIN: 2, MAX: 60, UMBRAL_CM: 2 }, // Rango fisiológico habitual en pliegues cutáneos (mm); < 2 sugiere captura en cm
    BASICAS: {
      bodyMass: { min: 10, max: 250, label: "Masa Corporal", unit: "kg" },
      stature: { min: 70, max: 245, label: "Estatura", unit: "cm" },
      sittingHeight: { min: 35, max: 130, label: "Estatura Sentado", unit: "cm" },
      armSpan: { min: 65, max: 260, label: "Envergadura", unit: "cm" },
      age: { min: 2, max: 110, label: "Edad", unit: "años" },
    },
    PERIMETROS_CM: {
      headGirth: { min: 35, max: 70, label: "Cabeza", unit: "cm" },
      neckGirth: { min: 20, max: 60, label: "Cuello", unit: "cm" },
      armRelaxedGirth: { min: 12, max: 65, label: "Brazo relajado", unit: "cm" },
      armFlexedGirth: { min: 12, max: 70, label: "Brazo contraído", unit: "cm" },
      forearmGirth: { min: 12, max: 50, label: "Antebrazo", unit: "cm" },
      wristGirth: { min: 10, max: 30, label: "Muñeca", unit: "cm" },
      chestGirth: { min: 45, max: 165, label: "Tórax", unit: "cm" },
      waistGirth: { min: 40, max: 180, label: "Cintura", unit: "cm" },
      hipGirth: { min: 45, max: 185, label: "Caderas", unit: "cm" },
      thighGlutealGirth: { min: 25, max: 110, label: "Muslo (1 cm glúteo)", unit: "cm" },
      thighMidGirth: { min: 25, max: 105, label: "Muslo medio", unit: "cm" },
      calfGirth: { min: 15, max: 70, label: "Pantorrilla", unit: "cm" },
      ankleGirth: { min: 12, max: 40, label: "Tobillo", unit: "cm" },
    },
    LONGITUDES_CM: {
      acromialeRadiale: { min: 15, max: 50, label: "Acromiale-radiale", unit: "cm" },
      radialeStylion: { min: 12, max: 45, label: "Radiale-stylion", unit: "cm" },
      midstylionDactylion: { min: 10, max: 30, label: "Midstylion-dactylion", unit: "cm" },
      iliospinaleHeight: { min: 40, max: 140, label: "Altura Iliospinale", unit: "cm" },
      trochantericHeight: { min: 40, max: 140, label: "Altura Trochanteria", unit: "cm" },
      trochTibialeLat: { min: 20, max: 70, label: "Troch-tibiale laterale", unit: "cm" },
      tibialeLatHeight: { min: 20, max: 75, label: "Altura Tibiale laterale", unit: "cm" },
      tibMedSphyrionTib: { min: 18, max: 65, label: "Tib med-sphyrion tibiale", unit: "cm" },
      footLength: { min: 12, max: 38, label: "Longitud del pie", unit: "cm" },
    },
    DIAMETROS_CM: {
      biacromial: { min: 20, max: 60, label: "Biacromial", unit: "cm" },
      apAbdominal: { min: 10, max: 45, label: "Abdominal A-P", unit: "cm" },
      biiliocristal: { min: 15, max: 50, label: "Biiliocristal", unit: "cm" },
      transverseChest: { min: 15, max: 50, label: "Tórax transverso", unit: "cm" },
      apChest: { min: 10, max: 40, label: "Tórax A-P", unit: "cm" },
      humeral: { min: 4, max: 12, label: "Humeral", unit: "cm" },
      biestyloid: { min: 3, max: 10, label: "Biestiloideo", unit: "cm" },
      femoral: { min: 5, max: 15, label: "Femoral", unit: "cm" },
    },
    RATIO_SENTADO_ESTATURA_MIN: 0.44, // Relación talla sentado / estatura mínima fisiológica
    RATIO_SENTADO_ESTATURA_MAX: 0.60, // Relación talla sentado / estatura máxima fisiológica
  },
} as const;

const isValidPositive = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0;

export interface LeeMuscleMassResult {
  isAvailable: boolean;
  isAgeBlocked?: boolean;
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
  isAgeBlocked?: boolean;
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
  isComplete: boolean;
  fatMassKg: number;
  fatMassPercent: number;
  muscleMassKg: number;
  muscleMassPercent: number;
  boneMassKg: number;
  boneMassPercent: number;
  residualMassKg: number;
  residualMassPercent: number;
  totalKg: number;
  sumMassKg: number;
  sumPercent: number;
  unexplainedKg: number;
  unexplainedPercent: number;
  unexplainedExceeded: boolean;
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
  outOfRangeMessage?: string;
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
  closureErrorPercent: number;
  closureExceeded: boolean;
  outOfRangeTissues?: string[];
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
  assumedAdultSkinCsa?: boolean;
  isComplete?: boolean;
  missingFields?: string[];
}

export interface SomatotypeCalcResult {
  endo_raw?: number;
  meso_raw?: number;
  endomorphy: number;
  mesomorphy: number;
  ecto_raw?: number;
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
  outOfRangeComponents?: string[];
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
  missingAge?: boolean;
  belowMinFatWarning?: boolean;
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
export function getEffectiveChronologicalAge(
  p: Pick<IsakProfile, 'age' | 'measurementDate' | 'birthDate'>
): number {
  if (p.measurementDate && p.birthDate) {
    const m = new Date(p.measurementDate);
    const b = new Date(p.birthDate);
    if (!isNaN(m.getTime()) && !isNaN(b.getTime())) {
      const diffMs = m.getTime() - b.getTime();
      if (diffMs >= 0) return Math.round(diffMs / 315576e5 * 10) / 10;
    }
  }
  if (isValidPositive(p.age)) return p.age;
  return 0;
}

export function computeLeeMuscleMass(
  p: IsakProfile,
  ethnicity: EthnicityType = "caucasian",
  customThighGirth?: number
): LeeMuscleMassResult {
  const missing: string[] = [];
  const stature = p.stature;
  if (!isValidPositive(stature)) missing.push("Estatura");
  const armGirth = p.armRelaxedGirth;
  const triceps = p.triceps;
  if (!isValidPositive(armGirth)) missing.push("Brazo relajado (Circunf./Perím.)");
  if (!isValidPositive(triceps)) missing.push("Pliegue tríceps");
  const thighGirth = customThighGirth !== void 0 && isValidPositive(customThighGirth) ? customThighGirth : p.thighMidGirth;
  const frontThigh = p.frontThigh;
  if (!isValidPositive(thighGirth)) missing.push("Circunferencia / Perímetro de muslo medio");
  if (!isValidPositive(frontThigh)) missing.push("Pliegue muslo frontal");
  const calfGirth = p.calfGirth;
  const medialCalf = p.medialCalf;
  if (!isValidPositive(calfGirth)) missing.push("Pantorrilla / Pierna máxima (Circunf./Perím.)");
  if (!isValidPositive(medialCalf)) missing.push("Pliegue pantorrilla (pierna) medial");
  const effectiveAge = getEffectiveChronologicalAge(p);
  if (!isValidPositive(effectiveAge)) missing.push("Edad");
  const isAgeBlocked = isValidPositive(effectiveAge) && effectiveAge < CONSTANTES.LEE_2000.EDAD_MINIMA_ADULTOS;

  const razaVal = CONSTANTES.LEE_2000.ETNIA[ethnicity] ?? 0;
  if (missing.length > 0) return {
    isAvailable: false,
    isAgeBlocked,
    muscleMassKg: 0,
    muscleMassPercent: 0,
    cag: 0,
    ctg: 0,
    ccg: 0,
    statureM: isValidPositive(stature) ? Number((stature / 100).toFixed(2)) : 0,
    ethnicity,
    ethnicityValue: razaVal,
    missingFields: missing
  };

  const pi = Math.PI;
  const H = stature / 100;
  const CAG = Math.max(0, armGirth - pi * triceps / 10);
  const CTG = Math.max(0, thighGirth - pi * frontThigh / 10);
  const CCG = Math.max(0, calfGirth - pi * medialCalf / 10);
  const sexoVal = p.sex === "M" ? 1 : 0;
  const termCAG = CONSTANTES.LEE_2000.COEF_CAG2 * Math.pow(CAG, 2);
  const termCTG = CONSTANTES.LEE_2000.COEF_CTG2 * Math.pow(CTG, 2);
  const termCCG = CONSTANTES.LEE_2000.COEF_CCG2 * Math.pow(CCG, 2);
  const mme = H * (termCAG + termCTG + termCCG) + CONSTANTES.LEE_2000.COEF_SEXO * sexoVal + CONSTANTES.LEE_2000.COEF_EDAD * effectiveAge + razaVal + CONSTANTES.LEE_2000.INTERCEPTO;
  const muscleMassKg = Math.max(0, Number(mme.toFixed(2)));
  return {
    isAvailable: true,
    isAgeBlocked,
    muscleMassKg,
    muscleMassPercent: isValidPositive(p.bodyMass) ? Number((muscleMassKg / p.bodyMass * 100).toFixed(1)) : 0,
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
 * Donde S = Sexo (0 = niña, 1 = niño). Aplica solo a niños y adolescentes (≤ 18 años).
 */
export function computePoortmansMuscleMass(
  p: IsakProfile,
  customThighGirth?: number
): PoortmansMuscleMassResult {
  const missing: string[] = [];
  const stature = p.stature;
  if (!isValidPositive(stature)) missing.push("Estatura");
  const armGirth = p.armRelaxedGirth;
  const triceps = p.triceps;
  if (!isValidPositive(armGirth)) missing.push("Perímetro / Circunferencia brazo relajado");
  if (!isValidPositive(triceps)) missing.push("Pliegue tríceps");
  const thighGirth = customThighGirth !== void 0 && isValidPositive(customThighGirth) ? customThighGirth : p.thighMidGirth;
  const frontThigh = p.frontThigh;
  if (!isValidPositive(thighGirth)) missing.push("Perímetro / Circunferencia muslo medio");
  if (!isValidPositive(frontThigh)) missing.push("Pliegue muslo frontal (anterior)");
  const calfGirth = p.calfGirth;
  const medialCalf = p.medialCalf;
  if (!isValidPositive(calfGirth)) missing.push("Perímetro / Circunferencia pantorrilla (pierna máxima)");
  if (!isValidPositive(medialCalf)) missing.push("Pliegue pantorrilla (pierna) medial");
  const effectiveAge = getEffectiveChronologicalAge(p);
  if (!isValidPositive(effectiveAge)) missing.push("Edad");
  const isAgeBlocked = isValidPositive(effectiveAge) && effectiveAge > CONSTANTES.POORTMANS_2005.EDAD_MAXIMA_PEDIATRICA;

  const sexCode: 0 | 1 = p.sex === "M" ? 1 : 0;
  if (missing.length > 0) {
    return {
      isAvailable: false,
      isAgeBlocked,
      muscleMassKg: 0,
      muscleMassPercent: 0,
      pbc: 0,
      pmc: 0,
      ppc: 0,
      statureM: isValidPositive(stature) ? Number((stature / 100).toFixed(2)) : 0,
      sexCode,
      ageYears: isValidPositive(effectiveAge) ? effectiveAge : 0,
      missingFields: missing
    };
  }
  const pi = Math.PI;
  const H = stature / 100;
  const PBC = Math.max(0, armGirth - pi * triceps / 10);
  const PMC = Math.max(0, thighGirth - pi * frontThigh / 10);
  const PPC = Math.max(0, calfGirth - pi * medialCalf / 10);
  const mmKgRaw = H * (CONSTANTES.POORTMANS_2005.COEF_PBC2 * Math.pow(PBC, 2) + CONSTANTES.POORTMANS_2005.COEF_PMC2 * Math.pow(PMC, 2) + CONSTANTES.POORTMANS_2005.COEF_PPC2 * Math.pow(PPC, 2)) + CONSTANTES.POORTMANS_2005.COEF_SEXO * sexCode + CONSTANTES.POORTMANS_2005.COEF_EDAD * effectiveAge;
  const muscleMassKg = Math.max(0, Number(mmKgRaw.toFixed(2)));
  return {
    isAvailable: true,
    isAgeBlocked,
    muscleMassKg,
    muscleMassPercent: isValidPositive(p.bodyMass) ? Number((muscleMassKg / p.bodyMass * 100).toFixed(1)) : 0,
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
* Cálculo del Modelo de 4 Componentes (4C) — función dt
* - Modo estándar: Grasa seleccionada · Rocha (Óseo) · Würch (Residual 24.1% H / 20.9% M) · Sustracción 4C o Lee (2000, solo adultos)
* - Modo Slaughter (8–18 años): Slaughter (Grasa) · Poortmans et al. (2005, solo niños/adolescentes) (Muscular) · Von Döbeln mod. Rocha (1975) (Óseo) · Por Diferencia (Residual)
* - Regla estricta: si falta cualquier dato obligatorio o es NaN/0/negativo, isComplete: false y NO calcula resultados parciales.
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
  const wurchMale = CONSTANTES.MODELO_4C.WURCH_1974.RESIDUAL_HOMBRES_PORC;
  const wurchFemale = CONSTANTES.MODELO_4C.WURCH_1974.RESIDUAL_MUJERES_PORC;
  const residualPctDefault = p.sex === "F" ? wurchFemale : wurchMale;

  let methodLabel = customMethodName || (useSlaughterMode
    ? "Slaughter (1988) · Poortmans (2005) · Von Döbeln-Rocha (1975) · Residual (Por Diferencia)"
    : `Grasa seleccionada · Rocha (Óseo) · Residual Würch (H ${wurchMale}%, M ${wurchFemale}%)`);

  const missingFields4C: string[] = [];
  if (!isValidPositive(p.bodyMass)) missingFields4C.push("Masa Corporal");
  if (!isValidPositive(p.stature)) missingFields4C.push("Estatura");
  if (!isValidPositive(p.femoral)) missingFields4C.push("Diámetro Femoral");
  if (!isValidPositive(p.biestyloid)) missingFields4C.push("Diámetro Biestiloideo");

  let fatPercent = 0;
  let fatReady = false;
  if (customFatPercent !== void 0 && Number.isFinite(customFatPercent)) {
    fatPercent = customFatPercent;
    fatReady = true;
  } else if (useSlaughterMode) {
    if (customMissingFields.length > 0) {
      customMissingFields.forEach(mf => {
        if (!missingFields4C.includes(mf)) missingFields4C.push(mf);
      });
    } else {
      if (!isValidPositive(p.triceps)) missingFields4C.push("Pliegue Tríceps");
      if (!isValidPositive(p.subscapular)) missingFields4C.push("Pliegue Subescapular");
    }
  } else if (requireCustomFat) {
    customMissingFields.forEach(mf => {
      if (!missingFields4C.includes(mf)) missingFields4C.push(mf);
    });
  } else {
    if (!isValidPositive(p.triceps)) missingFields4C.push("Pliegue Tríceps");
    if (!isValidPositive(p.subscapular)) missingFields4C.push("Pliegue Subescapular");
    if (!isValidPositive(p.supraspinale)) missingFields4C.push("Pliegue Supraespinal");
    if (!isValidPositive(p.abdominal)) missingFields4C.push("Pliegue Abdominal");
    if (isValidPositive(p.triceps) && isValidPositive(p.subscapular) && isValidPositive(p.supraspinale) && isValidPositive(p.abdominal)) {
      const sum4 = p.triceps + p.subscapular + p.supraspinale + p.abdominal;
      const faul = CONSTANTES.MODELO_4C.FAULKNER_1968;
      fatPercent = p.sex === "M" ? sum4 * faul.PENDIENTE_H + faul.INTERCEPTO_H : sum4 * faul.PENDIENTE_M + faul.INTERCEPTO_M;
      fatReady = Number.isFinite(fatPercent);
    }
  }

  if (useSlaughterMode) {
    if (poortmansResult && !poortmansResult.isAvailable) {
      poortmansResult.missingFields.forEach(mf => {
        if (!missingFields4C.includes(mf)) missingFields4C.push(mf);
      });
    }
  } else if (useLeeFormula) {
    if (!leeResult.isAvailable) {
      leeResult.missingFields.forEach(mf => {
        if (!missingFields4C.includes(mf)) missingFields4C.push(mf);
      });
    }
  }

  const sumThree = isValidPositive(p.subscapular) && isValidPositive(p.supraspinale) && isValidPositive(p.abdominal)
    ? Number((p.subscapular + p.supraspinale + p.abdominal).toFixed(1))
    : 0;
  const sumSix = isValidPositive(p.triceps) && isValidPositive(p.subscapular) && isValidPositive(p.supraspinale) && isValidPositive(p.abdominal) && isValidPositive(p.frontThigh) && isValidPositive(p.medialCalf)
    ? Number((p.triceps + p.subscapular + p.supraspinale + p.abdominal + p.frontThigh + p.medialCalf).toFixed(1))
    : 0;
  const sumEight = sumSix > 0 && isValidPositive(p.biceps) && isValidPositive(p.iliacCrest)
    ? Number((sumSix + p.biceps + p.iliacCrest).toFixed(1))
    : 0;

  if (missingFields4C.length > 0 || !fatReady) {
    return {
      isComplete: false,
      fatMassKg: 0,
      fatMassPercent: 0,
      muscleMassKg: 0,
      muscleMassPercent: 0,
      boneMassKg: 0,
      boneMassPercent: 0,
      residualMassKg: 0,
      residualMassPercent: 0,
      totalKg: isValidPositive(p.bodyMass) ? p.bodyMass : 0,
      sumMassKg: 0,
      sumPercent: 0,
      unexplainedKg: 0,
      unexplainedPercent: 0,
      unexplainedExceeded: false,
      sumThreeSkinfolds: sumThree,
      sumSixSkinfolds: sumSix,
      sumEightSkinfolds: sumEight,
      method: methodLabel,
      leeResult,
      useLeeFormula: useSlaughterMode ? false : useLeeFormula,
      poortmansResult,
      isPediatricSlaughterMode: useSlaughterMode,
      boneFormulaLabel: useSlaughterMode ? "Von Döbeln (modificada por Rocha, 1975)" : "Ecuación de Rocha",
      muscleFormulaLabel: useSlaughterMode ? "Poortmans et al. (2005)" : (useLeeFormula ? "Fórmula de Lee (2000)" : "Sustracción 4C"),
      residualFormulaLabel: useSlaughterMode ? "Por Diferencia" : `Constante de Würch (${residualPctDefault}%)`,
      missingFields4C
    };
  }

  const fatMassKg = p.bodyMass * fatPercent / 100;
  const statureM = p.stature / 100;
  const femM = p.femoral / 100;
  const biestM = p.biestyloid / 100;
  const rocha = CONSTANTES.MODELO_4C.ROCHA_1975;
  const boneFactor = Math.pow(statureM, 2) * biestM * femM * rocha.MULTIPLICADOR;
  const boneMassKg = Math.pow(boneFactor, rocha.EXPONENTE) * rocha.ESCALA;
  const boneMassPercent = boneMassKg / p.bodyMass * 100;

  if (useSlaughterMode) {
    const muscleMassKg = poortmansResult!.muscleMassKg;
    const muscleMassPercent = muscleMassKg / p.bodyMass * 100;
    const residualMassKg = p.bodyMass - (fatMassKg + muscleMassKg + boneMassKg);
    const residualMassPercent = residualMassKg / p.bodyMass * 100;
    const fatRounded = Number(fatMassKg.toFixed(2));
    const muscleRounded = Number(muscleMassKg.toFixed(2));
    const boneRounded = Number(boneMassKg.toFixed(2));
    const residualRounded = Number(residualMassKg.toFixed(2));
    const fatPctRounded = Number(fatPercent.toFixed(1));
    const musclePctRounded = Number(muscleMassPercent.toFixed(1));
    const bonePctRounded = Number(boneMassPercent.toFixed(1));
    const residualPctRounded = Number(residualMassPercent.toFixed(1));
    const sumMassKg = Number((fatRounded + muscleRounded + boneRounded + residualRounded).toFixed(2));
    const sumPercent = Number((fatPctRounded + musclePctRounded + bonePctRounded + residualPctRounded).toFixed(1));
    const unexplainedKg = Number((p.bodyMass - sumMassKg).toFixed(2));
    const unexplainedPercent = Number((100 - sumPercent).toFixed(1));
    const outOfRangeMessage = residualMassKg <= 0 ? "Residual por diferencia ≤ 0 (valor fuera de rango)" : void 0;
    return {
      isComplete: true,
      fatMassKg: fatRounded,
      fatMassPercent: fatPctRounded,
      muscleMassKg: muscleRounded,
      muscleMassPercent: musclePctRounded,
      boneMassKg: boneRounded,
      boneMassPercent: bonePctRounded,
      residualMassKg: residualRounded,
      residualMassPercent: residualPctRounded,
      totalKg: p.bodyMass,
      sumMassKg,
      sumPercent,
      unexplainedKg,
      unexplainedPercent,
      unexplainedExceeded: Math.abs(unexplainedPercent) > CONSTANTES.MODELO_4C.LIMITE_SIN_EXPLICAR_PORC || residualMassKg <= 0,
      sumThreeSkinfolds: sumThree,
      sumSixSkinfolds: sumSix,
      sumEightSkinfolds: sumEight,
      method: methodLabel,
      leeResult,
      useLeeFormula: false,
      poortmansResult,
      isPediatricSlaughterMode: true,
      boneFormulaLabel: "Von Döbeln (modificada por Rocha, 1975)",
      muscleFormulaLabel: "Poortmans et al. (2005)",
      residualFormulaLabel: "Por Diferencia",
      missingFields4C: [],
      outOfRangeMessage
    };
  }

  const residualMassPercent = residualPctDefault;
  const residualMassKg = p.bodyMass * residualMassPercent / 100;
  let muscleMassKg = 0;
  let muscleMassPercent = 0;
  if (useLeeFormula) {
    muscleMassKg = leeResult.muscleMassKg;
    muscleMassPercent = muscleMassKg / p.bodyMass * 100;
    methodLabel += " · MME Lee (2000)";
  } else {
    muscleMassPercent = 100 - (fatPercent + boneMassPercent + residualMassPercent);
    muscleMassKg = p.bodyMass * muscleMassPercent / 100;
  }

  const fatRounded = Number(fatMassKg.toFixed(2));
  const muscleRounded = Number(muscleMassKg.toFixed(2));
  const boneRounded = Number(boneMassKg.toFixed(2));
  const residualRounded = Number(residualMassKg.toFixed(2));
  const fatPctRounded = Number(fatPercent.toFixed(1));
  const musclePctRounded = Number(muscleMassPercent.toFixed(1));
  const bonePctRounded = Number(boneMassPercent.toFixed(1));
  const residualPctRounded = Number(residualMassPercent.toFixed(1));
  const sumMassKg = Number((fatRounded + muscleRounded + boneRounded + residualRounded).toFixed(2));
  const sumPercent = Number((fatPctRounded + musclePctRounded + bonePctRounded + residualPctRounded).toFixed(1));
  const unexplainedKg = Number((p.bodyMass - sumMassKg).toFixed(2));
  const unexplainedPercent = Number((100 - sumPercent).toFixed(1));
  const outOfRangeMsgs: string[] = [];
  if (fatMassKg <= 0) outOfRangeMsgs.push("Masa grasa ≤ 0 (valor fuera de rango)");
  if (muscleMassKg <= 0) outOfRangeMsgs.push("Masa muscular ≤ 0 (valor fuera de rango)");
  if (boneMassKg <= 0) outOfRangeMsgs.push("Masa ósea ≤ 0 (valor fuera de rango)");
  if (residualMassKg <= 0) outOfRangeMsgs.push("Masa residual ≤ 0 (valor fuera de rango)");
  const outOfRangeMessage = outOfRangeMsgs.length > 0 ? outOfRangeMsgs.join(" · ") : void 0;

  return {
    isComplete: true,
    fatMassKg: fatRounded,
    fatMassPercent: fatPctRounded,
    muscleMassKg: muscleRounded,
    muscleMassPercent: musclePctRounded,
    boneMassKg: boneRounded,
    boneMassPercent: bonePctRounded,
    residualMassKg: residualRounded,
    residualMassPercent: residualPctRounded,
    totalKg: p.bodyMass,
    sumMassKg,
    sumPercent,
    unexplainedKg,
    unexplainedPercent,
    unexplainedExceeded: Math.abs(unexplainedPercent) > CONSTANTES.MODELO_4C.LIMITE_SIN_EXPLICAR_PORC || outOfRangeMsgs.length > 0,
    sumThreeSkinfolds: sumThree,
    sumSixSkinfolds: sumSix,
    sumEightSkinfolds: sumEight,
    method: methodLabel,
    leeResult,
    useLeeFormula,
    isPediatricSlaughterMode: false,
    boneFormulaLabel: "Ecuación de Rocha",
    muscleFormulaLabel: useLeeFormula ? "Fórmula de Lee (2000)" : "Sustracción 4C",
    residualFormulaLabel: `Constante de Würch (${residualPctDefault}%)`,
    missingFields4C: [],
    outOfRangeMessage
  };
}
/**
* Constantes y cálculo de Fraccionamiento de 5 Componentes de Kerr (1988) — función ft
* Basado en el Phantom unisex de Ross & Drinkwater (1974) / Kerr (1988)
* - Muestra masas anatómicas sin ajustar (Kerr 1988) y error de cierre respecto al peso medido.
* - Si falta cualquiera de las 22 medidas obligatorias o es NaN/0/negativo: isComplete: false y no calcula resultados parciales.
*/
export function computeFiveComponent(
  p: IsakProfile
): FiveComponentCalcResult {
  const kerrMissing: string[] = [];
  if (!isValidPositive(p.bodyMass)) kerrMissing.push("Masa Corporal");
  if (!isValidPositive(p.stature)) kerrMissing.push("Estatura");
  if (!isValidPositive(p.sittingHeight)) kerrMissing.push("Talla Sentado");
  if (!isValidPositive(p.triceps)) kerrMissing.push("Pliegue Tríceps");
  if (!isValidPositive(p.subscapular)) kerrMissing.push("Pliegue Subescapular");
  if (!isValidPositive(p.supraspinale)) kerrMissing.push("Pliegue Supraespinal");
  if (!isValidPositive(p.abdominal)) kerrMissing.push("Pliegue Abdominal");
  if (!isValidPositive(p.frontThigh)) kerrMissing.push("Pliegue Muslo frontal");
  if (!isValidPositive(p.medialCalf)) kerrMissing.push("Pliegue Pantorrilla medial");
  if (!isValidPositive(p.headGirth)) kerrMissing.push("Perímetro Cabeza");
  if (!isValidPositive(p.armRelaxedGirth)) kerrMissing.push("Perímetro Brazo relajado");
  if (!isValidPositive(p.forearmGirth)) kerrMissing.push("Perímetro Antebrazo");
  if (!isValidPositive(p.chestGirth)) kerrMissing.push("Perímetro Tórax");
  if (!isValidPositive(p.waistGirth)) kerrMissing.push("Perímetro Cintura");
  if (!isValidPositive(p.thighGlutealGirth)) kerrMissing.push("Perímetro Muslo (1 cm glúteo)");
  if (!isValidPositive(p.calfGirth)) kerrMissing.push("Perímetro Pantorrilla");
  if (!isValidPositive(p.biacromial)) kerrMissing.push("Diámetro Biacromial");
  if (!isValidPositive(p.biiliocristal)) kerrMissing.push("Diámetro Biiliocristal");
  if (!isValidPositive(p.transverseChest)) kerrMissing.push("Diámetro Tórax transverso");
  if (!isValidPositive(p.apChest)) kerrMissing.push("Diámetro Tórax antero-posterior");
  if (!isValidPositive(p.humeral)) kerrMissing.push("Diámetro Húmero");
  if (!isValidPositive(p.femoral)) kerrMissing.push("Diámetro Fémur");

  if (kerrMissing.length > 0) {
    return {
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
      differenceKg: 0,
      closureErrorPercent: 0,
      closureExceeded: false,
      isComplete: false,
      missingFields: kerrMissing
    };
  }

  const K = CONSTANTES.KERR_1988;
  const PH = CONSTANTES.PHANTOM;
  const heightRatio = PH.ESTATURA_CM / p.stature;
  const pi = Math.PI;

  const sAdip = p.triceps + p.subscapular + p.supraspinale + p.abdominal + p.frontThigh + p.medialCalf;
  const zAdipose = (sAdip * heightRatio - K.ADIPOSA.PHANTOM_MEDIA) / K.ADIPOSA.PHANTOM_DE;
  const rawAdiposeKg = (zAdipose * K.ADIPOSA.PENDIENTE_MASA + K.ADIPOSA.INTERCEPTO_MASA) / Math.pow(heightRatio, 3);

  const pArc = p.armRelaxedGirth - pi * p.triceps / 10;
  const pFa = p.forearmGirth;
  const pThc = p.thighGlutealGirth - pi * p.frontThigh / 10;
  const pMcc = p.calfGirth - pi * p.medialCalf / 10;
  const pChc = p.chestGirth - pi * p.subscapular / 10;
  const sMus = pArc + pFa + pThc + pMcc + pChc;
  const zMuscle = (sMus * heightRatio - K.MUSCULAR.PHANTOM_MEDIA) / K.MUSCULAR.PHANTOM_DE;
  const rawMuscleKg = (zMuscle * K.MUSCULAR.PENDIENTE_MASA + K.MUSCULAR.INTERCEPTO_MASA) / Math.pow(heightRatio, 3);

  // Hueso cabeza sin escalamiento por estatura (d = 0)
  const zBoneHead = (p.headGirth - K.OSEA_CABEZA.PHANTOM_MEDIA) / K.OSEA_CABEZA.PHANTOM_DE;
  const rawHeadBoneKg = zBoneHead * K.OSEA_CABEZA.PENDIENTE_MASA + K.OSEA_CABEZA.INTERCEPTO_MASA;

  const sBoneBody = p.biacromial + p.biiliocristal + 2 * p.humeral + 2 * p.femoral;
  const zBoneBody = (sBoneBody * heightRatio - K.OSEA_CUERPO.PHANTOM_MEDIA) / K.OSEA_CUERPO.PHANTOM_DE;
  const rawBodyBoneKg = (zBoneBody * K.OSEA_CUERPO.PENDIENTE_MASA + K.OSEA_CUERPO.INTERCEPTO_MASA) / Math.pow(heightRatio, 3);
  const rawBoneKg = rawHeadBoneKg + rawBodyBoneKg;
  const zBone = zBoneBody;

  const sittingRatio = PH.TALLA_SENTADO_CM / p.sittingHeight;
  const pWc = p.waistGirth - pi * p.abdominal / 10;
  const sRes = p.apChest + p.transverseChest + pWc;
  const zResidual = (sRes * sittingRatio - K.RESIDUAL.PHANTOM_MEDIA) / K.RESIDUAL.PHANTOM_DE;
  const rawResidualKg = (zResidual * K.RESIDUAL.PENDIENTE_MASA + K.RESIDUAL.INTERCEPTO_MASA) / Math.pow(sittingRatio, 3);

  const effectiveAge = getEffectiveChronologicalAge(p);
  const assumedAdultSkinCsa = !isValidPositive(effectiveAge);
  const csaBySex = p.sex === "M" ? K.PIEL.CSA_HOMBRE_MAYOR_12 : K.PIEL.CSA_MUJER_MAYOR_12;
  const csa = !assumedAdultSkinCsa && effectiveAge < K.PIEL.EDAD_CORTE_CSA ? K.PIEL.CSA_MENOR_12 : csaBySex;
  const sa = csa * Math.pow(p.bodyMass, K.PIEL.EXP_PESO_BSA) * Math.pow(p.stature, K.PIEL.EXP_ESTATURA_BSA) / K.PIEL.DIVISOR_BSA;
  const tsk = p.sex === "M" ? K.PIEL.ESPESOR_HOMBRE_MM : K.PIEL.ESPESOR_MUJER_MM;
  const rawSkinKg = sa * tsk * K.PIEL.DENSIDAD_PIEL;

  const outOfRangeTissues: string[] = [];
  if (!Number.isFinite(rawAdiposeKg) || rawAdiposeKg <= 0) outOfRangeTissues.push("Masa Adiposa");
  if (!Number.isFinite(rawMuscleKg) || rawMuscleKg <= 0) outOfRangeTissues.push("Masa Muscular");
  if (!Number.isFinite(rawHeadBoneKg) || rawHeadBoneKg <= 0) outOfRangeTissues.push("Masa Ósea Cabeza");
  if (!Number.isFinite(rawBodyBoneKg) || rawBodyBoneKg <= 0) outOfRangeTissues.push("Masa Ósea Cuerpo");
  if (!Number.isFinite(rawResidualKg) || rawResidualKg <= 0) outOfRangeTissues.push("Masa Residual");
  if (!Number.isFinite(rawSkinKg) || rawSkinKg <= 0) outOfRangeTissues.push("Masa de la Piel");

  const rawTotalKg = rawAdiposeKg + rawMuscleKg + rawBoneKg + rawResidualKg + rawSkinKg;
  const differenceKg = rawTotalKg - p.bodyMass;
  const closureErrorPercent = (differenceKg / p.bodyMass) * 100;
  const closureExceeded = Math.abs(closureErrorPercent) > K.LIMITE_ERROR_CIERRE_PORC;

  const adiposeMassKg = rawAdiposeKg;
  const muscleMassKg = rawMuscleKg;
  const boneMassKg = rawBoneKg;
  const residualMassKg = rawResidualKg;
  const skinMassKg = rawSkinKg;
  const headBoneMassKg = rawHeadBoneKg;
  const bodyBoneMassKg = rawBodyBoneKg;

  const muscleToBoneRatio = boneMassKg !== 0 ? muscleMassKg / boneMassKg : 0;
  const adiposeToMuscleRatio = muscleMassKg !== 0 ? adiposeMassKg / muscleMassKg : 0;
  const muscleToAdiposeRatio = adiposeMassKg !== 0 ? muscleMassKg / adiposeMassKg : 0;
  const muscleCeiling = p.sex === "F" ? CONSTANTES.IMO_HOLWAY.TECHO_MUJERES : CONSTANTES.IMO_HOLWAY.TECHO_HOMBRES;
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
    differenceKg: Number(differenceKg.toFixed(2)),
    closureErrorPercent: Number(closureErrorPercent.toFixed(2)),
    closureExceeded,
    outOfRangeTissues,
    skinThickness: tsk,
    csaConstant: csa,
    assumedAdultSkinCsa,
    zAdipose: Number(zAdipose.toFixed(2)),
    zMuscle: Number(zMuscle.toFixed(2)),
    zBone: Number(zBone.toFixed(2)),
    zResidual: Number(zResidual.toFixed(2)),
    zBoneHead: Number(zBoneHead.toFixed(2)),
    zBoneBody: Number(zBoneBody.toFixed(2)),
    rawHeadBoneKg: Number(rawHeadBoneKg.toFixed(2)),
    rawBodyBoneKg: Number(rawBodyBoneKg.toFixed(2)),
    headBoneMassKg: Number(headBoneMassKg.toFixed(2)),
    bodyBoneMassKg: Number(bodyBoneMassKg.toFixed(2)),
    sAdip: Number(sAdip.toFixed(1)),
    sMus: Number(sMus.toFixed(1)),
    sBoneBody: Number(sBoneBody.toFixed(1)),
    sRes: Number(sRes.toFixed(1)),
    muscleCeiling,
    maxPotentialMuscleKg,
    isComplete: true,
    missingFields: []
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
  const spc = sum3 * (CONSTANTES.PHANTOM.ESTATURA_CM / p.stature);
  const endoRaw = -.7182 + .1451 * spc - 68e-5 * Math.pow(spc, 2) + 14e-7 * Math.pow(spc, 3);
  const endo = Math.max(.1, endoRaw);
  const dh = p.humeral || 0;
  const df = p.femoral || 0;
  const armFlexed = p.armFlexedGirth || 0;
  const calfGirth = p.calfGirth || 0;
  const medialCalf = p.medialCalf || 0;
  const bc = Math.max(0, armFlexed - triceps / 10);
  const pnc = Math.max(0, calfGirth - medialCalf / 10);
  const stature = p.stature || 0;
  const mesoRaw = .858 * dh + .601 * df + .188 * bc + .161 * pnc - stature * .131 + 4.5;
  const meso = Math.max(.1, mesoRaw);
  const hwr = stature / Math.cbrt(p.bodyMass);
  const S = CONSTANTES.SOMATOTIPO;
  let ectoRaw = .1;
  let ipCondition = `< ${S.UMBRAL_ECTO_BAJO_HWR}`;
  if (hwr >= S.UMBRAL_ECTO_ALTO_HWR) {
    ectoRaw = hwr * .732 - 28.58;
    ipCondition = `>= ${S.UMBRAL_ECTO_ALTO_HWR}`;
  } else if (hwr >= S.UMBRAL_ECTO_BAJO_HWR) {
    ectoRaw = hwr * .463 - 17.63;
    ipCondition = `${S.UMBRAL_ECTO_BAJO_HWR} - ${S.UMBRAL_ECTO_ALTO_HWR}`;
  } else {
    ectoRaw = .1;
    ipCondition = `< ${S.UMBRAL_ECTO_BAJO_HWR}`;
  }
  const ecto = Math.max(.1, ectoRaw);
  const outOfRangeComponents: string[] = [];
  if (endoRaw <= 0) outOfRangeComponents.push("Endomorfia");
  if (mesoRaw <= 0) outOfRangeComponents.push("Mesomorfia");
  if (ectoRaw <= 0) outOfRangeComponents.push("Ectomorfia");
  const x = ecto - endo;
  const y = 2 * meso - (endo + ecto);
  const endomorphy = Number(endo.toFixed(1));
  const mesomorphy = Number(meso.toFixed(1));
  const ectomorphy = Number(ecto.toFixed(1));
  // Categoría Central con valores SIN redondear: diferencia máxima <= 1.0 unidad
  const maxRaw = Math.max(endo, meso, ecto);
  const minRaw = Math.min(endo, meso, ecto);
  const endoT = Math.round(endomorphy * 10);
  const mesoT = Math.round(mesomorphy * 10);
  const ectoT = Math.round(ectomorphy * 10);
  let classification = "Central";
  if (maxRaw - minRaw <= S.TOLERANCIA_CENTRAL) classification = "Central";else if (Math.abs(endoT - mesoT) <= 5 && ectoT < endoT && ectoT < mesoT) classification = "Endomorfo – Mesomorfo";else if (Math.abs(ectoT - mesoT) <= 5 && endoT < ectoT && endoT < mesoT) classification = "Mesomorfo – Ectomorfo";else if (Math.abs(endoT - ectoT) <= 5 && mesoT < endoT && mesoT < ectoT) classification = "Endomorfo – Ectomorfo";else if (mesoT > endoT && mesoT > ectoT) {
    if (Math.abs(endoT - ectoT) <= 5) classification = "Mesomorfo balanceado";else if (endoT > ectoT) classification = "Endo-Mesomorfo";else classification = "Ecto-Mesomorfo";
  } else if (endoT > mesoT && endoT > ectoT) {
    if (Math.abs(mesoT - ectoT) <= 5) classification = "Endomorfo balanceado";else if (mesoT > ectoT) classification = "Meso-Endomorfo";else classification = "Ecto-Endomorfo";
  } else if (ectoT > endoT && ectoT > mesoT) {
    if (Math.abs(mesoT - endoT) <= 5) classification = "Ectomorfo balanceado";else if (mesoT > endoT) classification = "Meso-Ectomorfo";else classification = "Endo-Ectomorfo";
  }
  return {
    endo_raw: Number(endoRaw.toFixed(3)),
    meso_raw: Number(mesoRaw.toFixed(3)),
    endomorphy,
    mesomorphy,
    ecto_raw: Number(ectoRaw.toFixed(3)),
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
    outOfRangeComponents,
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
    baseName = (lower.charAt(0).toUpperCase() + lower.slice(1))
      .replace(/flagfootball/gi, "FlagFootball")
      .replace(/\bifaf\b/gi, "IFAF")
      .replace(/\blfa\b/gi, "LFA")
      .replace(/\burba\b/gi, "URBA")
      .replace(/\bmexfut-pro\b/gi, "Mexfut-Pro");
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
  name: "Fútbol Profesional (M)",
  sport: "Fútbol (Campo)",
  sex: "M",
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
  name: "Baloncesto (M)",
  sport: "Baloncesto",
  sex: "M",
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
  name: "Natación Competitiva (M)",
  sport: "Natación",
  sex: "M",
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
  name: "Atletismo Velocidad (100m-200m) (M)",
  sport: "Velocidad",
  sex: "M",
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
  name: "Atletismo Fondo / Maratón (M)",
  sport: "Resistencia / Maratón",
  sex: "M",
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
  name: "Halterofilia / Levantamiento (M)",
  sport: "Halterofilia",
  sex: "M",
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
  name: "Gimnasia Artística (M)",
  sport: "Gimnasia",
  sex: "M",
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
  name: "Ciclismo de Ruta (M)",
  sport: "Ciclismo",
  sex: "M",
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
}, {
  id: "m_flag_football",
  name: "FLAGFOOTBALL (IFAF) (M)",
  sport: "FlagFootball",
  sex: "M",
  targetEndo: 2.6,
  targetMeso: 5.6,
  targetEcto: 2.0,
  targetFatMin: 8.5,
  targetFatMax: 12.5,
  targetImoMin: 4.3,
  targetImoMax: 5.2,
  description: "Referencia internacional IFAF masculina — FlagFootball élite (Endo 2.6 ± 1.0 / Meso 5.6 ± 1.0 / Ecto 2.0 ± 0.9 | X = -0.6 / Y = 6.6).",
  morphologicalKeys: ["Endo: 2.6 (±1.0)", "Meso: 5.6 (±1.0)", "Ecto: 2.0 (±0.9)", "X: -0.6 / Y: 6.6"]
}, {
  id: "f_flag_football",
  name: "FLAGFOOTBALL (IFAF) (F)",
  sport: "FlagFootball",
  sex: "F",
  targetEndo: 4.0,
  targetMeso: 4.8,
  targetEcto: 1.7,
  targetFatMin: 14,
  targetFatMax: 19.5,
  targetImoMin: 3.9,
  targetImoMax: 4.6,
  description: "Referencia internacional IFAF femenina — FlagFootball élite (Endo 4.0 ± 1.4 / Meso 4.8 ± 1.1 / Ecto 1.7 ± 1.1 | X = -2.3 / Y = 4.0).",
  morphologicalKeys: ["Endo: 4.0 (±1.4)", "Meso: 4.8 (±1.1)", "Ecto: 1.7 (±1.1)", "X: -2.3 / Y: 4.0"]
}, {
  id: "m_rugby_urba_pilar",
  name: "RUGBY (URBA) — Pilar (Izquierdo y Derecho) (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 4.9,
  targetMeso: 8.1,
  targetEcto: 0.2,
  targetFatMin: 15,
  targetFatMax: 21,
  targetImoMin: 5.0,
  targetImoMax: 6.2,
  description: "Referencia Rugby-URBA masculino — Pilar (Izquierdo y Derecho): Endo 4.9 ± 1.1 / Meso 8.1 ± 0.2 / Ecto 0.2 ± 0.2 | Est: 179.2 ± 3.2 cm, Sentado: 95.6 ± 2.5 cm, Biacr: 42.5 ± 1.7 cm, Bicr: 31.0 ± 1.6 cm.",
  morphologicalKeys: [
    "Endo: 4.9 (±1.1) | Meso: 8.1 (±0.2) | Ecto: 0.2 (±0.2)",
    "Estatura: 179.2 ± 3.2 cm (176.0–182.4)",
    "Alt. sentado: 95.6 ± 2.5 cm (IC 53.3% / IRMI 87.4%)",
    "Biacr: 42.5 ± 1.7 / Bicr: 31.0 ± 1.6 cm (IAI 72.9%)"
  ]
}, {
  id: "m_rugby_urba_hooker",
  name: "RUGBY (URBA) — Hooker / Talonador (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 4.2,
  targetMeso: 7.9,
  targetEcto: 0.3,
  targetFatMin: 13.5,
  targetFatMax: 19,
  targetImoMin: 5.0,
  targetImoMax: 6.0,
  description: "Referencia Rugby-URBA masculino — Hooker / Talonador: Endo 4.2 ± 1.0 / Meso 7.9 ± 0.7 / Ecto 0.3 ± 0.2 | Est: 173.7 ± 4.2 cm, Sentado: 93.1 ± 1.6 cm, Biacr: 42.5 ± 1.9 cm, Bicr: 29.5 ± 2.0 cm.",
  morphologicalKeys: [
    "Endo: 4.2 (±1.0) | Meso: 7.9 (±0.7) | Ecto: 0.3 (±0.2)",
    "Estatura: 173.7 ± 4.2 cm (169.5–177.9)",
    "Alt. sentado: 93.1 ± 1.6 cm (IC 53.6% / IRMI 86.6%)",
    "Biacr: 42.5 ± 1.9 / Bicr: 29.5 ± 2.0 cm (IAI 69.4%)"
  ]
}, {
  id: "m_rugby_urba_segunda_linea",
  name: "RUGBY (URBA) — Segunda Línea (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 3.2,
  targetMeso: 6.5,
  targetEcto: 1.3,
  targetFatMin: 10.5,
  targetFatMax: 15.5,
  targetImoMin: 4.6,
  targetImoMax: 5.6,
  description: "Referencia Rugby-URBA masculino — Segunda Línea: Endo 3.2 ± 1.2 / Meso 6.5 ± 1.1 / Ecto 1.3 ± 0.6 | Est: 189.3 ± 4.4 cm, Sentado: 99.1 ± 2.5 cm, Biacr: 43.1 ± 2.1 cm, Bicr: 30.9 ± 1.7 cm.",
  morphologicalKeys: [
    "Endo: 3.2 (±1.2) | Meso: 6.5 (±1.1) | Ecto: 1.3 (±0.6)",
    "Estatura: 189.3 ± 4.4 cm (184.9–193.7)",
    "Alt. sentado: 99.1 ± 2.5 cm (IC 52.4% / IRMI 91.0%)",
    "Biacr: 43.1 ± 2.1 / Bicr: 30.9 ± 1.7 cm (IAI 71.7%)"
  ]
}, {
  id: "m_rugby_urba_tercera_linea",
  name: "RUGBY (URBA) — Tercera línea (Alas y Octavo) (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 3.2,
  targetMeso: 6.4,
  targetEcto: 1.3,
  targetFatMin: 10.5,
  targetFatMax: 15,
  targetImoMin: 4.6,
  targetImoMax: 5.6,
  description: "Referencia Rugby-URBA masculino — Tercera línea (Alas y Octavo): Endo 3.2 ± 1.0 / Meso 6.4 ± 1.0 / Ecto 1.3 ± 0.6 | Est: 181.8 ± 6.1 cm, Sentado: 96.1 ± 3.9 cm, Biacr: 41.9 ± 2.0 cm, Bicr: 30.2 ± 1.9 cm.",
  morphologicalKeys: [
    "Endo: 3.2 (±1.0) | Meso: 6.4 (±1.0) | Ecto: 1.3 (±0.6)",
    "Estatura: 181.8 ± 6.1 cm (175.7–187.9)",
    "Alt. sentado: 96.1 ± 3.9 cm (IC 52.9% / IRMI 89.2%)",
    "Biacr: 41.9 ± 2.0 / Bicr: 30.2 ± 1.9 cm (IAI 72.1%)"
  ]
}, {
  id: "m_rugby_urba_medio_scrum",
  name: "RUGBY (URBA) — Medio Scrum (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 2.7,
  targetMeso: 6.6,
  targetEcto: 1.0,
  targetFatMin: 9,
  targetFatMax: 13.5,
  targetImoMin: 4.7,
  targetImoMax: 5.6,
  description: "Referencia Rugby-URBA masculino — Medio Scrum: Endo 2.7 ± 0.9 / Meso 6.6 ± 0.8 / Ecto 1.0 ± 0.5 | Est: 167.3 ± 3.9 cm, Sentado: 90.9 ± 2.3 cm, Biacr: 38.4 ± 2.7 cm, Bicr: 26.9 ± 1.3 cm.",
  morphologicalKeys: [
    "Endo: 2.7 (±0.9) | Meso: 6.6 (±0.8) | Ecto: 1.0 (±0.5)",
    "Estatura: 167.3 ± 3.9 cm (163.4–171.2)",
    "Alt. sentado: 90.9 ± 2.3 cm (IC 54.3% / IRMI 84.0%)",
    "Biacr: 38.4 ± 2.7 / Bicr: 26.9 ± 1.3 cm (IAI 70.1%)"
  ]
}, {
  id: "m_rugby_urba_apertura",
  name: "RUGBY (URBA) — Apertura (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 3.0,
  targetMeso: 6.1,
  targetEcto: 1.5,
  targetFatMin: 9.5,
  targetFatMax: 14,
  targetImoMin: 4.5,
  targetImoMax: 5.4,
  description: "Referencia Rugby-URBA masculino — Apertura: Endo 3.0 ± 0.8 / Meso 6.1 ± 1.0 / Ecto 1.5 ± 0.6 | Est: 177.4 ± 5.8 cm, Sentado: 95.0 ± 3.0 cm, Biacr: 40.8 ± 2.3 cm, Bicr: 29.0 ± 1.7 cm.",
  morphologicalKeys: [
    "Endo: 3.0 (±0.8) | Meso: 6.1 (±1.0) | Ecto: 1.5 (±0.6)",
    "Estatura: 177.4 ± 5.8 cm (171.6–183.2)",
    "Alt. sentado: 95.0 ± 3.0 cm (IC 53.6% / IRMI 86.7%)",
    "Biacr: 40.8 ± 2.3 / Bicr: 29.0 ± 1.7 cm (IAI 71.1%)"
  ]
}, {
  id: "m_rugby_urba_centro",
  name: "RUGBY (URBA) — Centro (Interior y Exterior) (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 2.7,
  targetMeso: 6.5,
  targetEcto: 1.3,
  targetFatMin: 9,
  targetFatMax: 13.5,
  targetImoMin: 4.7,
  targetImoMax: 5.6,
  description: "Referencia Rugby-URBA masculino — Centro (Interior y Exterior): Endo 2.7 ± 0.8 / Meso 6.5 ± 0.8 / Ecto 1.3 ± 0.6 | Est: 178.2 ± 4.5 cm, Sentado: 93.7 ± 2.8 cm, Biacr: 41.8 ± 1.4 cm, Bicr: 29.2 ± 1.2 cm.",
  morphologicalKeys: [
    "Endo: 2.7 (±0.8) | Meso: 6.5 (±0.8) | Ecto: 1.3 (±0.6)",
    "Estatura: 178.2 ± 4.5 cm (173.7–182.7)",
    "Alt. sentado: 93.7 ± 2.8 cm (IC 52.6% / IRMI 90.2%)",
    "Biacr: 41.8 ± 1.4 / Bicr: 29.2 ± 1.2 cm (IAI 69.9%)"
  ]
}, {
  id: "m_rugby_urba_ala",
  name: "RUGBY (URBA) — Ala (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 2.3,
  targetMeso: 6.2,
  targetEcto: 1.7,
  targetFatMin: 8,
  targetFatMax: 12,
  targetImoMin: 4.6,
  targetImoMax: 5.5,
  description: "Referencia Rugby-URBA masculino — Ala: Endo 2.3 ± 0.6 / Meso 6.2 ± 1.0 / Ecto 1.7 ± 0.9 | Est: 175.9 ± 6.9 cm, Sentado: 93.4 ± 3.5 cm, Biacr: 40.9 ± 2.1 cm, Bicr: 28.4 ± 1.0 cm.",
  morphologicalKeys: [
    "Endo: 2.3 (±0.6) | Meso: 6.2 (±1.0) | Ecto: 1.7 (±0.9)",
    "Estatura: 175.9 ± 6.9 cm (169.0–182.8)",
    "Alt. sentado: 93.4 ± 3.5 cm (IC 53.1% / IRMI 88.3%)",
    "Biacr: 40.9 ± 2.1 / Bicr: 28.4 ± 1.0 cm (IAI 69.4%)"
  ]
}, {
  id: "m_rugby_urba_fullback",
  name: "RUGBY (URBA) — Fullback / Zaguero (M)",
  sport: "Rugby",
  sex: "M",
  targetEndo: 2.3,
  targetMeso: 5.6,
  targetEcto: 2.0,
  targetFatMin: 8,
  targetFatMax: 12,
  targetImoMin: 4.4,
  targetImoMax: 5.2,
  description: "Referencia Rugby-URBA masculino — Fullback / Zaguero: Endo 2.3 ± 0.8 / Meso 5.6 ± 0.8 / Ecto 2.0 ± 0.6 | Est: 180.7 ± 4.4 cm, Sentado: 96.8 ± 2.3 cm, Biacr: 40.7 ± 2.0 cm, Bicr: 28.9 ± 1.5 cm.",
  morphologicalKeys: [
    "Endo: 2.3 (±0.8) | Meso: 5.6 (±0.8) | Ecto: 2.0 (±0.6)",
    "Estatura: 180.7 ± 4.4 cm (176.3–185.1)",
    "Alt. sentado: 96.8 ± 2.3 cm (IC 53.6% / IRMI 86.7%)",
    "Biacr: 40.7 ± 2.0 / Bicr: 28.9 ± 1.5 cm (IAI 71.0%)"
  ]
}, {
  id: "m_jiu_jitsu_brasileno_elite",
  name: "JIU-JITSU BRASILEÑO ÉLITE (M)",
  sport: "Jiu-Jitsu Brasileño (BJJ)",
  sex: "M",
  targetEndo: 3.0,
  targetMeso: 5.5,
  targetEcto: 1.7,
  targetFatMin: 9.5,
  targetFatMax: 14.5,
  targetImoMin: 4.5,
  targetImoMax: 5.4,
  description: "Referencia masculina — Jiu-jitsu Brasileño Élite (Endo 3.0 ± 0.8 / Meso 5.5 ± 1.0 / Ecto 1.7 ± 0.6).",
  morphologicalKeys: ["Endo: 3.0 (±0.8)", "Meso: 5.5 (±1.0)", "Ecto: 1.7 (±0.6)"]
}, {
  id: "mx_m_lfa_backs_defensivos",
  name: "FÚTBOL AMERICANO (LFA) — Backs defensivos (M)",
  sport: "Fútbol Americano",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.7,
  targetMeso: 6.4,
  targetEcto: 1.0,
  targetFatMin: 9,
  targetFatMax: 13,
  targetImoMin: 4.6,
  targetImoMax: 5.5,
  description: "Profesionales mexicanos LFA — Backs defensivos (Endo 2.7 ± 0.8 / Meso 6.4 ± 0.8 / Ecto 1.0 ± 0.6).",
  morphologicalKeys: ["Endo: 2.7 (±0.8)", "Meso: 6.4 (±0.8)", "Ecto: 1.0 (±0.6)", "Estatura: 175.5 cm"]
}, {
  id: "mx_m_lfa_linieros_defensivos",
  name: "FÚTBOL AMERICANO (LFA) — Linieros defensivos (M)",
  sport: "Fútbol Americano",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 4.6,
  targetMeso: 7.7,
  targetEcto: 0.4,
  targetFatMin: 14,
  targetFatMax: 20,
  targetImoMin: 5.0,
  targetImoMax: 6.2,
  description: "Profesionales mexicanos LFA — Linieros defensivos (Endo 4.6 ± 1.6 / Meso 7.7 ± 1.2 / Ecto 0.4 ± 0.4).",
  morphologicalKeys: ["Endo: 4.6 (±1.6)", "Meso: 7.7 (±1.2)", "Ecto: 0.4 (±0.4)", "Estatura: 183.4 cm"]
}, {
  id: "mx_m_lfa_apoyadores",
  name: "FÚTBOL AMERICANO (LFA) — Apoyadores (M)",
  sport: "Fútbol Americano",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 3.4,
  targetMeso: 7.1,
  targetEcto: 0.7,
  targetFatMin: 11,
  targetFatMax: 16,
  targetImoMin: 4.8,
  targetImoMax: 5.8,
  description: "Profesionales mexicanos LFA — Apoyadores (Endo 3.4 ± 1.0 / Meso 7.1 ± 1.0 / Ecto 0.7 ± 0.4).",
  morphologicalKeys: ["Endo: 3.4 (±1.0)", "Meso: 7.1 (±1.0)", "Ecto: 0.7 (±0.4)", "Estatura: 179.6 cm"]
}, {
  id: "mx_m_lfa_linieros_ofensivos",
  name: "FÚTBOL AMERICANO (LFA) — Linieros ofensivos (M)",
  sport: "Fútbol Americano",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 6.4,
  targetMeso: 8.3,
  targetEcto: 0.2,
  targetFatMin: 18,
  targetFatMax: 26,
  targetImoMin: 5.2,
  targetImoMax: 6.5,
  description: "Profesionales mexicanos LFA — Linieros ofensivos (Endo 6.4 ± 1.3 / Meso 8.3 ± 1.3 / Ecto 0.2 ± 0.1).",
  morphologicalKeys: ["Endo: 6.4 (±1.3)", "Meso: 8.3 (±1.3)", "Ecto: 0.2 (±0.1)", "Estatura: 185.0 cm"]
}, {
  id: "mx_m_lfa_mariscales_campo",
  name: "FÚTBOL AMERICANO (LFA) — Mariscales de campo (M)",
  sport: "Fútbol Americano",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 3.7,
  targetMeso: 6.2,
  targetEcto: 1.0,
  targetFatMin: 11,
  targetFatMax: 16,
  targetImoMin: 4.5,
  targetImoMax: 5.4,
  description: "Profesionales mexicanos LFA — Mariscales de campo (Endo 3.7 ± 1.7 / Meso 6.2 ± 1.2 / Ecto 1.0 ± 0.7).",
  morphologicalKeys: ["Endo: 3.7 (±1.7)", "Meso: 6.2 (±1.2)", "Ecto: 1.0 (±0.7)", "Estatura: 175.9 cm"]
}, {
  id: "mx_m_lfa_corredores",
  name: "FÚTBOL AMERICANO (LFA) — Corredores (M)",
  sport: "Fútbol Americano",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 3.1,
  targetMeso: 6.6,
  targetEcto: 0.8,
  targetFatMin: 9.5,
  targetFatMax: 14,
  targetImoMin: 4.7,
  targetImoMax: 5.6,
  description: "Profesionales mexicanos LFA — Corredores (Endo 3.1 ± 1.2 / Meso 6.6 ± 0.7 / Ecto 0.8 ± 0.6).",
  morphologicalKeys: ["Endo: 3.1 (±1.2)", "Meso: 6.6 (±0.7)", "Ecto: 0.8 (±0.6)", "Estatura: 173.9 cm"]
}, {
  id: "mx_m_lfa_receptores_abiertos",
  name: "FÚTBOL AMERICANO (LFA) — Receptores abiertos (M)",
  sport: "Fútbol Americano",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.7,
  targetMeso: 5.9,
  targetEcto: 1.4,
  targetFatMin: 8.5,
  targetFatMax: 12.5,
  targetImoMin: 4.5,
  targetImoMax: 5.3,
  description: "Profesionales mexicanos LFA — Receptores abiertos (Endo 2.7 ± 1.0 / Meso 5.9 ± 0.6 / Ecto 1.4 ± 0.6).",
  morphologicalKeys: ["Endo: 2.7 (±1.0)", "Meso: 5.9 (±0.6)", "Ecto: 1.4 (±0.6)", "Estatura: 177.8 cm"]
}, {
  id: "mx_m_mexfut_pro_delantero",
  name: "FÚTBOL PROFESIONAL (Mexfut-Pro) — Delantero (M)",
  sport: "Fútbol",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.2,
  targetMeso: 5.6,
  targetEcto: 2.1,
  targetFatMin: 7.5,
  targetFatMax: 11.5,
  targetImoMin: 4.3,
  targetImoMax: 5.2,
  description: "Fútbol profesional mexicano Mexfut-Pro (n=64) — Delantero: Endo 2.2 ± 0.7 / Meso 5.6 ± 1.0 / Ecto 2.1 ± 0.8 | Est: 175.7 ± 6.2 cm, Masa: 74.0 ± 7.2 kg.",
  morphologicalKeys: [
    "Endo: 2.2 (±0.7) | Meso: 5.6 (±1.0) | Ecto: 2.1 (±0.8)",
    "Est: 175.7 ± 6.2 cm | Sentado: 93.7 ± 3.8 cm",
    "IC 53.3% / IRMI 87.5% / LREI 55.8% / Crural 83.7%",
    "LRES 44.8% / IB 78.3% / IAI 68.5% / Pie 15.2%"
  ]
}, {
  id: "mx_m_mexfut_pro_medio_ofensivo",
  name: "FÚTBOL PROFESIONAL (Mexfut-Pro) — Medio Ofensivo (M)",
  sport: "Fútbol",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.0,
  targetMeso: 5.5,
  targetEcto: 2.2,
  targetFatMin: 7.5,
  targetFatMax: 11.0,
  targetImoMin: 4.3,
  targetImoMax: 5.2,
  description: "Fútbol profesional mexicano Mexfut-Pro (n=19) — Medio Ofensivo: Endo 2.0 ± 0.7 / Meso 5.5 ± 1.1 / Ecto 2.2 ± 0.8 | Est: 173.5 ± 5.4 cm, Masa: 70.4 ± 5.3 kg.",
  morphologicalKeys: [
    "Endo: 2.0 (±0.7) | Meso: 5.5 (±1.1) | Ecto: 2.2 (±0.8)",
    "Est: 173.5 ± 5.4 cm | Sentado: 92.2 ± 3.4 cm",
    "IC 53.1% / IRMI 88.2% / LREI 55.1% / Crural 83.3%",
    "LRES 45.4% / IB 78.9% / IAI 68.2% / Pie 15.3%"
  ]
}, {
  id: "mx_m_mexfut_pro_medio",
  name: "FÚTBOL PROFESIONAL (Mexfut-Pro) — Medio (M)",
  sport: "Fútbol",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.2,
  targetMeso: 5.3,
  targetEcto: 2.2,
  targetFatMin: 7.5,
  targetFatMax: 11.5,
  targetImoMin: 4.3,
  targetImoMax: 5.1,
  description: "Fútbol profesional mexicano Mexfut-Pro (n=62) — Medio: Endo 2.2 ± 0.6 / Meso 5.3 ± 0.8 / Ecto 2.2 ± 0.8 | Est: 173.5 ± 5.7 cm, Masa: 70.7 ± 6.2 kg.",
  morphologicalKeys: [
    "Endo: 2.2 (±0.6) | Meso: 5.3 (±0.8) | Ecto: 2.2 (±0.8)",
    "Est: 173.5 ± 5.7 cm | Sentado: 92.1 ± 3.7 cm",
    "IC 53.1% / IRMI 88.4% / LREI 55.4% / Crural 83.3%",
    "LRES 45.1% / IB 78.2% / IAI 69.2% / Pie 15.3%"
  ]
}, {
  id: "mx_m_mexfut_pro_medio_defensivo",
  name: "FÚTBOL PROFESIONAL (Mexfut-Pro) — Medio Defensivo (M)",
  sport: "Fútbol",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.4,
  targetMeso: 5.6,
  targetEcto: 2.0,
  targetFatMin: 8.0,
  targetFatMax: 11.5,
  targetImoMin: 4.4,
  targetImoMax: 5.2,
  description: "Fútbol profesional mexicano Mexfut-Pro (n=21) — Medio Defensivo: Endo 2.4 ± 0.6 / Meso 5.6 ± 0.8 / Ecto 2.0 ± 0.7 | Est: 175.0 ± 5.8 cm, Masa: 73.9 ± 5.8 kg.",
  morphologicalKeys: [
    "Endo: 2.4 (±0.6) | Meso: 5.6 (±0.8) | Ecto: 2.0 (±0.7)",
    "Est: 175.0 ± 5.8 cm | Sentado: 93.5 ± 2.7 cm",
    "IC 53.4% / IRMI 87.2% / LREI 55.4% / Crural 84.1%",
    "LRES 45.1% / IB 77.2% / IAI 68.6% / Pie 15.3%"
  ]
}, {
  id: "mx_m_mexfut_pro_defensa_central",
  name: "FÚTBOL PROFESIONAL (Mexfut-Pro) — Defensa Central (M)",
  sport: "Fútbol",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.2,
  targetMeso: 5.2,
  targetEcto: 2.5,
  targetFatMin: 7.5,
  targetFatMax: 11.5,
  targetImoMin: 4.3,
  targetImoMax: 5.1,
  description: "Fútbol profesional mexicano Mexfut-Pro (n=48) — Defensa Central: Endo 2.2 ± 0.7 / Meso 5.2 ± 0.9 / Ecto 2.5 ± 0.9 | Est: 182.0 ± 6.0 cm, Masa: 79.4 ± 6.4 kg.",
  morphologicalKeys: [
    "Endo: 2.2 (±0.7) | Meso: 5.2 (±0.9) | Ecto: 2.5 (±0.9)",
    "Est: 182.0 ± 6.0 cm | Sentado: 96.2 ± 3.5 cm",
    "IC 52.9% / IRMI 89.2% / LREI 55.6% / Crural 85.1%",
    "LRES 45.1% / IB 78.9% / IAI 70.0% / Pie 15.2%"
  ]
}, {
  id: "mx_m_mexfut_pro_defensa_lateral",
  name: "FÚTBOL PROFESIONAL (Mexfut-Pro) — Defensa Lateral (M)",
  sport: "Fútbol",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.1,
  targetMeso: 5.6,
  targetEcto: 2.1,
  targetFatMin: 7.5,
  targetFatMax: 11.0,
  targetImoMin: 4.4,
  targetImoMax: 5.2,
  description: "Fútbol profesional mexicano Mexfut-Pro (n=38) — Defensa Lateral: Endo 2.1 ± 0.6 / Meso 5.6 ± 0.8 / Ecto 2.1 ± 0.8 | Est: 175.9 ± 5.3 cm, Masa: 74.1 ± 6.1 kg.",
  morphologicalKeys: [
    "Endo: 2.1 (±0.6) | Meso: 5.6 (±0.8) | Ecto: 2.1 (±0.8)",
    "Est: 175.9 ± 5.3 cm | Sentado: 93.7 ± 2.8 cm",
    "IC 53.3% / IRMI 87.7% / LREI 55.8% / Crural 83.9%",
    "LRES 45.1% / IB 79.0% / IAI 70.3% / Pie 15.3%"
  ]
}, {
  id: "mx_m_mexfut_pro_portero",
  name: "FÚTBOL PROFESIONAL (Mexfut-Pro) — Portero (M)",
  sport: "Fútbol",
  category: "Deporte/México (Masculino)",
  sex: "M",
  origin: "mexico",
  targetEndo: 2.7,
  targetMeso: 5.4,
  targetEcto: 2.2,
  targetFatMin: 8.5,
  targetFatMax: 12.5,
  targetImoMin: 4.4,
  targetImoMax: 5.2,
  description: "Fútbol profesional mexicano Mexfut-Pro (n=38) — Portero: Endo 2.7 ± 0.7 / Meso 5.4 ± 0.7 / Ecto 2.2 ± 0.6 | Est: 183.3 ± 4.2 cm, Envergadura: 186.6 ± 4.8 cm, Masa: 82.6 ± 4.9 kg.",
  morphologicalKeys: [
    "Endo: 2.7 (±0.7) | Meso: 5.4 (±0.7) | Ecto: 2.2 (±0.6)",
    "Est: 183.3 ± 4.2 cm | Env: 186.6 ± 4.8 cm (101.8%)",
    "IC 52.6% / IRMI 89.9% / LREI 56.0% / Crural 83.5%",
    "LRES 45.4% / IB 79.5% / IAI 70.0% / Pie 15.2%"
  ]
}, ...MEXICO_SPORT_PROFILES];
/**
* Convierte un perfil ISAK en las posiciones de los 15 puntos anatómicos (A-N) de la grilla 2D.
* Esto conecta de forma directa las medidas científicas con la representación visual en papel milimetrado.
*/
export function syncLandmarksFromIsak(p: IsakProfile): Record<LandmarkId, Point2D> {
  const stature = p.stature || 0;
  if (stature < CONSTANTES.VALIDACION.BASICAS.stature.min) return {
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
  const baseKneeY = p.tibialeLatHeight && p.tibialeLatHeight > 15 ? p.tibialeLatHeight : Number((stature * .285).toFixed(1));
  const ankleY = Math.max(6, Math.min(10, baseKneeY * .2));
  const kneeY = p.tibMedSphyrionTib && p.tibMedSphyrionTib > 15 ? Number((ankleY + p.tibMedSphyrionTib).toFixed(1)) : baseKneeY;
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
* Cálculo de las 10 Fórmulas de Masa Grasa Antropométricas:
* 1. Faulkner (1968) [Σ4]
* 2. Durnin & Womersley (1974) [Σ4 Siri]
* 3. Sloan, Burt & Blyth (1962/1967) [Brozek]
* 4. Wilmore & Behnke (1969/1970) [Siri]
* 5. Jackson & Pollock (1978/1980) [Siri]
* 6. Lewis (1978) [Siri - Sólo mujeres]
* 7. Thorland (1984) [Siri - Requiere definir Sexo]
* 8. Forsyth (1973) [Siri - Sólo hombres]
* 9. Yuhasz (1962 / Carter) [Requiere definir Sexo]
* 10. Slaughter et al. (1988) (8 años-18 años) [Σ2 Tríceps + Subescapular]
*/
export function computeFatFormulas(
  p: IsakProfile,
  slaughterEthnicity: SlaughterEthnicity = "white",
  slaughterMaturation: SlaughterMaturationStage = "auto"
): FatFormulaResult[] {
  const E = CONSTANTES.ECUACIONES_GRASA;
  const mass = isValidPositive(p.bodyMass) ? p.bodyMass : 0;
  const effectiveAge = getEffectiveChronologicalAge(p);
  const hasExplicitAge = isValidPositive(effectiveAge);
  const isMale = p.sex === "M";
  const iliacCrestVal = isValidPositive(p.iliacCrest) ? p.iliacCrest : 0;

  // 1. Faulkner (1968): Σ4 (Tríceps + Subescapular + Supraespinal + Abdominal)
  const faulknerSkinfolds = [
    { name: "Tríceps", val: p.triceps },
    { name: "Subescapular", val: p.subscapular },
    { name: "Supraespinal", val: p.supraspinale },
    { name: "Abdominal", val: p.abdominal }
  ];
  const faulknerMissingList = faulknerSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) faulknerMissingList.push("Masa Corporal");
  const faulknerAvailable = faulknerMissingList.length === 0;
  let faulknerPercent = 0;
  let faulknerKg = 0;
  if (faulknerAvailable) {
    const sum4 = p.triceps + p.subscapular + p.supraspinale + p.abdominal;
    const faul = CONSTANTES.MODELO_4C.FAULKNER_1968;
    faulknerPercent = isMale ? sum4 * faul.PENDIENTE_H + faul.INTERCEPTO_H : sum4 * faul.PENDIENTE_M + faul.INTERCEPTO_M;
    faulknerKg = mass * faulknerPercent / 100;
  }

  // 2. Durnin & Womersley (1974): 16-72 años (requiere edad real para coeficientes c y m)
  const durninSkinfolds = [
    { name: "Tríceps", val: p.triceps },
    { name: "Bíceps", val: p.biceps },
    { name: "Subescapular", val: p.subscapular },
    { name: "Cresta ilíaca", val: iliacCrestVal }
  ];
  const durninApplicable = !hasExplicitAge || (effectiveAge >= E.DURNIN_WOMERSLEY_1974.EDAD_MIN && effectiveAge <= E.DURNIN_WOMERSLEY_1974.EDAD_MAX);
  const durninMissingList = durninSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) durninMissingList.push("Masa Corporal");
  if (!hasExplicitAge) durninMissingList.push("Edad (sin asumir 25 años)");
  const durninAvailable = durninMissingList.length === 0;
  let durninDensity = 0;
  let durninPercent = 0;
  let durninKg = 0;
  if (durninAvailable) {
    const age = effectiveAge;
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
    durninKg = mass * durninPercent / 100;
  }

  // 2. Sloan, Burt & Blyth (1962/1967): hombres 18-26, mujeres 17-25
  const sloanSkinfolds = isMale
    ? [{ name: "Muslo anterior", val: p.frontThigh }, { name: "Subescapular", val: p.subscapular }]
    : [{ name: "Cresta ilíaca", val: iliacCrestVal }, { name: "Tríceps", val: p.triceps }];
  const sloanMinAge = isMale ? E.SLOAN_1962_1967.HOMBRES_MIN : E.SLOAN_1962_1967.MUJERES_MIN;
  const sloanMaxAge = isMale ? E.SLOAN_1962_1967.HOMBRES_MAX : E.SLOAN_1962_1967.MUJERES_MAX;
  const sloanApplicable = !hasExplicitAge || (effectiveAge >= sloanMinAge && effectiveAge <= sloanMaxAge);
  const sloanMissingList = sloanSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) sloanMissingList.push("Masa Corporal");
  if (!hasExplicitAge) sloanMissingList.push("Edad (sin asumir 25 años)");
  const sloanAvailable = sloanMissingList.length === 0;
  let sloanDensity = 0;
  let sloanPercent = 0;
  let sloanKg = 0;
  if (sloanAvailable) {
    if (isMale) sloanDensity = 1.1043 - .001327 * p.frontThigh - .00131 * p.subscapular;
    else sloanDensity = 1.0764 - 81e-5 * iliacCrestVal - 88e-5 * p.triceps;
    sloanPercent = 457 / sloanDensity - 414.2;
    sloanKg = mass * sloanPercent / 100;
  }

  // 3. Wilmore & Behnke (1969/1970): hombres 18-29, mujeres 17-38
  const wilmoreSkinfolds = isMale
    ? [{ name: "Abdominal", val: p.abdominal }, { name: "Muslo anterior", val: p.frontThigh }]
    : [{ name: "Subescapular", val: p.subscapular }, { name: "Tríceps", val: p.triceps }, { name: "Muslo anterior", val: p.frontThigh }];
  const wilmoreMinAge = isMale ? E.WILMORE_BEHNKE_1969_1970.HOMBRES_MIN : E.WILMORE_BEHNKE_1969_1970.MUJERES_MIN;
  const wilmoreMaxAge = isMale ? E.WILMORE_BEHNKE_1969_1970.HOMBRES_MAX : E.WILMORE_BEHNKE_1969_1970.MUJERES_MAX;
  const wilmoreApplicable = !hasExplicitAge || (effectiveAge >= wilmoreMinAge && effectiveAge <= wilmoreMaxAge);
  const wilmoreMissingList = wilmoreSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) wilmoreMissingList.push("Masa Corporal");
  if (!hasExplicitAge) wilmoreMissingList.push("Edad (sin asumir 25 años)");
  const wilmoreAvailable = wilmoreMissingList.length === 0;
  let wilmoreDensity = 0;
  let wilmorePercent = 0;
  let wilmoreKg = 0;
  if (wilmoreAvailable) {
    if (isMale) wilmoreDensity = 1.08543 - 886e-6 * p.abdominal - 4e-4 * p.frontThigh;
    else wilmoreDensity = 1.06234 - 68e-5 * p.subscapular - 39e-5 * p.triceps - 25e-5 * p.frontThigh;
    wilmorePercent = 495 / wilmoreDensity - 450;
    wilmoreKg = mass * wilmorePercent / 100;
  }

  // 4. Jackson & Pollock (1978/1980): 18-61 años (requiere edad real en la ecuación)
  const jpSkinfolds = isMale
    ? [{ name: "Pectoral", val: p.pectoral }, { name: "Abdominal", val: p.abdominal }, { name: "Muslo anterior", val: p.frontThigh }]
    : [{ name: "Tríceps", val: p.triceps }, { name: "Cresta ilíaca", val: iliacCrestVal }, { name: "Muslo anterior", val: p.frontThigh }];
  const jpApplicable = !hasExplicitAge || (effectiveAge >= E.JACKSON_POLLOCK_1978_1980.EDAD_MIN && effectiveAge <= E.JACKSON_POLLOCK_1978_1980.EDAD_MAX);
  const jpMissingList = jpSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) jpMissingList.push("Masa Corporal");
  if (!hasExplicitAge) jpMissingList.push("Edad (sin asumir 25 años)");
  const jpAvailable = jpMissingList.length === 0;
  let jpDensity = 0;
  let jpPercent = 0;
  let jpKg = 0;
  if (jpAvailable) {
    const age = effectiveAge;
    if (isMale) {
      const sum3 = p.pectoral + p.abdominal + p.frontThigh;
      jpDensity = 1.10938 - 8267e-7 * sum3 + 16e-7 * Math.pow(sum3, 2) - 2574e-7 * age;
    } else {
      const sum3 = p.triceps + iliacCrestVal + p.frontThigh;
      jpDensity = 1.0994921 - 9929e-7 * sum3 + 23e-7 * Math.pow(sum3, 2) - 1392e-7 * age;
    }
    jpPercent = 495 / jpDensity - 450;
    jpKg = mass * jpPercent / 100;
  }

  // 5. Lewis (1978): solo mujeres
  const lewisApplicable = !isMale;
  const lewisSkinfolds = [
    { name: "Tríceps", val: p.triceps },
    { name: "Subescapular", val: p.subscapular }
  ];
  const lewisMissingList = lewisSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) lewisMissingList.push("Masa Corporal");
  const lewisAvailable = lewisMissingList.length === 0;
  let lewisDensity = 0;
  let lewisPercent = 0;
  let lewisKg = 0;
  if (lewisAvailable) {
    lewisDensity = 1.087 - 89e-5 * p.triceps - 57e-5 * p.subscapular;
    lewisPercent = 495 / lewisDensity - 450;
    lewisKg = mass * lewisPercent / 100;
  }

  // 6. Thorland (1984): 14-22 años
  const thorlandSkinfolds = isMale
    ? [{ name: "Tríceps", val: p.triceps }, { name: "Subescapular", val: p.subscapular }, { name: "Axilar", val: p.axillary }]
    : [{ name: "Tríceps", val: p.triceps }, { name: "Subescapular", val: p.subscapular }, { name: "Cresta ilíaca", val: iliacCrestVal }];
  const thorlandApplicable = !hasExplicitAge || (effectiveAge >= E.THORLAND_1984.EDAD_MIN && effectiveAge <= E.THORLAND_1984.EDAD_MAX);
  const thorlandMissingList = thorlandSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) thorlandMissingList.push("Masa Corporal");
  if (!hasExplicitAge) thorlandMissingList.push("Edad (sin asumir 25 años)");
  const thorlandAvailable = thorlandMissingList.length === 0;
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
    thorlandKg = mass * thorlandPercent / 100;
  }

  // 7. Forsyth (1973): solo hombres
  const forsythApplicable = isMale;
  const forsythSkinfolds = [
    { name: "Subescapular", val: p.subscapular },
    { name: "Abdominal", val: p.abdominal }
  ];
  const forsythMissingList = forsythSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) forsythMissingList.push("Masa Corporal");
  const forsythAvailable = forsythMissingList.length === 0;
  let forsythDensity = 0;
  let forsythPercent = 0;
  let forsythKg = 0;
  if (forsythAvailable) {
    forsythDensity = 1.103 - .00168 * p.subscapular - .00127 * p.abdominal;
    forsythPercent = 495 / forsythDensity - 450;
    forsythKg = mass * forsythPercent / 100;
  }

  // 8. Yuhasz (1962 / Carter)
  const yuhaszSkinfolds = [
    { name: "Tríceps", val: p.triceps },
    { name: "Subescapular", val: p.subscapular },
    { name: "Supraespinal", val: p.supraspinale },
    { name: "Abdominal", val: p.abdominal },
    { name: "Muslo anterior", val: p.frontThigh },
    { name: "Pantorrilla medial", val: p.medialCalf }
  ];
  const yuhaszMissingList = yuhaszSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) yuhaszMissingList.push("Masa Corporal");
  const yuhaszAvailable = yuhaszMissingList.length === 0;
  let yuhaszPercent = 0;
  let yuhaszKg = 0;
  if (yuhaszAvailable) {
    const sum6 = p.triceps + p.subscapular + p.supraspinale + p.abdominal + p.frontThigh + p.medialCalf;
    if (isMale) yuhaszPercent = .1051 * sum6 + 2.585;
    else yuhaszPercent = .1548 * sum6 + 3.58;
    yuhaszKg = mass * yuhaszPercent / 100;
  }

  // 9. Slaughter et al. (1988): 8-18 años
  const slaughterSkinfolds = [
    { name: "Tríceps", val: p.triceps },
    { name: "Subescapular", val: p.subscapular }
  ];
  const sum2Slaughter = (isValidPositive(p.triceps) ? p.triceps : 0) + (isValidPositive(p.subscapular) ? p.subscapular : 0);
  const slaughterIsAbove35 = sum2Slaughter > 35;
  const slaughterInterceptInfo = computeSlaughterIntercept(slaughterEthnicity, effectiveAge, slaughterMaturation);
  const slaughterAgeOutOfRange = hasExplicitAge && (effectiveAge < E.SLAUGHTER_1988.EDAD_MIN || effectiveAge > E.SLAUGHTER_1988.EDAD_MAX);
  const slaughterApplicable = !slaughterAgeOutOfRange;
  const slaughterNeedsAgeForTanner = !hasExplicitAge && isMale && !slaughterIsAbove35 && slaughterMaturation === "auto";
  const slaughterMissingList = slaughterSkinfolds.filter(s => !isValidPositive(s.val)).map(s => s.name);
  if (mass <= 0) slaughterMissingList.push("Masa Corporal");
  if (slaughterNeedsAgeForTanner) slaughterMissingList.push("Edad (o estadio Tanner)");
  const slaughterAvailable = slaughterMissingList.length === 0;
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
    slaughterKg = mass * slaughterPercent / 100;
  }
  const slaughterEthnicityLabel = slaughterEthnicity === "black" ? "Etnia Negra" : "Etnia Blanca";
  let slaughterNotes = `Σ2 (Tríceps + Subescapular): ${Number(sum2Slaughter.toFixed(1))} mm (${slaughterIsAbove35 ? "> 35 mm" : "≤ 35 mm"})`;
  if (!slaughterIsAbove35 && isMale) {
    slaughterNotes += ` · ${slaughterEthnicityLabel} · ${slaughterInterceptInfo.stageLabel} (${slaughterInterceptInfo.tannerLabel}) · I = ${slaughterInterceptInfo.intercept}`;
  }
  if (!hasExplicitAge) slaughterNotes += " (Falta edad; rango válido 8–18 años)";
  else if (slaughterAgeOutOfRange) slaughterNotes += " (Fuera de rango: solo 8–18 años)";

  return [{
    id: "faulkner",
    name: "Faulkner (1968)",
    equationType: "Σ4",
    population: "Deportistas y adultos (ecuación directa de % grasa por sexo)",
    caliper: "Lange / Harpenden",
    notes: "Σ4: Tríceps, Subescapular, Supraespinal, Abdominal",
    applicable: true,
    fatPercent: faulknerAvailable ? Number(faulknerPercent.toFixed(1)) : 0,
    fatKg: faulknerAvailable ? Number(faulknerKg.toFixed(2)) : 0,
    skinfoldsRequired: ["Tríceps", "Subescapular", "Supraespinal", "Abdominal"],
    isAvailable: faulknerAvailable,
    missingSkinfolds: faulknerMissingList,
    belowMinFatWarning: faulknerAvailable && faulknerPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
  }, {
    id: "durnin",
    name: "Durnin & Womersley",
    equationType: "Σ4 (Siri)",
    population: "Población general británica (16-72 años, sedentarios y activos, n=481)",
    caliper: "Harpenden",
    notes: "Σ4: Tríceps, Bíceps, Subescapular, Cresta ilíaca",
    applicable: durninApplicable,
    reasonNotApplicable: !durninApplicable ? `Edad (${effectiveAge} años) fuera de rango aplicable (${E.DURNIN_WOMERSLEY_1974.EDAD_MIN}–${E.DURNIN_WOMERSLEY_1974.EDAD_MAX} años)` : void 0,
    bodyDensity: durninDensity > 0 ? Number(durninDensity.toFixed(4)) : void 0,
    fatPercent: durninAvailable ? Number(durninPercent.toFixed(1)) : 0,
    fatKg: durninAvailable ? Number(durninKg.toFixed(2)) : 0,
    skinfoldsRequired: ["Tríceps", "Bíceps", "Subescapular", "Cresta ilíaca"],
    isAvailable: durninAvailable,
    missingSkinfolds: durninMissingList,
    missingAge: !hasExplicitAge,
    belowMinFatWarning: durninAvailable && durninPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
  }, {
    id: "sloan",
    name: "Sloan, Burt & Blyth",
    equationType: "Brozek",
    population: "Jóvenes universitarios (varones 18-26 a., mujeres 17-25 a.)",
    caliper: "Harpenden",
    notes: isMale ? "Varones: Muslo anterior + Subescapular" : "Mujeres: Cresta ilíaca + Tríceps",
    applicable: sloanApplicable,
    reasonNotApplicable: !sloanApplicable ? `Edad (${effectiveAge} años) fuera de rango aplicable (${sloanMinAge}–${sloanMaxAge} años para ${isMale ? "hombres" : "mujeres"})` : void 0,
    bodyDensity: sloanDensity > 0 ? Number(sloanDensity.toFixed(4)) : void 0,
    fatPercent: sloanAvailable ? Number(sloanPercent.toFixed(1)) : 0,
    fatKg: sloanAvailable ? Number(sloanKg.toFixed(2)) : 0,
    skinfoldsRequired: isMale ? ["Muslo anterior", "Subescapular"] : ["Cresta ilíaca", "Tríceps"],
    isAvailable: sloanAvailable,
    missingSkinfolds: sloanMissingList,
    missingAge: !hasExplicitAge,
    belowMinFatWarning: sloanAvailable && sloanPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
  }, {
    id: "wilmore",
    name: "Wilmore & Behnke",
    equationType: "Siri",
    population: "Adultos jóvenes estadounidenses (varones 18-29 a., mujeres 17-38 a.)",
    caliper: "Lange",
    notes: isMale ? "Varones: Abdominal + Muslo anterior" : "Mujeres: Subescapular + Tríceps + Muslo anterior",
    applicable: wilmoreApplicable,
    reasonNotApplicable: !wilmoreApplicable ? `Edad (${effectiveAge} años) fuera de rango aplicable (${wilmoreMinAge}–${wilmoreMaxAge} años para ${isMale ? "hombres" : "mujeres"})` : void 0,
    bodyDensity: wilmoreDensity > 0 ? Number(wilmoreDensity.toFixed(4)) : void 0,
    fatPercent: wilmoreAvailable ? Number(wilmorePercent.toFixed(1)) : 0,
    fatKg: wilmoreAvailable ? Number(wilmoreKg.toFixed(2)) : 0,
    skinfoldsRequired: isMale ? ["Abdominal", "Muslo anterior"] : ["Subescapular", "Tríceps", "Muslo anterior"],
    isAvailable: wilmoreAvailable,
    missingSkinfolds: wilmoreMissingList,
    missingAge: !hasExplicitAge,
    belowMinFatWarning: wilmoreAvailable && wilmorePercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
  }, {
    id: "jackson",
    name: "Jackson & Pollock",
    equationType: "Siri",
    population: "Adultos caucásicos generales y físicamente activos (18-61 años)",
    caliper: "Lange (validado con Harpenden)",
    notes: isMale ? "Varones: Pectoral + Abdominal + Muslo anterior" : "Mujeres: Tríceps + Cresta ilíaca + Muslo anterior",
    applicable: jpApplicable,
    reasonNotApplicable: !jpApplicable ? `Edad (${effectiveAge} años) fuera de rango aplicable (${E.JACKSON_POLLOCK_1978_1980.EDAD_MIN}–${E.JACKSON_POLLOCK_1978_1980.EDAD_MAX} años)` : void 0,
    bodyDensity: jpDensity > 0 ? Number(jpDensity.toFixed(4)) : void 0,
    fatPercent: jpAvailable ? Number(jpPercent.toFixed(1)) : 0,
    fatKg: jpAvailable ? Number(jpKg.toFixed(2)) : 0,
    skinfoldsRequired: isMale ? ["Pectoral", "Abdominal", "Muslo anterior"] : ["Tríceps", "Cresta ilíaca", "Muslo anterior"],
    isAvailable: jpAvailable,
    missingSkinfolds: jpMissingList,
    missingAge: !hasExplicitAge,
    belowMinFatWarning: jpAvailable && jpPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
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
    fatPercent: lewisAvailable ? Number(lewisPercent.toFixed(1)) : 0,
    fatKg: lewisAvailable ? Number(lewisKg.toFixed(2)) : 0,
    skinfoldsRequired: ["Tríceps", "Subescapular"],
    isAvailable: lewisAvailable,
    missingSkinfolds: lewisMissingList,
    belowMinFatWarning: lewisAvailable && lewisPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
  }, {
    id: "thorland",
    name: "Thorland",
    equationType: "Siri",
    population: "Atletas adolescentes y jóvenes de competencia y élite (14-22 años)",
    caliper: "Lange",
    notes: isMale ? "Varones Σ3: Tríceps + Subescapular + Axilar" : "Mujeres Σ3: Tríceps + Subescapular + Cresta ilíaca",
    applicable: thorlandApplicable,
    reasonNotApplicable: !thorlandApplicable ? `Edad (${effectiveAge} años) fuera de rango aplicable (${E.THORLAND_1984.EDAD_MIN}–${E.THORLAND_1984.EDAD_MAX} años)` : void 0,
    bodyDensity: thorlandDensity > 0 ? Number(thorlandDensity.toFixed(4)) : void 0,
    fatPercent: thorlandAvailable ? Number(thorlandPercent.toFixed(1)) : 0,
    fatKg: thorlandAvailable ? Number(thorlandKg.toFixed(2)) : 0,
    skinfoldsRequired: isMale ? ["Tríceps", "Subescapular", "Axilar"] : ["Tríceps", "Subescapular", "Cresta ilíaca"],
    isAvailable: thorlandAvailable,
    missingSkinfolds: thorlandMissingList,
    missingAge: !hasExplicitAge,
    belowMinFatWarning: thorlandAvailable && thorlandPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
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
    fatPercent: forsythAvailable ? Number(forsythPercent.toFixed(1)) : 0,
    fatKg: forsythAvailable ? Number(forsythKg.toFixed(2)) : 0,
    skinfoldsRequired: ["Subescapular", "Abdominal"],
    isAvailable: forsythAvailable,
    missingSkinfolds: forsythMissingList,
    belowMinFatWarning: forsythAvailable && forsythPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
  }, {
    id: "yuhasz",
    name: "Yuhasz",
    equationType: "Carter",
    population: "Atletas universitarios (adaptado por Carter)",
    caliper: "Harpenden / Lange",
    notes: "Requiere definir Sexo",
    applicable: true,
    fatPercent: yuhaszAvailable ? Number(yuhaszPercent.toFixed(1)) : 0,
    fatKg: yuhaszAvailable ? Number(yuhaszKg.toFixed(2)) : 0,
    skinfoldsRequired: ["Tríceps", "Subescapular", "Supraespinal", "Abdominal", "Muslo anterior", "Pantorrilla medial"],
    isAvailable: yuhaszAvailable,
    missingSkinfolds: yuhaszMissingList,
    belowMinFatWarning: yuhaszAvailable && yuhaszPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC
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
    applicable: slaughterApplicable,
    reasonNotApplicable: !slaughterApplicable ? `Edad (${effectiveAge} años) fuera de rango aplicable (${E.SLAUGHTER_1988.EDAD_MIN}–${E.SLAUGHTER_1988.EDAD_MAX} años)` : void 0,
    fatPercent: slaughterAvailable ? Number(slaughterPercent.toFixed(1)) : 0,
    fatKg: slaughterAvailable ? Number(slaughterKg.toFixed(2)) : 0,
    skinfoldsRequired: ["Tríceps", "Subescapular"],
    isAvailable: slaughterAvailable,
    missingSkinfolds: slaughterMissingList,
    missingAge: slaughterNeedsAgeForTanner,
    belowMinFatWarning: slaughterAvailable && slaughterPercent < E.UMBRAL_MIN_FISIOLOGICO_PORC,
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

export interface ProfileValidationResult {
  fieldWarnings: Partial<Record<keyof IsakProfile, string>>;
  relationalWarnings: string[];
  allWarnings: string[];
}

/**
 * Validación de rangos plausibles y coherencia anatómica en toda la app (regla G).
 */
export function validateAnthropometricProfile(p: IsakProfile): ProfileValidationResult {
  const V = CONSTANTES.VALIDACION;
  const fieldWarnings: Partial<Record<keyof IsakProfile, string>> = {};
  const relationalWarnings: string[] = [];

  const skinfoldFields: Array<{ key: keyof IsakProfile; label: string }> = [
    { key: "triceps", label: "Tríceps" },
    { key: "subscapular", label: "Subescapular" },
    { key: "biceps", label: "Bíceps" },
    { key: "pectoral", label: "Pectoral" },
    { key: "axillary", label: "Axilar" },
    { key: "iliacCrest", label: "Cresta ilíaca" },
    { key: "supraspinale", label: "Supraespinal" },
    { key: "abdominal", label: "Abdominal" },
    { key: "frontThigh", label: "Muslo frontal" },
    { key: "medialCalf", label: "Pantorrilla medial" },
  ];

  for (const sf of skinfoldFields) {
    const raw = Number(p[sf.key]);
    if (Number.isNaN(raw)) continue;
    if (raw < 0) {
      fieldWarnings[sf.key] = `${sf.label}: valor negativo no válido (${raw} mm).`;
    } else if (raw > 0 && raw < V.PLIEGUES_MM.UMBRAL_CM) {
      fieldWarnings[sf.key] = `${sf.label} (${raw} mm) parece estar en cm en vez de mm (rango ${V.PLIEGUES_MM.MIN}–${V.PLIEGUES_MM.MAX} mm).`;
    } else if (raw > V.PLIEGUES_MM.MAX) {
      fieldWarnings[sf.key] = `${sf.label} (${raw} mm) supera el rango plausible (${V.PLIEGUES_MM.MIN}–${V.PLIEGUES_MM.MAX} mm).`;
    }
  }

  const checkRangeGroup = (group: Record<string, { min: number; max: number; label: string; unit: string }>) => {
    for (const [k, spec] of Object.entries(group)) {
      const key = k as keyof IsakProfile;
      const raw = Number(p[key]);
      if (Number.isNaN(raw)) continue;
      if (raw < 0) {
        fieldWarnings[key] = `${spec.label}: valor negativo no válido (${raw} ${spec.unit}).`;
      } else if (raw > 0 && (raw < spec.min || raw > spec.max)) {
        fieldWarnings[key] = `${spec.label} (${raw} ${spec.unit}) fuera de rango plausible (${spec.min}–${spec.max} ${spec.unit}).`;
      }
    }
  };

  checkRangeGroup(V.BASICAS);
  checkRangeGroup(V.PERIMETROS_CM);
  checkRangeGroup(V.LONGITUDES_CM);
  checkRangeGroup(V.DIAMETROS_CM);

  if (isValidPositive(p.humeral) && isValidPositive(p.femoral) && p.humeral >= p.femoral) {
    const msg = `Diámetro humeral (${p.humeral} cm) ≥ femoral (${p.femoral} cm): revisa ambos diámetros.`;
    relationalWarnings.push(msg);
    if (!fieldWarnings.humeral) fieldWarnings.humeral = msg;
  }

  if (isValidPositive(p.sittingHeight) && isValidPositive(p.stature)) {
    const ratio = p.sittingHeight / p.stature;
    if (ratio < V.RATIO_SENTADO_ESTATURA_MIN || ratio > V.RATIO_SENTADO_ESTATURA_MAX) {
      const msg = `Talla sentado / estatura = ${ratio.toFixed(2)} fuera de rango fisiológico (${V.RATIO_SENTADO_ESTATURA_MIN.toFixed(2)}–${V.RATIO_SENTADO_ESTATURA_MAX.toFixed(2)}).`;
      relationalWarnings.push(msg);
      if (!fieldWarnings.sittingHeight) fieldWarnings.sittingHeight = msg;
    }
  }

  const allWarnings = Array.from(new Set([...Object.values(fieldWarnings).filter((w): w is string => Boolean(w)), ...relationalWarnings]));
  return { fieldWarnings, relationalWarnings, allWarnings };
}

