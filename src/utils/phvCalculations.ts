import { PhvResult } from '../types/anthropometry';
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

export function computePhv(input: PhvInput): PhvResult {
  const sex = input.sex || "M";
  const stature = Math.max(input.stature || 170, 10);
  const bodyMass = Math.max(input.bodyMass || 65, 5);
  let age = input.age;
  if (input.measurementDate && input.birthDate) {
    const m = new Date(input.measurementDate);
    const b = new Date(input.birthDate);
    if (!isNaN(m.getTime()) && !isNaN(b.getTime())) {
      const diffMs = m.getTime() - b.getTime();
      if (diffMs >= 0) age = Number((diffMs / 31556952e3).toFixed(2));
    }
  }
  age = Math.max(age || 14, 1);
  const sittingHeight = input.sittingHeight && input.sittingHeight > 0 ? input.sittingHeight : Number((stature * .52).toFixed(1));
  const legLength = input.legLength && input.legLength > 0 ? input.legLength : Math.max(Number((stature - sittingHeight).toFixed(1)), 10);
  const weightHeightRatio = bodyMass / stature * 100;
  let maturityOffset = 0;
  let terms: Record<string, number>;
  if (sex === "M") {
    const constant = -9.236;
    const interaction1 = 2708e-7 * (legLength * sittingHeight);
    const interaction2 = -.001663 * (age * legLength);
    const interaction3 = .007216 * (age * sittingHeight);
    const ratioTerm = .02292 * weightHeightRatio;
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
    const interaction2 = .0022 * (age * legLength);
    const interaction3 = .005841 * (age * sittingHeight);
    const interaction4 = -.002658 * (age * bodyMass);
    const ratioTerm = .07693 * weightHeightRatio;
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
    maturityStatus = "Pre-PHV";
    statusBadge = "Pre-Pico de Crecimiento (Pre-PHV)";
    statusColor = "bg-sky-100 text-sky-800 border-sky-300";
    statusDescription = `Faltan aproximadamente ${Math.abs(roundedOffset).toFixed(1)} años para alcanzar la velocidad máxima de crecimiento. Fase ideal para desarrollo de coordinación y habilidades motoras.`;
  } else if (roundedOffset >= -1 && roundedOffset <= 1) {
    maturityStatus = "Circa-PHV";
    statusBadge = "Pico de Crecimiento Activo (Circa-PHV)";
    statusColor = "bg-amber-100 text-amber-800 border-amber-300";
    statusDescription = `En plena fase de velocidad pico de crecimiento (PHV ± 1 año). Crecimiento longitudinal acelerado; controlar cargas de impacto y sobrecarga articular.`;
  } else {
    maturityStatus = "Post-PHV";
    statusBadge = "Post-Pico de Crecimiento (Post-PHV)";
    statusColor = "bg-emerald-100 text-emerald-800 border-emerald-300";
    statusDescription = `Han transcurrido ${roundedOffset.toFixed(1)} años desde el pico de crecimiento. Mayor maduración esquelética y muscular; óptimo para entrenamiento de hipertrofia y fuerza máxima.`;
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
    isValid: !isNaN(maturityOffset) && isFinite(maturityOffset)
  };
}
