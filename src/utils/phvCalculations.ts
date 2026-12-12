import { PhvResult } from '../types/anthropometry';
import { CONSTANTES } from './isakCalculations';
export type { PhvResult };

export interface PhvInput {
  sex?: 'M' | 'F';
  stature?: number;
  bodyMass?: number;
  age?: number;
  sittingHeight?: number;
  legLength?: number;
  measurementDate?: string;
  birthDate?: string;
}

const isPositiveFinite = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0;

/**
 * Velocidad Pico de Crecimiento (VPC / Maturity Offset) — Mirwald et al. (2002) (función Tt)
 * - Válido únicamente entre 8 y 18 años.
 * - Sin valores por defecto internos (edad, estatura, masa o talla sentado).
 * - Error estándar del método: ± 0.57 años (estimación, no es un diagnóstico).
 */
export function computePhv(input: PhvInput): PhvResult {
  const M = CONSTANTES.MIRWALD_2002;
  const sex = input.sex === 'F' ? 'F' : input.sex === 'M' ? 'M' : null;
  let age = input.age;
  if (input.measurementDate && input.birthDate) {
    const m = new Date(input.measurementDate);
    const b = new Date(input.birthDate);
    if (!isNaN(m.getTime()) && !isNaN(b.getTime())) {
      const diffMs = m.getTime() - b.getTime();
      if (diffMs >= 0) age = Number((diffMs / 315576e5).toFixed(2));
    }
  }

  const missingFields: string[] = [];
  if (!sex) missingFields.push('Sexo');
  if (!isPositiveFinite(age)) missingFields.push('Edad');
  if (!isPositiveFinite(input.stature)) missingFields.push('Estatura');
  if (!isPositiveFinite(input.bodyMass)) missingFields.push('Masa Corporal');
  if (!isPositiveFinite(input.sittingHeight)) missingFields.push('Talla Sentado');

  if (missingFields.length > 0 || !sex || !isPositiveFinite(age) || !isPositiveFinite(input.stature) || !isPositiveFinite(input.bodyMass) || !isPositiveFinite(input.sittingHeight)) {
    return {
      maturityOffset: 0,
      predictedPhvAge: 0,
      maturityStatus: 'Pre-PHV',
      statusBadge: 'Pendiente de datos',
      statusColor: 'bg-slate-100 text-slate-700 border-slate-300',
      statusDescription: 'Faltan datos obligatorios para estimar la velocidad pico de crecimiento.',
      terms: {},
      legLength: 0,
      sittingHeight: isPositiveFinite(input.sittingHeight) ? input.sittingHeight : 0,
      stature: isPositiveFinite(input.stature) ? input.stature : 0,
      bodyMass: isPositiveFinite(input.bodyMass) ? input.bodyMass : 0,
      age: isPositiveFinite(age) ? age : 0,
      sex: sex || 'M',
      standardErrorYears: M.ERROR_ESTANDAR_ANOS,
      isValid: false,
      isAgeOutOfRange: false,
      missingFields
    };
  }

  const stature = input.stature;
  const bodyMass = input.bodyMass;
  const sittingHeight = input.sittingHeight;
  const legLength = isPositiveFinite(input.legLength)
    ? input.legLength
    : Number((stature - sittingHeight).toFixed(1));

  if (legLength <= 0) {
    return {
      maturityOffset: 0,
      predictedPhvAge: 0,
      maturityStatus: 'Pre-PHV',
      statusBadge: 'Datos inválidos',
      statusColor: 'bg-amber-100 text-amber-800 border-amber-300',
      statusDescription: 'La estatura debe ser mayor que la talla sentado.',
      terms: {},
      legLength: 0,
      sittingHeight,
      stature,
      bodyMass,
      age,
      sex,
      standardErrorYears: M.ERROR_ESTANDAR_ANOS,
      isValid: false,
      isAgeOutOfRange: false,
      errorMessage: 'La estatura debe ser mayor que la talla sentado.',
      missingFields: ['Longitud de piernas (> 0)']
    };
  }

  if (age < M.EDAD_MIN || age > M.EDAD_MAX) {
    return {
      maturityOffset: 0,
      predictedPhvAge: 0,
      maturityStatus: 'Pre-PHV',
      statusBadge: 'Fuera de rango etario',
      statusColor: 'bg-slate-100 text-slate-700 border-slate-300',
      statusDescription: 'Maturity offset solo válido de 8 a 18 años',
      terms: {},
      legLength,
      sittingHeight,
      stature,
      bodyMass,
      age,
      sex,
      standardErrorYears: M.ERROR_ESTANDAR_ANOS,
      isValid: false,
      isAgeOutOfRange: true,
      errorMessage: 'Maturity offset solo válido de 8 a 18 años',
      missingFields: []
    };
  }

  const weightHeightRatio = (bodyMass / stature) * 100;
  let maturityOffset = 0;
  let terms: Record<string, number>;
  if (sex === 'M') {
    const constant = -9.236;
    const interaction1 = 2708e-7 * (legLength * sittingHeight);
    const interaction2 = -0.001663 * (age * legLength);
    const interaction3 = 0.007216 * (age * sittingHeight);
    const ratioTerm = 0.02292 * weightHeightRatio;
    maturityOffset = constant + interaction1 + interaction2 + interaction3 + ratioTerm;
    terms = {
      constant,
      interaction1,
      interaction2,
      interaction3,
      ratioTerm
    };
  } else {
    const constant = -9.376;
    const interaction1 = 1882e-7 * (legLength * sittingHeight);
    const interaction2 = 0.0022 * (age * legLength);
    const interaction3 = 0.005841 * (age * sittingHeight);
    const interaction4 = -0.002658 * (age * bodyMass);
    const ratioTerm = 0.07693 * weightHeightRatio;
    maturityOffset = constant + interaction1 + interaction2 + interaction3 + interaction4 + ratioTerm;
    terms = {
      constant,
      interaction1,
      interaction2,
      interaction3,
      interaction4,
      ratioTerm
    };
  }

  const roundedOffset = Number(maturityOffset.toFixed(2));
  const predictedPhvAge = Number((age - roundedOffset).toFixed(2));
  let maturityStatus: 'Pre-PHV' | 'Circa-PHV' | 'Post-PHV';
  let statusBadge: string;
  let statusColor: string;
  let statusDescription: string;
  if (roundedOffset < -1) {
    maturityStatus = 'Pre-PHV';
    statusBadge = 'Pre-Pico de Crecimiento (Pre-PHV)';
    statusColor = 'bg-sky-100 text-sky-800 border-sky-300';
    statusDescription = `Estimación orientativa (± ${M.ERROR_ESTANDAR_ANOS} años, no es diagnóstico): faltan aproximadamente ${Math.abs(roundedOffset).toFixed(1)} años para la velocidad máxima de crecimiento.`;
  } else if (roundedOffset >= -1 && roundedOffset <= 1) {
    maturityStatus = 'Circa-PHV';
    statusBadge = 'Pico de Crecimiento Activo (Circa-PHV)';
    statusColor = 'bg-amber-100 text-amber-800 border-amber-300';
    statusDescription = `Estimación orientativa (± ${M.ERROR_ESTANDAR_ANOS} años, no es diagnóstico): fase cercana al pico de crecimiento longitudinal; controlar cargas de impacto.`;
  } else {
    maturityStatus = 'Post-PHV';
    statusBadge = 'Post-Pico de Crecimiento (Post-PHV)';
    statusColor = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    statusDescription = `Estimación orientativa (± ${M.ERROR_ESTANDAR_ANOS} años, no es diagnóstico): han transcurrido ~${roundedOffset.toFixed(1)} años desde el pico de crecimiento.`;
  }

  return {
    maturityOffset: roundedOffset,
    predictedPhvAge,
    maturityStatus,
    statusBadge,
    statusColor,
    statusDescription,
    terms,
    legLength,
    sittingHeight,
    stature,
    bodyMass,
    age,
    sex,
    standardErrorYears: M.ERROR_ESTANDAR_ANOS,
    isValid: !isNaN(maturityOffset) && isFinite(maturityOffset),
    isAgeOutOfRange: false,
    missingFields: []
  };
}

