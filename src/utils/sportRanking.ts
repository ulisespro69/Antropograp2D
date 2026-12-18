import { ExtendedSportProfile } from './mexicoSportsData';
import { formatTargetSportDisplayName, SPORT_PROFILES } from './isakCalculations';

export type ProportionalityIndexId =
  | 'stature'
  | 'cormic'
  | 'lres'
  | 'brachial'
  | 'lrei'
  | 'irmi'
  | 'crural'
  | 'acromio'
  | 'span'
  | 'foot';

export interface ProportionalityIndexInput {
  id: ProportionalityIndexId;
  label: string;
  shortLabel: string;
  hasData: boolean;
  isPrincipal?: boolean;
  sports: string[];
}

export interface SomatotypeValues {
  endomorphy: number;
  mesomorphy: number;
  ectomorphy: number;
  x: number;
  y: number;
  isComplete?: boolean;
}

export type SportReadinessStatus = 'ideal' | 'potential' | null;

export interface RankedSportItem {
  canonicalName: string;
  rank: number;
  isTiedRank: boolean;
  proportionalityRank: number;
  isTiedProportionalityRank: boolean;
  globalScore: number;
  proportionalityScore: number;
  somatotypeScore: number | null;
  compositionScore: number | null;
  matchCount: number;
  activeIndicesCount: number;
  principalMatchedCount: number;
  principalActiveCount: number;
  complementMatchedCount: number;
  complementActiveCount: number;
  structuralPoints: number;
  maxStructuralPoints: number;
  matchedIndices: { id: ProportionalityIndexId; label: string; shortLabel: string; isPrincipal: boolean }[];
  missingIndices: { id: ProportionalityIndexId; label: string; shortLabel: string; isPrincipal: boolean }[];
  variants: string[];
  hasMexicanTag: boolean;
  readinessStatus: SportReadinessStatus;
  somatotypeRef?: {
    profileName: string;
    sdd: number | null;
    fatInRange: boolean | null;
    imoInRange: boolean | null;
    fatScore: number | null;
    imoScore: number | null;
    rangeHits: number;
    rangeDistance: number;
    targetFatRange: string;
    targetImoRange: string;
  };
}

export interface SportRankingSummary {
  totalIndicesCount: number;
  activeIndicesCount: number;
  principalActiveCount: number;
  missingIndexLabels: string[];
  missingPrincipalLabels: string[];
  hasSomatotype: boolean;
  hasBodyFat: boolean;
  hasImo: boolean;
  items: RankedSportItem[];
  proportionalityItems: RankedSportItem[];
}

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function canonicalizeSportNames(rawName: string): { canonicalNames: string[]; hasMexicanTag: boolean } {
  const original = (rawName || '').trim();
  if (!original) return { canonicalNames: [], hasMexicanTag: false };

  const hasMexicanTag = /\(?\bmexican[oa]\b\)?/i.test(original) || /\b(lfa|mexfut-pro)\b/i.test(original);
  const cleaned = original
    .replace(/\s*\(\s*mexican[oa]\s*\)\s*/gi, ' ')
    .replace(/\s+\bmexican[oa]\b\s*$/gi, '')
    .trim();
  const norm = stripDiacritics(cleaned);

  // Compound entries that represent multiple distinct sports
  if (norm.includes('deportes de raqueta')) {
    const names = ['Tenis', 'Bádminton', 'Squash', 'Ráquetbol'];
    if (norm.includes('beisbol')) names.push('Béisbol');
    if (norm.includes('criket') || norm.includes('criquet') || norm.includes('cricket')) names.push('Críquet');
    return {
      canonicalNames: names,
      hasMexicanTag,
    };
  }
  if (norm === 'badminton y tenis') {
    return { canonicalNames: ['Bádminton', 'Tenis'], hasMexicanTag };
  }
  if (norm === 'piraguismo y remo' || norm === 'remo y piraguismo') {
    return { canonicalNames: ['Piragüismo / Canotaje', 'Remo'], hasMexicanTag };
  }
  if (norm === 'futbol clavados') {
    return { canonicalNames: ['Fútbol', 'Clavados'], hasMexicanTag };
  }
  if (norm.includes('combate de agarre') && norm.includes('powerlifting')) {
    return { canonicalNames: ['Lucha', 'Judo', 'Powerlifting'], hasMexicanTag };
  }

  // Specific multi-word or disambiguated mappings (order matters!)
  if (
    norm.includes('flagfootball') ||
    norm.includes('flag football') ||
    norm.includes('futbol bandera') ||
    norm.includes('futbol americano sin contacto')
  ) {
    return { canonicalNames: ['FlagFootball'], hasMexicanTag };
  }
  if (norm.includes('futbol americano')) return { canonicalNames: ['Fútbol Americano'], hasMexicanTag };
  if (norm.includes('futbol australiano')) return { canonicalNames: ['Fútbol Australiano'], hasMexicanTag };
  if (norm.includes('futbol sala')) return { canonicalNames: ['Fútbol Sala'], hasMexicanTag };
  if (norm.includes('futbol')) return { canonicalNames: ['Fútbol'], hasMexicanTag };

  if (norm.includes('baloncesto') || norm.includes('basquetbol')) {
    return { canonicalNames: ['Baloncesto'], hasMexicanTag };
  }
  if (norm.includes('nado sincronizado') || norm.includes('natacion artistica')) {
    return { canonicalNames: ['Natación Artística'], hasMexicanTag };
  }
  if (norm.includes('waterpolo') || norm.includes('polo acuatico')) {
    return { canonicalNames: ['Waterpolo'], hasMexicanTag };
  }
  if (norm.includes('natacion')) {
    return { canonicalNames: ['Natación'], hasMexicanTag };
  }
  if (norm.includes('voleibol')) {
    return { canonicalNames: ['Voleibol'], hasMexicanTag };
  }
  if (norm.includes('balonmano')) {
    return { canonicalNames: ['Balonmano'], hasMexicanTag };
  }
  if (norm.includes('beisbol')) {
    return { canonicalNames: ['Béisbol'], hasMexicanTag };
  }
  if (norm.includes('softbol') || norm.includes('sofbol')) {
    return { canonicalNames: ['Sóftbol'], hasMexicanTag };
  }
  if (norm.includes('cestobol') || norm.includes('cestoball')) {
    return { canonicalNames: ['Cestoball'], hasMexicanTag };
  }
  if (norm.includes('netball')) return { canonicalNames: ['Netball'], hasMexicanTag };
  if (norm.includes('korfbal')) return { canonicalNames: ['Korfbal'], hasMexicanTag };
  if (norm.includes('tenis de mesa')) return { canonicalNames: ['Tenis de Mesa'], hasMexicanTag };
  if (norm.includes('tenis')) return { canonicalNames: ['Tenis'], hasMexicanTag };
  if (norm.includes('badminton')) return { canonicalNames: ['Bádminton'], hasMexicanTag };
  if (norm.includes('squash')) return { canonicalNames: ['Squash'], hasMexicanTag };
  if (norm.includes('padel')) return { canonicalNames: ['Pádel'], hasMexicanTag };
  if (norm.includes('raquetball') || norm.includes('raquetbol')) {
    return { canonicalNames: ['Ráquetbol'], hasMexicanTag };
  }
  if (norm.includes('cricket') || norm.includes('criquet')) {
    return { canonicalNames: ['Críquet'], hasMexicanTag };
  }

  if (norm.includes('gimnasia ritmica')) return { canonicalNames: ['Gimnasia Rítmica'], hasMexicanTag };
  if (norm.includes('gimnasia trampolin')) return { canonicalNames: ['Gimnasia Trampolín'], hasMexicanTag };
  if (norm.includes('gimnasia')) return { canonicalNames: ['Gimnasia Artística'], hasMexicanTag };

  if (norm.includes('halterofilia') || norm.includes('levantamiento de pesas')) {
    return { canonicalNames: ['Halterofilia'], hasMexicanTag };
  }
  if (norm.includes('powerlifting') || norm.includes('levantamiento de potencia')) {
    return { canonicalNames: ['Powerlifting'], hasMexicanTag };
  }
  if (norm.includes('crossfit')) return { canonicalNames: ['CrossFit'], hasMexicanTag };
  if (norm.includes('strongman')) return { canonicalNames: ['Strongman'], hasMexicanTag };

  // Athletics disciplines
  if (norm.includes('salto de esqui')) return { canonicalNames: ['Salto de Esquí'], hasMexicanTag };
  if (norm.includes('esqui alpino')) return { canonicalNames: ['Esquí Alpino'], hasMexicanTag };
  if (norm.includes('esqui de fondo')) return { canonicalNames: ['Esquí de Fondo'], hasMexicanTag };
  if (
    norm.includes('maraton') ||
    norm.includes('larga distancia') ||
    norm.includes('fondo') ||
    norm.includes('10,000') ||
    norm.includes('10.000') ||
    norm.includes('5.000') ||
    norm.includes('trail') ||
    norm.includes('marcha atletica')
  ) {
    if (norm.includes('medio fondo') || norm.includes('media distancia') || norm.includes('distancia media') || norm.includes('obstaculos')) {
      return { canonicalNames: ['Atletismo (Medio Fondo)'], hasMexicanTag };
    }
    return { canonicalNames: ['Atletismo (Fondo / Maratón)'], hasMexicanTag };
  }
  if (
    norm.includes('medio fondo') ||
    norm.includes('media distancia') ||
    norm.includes('distancia media') ||
    norm.includes('obstaculos') ||
    norm.includes('800m') ||
    norm.includes('1500m')
  ) {
    return { canonicalNames: ['Atletismo (Medio Fondo)'], hasMexicanTag };
  }
  if (norm.includes('velocidad') || norm.includes('vallas') || norm.includes('sprint')) {
    return { canonicalNames: ['Atletismo (Velocidad / Vallas)'], hasMexicanTag };
  }
  if (norm.includes('salto') || norm.includes('triple salto')) {
    return { canonicalNames: ['Atletismo (Saltos)'], hasMexicanTag };
  }
  if (norm.includes('lanzamiento') || norm.includes('lanzador') || norm.includes('jabalina')) {
    return { canonicalNames: ['Atletismo (Lanzamientos)'], hasMexicanTag };
  }
  if (norm.includes('decatlon')) return { canonicalNames: ['Decatlón'], hasMexicanTag };
  if (norm.includes('heptatlon')) return { canonicalNames: ['Heptatlón'], hasMexicanTag };
  if (norm.includes('pruebas combinadas')) {
    return { canonicalNames: ['Atletismo (Pruebas Combinadas)'], hasMexicanTag };
  }
  if (norm.startsWith('atletismo')) {
    return { canonicalNames: ['Atletismo'], hasMexicanTag };
  }

  if (norm.includes('ciclismo')) return { canonicalNames: ['Ciclismo'], hasMexicanTag };
  if (norm.includes('triatlon')) return { canonicalNames: ['Triatlón'], hasMexicanTag };
  if (norm.includes('pentatlon')) return { canonicalNames: ['Pentatlón'], hasMexicanTag };
  if (norm.includes('biatlon')) return { canonicalNames: ['Biatlón'], hasMexicanTag };

  if (norm.includes('piraguismo') || norm.includes('canotaje') || norm.includes('kayak')) {
    return { canonicalNames: ['Piragüismo / Canotaje'], hasMexicanTag };
  }
  if (norm.startsWith('remo')) return { canonicalNames: ['Remo'], hasMexicanTag };

  if (norm.includes('clavados') || norm.includes('buceo')) return { canonicalNames: ['Clavados'], hasMexicanTag };
  if (norm.includes('hockey')) return { canonicalNames: ['Hockey'], hasMexicanTag };
  if (norm.includes('rugby')) return { canonicalNames: ['Rugby'], hasMexicanTag };
  if (norm.includes('lacrosse')) return { canonicalNames: ['Lacrosse'], hasMexicanTag };

  if (norm.includes('boxeo')) return { canonicalNames: ['Boxeo'], hasMexicanTag };
  if (norm.includes('lucha grecorromana')) return { canonicalNames: ['Lucha Grecorromana'], hasMexicanTag };
  if (norm.includes('lucha')) return { canonicalNames: ['Lucha'], hasMexicanTag };
  if (norm.includes('judo')) return { canonicalNames: ['Judo'], hasMexicanTag };
  if (norm.includes('taekwondo')) return { canonicalNames: ['Taekwondo'], hasMexicanTag };
  if (norm.includes('karate')) return { canonicalNames: ['Karate'], hasMexicanTag };
  if (norm.includes('kickboxing')) return { canonicalNames: ['Kickboxing'], hasMexicanTag };
  if (norm.includes('muay thai')) return { canonicalNames: ['Muay Thai'], hasMexicanTag };
  if (norm.includes('jiu-jitsu') || norm.includes('bjj')) return { canonicalNames: ['Jiu-Jitsu Brasileño (BJJ)'], hasMexicanTag };
  if (norm.includes('mma') || norm.includes('artes marciales mixtas')) {
    return { canonicalNames: ['Artes Marciales Mixtas (MMA)'], hasMexicanTag };
  }
  if (norm.includes('sambo')) return { canonicalNames: ['Sambo'], hasMexicanTag };
  if (norm.includes('sumo')) return { canonicalNames: ['Sumo'], hasMexicanTag };
  if (norm.includes('esgrima')) return { canonicalNames: ['Esgrima'], hasMexicanTag };
  if (norm.includes('escalada')) return { canonicalNames: ['Escalada Deportiva'], hasMexicanTag };

  if (norm.includes('patinaje artistico')) return { canonicalNames: ['Patinaje Artístico'], hasMexicanTag };
  if (norm.includes('patinaje de velocidad')) return { canonicalNames: ['Patinaje de Velocidad'], hasMexicanTag };
  if (norm.includes('patinaje callejero') || norm.includes('skateboarding')) {
    return { canonicalNames: ['Skateboarding'], hasMexicanTag };
  }
  if (norm.includes('snowboard')) return { canonicalNames: ['Snowboard'], hasMexicanTag };
  if (norm.includes('surf')) return { canonicalNames: ['Surf'], hasMexicanTag };
  if (norm.includes('vela') || norm.includes('velero')) return { canonicalNames: ['Vela'], hasMexicanTag };
  if (norm.includes('hipica') || norm.includes('jockeys')) return { canonicalNames: ['Hípica'], hasMexicanTag };
  if (norm.includes('golf')) return { canonicalNames: ['Golf'], hasMexicanTag };
  if (norm.includes('ballet')) return { canonicalNames: ['Ballet'], hasMexicanTag };
  if (norm.includes('tiro con arco') || norm.includes('tiro al arco')) {
    return { canonicalNames: ['Tiro con Arco'], hasMexicanTag };
  }
  if (norm.includes('tiro deportivo') || norm.includes('tiro olimpico')) {
    return { canonicalNames: ['Tiro Deportivo'], hasMexicanTag };
  }
  if (norm.includes('piloto')) return { canonicalNames: ['Automovilismo / Piloto'], hasMexicanTag };
  if (norm.includes('bobsleigh')) return { canonicalNames: ['Bobsleigh / Skeleton'], hasMexicanTag };

  return { canonicalNames: [cleaned.charAt(0).toUpperCase() + cleaned.slice(1)], hasMexicanTag };
}

function getCanonicalSportNamesForProfile(profile: ExtendedSportProfile): string[] {
  const fromName = canonicalizeSportNames(profile.name).canonicalNames;
  const fromSport = canonicalizeSportNames(profile.sport).canonicalNames;
  const set = new Set<string>([...fromName, ...fromSport]);
  // Specific alignment for general profiles
  const normName = stripDiacritics(profile.name);
  if (normName.includes('lanzamiento')) set.add('Atletismo (Lanzamientos)');
  if (normName.includes('salto')) set.add('Atletismo (Saltos)');
  if (normName.includes('velocidad') || normName.includes('sprint')) set.add('Atletismo (Velocidad / Vallas)');
  if (normName.includes('levantamiento de pesas')) set.add('Halterofilia');
  if (normName.includes('levantamiento de potencia')) set.add('Powerlifting');
  if (normName.includes('tiro al arco')) set.add('Tiro con Arco');
  if (normName.includes('medio fondo')) set.add('Atletismo (Medio Fondo)');
  if (normName.includes('maraton') || normName.includes('fondo')) set.add('Atletismo (Fondo / Maratón)');
  if (normName.includes('combinadas')) {
    set.add('Atletismo (Pruebas Combinadas)');
    if (profile.sex === 'M') set.add('Decatlón');
    if (profile.sex === 'F') set.add('Heptatlón');
  }
  if (normName.includes('tiro')) set.add('Tiro Deportivo');
  return Array.from(set);
}

function calcRangeFit(
  value: number,
  min: number,
  max: number,
  hasValue: boolean
): { inRange: boolean | null; dist: number } {
  if (!hasValue || max <= min) return { inRange: null, dist: 0 };
  if (value >= min && value <= max) {
    return { inRange: true, dist: 0 };
  }
  const span = Math.max(0.5, max - min);
  const gap = value < min ? min - value : value - max;
  return { inRange: false, dist: gap / span };
}

function evaluateProfileAgainstAthlete(
  profile: ExtendedSportProfile,
  somatotype: SomatotypeValues,
  hasSomatotype: boolean,
  bodyFatPercent: number,
  hasBodyFat: boolean,
  imo: number,
  hasImo: boolean
) {
  let sdd: number | null = null;
  let somatotypeScore: number | null = null;
  if (hasSomatotype) {
    const sportX = profile.targetEcto - profile.targetEndo;
    const sportY = 2 * profile.targetMeso - (profile.targetEndo + profile.targetEcto);
    sdd = Number(
      Math.sqrt(Math.pow(somatotype.x - sportX, 2) + Math.pow(somatotype.y - sportY, 2)).toFixed(2)
    );
    somatotypeScore = Math.round(Math.max(0, 1 - sdd / 4.5) * 100);
  }

  const fatFit = calcRangeFit(bodyFatPercent, profile.targetFatMin, profile.targetFatMax, hasBodyFat);
  const imoFit = calcRangeFit(imo, profile.targetImoMin, profile.targetImoMax, hasImo);
  const rangeHits = (fatFit.inRange ? 1 : 0) + (imoFit.inRange ? 1 : 0);
  const rangeDistance = Number((fatFit.dist + imoFit.dist).toFixed(3));

  const fatScore = hasBodyFat
    ? Math.round((fatFit.inRange ? 1 : Math.max(0, 1 - fatFit.dist / 2.5)) * 100)
    : null;
  const imoScore = hasImo
    ? Math.round((imoFit.inRange ? 1 : Math.max(0, 1 - imoFit.dist / 2.5)) * 100)
    : null;

  let compositionScore: number | null = null;
  if (fatScore !== null && imoScore !== null) {
    compositionScore = Math.round((fatScore + imoScore) / 2);
  } else if (fatScore !== null) {
    compositionScore = fatScore;
  } else if (imoScore !== null) {
    compositionScore = imoScore;
  }

  let combinedPhysical = 0;
  let physicalWeight = 0;
  if (somatotypeScore !== null) {
    combinedPhysical += somatotypeScore * 0.5;
    physicalWeight += 0.5;
  }
  if (compositionScore !== null) {
    combinedPhysical += compositionScore * 0.5;
    physicalWeight += 0.5;
  }
  const combinedPhysicalScore = physicalWeight > 0 ? combinedPhysical / physicalWeight : 0;

  return {
    profileName: formatTargetSportDisplayName(profile),
    sdd,
    somatotypeScore,
    compositionScore,
    combinedPhysicalScore,
    fatInRange: fatFit.inRange,
    imoInRange: imoFit.inRange,
    fatScore,
    imoScore,
    rangeHits,
    rangeDistance,
    targetFatRange: `${profile.targetFatMin}%–${profile.targetFatMax}%`,
    targetImoRange: `${profile.targetImoMin}–${profile.targetImoMax}`,
  };
}

export const PRINCIPAL_PROPORTIONALITY_IDS = new Set<ProportionalityIndexId>([
  'stature',
  'cormic',
  'span',
  'crural',
  'brachial',
  'acromio',
]);

export function computeSportRanking(params: {
  indices: ProportionalityIndexInput[];
  somatotype: SomatotypeValues;
  sex: 'M' | 'F';
  bodyFatPercent: number;
  imo: number;
}): SportRankingSummary {
  const { indices, somatotype, sex, bodyFatPercent, imo } = params;
  const isPrincipalIdx = (idx: ProportionalityIndexInput) =>
    idx.isPrincipal ?? PRINCIPAL_PROPORTIONALITY_IDS.has(idx.id);

  const activeIndices = indices.filter((idx) => idx.hasData);
  const missingIndexLabels = indices.filter((idx) => !idx.hasData).map((idx) => idx.shortLabel);
  const missingPrincipalLabels = indices
    .filter((idx) => !idx.hasData && isPrincipalIdx(idx))
    .map((idx) => idx.shortLabel);

  const hasSomatotype =
    somatotype.isComplete !== false &&
    (somatotype.endomorphy > 0 || somatotype.mesomorphy > 0 || somatotype.ectomorphy > 0) &&
    Number.isFinite(somatotype.x) &&
    Number.isFinite(somatotype.y);
  const hasBodyFat = bodyFatPercent > 0;
  const hasImo = imo > 0;

  const principalActiveCount = activeIndices.filter(isPrincipalIdx).length;
  const complementActiveCount = activeIndices.length - principalActiveCount;
  const maxStructuralPoints = activeIndices.reduce((acc, idx) => acc + (isPrincipalIdx(idx) ? 2 : 1), 0);

  // Map canonical sport -> accumulator
  const sportMap = new Map<
    string,
    {
      matchedIds: Set<ProportionalityIndexId>;
      variants: Set<string>;
      hasMexicanTag: boolean;
      structuralPoints: number;
      principalMatchedCount: number;
      complementMatchedCount: number;
    }
  >();

  for (const idx of activeIndices) {
    const seenInThisIndex = new Set<string>();
    const isPrincipal = isPrincipalIdx(idx);
    for (const rawSport of idx.sports) {
      const { canonicalNames, hasMexicanTag } = canonicalizeSportNames(rawSport);
      for (const canonical of canonicalNames) {
        let entry = sportMap.get(canonical);
        if (!entry) {
          entry = {
            matchedIds: new Set<ProportionalityIndexId>(),
            variants: new Set<string>(),
            hasMexicanTag: false,
            structuralPoints: 0,
            principalMatchedCount: 0,
            complementMatchedCount: 0,
          };
          sportMap.set(canonical, entry);
        }
        entry.variants.add(rawSport);
        if (hasMexicanTag) entry.hasMexicanTag = true;
        if (!seenInThisIndex.has(canonical)) {
          seenInThisIndex.add(canonical);
          entry.matchedIds.add(idx.id);
          entry.structuralPoints += isPrincipal ? 2 : 1;
          if (isPrincipal) {
            entry.principalMatchedCount += 1;
          } else {
            entry.complementMatchedCount += 1;
          }
        }
      }
    }
  }

  // Index SPORT_PROFILES filtered by sex (unisex or matching sex)
  const applicableProfiles = SPORT_PROFILES.filter((sp) => !sp.sex || sp.sex === sex);
  const profilesByCanonical = new Map<string, ExtendedSportProfile[]>();
  for (const sp of applicableProfiles) {
    for (const cname of getCanonicalSportNamesForProfile(sp)) {
      const list = profilesByCanonical.get(cname) || [];
      list.push(sp);
      profilesByCanonical.set(cname, list);
    }
  }

  type RawItem = Omit<RankedSportItem, 'rank' | 'isTiedRank' | 'proportionalityRank' | 'isTiedProportionalityRank'>;
  const rawItems: RawItem[] = [];
  const activeCount = activeIndices.length;

  for (const [canonicalName, entry] of sportMap.entries()) {
    const matchedIndices = activeIndices
      .filter((idx) => entry.matchedIds.has(idx.id))
      .map((idx) => ({
        id: idx.id,
        label: idx.label,
        shortLabel: idx.shortLabel,
        isPrincipal: isPrincipalIdx(idx),
      }));
    const missingIndices = activeIndices
      .filter((idx) => !entry.matchedIds.has(idx.id))
      .map((idx) => ({
        id: idx.id,
        label: idx.label,
        shortLabel: idx.shortLabel,
        isPrincipal: isPrincipalIdx(idx),
      }));

    const matchCount = matchedIndices.length;
    const proportionalityScore =
      maxStructuralPoints > 0 ? Math.round((entry.structuralPoints / maxStructuralPoints) * 100) : 0;

    // Evaluate best matching reference profile for Somatotype + Body Composition (% Fat & IMO)
    const candidateProfiles = profilesByCanonical.get(canonicalName) || [];
    let bestRef: RankedSportItem['somatotypeRef'] | undefined;
    let somatotypeScore: number | null = null;
    let compositionScore: number | null = null;

    if (candidateProfiles.length > 0) {
      const evaluated = candidateProfiles.map((p) =>
        evaluateProfileAgainstAthlete(p, somatotype, hasSomatotype, bodyFatPercent, hasBodyFat, imo, hasImo)
      );
      evaluated.sort((a, b) => {
        if (a.sdd !== null && b.sdd !== null && Math.abs(a.sdd - b.sdd) > 0.01) {
          return a.sdd - b.sdd;
        }
        if (a.sdd !== null && b.sdd === null) return -1;
        if (a.sdd === null && b.sdd !== null) return 1;
        if (a.rangeHits !== b.rangeHits) return b.rangeHits - a.rangeHits;
        if (Math.abs(a.rangeDistance - b.rangeDistance) > 0.02) {
          return a.rangeDistance - b.rangeDistance;
        }
        return a.profileName.localeCompare(b.profileName, 'es');
      });
      const topEval = evaluated[0];
      somatotypeScore = topEval.somatotypeScore;
      compositionScore = topEval.compositionScore;
      bestRef = {
        profileName: topEval.profileName,
        sdd: topEval.sdd,
        fatInRange: topEval.fatInRange,
        imoInRange: topEval.imoInRange,
        fatScore: topEval.fatScore,
        imoScore: topEval.imoScore,
        rangeHits: topEval.rangeHits,
        rangeDistance: topEval.rangeDistance,
        targetFatRange: topEval.targetFatRange,
        targetImoRange: topEval.targetImoRange,
      };
    }

    // 100% of the primary ranking score is determined by Proportionality Indices
    const globalScore = proportionalityScore;

    let readinessStatus: SportReadinessStatus = null;
    if (bestRef && (hasBodyFat || hasImo || hasSomatotype)) {
      const fatOk = bestRef.fatInRange !== false;
      const imoOk = bestRef.imoInRange !== false;
      const sddOk = bestRef.sdd === null || bestRef.sdd <= 2.5;
      if (proportionalityScore >= 60 && fatOk && imoOk && sddOk) {
        readinessStatus = 'ideal';
      } else if (proportionalityScore >= 60) {
        readinessStatus = 'potential';
      }
    }

    rawItems.push({
      canonicalName,
      globalScore,
      proportionalityScore,
      somatotypeScore,
      compositionScore,
      matchCount,
      activeIndicesCount: activeCount,
      principalMatchedCount: entry.principalMatchedCount,
      principalActiveCount,
      complementMatchedCount: entry.complementMatchedCount,
      complementActiveCount,
      structuralPoints: entry.structuralPoints,
      maxStructuralPoints,
      matchedIndices,
      missingIndices,
      variants: Array.from(entry.variants),
      hasMexicanTag: entry.hasMexicanTag,
      readinessStatus,
      somatotypeRef: bestRef,
    });
  }

  // Primary ranking comparator:
  // 1) 100% Proportionality Score -> 2) 6 Principal matches -> 3) Closest Somatotype (lowest SDD d to measured athlete) -> 4) Total index matches -> 5) Body Composition (evaluated separately as secondary tie-breaker)
  const compareGlobal = (a: RawItem, b: RawItem): number => {
    if (a.proportionalityScore !== b.proportionalityScore) {
      return b.proportionalityScore - a.proportionalityScore;
    }
    if (a.principalMatchedCount !== b.principalMatchedCount) {
      return b.principalMatchedCount - a.principalMatchedCount;
    }
    const aHasSomato = a.somatotypeScore !== null && a.somatotypeRef?.sdd !== null ? 1 : 0;
    const bHasSomato = b.somatotypeScore !== null && b.somatotypeRef?.sdd !== null ? 1 : 0;
    if (aHasSomato !== bHasSomato) {
      return bHasSomato - aHasSomato;
    }
    const aSdd = a.somatotypeRef?.sdd ?? null;
    const bSdd = b.somatotypeRef?.sdd ?? null;
    if (aSdd !== null && bSdd !== null && Math.abs(aSdd - bSdd) > 0.01) {
      return aSdd - bSdd;
    }
    if (a.matchCount !== b.matchCount) {
      return b.matchCount - a.matchCount;
    }
    const aComp = a.compositionScore ?? -1;
    const bComp = b.compositionScore ?? -1;
    if (aComp !== bComp) {
      return bComp - aComp;
    }
    return 0;
  };

  // Pure Proportionality comparator: 1) Proportionality Score (6 principal indices = 2 pts, 4 comp = 1 pt) -> 2) 6 Principal matches -> 3) Total matches -> 4) Global Score
  const compareProportionality = (a: RawItem, b: RawItem): number => {
    if (a.proportionalityScore !== b.proportionalityScore) {
      return b.proportionalityScore - a.proportionalityScore;
    }
    if (a.principalMatchedCount !== b.principalMatchedCount) {
      return b.principalMatchedCount - a.principalMatchedCount;
    }
    if (a.matchCount !== b.matchCount) {
      return b.matchCount - a.matchCount;
    }
    if (a.globalScore !== b.globalScore) {
      return b.globalScore - a.globalScore;
    }
    return 0;
  };

  const fullItems: RankedSportItem[] = rawItems.map((item) => ({
    ...item,
    rank: 0,
    isTiedRank: false,
    proportionalityRank: 0,
    isTiedProportionalityRank: false,
  }));

  // Compute proportionality ranks first
  const propSorted = [...fullItems].sort((a, b) => {
    const cmp = compareProportionality(a, b);
    return cmp !== 0 ? cmp : a.canonicalName.localeCompare(b.canonicalName, 'es', { sensitivity: 'base' });
  });
  for (let i = 0; i < propSorted.length; i++) {
    const isTied = i > 0 && compareProportionality(propSorted[i - 1], propSorted[i]) === 0;
    propSorted[i].proportionalityRank = isTied ? propSorted[i - 1].proportionalityRank : i + 1;
    propSorted[i].isTiedProportionalityRank = isTied;
  }
  for (let i = 0; i < propSorted.length - 1; i++) {
    if (propSorted[i].proportionalityRank === propSorted[i + 1].proportionalityRank) {
      propSorted[i].isTiedProportionalityRank = true;
    }
  }

  // Compute global 3-pillar ranks
  const globalSorted = [...fullItems].sort((a, b) => {
    const cmp = compareGlobal(a, b);
    return cmp !== 0 ? cmp : a.canonicalName.localeCompare(b.canonicalName, 'es', { sensitivity: 'base' });
  });
  for (let i = 0; i < globalSorted.length; i++) {
    const isTied = i > 0 && compareGlobal(globalSorted[i - 1], globalSorted[i]) === 0;
    globalSorted[i].rank = isTied ? globalSorted[i - 1].rank : i + 1;
    globalSorted[i].isTiedRank = isTied;
  }
  for (let i = 0; i < globalSorted.length - 1; i++) {
    if (globalSorted[i].rank === globalSorted[i + 1].rank) {
      globalSorted[i].isTiedRank = true;
    }
  }

  return {
    totalIndicesCount: indices.length,
    activeIndicesCount: activeCount,
    principalActiveCount,
    missingIndexLabels,
    missingPrincipalLabels,
    hasSomatotype,
    hasBodyFat,
    hasImo,
    items: globalSorted,
    proportionalityItems: propSorted,
  };
}
