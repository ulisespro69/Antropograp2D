import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Download,
  FilePlus,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderArchive,
  FolderOpen,
  History,
  Info,
  Plus,
  Save,
  Search,
  SlidersVertical,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import {
  AnthropometricPreset,
  BodyDimensions,
  EthnicityType,
  IsakProfile,
  LandmarkId,
  Point2D,
  SlaughterEthnicity,
  SlaughterMaturationStage,
} from '../types/anthropometry';
import {
  buildAthleteSomatotypeDescription,
  classifySomatotypeComponents,
  computeFatFormulas,
  computeFiveComponent,
  computeFourComponent,
  computeLeeMuscleMass,
  computeSomatotype,
  CONSTANTES,
  formatTargetSportDisplayName,
  getEffectiveChronologicalAge,
  SPORT_PROFILES,
  validateAnthropometricProfile,
} from '../utils/isakCalculations';
import { ExtendedSportProfile } from '../utils/mexicoSportsData';
import {
  getMexicoStatureSportsByCategory,
  StatureCategoryId,
  StatureSportItem,
} from '../utils/mexicoStatureSportsData';
import { computePhv } from '../utils/phvCalculations';
import { PHANTOM_TABLE } from '../utils/phantomData';
import {
  buildReportFilename,
  exportAnthropometryDocx,
  exportAnthropometryPdf,
  LEVEL_2_ONLY_KEYS,
  ReportPayload,
} from '../utils/reportExporter';
import { computeSportRanking } from '../utils/sportRanking';
import {
  buildUserJsonObject,
  CustomSportSnapshot,
  downloadUserJsonFile,
  GeneralFolderStore,
  sanitizePathSegment,
  UserEvaluationRecord,
} from '../utils/userFoldersStorage';
import { Somatochart } from './Somatochart';

export type PanelTabId =
  | 'trials'
  | 'variables'
  | 'composition'
  | 'proportions'
  | 'proportionality'
  | 'somatochart'
  | 'somatotype'
  | 'export'
  | 'folders';

export type TrialCategoryId = 'basic' | 'skinfolds' | 'girths' | 'lengths' | 'breadths';

export interface IsakTrialMeasure {
  key: keyof IsakProfile;
  label: string;
  unit: string;
  category: TrialCategoryId;
  level: 1 | 2;
  max?: number;
}

export interface TrialSummaryResult {
  value: number | null;
  methodUsed: string | null;
  count: number;
  diffPercent: number | null;
  thresholdPercent: number;
  requiresThird: boolean;
  hasThird: boolean;
}

export interface SessionExtrasSnapshot {
  trialInputs: Record<string, [string, string, string]>;
  trialProfileMode: 'restricted' | 'complete';
  selectedSportId: string;
  isCustomSport: boolean;
  customSportData?: CustomSportSnapshot;
  selectedFatFormulaId?: string;
  enabledOutOfScopeFormulas?: string[];
  slaughterEthnicity?: SlaughterEthnicity;
  slaughterMaturation?: SlaughterMaturationStage;
  useLeeFormula?: boolean;
  ethnicityLee?: EthnicityType;
  benchSittingDeducted?: boolean;
  benchShoulderDeducted?: boolean;
  benchIlioAdded?: boolean;
}

export interface MeasurementsPanelProps {
  isakProfile: IsakProfile;
  onIsakProfileChange: (profile: IsakProfile) => void;
  landmarks: Record<LandmarkId, Point2D>;
  dimensions: BodyDimensions;
  onLandmarksChange?: (landmarks: Record<LandmarkId, Point2D>) => void;
  onApplyPreset: (preset: AnthropometricPreset) => void;
  selectedPresetId: string;
  onSyncWithCanvas: () => void;
  onBackToCanvas?: () => void;
  folderStore: GeneralFolderStore;
  loadedSession: {
    nonce: number;
    trialInputs?: Record<string, [string, string, string]>;
    trialProfileMode?: 'restricted' | 'complete';
    selectedSportId?: string;
    isCustomSport?: boolean;
    customSportData?: CustomSportSnapshot;
    selectedFatFormulaId?: string;
    enabledOutOfScopeFormulas?: string[];
    slaughterEthnicity?: SlaughterEthnicity;
    slaughterMaturation?: SlaughterMaturationStage;
    useLeeFormula?: boolean;
    ethnicityLee?: EthnicityType;
    benchSittingDeducted?: boolean;
    benchShoulderDeducted?: boolean;
    benchIlioAdded?: boolean;
  } | null;
  tabTrigger: { tab: PanelTabId; nonce: number } | null;
  onSessionExtrasChange?: (extras: SessionExtrasSnapshot) => void;
  onOpenNewFileModal: () => void;
  onTriggerLoadFile: () => void;
  onSaveToFolder: (overrideName?: string) => void;
  onLoadFolderRecord: (record: UserEvaluationRecord, mode: 'load' | 'followup') => void;
  onDeleteFolderRecord: (folderId: string, recordId: string) => void;
  onDeleteUserFolder: (folderId: string) => void;
  onExportGeneralZip: () => Promise<void> | void;
}

export const formatSportSentenceCase = (name: string): string => {
  const lower = name.trim().toLowerCase();
  if (!lower) return "";
  return (lower.charAt(0).toUpperCase() + lower.slice(1))
    .replace(/flagfootball/gi, "FlagFootball")
    .replace(/\bifaf\b/gi, "IFAF")
    .replace(/\blfa\b/gi, "LFA")
    .replace(/\burba\b/gi, "URBA")
    .replace(/\bmexfut-pro\b/gi, "Mexfut-Pro");
};
export const normalizeAndSortSports = (sports: string[]): string[] => sports.map(formatSportSentenceCase).sort((a, b) => a.localeCompare(b, "es", {
  sensitivity: "base"
}));
export const getStatureSportSex = (sport: StatureSportItem): 'M' | 'F' | 'both' => {
  return sport.sex ?? "both";
};
export const isStatureSportApplicableForSex = (sport: StatureSportItem, isFemale: boolean): boolean => {
  const target = getStatureSportSex(sport);
  if (isFemale) return target === "F" || target === "both";
  return target === "M" || target === "both";
};
export const normalizeAndSortSportItems = (sports: StatureSportItem[]): StatureSportItem[] => sports.map(s => ({
  ...s,
  name: formatSportSentenceCase(s.name)
})).sort((a, b) => a.name.localeCompare(b.name, "es", {
  sensitivity: "base"
}));
export const CORMIC_CATEGORIES: {
  id: string;
  name: string;
  reference: string;
  menRange: string;
  womenRange: string;
  isMatch: (ic: number, isFemale: boolean) => boolean;
  sports: StatureSportItem[];
}[] = ([{
  id: "braquicormico",
  name: "Braquicórmicos",
  reference: "Tronco corto",
  menRange: "Hasta 51",
  womenRange: "Hasta 52",
  isMatch: (ic: number, isFemale: boolean) => isFemale ? ic <= 52 : ic <= 51,
  sports: [{
    name: "Natación",
    sex: "both"
  }, {
    name: "Clavados",
    sex: "both"
  }, {
    name: "Salto (altura y triple salto)",
    sex: "both"
  }, {
    name: "Remo",
    sex: "both"
  }, {
    name: "Ciclismo",
    sex: "both"
  }, {
    name: "Básquetbol",
    sex: "both"
  }, {
    name: "Voleibol",
    sex: "both"
  }, {
    name: "Canotaje-Slalom",
    sex: "both"
  }, {
    name: "Corredor (maratón)",
    sex: "both"
  }, {
    name: "Gimnasia Pre-púberes (Mujeres)",
    sex: "F"
  }, {
    name: "Remo/Parejas (mujeres)",
    sex: "F"
  }, {
    name: "Básquetbol Centro-Delantero (Mujeres)",
    sex: "F"
  }, {
    name: "Cestoball (Mujeres)",
    sex: "F"
  }, {
    name: "Voleibol (mujeres)",
    sex: "F"
  }, {
    name: "Ballet",
    sex: "both"
  }, {
    name: "Beisbol (lanzadores, Jardineros)",
    sex: "M"
  }, {
    name: "Taekwondo",
    sex: "both"
  }]
}, {
  id: "metrocormico",
  name: "Metrocórmicos",
  reference: "Tronco medio",
  menRange: "51.1 - 53",
  womenRange: "52.1 - 54",
  isMatch: (ic: number, isFemale: boolean) => isFemale ? ic > 52 && ic <= 54 : ic > 51 && ic <= 53,
  sports: [{
    name: "Corredor (Distancia Media)",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "both"
  }, {
    name: "Fútbol Americano (LFA): Apoyadores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Backs defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Corredores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros ofensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Mariscales de campo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Receptores abiertos (Mexicano)",
    sex: "M"
  }, {
    name: "Lanzadores",
    sex: "both"
  }, {
    name: "Rugby (Delantero)",
    sex: "both"
  }, {
    name: "Rugby (URBA): Centro (Interior y Exterior)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Segunda Línea",
    sex: "M"
  }, {
    name: "Rugby (URBA): Tercera línea (Alas y Octavo)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (Liniero)",
    sex: "M"
  }, {
    name: "Boxeo",
    sex: "both"
  }, {
    name: "Hockey",
    sex: "both"
  }, {
    name: "Natación (MD, LD, LC, Velocidad)",
    sex: "both"
  }, {
    name: "Kayak",
    sex: "both"
  }, {
    name: "Esgrima",
    sex: "both"
  }, {
    name: "Velero",
    sex: "both"
  }, {
    name: "Waterpolo",
    sex: "both"
  }, {
    name: "Ciclismo",
    sex: "both"
  }, {
    name: "Decatlón",
    sex: "M"
  }, {
    name: "Remo",
    sex: "both"
  }, {
    name: "Bádminton",
    sex: "both"
  }, {
    name: "Lacrosse",
    sex: "both"
  }, {
    name: "Fútbol australiano",
    sex: "M"
  }, {
    name: "Fútbol",
    sex: "both"
  }, {
    name: "Clavados",
    sex: "both"
  }, {
    name: "Pentatlón (mujeres)",
    sex: "F"
  }, {
    name: "Nado Sincronizado",
    sex: "F"
  }, {
    name: "Canotaje – Slalom",
    sex: "both"
  }, {
    name: "Hockey sobre césped",
    sex: "both"
  }, {
    name: "Gimnasia post-púberes",
    sex: "both"
  }, {
    name: "Sóftbol",
    sex: "F"
  }, {
    name: "Remo P/L",
    sex: "both"
  }, {
    name: "Básquetbol - Defensa",
    sex: "both"
  }, {
    name: "Ballet",
    sex: "both"
  }, {
    name: "Beisbol (lanzadores, Jardinero)",
    sex: "M"
  }]
}, {
  id: "macrocormico",
  name: "Macrocórmicos",
  reference: "Tronco largo",
  menRange: "53.1 - más",
  womenRange: "54.1 - más",
  isMatch: (ic: number, isFemale: boolean) => isFemale ? ic > 54 : ic > 53,
  sports: [{
    name: "Halterofilia",
    sex: "both"
  }, {
    name: "Rugby (URBA): Ala",
    sex: "M"
  }, {
    name: "Rugby (URBA): Apertura",
    sex: "M"
  }, {
    name: "Rugby (URBA): Fullback / Zaguero",
    sex: "M"
  }, {
    name: "Rugby (URBA): Hooker / Talonador",
    sex: "M"
  }, {
    name: "Rugby (URBA): Medio Scrum",
    sex: "M"
  }, {
    name: "Rugby (URBA): Pilar (Izquierdo y Derecho)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Gimnasia",
    sex: "both"
  }, {
    name: "Netball",
    sex: "F"
  }, {
    name: "Voleibol",
    sex: "both"
  }, {
    name: "Lucha",
    sex: "both"
  }, {
    name: "Judo",
    sex: "both"
  }, {
    name: "Buceo",
    sex: "both"
  }, {
    name: "Lanzamiento martillo",
    sex: "both"
  }, {
    name: "Bala lanzamiento de jabalina",
    sex: "both"
  }, {
    name: "Natación",
    sex: "both"
  }, {
    name: "Waterpolo",
    sex: "both"
  }]
}] as {
  id: string;
  name: string;
  reference: string;
  menRange: string;
  womenRange: string;
  isMatch: (ic: number, isFemale: boolean) => boolean;
  sports: StatureSportItem[];
}[]).map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports)
}));
export const MEXICO_STATURE_BY_CATEGORY = getMexicoStatureSportsByCategory();
export const STATURE_CATEGORIES: {
  id: StatureCategoryId;
  name: string;
  reference: string;
  menRange: string;
  womenRange: string;
  isMatch: (stature: number, isFemale: boolean) => boolean;
  sports: StatureSportItem[];
}[] = ([{
  id: "alto" as StatureCategoryId,
  name: "Alto",
  reference: "Estatura elevada (>185 cm H / >173 cm M)",
  menRange: "> 185 cm",
  womenRange: "> 173 cm",
  isMatch: (stature: number, isFemale: boolean) => isFemale ? stature > 173 : stature > 185,
  sports: [{
    name: "Natación (Velocidad: 50m, 100m, 200m libre, espalda y mariposa)",
    sex: "both"
  }, {
    name: "Natación artística (bases/propulsoras)",
    sex: "F"
  }, {
    name: "Salto (altura)",
    sex: "both"
  }, {
    name: "Salto con pértiga",
    sex: "both"
  }, {
    name: "Lanzamiento (Disco / Bala / Martillo / Jabalina)",
    sex: "both"
  }, {
    name: "110m vallas",
    sex: "M"
  }, {
    name: "100m vallas",
    sex: "F"
  }, {
    name: "Balonmano (Pivote/Portero)",
    sex: "both"
  }, {
    name: "Baloncesto (Todas las posiciones excepto bases bajos)",
    sex: "M"
  }, {
    name: "Baloncesto (Pívots, ala-pívots y aleros)",
    sex: "F"
  }, {
    name: "Netball (Guardas / Tiradoras)",
    sex: "F"
  }, {
    name: "Voleibol de sala / playa",
    sex: "both"
  }, {
    name: "Rugby (Delantero)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Segunda Línea",
    sex: "M"
  }, {
    name: "Fútbol Americano (Liniero)",
    sex: "M"
  }, {
    name: "Fútbol (porteros y defensas centrales)",
    sex: "both"
  }, {
    name: "Boxeo (Pesados-crucero)",
    sex: "M"
  }, {
    name: "Remo",
    sex: "both"
  }, {
    name: "Kayak",
    sex: "both"
  }, {
    name: "Tenis",
    sex: "both"
  }, {
    name: "Waterpolo",
    sex: "both"
  }, {
    name: "Ciclismo Contra-reloj / Velocidad",
    sex: "both"
  }, {
    name: "Fútbol australiano",
    sex: "M"
  }, {
    name: "Bádminton",
    sex: "both"
  }, {
    name: "Taekwondo (> 80 kg, categorías medias-altas y pesadas)",
    sex: "M"
  }, {
    name: "Esgrima (Espada)",
    sex: "both"
  }]
}, {
  id: "promedio" as StatureCategoryId,
  name: "Promedio",
  reference: "Estatura media (172-185 cm H / 160-173 cm M)",
  menRange: "172 cm - 185 cm",
  womenRange: "160 cm - 173 cm",
  isMatch: (stature: number, isFemale: boolean) => isFemale ? stature >= 160 && stature <= 173 : stature >= 172 && stature <= 185,
  sports: [{
    name: "Atletismo Velocidad (100m, 200m, 400m planos), 400m vallas",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "both"
  }, {
    name: "Rugby (URBA): Ala",
    sex: "M"
  }, {
    name: "Rugby (URBA): Apertura",
    sex: "M"
  }, {
    name: "Rugby (URBA): Centro (Interior y Exterior)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Fullback / Zaguero",
    sex: "M"
  }, {
    name: "Rugby (URBA): Hooker / Talonador",
    sex: "M"
  }, {
    name: "Rugby (URBA): Pilar (Izquierdo y Derecho)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Tercera línea (Alas y Octavo)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Apoyadores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Backs defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Corredores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros ofensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Mariscales de campo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Receptores abiertos (Mexicano)",
    sex: "M"
  }, {
    name: "Atletismo medio fondo (800m–1,500m)",
    sex: "both"
  }, {
    name: "Natación - Velocidad (LD) (MD)",
    sex: "both"
  }, {
    name: "Fútbol Australiano",
    sex: "M"
  }, {
    name: "Fútbol Americano",
    sex: "M"
  }, {
    name: "Fútbol (Extremos / Laterales / Centrocampistas)",
    sex: "both"
  }, {
    name: "Fútbol (Centrocampistas)",
    sex: "F"
  }, {
    name: "Fútbol (Defensas Centrales)",
    sex: "F"
  }, {
    name: "Lucha",
    sex: "both"
  }, {
    name: "Judo (Categorías -81 a -90 kg)",
    sex: "M"
  }, {
    name: "Judo (Pesos Medios)",
    sex: "F"
  }, {
    name: "Hockey sobre hielo / Césped",
    sex: "both"
  }, {
    name: "Ciclismo – persecución / Ruta",
    sex: "both"
  }, {
    name: "Ciclismo de Pista (Velocidad)",
    sex: "both"
  }, {
    name: "Críquet",
    sex: "M"
  }, {
    name: "Balonmano (extremos y centrales)",
    sex: "both"
  }, {
    name: "Lacrosse",
    sex: "both"
  }, {
    name: "Decatlón",
    sex: "M"
  }, {
    name: "Cestobol (Centro-Defensa-Ataque)",
    sex: "F"
  }, {
    name: "Waterpolo",
    sex: "F"
  }, {
    name: "Baloncesto (Bases)",
    sex: "both"
  }, {
    name: "Salto longitud y triple",
    sex: "both"
  }, {
    name: "Boxeo (Pesos ligeros a medios)",
    sex: "both"
  }, {
    name: "Pentatlón",
    sex: "both"
  }, {
    name: "Biatlón",
    sex: "both"
  }, {
    name: "Triatlón",
    sex: "both"
  }, {
    name: "Heptatlón",
    sex: "F"
  }, {
    name: "Tenis",
    sex: "both"
  }, {
    name: "Sóftbol",
    sex: "F"
  }, {
    name: "Nado sincronizado",
    sex: "F"
  }, {
    name: "Pádel",
    sex: "both"
  }, {
    name: "Piragüismo (sprint)",
    sex: "both"
  }, {
    name: "Piragüismo (slalom)",
    sex: "both"
  }, {
    name: "Patinaje de Velocidad sobre hielo",
    sex: "both"
  }, {
    name: "Bádminton",
    sex: "both"
  }, {
    name: "Esgrima (Espada / Florete)",
    sex: "both"
  }, {
    name: "Escalada",
    sex: "both"
  }, {
    name: "Taekwondo",
    sex: "both"
  }, {
    name: "CrossFit / Fitness Competitivo",
    sex: "both"
  }, {
    name: "Gimnasia Rítmica (Élite)",
    sex: "F"
  }, {
    name: "Rugby (tres cuartos, centros y medios)",
    sex: "both"
  }, {
    name: "Artes marciales mixtas (MMA)",
    sex: "both"
  }, {
    name: "Karate",
    sex: "both"
  }, {
    name: "Esquí alpino",
    sex: "both"
  }, {
    name: "Esquí de fondo",
    sex: "both"
  }, {
    name: "Snowboard",
    sex: "both"
  }, {
    name: "Squash",
    sex: "both"
  }, {
    name: "Tenis de mesa",
    sex: "both"
  }]
}, {
  id: "bajo" as StatureCategoryId,
  name: "Bajo",
  reference: "Estatura reducida (<172 cm H / <160 cm M)",
  menRange: "< 172 cm",
  womenRange: "< 160 cm",
  isMatch: (stature: number, isFemale: boolean) => isFemale ? stature < 160 : stature < 172,
  sports: [{
    name: "Gimnasia artística (suelo, anillas, barra fija, paralelas, caballo con arcos, salto)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Medio Scrum",
    sex: "M"
  }, {
    name: "Gimnasia artística (salto, barras asimétricas, viga de equilibrio, suelo)",
    sex: "F"
  }, {
    name: "Gimnasia Trampolín",
    sex: "both"
  }, {
    name: "Jockeys (Hípica)",
    sex: "both"
  }, {
    name: "Surf (Shortboard)",
    sex: "both"
  }, {
    name: "Piloto",
    sex: "M"
  }, {
    name: "Clavados (trampolín y plataforma)",
    sex: "both"
  }, {
    name: "Natación artística (acróbatas voladoras)",
    sex: "F"
  }, {
    name: "Patinaje artístico sobre hielo",
    sex: "both"
  }, {
    name: "Corredor de 10,000m planos",
    sex: "both"
  }, {
    name: "Marcha atlética",
    sex: "both"
  }, {
    name: "Carreras de montaña (trail running)",
    sex: "both"
  }, {
    name: "Corredor (maratón)",
    sex: "both"
  }, {
    name: "Halterofilia (ligeros a medios)",
    sex: "both"
  }, {
    name: "Ballet",
    sex: "both"
  }, {
    name: "Boxeo (Pesos ligeros)",
    sex: "both"
  }, {
    name: "Judo (Ligeros)",
    sex: "both"
  }, {
    name: "Powerlifting (categorías ligeras)",
    sex: "both"
  }, {
    name: "Lucha grecorromana (pesos ligeros)",
    sex: "M"
  }, {
    name: "Lucha libre (pesos ligeros)",
    sex: "both"
  }, {
    name: "Escalada deportiva",
    sex: "both"
  }, {
    name: "Hípica",
    sex: "both"
  }, {
    name: "Golf",
    sex: "both"
  }, {
    name: "Tiro deportivo",
    sex: "both"
  }, {
    name: "Vela (clases ligeras)",
    sex: "both"
  }, {
    name: "Patinaje callejero (skateboarding)",
    sex: "both"
  }, {
    name: "Tiro con arco",
    sex: "both"
  }]
}] as {
  id: StatureCategoryId;
  name: string;
  reference: string;
  menRange: string;
  womenRange: string;
  isMatch: (stature: number, isFemale: boolean) => boolean;
  sports: StatureSportItem[];
}[]).map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems([...cat.sports, ...(MEXICO_STATURE_BY_CATEGORY[cat.id] || [])])
}));
export const LRES_CATEGORIES: {
  id: string;
  name: string;
  reference: string;
  menRange: string;
  womenRange: string;
  isMatch: (lres: number, isFemale: boolean) => boolean;
  sports: StatureSportItem[];
}[] = ([{
  id: "braquibraquial",
  name: "Braquibraquial",
  reference: "Extremidades Superiores Cortas",
  menRange: "≤ 44.9%",
  womenRange: "≤ 43.5%",
  isMatch: (lres: number, isFemale: boolean) => isFemale ? lres <= 43.5 : lres <= 44.9,
  sports: [{
    name: "Natación de corta y media Distancia",
    sex: "both"
  }, {
    name: "Lucha",
    sex: "both"
  }, {
    name: "Judo",
    sex: "both"
  }, {
    name: "Gimnasia",
    sex: "both"
  }, {
    name: "Halterofilia",
    sex: "both"
  }, {
    name: "Clavados",
    sex: "both"
  }, {
    name: "Corredor de larga distancia y maratón",
    sex: "both"
  }, {
    name: "Críquet",
    sex: "M"
  }, {
    name: "Remo P/P",
    sex: "both"
  }, {
    name: "Bádminton",
    sex: "both"
  }, {
    name: "Squash",
    sex: "both"
  }, {
    name: "Canotaje – slalom",
    sex: "both"
  }, {
    name: "Sóftbol",
    sex: "F"
  }, {
    name: "Hockey",
    sex: "both"
  }, {
    name: "Fútbol",
    sex: "both"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }]
}, {
  id: "mesobraquial",
  name: "Mesobraquial",
  reference: "Extremidades Superiores Intermedias",
  menRange: "45.0% - 46.9%",
  womenRange: "43.6% - 44.0%",
  isMatch: (lres: number, isFemale: boolean) => isFemale ? lres > 43.5 && lres <= 44 : lres > 44.9 && lres <= 46.9,
  sports: [{
    name: "Natación de corta y media Distancia",
    sex: "both"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "M"
  }, {
    name: "Cestobol",
    sex: "F"
  }, {
    name: "Corredor larga distancia (Mujeres)",
    sex: "F"
  }]
}, {
  id: "macrobraquial",
  name: "Macrobraquial",
  reference: "Extremidades Superiores Largas",
  menRange: "≥ 47.0%",
  womenRange: "≥ 44.1%",
  isMatch: (lres: number, isFemale: boolean) => isFemale ? lres > 44 : lres > 46.9,
  sports: [{
    name: "Deportes de Raqueta (Tenis, Bádminton, Squash, Ráquetbol)",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "F"
  }, {
    name: "Béisbol",
    sex: "M"
  }, {
    name: "Críquet",
    sex: "M"
  }, {
    name: "Natación (velocidad) 50-100m.",
    sex: "both"
  }, {
    name: "Natación LD-MD (Mujer)",
    sex: "F"
  }, {
    name: "Lanzadores (Disco y Jabalina)",
    sex: "both"
  }, {
    name: "Rugby (Delantero)",
    sex: "both"
  }, {
    name: "Fútbol Americano (Liniero)",
    sex: "M"
  }, {
    name: "Basquetbol (Centro-Defensa)",
    sex: "both"
  }, {
    name: "Netball",
    sex: "F"
  }, {
    name: "Voleibol",
    sex: "both"
  }, {
    name: "Remo P/L",
    sex: "both"
  }, {
    name: "Boxeo",
    sex: "both"
  }, {
    name: "Waterpolo (Mujeres)",
    sex: "F"
  }, {
    name: "Clavados (Mujer)",
    sex: "F"
  }, {
    name: "Nado Sincronizado",
    sex: "F"
  }, {
    name: "Pentatlón",
    sex: "both"
  }, {
    name: "Ballet",
    sex: "both"
  }]
}] as {
  id: string;
  name: string;
  reference: string;
  menRange: string;
  womenRange: string;
  isMatch: (lres: number, isFemale: boolean) => boolean;
  sports: StatureSportItem[];
}[]).map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports)
}));
export const BRACHIAL_CATEGORIES: {
  id: string;
  name: string;
  reference: string;
  range: string;
  isMatch: (ib: number) => boolean;
  sports: StatureSportItem[];
}[] = ([{
  id: "braquipico",
  name: "Braquicérquico (Braquípico)",
  reference: "Antebrazo Corto",
  range: "≤ 77.9%",
  isMatch: (ib: number) => ib <= 77.9,
  sports: [{
    name: "Halterofilia",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "both"
  }, {
    name: "Lucha",
    sex: "both"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }]
}, {
  id: "metropico",
  name: "Mesocérquico (Metrópico)",
  reference: "Antebrazo Intermedio",
  range: "78.0% – 82.9%",
  isMatch: (ib: number) => ib > 77.9 && ib <= 82.9,
  sports: [{
    name: "Natación de media y larga Distancia",
    sex: "both"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }, {
    name: "Béisbol",
    sex: "M"
  }]
}, {
  id: "macropico",
  name: "Macrocérquico (Macrópico)",
  reference: "Antebrazo Largo",
  range: "≥ 83.0%",
  isMatch: (ib: number) => ib > 82.9,
  sports: [{
    name: "Natación (Velocidad 50 y 100 m)",
    sex: "both"
  }, {
    name: "Lanzadores",
    sex: "both"
  }, {
    name: "Béisbol",
    sex: "M"
  }, {
    name: "Waterpolo",
    sex: "both"
  }, {
    name: "Remeros de Kayak",
    sex: "both"
  }, {
    name: "Rugby (Delantero)",
    sex: "both"
  }, {
    name: "Fútbol Americano (Liniero)",
    sex: "M"
  }, {
    name: "Basquetbol",
    sex: "both"
  }, {
    name: "Netball",
    sex: "F"
  }, {
    name: "Voleibol",
    sex: "both"
  }]
}] as {
  id: string;
  name: string;
  reference: string;
  range: string;
  isMatch: (ib: number) => boolean;
  sports: StatureSportItem[];
}[]).map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports)
}));
export const LREI_CATEGORIES: {
  id: string;
  name: string;
  reference: string;
  range: string;
  isMatch: (lrei: number) => boolean;
  sports: StatureSportItem[];
}[] = ([{
  id: "braquiesquelico",
  name: "Braquiesquélico",
  reference: "Extremidades Inferiores Cortas",
  range: "≤ 54.9%",
  isMatch: (lrei: number) => lrei <= 54.9,
  sports: [{
    name: "Atletismo-Corredor (Velocidad)",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "both"
  }, {
    name: "Atletismo-Corredor (Larga distancia y Maratones)",
    sex: "both"
  }, {
    name: "Gimnasia",
    sex: "both"
  }, {
    name: "Piloto",
    sex: "M"
  }, {
    name: "Lucha",
    sex: "both"
  }, {
    name: "Halterofilia",
    sex: "both"
  }, {
    name: "Clavados",
    sex: "both"
  }, {
    name: "Rugby (Extremo-jugador de campo)",
    sex: "both"
  }, {
    name: "Fútbol Australiano (Extremo-jugador de campo)",
    sex: "M"
  }, {
    name: "Fútbol Americano (Extremo-jugador de campo)",
    sex: "M"
  }, {
    name: "Judo",
    sex: "both"
  }, {
    name: "Béisbol",
    sex: "M"
  }]
}, {
  id: "mesosquelico",
  name: "Mesosquélico",
  reference: "Extremidades Inferiores Intermedias",
  range: "55.0% - 56.9%",
  isMatch: (lrei: number) => lrei > 54.9 && lrei <= 56.9,
  sports: [{
    name: "Lanzamiento",
    sex: "both"
  }, {
    name: "Natación",
    sex: "both"
  }, {
    name: "Rugby (Delantero)",
    sex: "both"
  }, {
    name: "Fútbol Americano (Liniero)",
    sex: "M"
  }, {
    name: "Béisbol",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }]
}, {
  id: "macrosquelico",
  name: "Macrosquélico",
  reference: "Extremidades Inferiores Largas",
  range: "≥ 57.0%",
  isMatch: (lrei: number) => lrei > 56.9,
  sports: [{
    name: "Corredor (Media distancia)",
    sex: "both"
  }, {
    name: "Salto (altura y triple salto)",
    sex: "both"
  }, {
    name: "Baloncesto",
    sex: "both"
  }, {
    name: "Voleibol",
    sex: "both"
  }, {
    name: "Netball",
    sex: "F"
  }, {
    name: "Remo",
    sex: "both"
  }, {
    name: "Ciclismo",
    sex: "both"
  }]
}] as {
  id: string;
  name: string;
  reference: string;
  range: string;
  isMatch: (lrei: number) => boolean;
  sports: StatureSportItem[];
}[]).map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports)
}));
export const IRMI_CATEGORIES: {
  id: string;
  name: string;
  reference: string;
  range: string;
  isMatch: (irmi: number) => boolean;
  sports: StatureSportItem[];
}[] = ([{
  id: "braquisquelico",
  name: "Braquisquélico",
  reference: "Extremidades inferiores cortas",
  range: "≤ 84.9%",
  isMatch: (irmi: number) => irmi <= 84.9,
  sports: [{
    name: "Atletismo-Corredor (Velocidad)",
    sex: "both"
  }, {
    name: "Atletismo-Corredor (Larga distancia y Maratones)",
    sex: "both"
  }, {
    name: "Gimnasia",
    sex: "both"
  }, {
    name: "Piloto",
    sex: "M"
  }, {
    name: "Lucha",
    sex: "both"
  }, {
    name: "Halterofilia",
    sex: "both"
  }, {
    name: "Clavados",
    sex: "both"
  }, {
    name: "Rugby (Extremo-jugador de campo)",
    sex: "both"
  }, {
    name: "Rugby (URBA): Medio Scrum",
    sex: "M"
  }, {
    name: "Fútbol Australiano (Extremo-jugador de campo)",
    sex: "M"
  }, {
    name: "Fútbol Americano (Extremo-jugador de campo)",
    sex: "M"
  }, {
    name: "Judo",
    sex: "both"
  }, {
    name: "Béisbol",
    sex: "M"
  }]
}, {
  id: "mesosquelico",
  name: "Mesosquélico",
  reference: "Extremidades inferiores medianas",
  range: "85.0% - 89.9%",
  isMatch: (irmi: number) => irmi > 84.9 && irmi <= 89.9,
  sports: [{
    name: "Lanzamiento",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "F"
  }, {
    name: "Natación",
    sex: "both"
  }, {
    name: "Rugby (Delantero)",
    sex: "both"
  }, {
    name: "Rugby (URBA): Ala",
    sex: "M"
  }, {
    name: "Rugby (URBA): Apertura",
    sex: "M"
  }, {
    name: "Rugby (URBA): Fullback / Zaguero",
    sex: "M"
  }, {
    name: "Rugby (URBA): Hooker / Talonador",
    sex: "M"
  }, {
    name: "Rugby (URBA): Pilar (Izquierdo y Derecho)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Tercera línea (Alas y Octavo)",
    sex: "M"
  }, {
    name: "Fútbol Americano (Liniero)",
    sex: "M"
  }, {
    name: "Béisbol",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }]
}, {
  id: "macrosquelico",
  name: "Macrosquélico",
  reference: "Extremidades inferiores largas",
  range: "≥ 90.0%",
  isMatch: (irmi: number) => irmi > 89.9,
  sports: [{
    name: "Atletismo-Corredor (Media distancia)",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Centro (Interior y Exterior)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Segunda Línea",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Apoyadores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Backs defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Corredores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros ofensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Mariscales de campo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Receptores abiertos (Mexicano)",
    sex: "M"
  }, {
    name: "Salto (altura y triple salto)",
    sex: "both"
  }, {
    name: "Baloncesto",
    sex: "both"
  }, {
    name: "Voleibol",
    sex: "both"
  }, {
    name: "Netball",
    sex: "F"
  }, {
    name: "Remo",
    sex: "both"
  }, {
    name: "Ciclismo",
    sex: "both"
  }, {
    name: "Taekwondo",
    sex: "both"
  }]
}] as {
  id: string;
  name: string;
  reference: string;
  range: string;
  isMatch: (irmi: number) => boolean;
  sports: StatureSportItem[];
}[]).map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports)
}));
export const CRURAL_CATEGORIES = [{
  id: "bajo",
  name: "Bajo",
  reference: "Pierna corta respecto al muslo",
  menRange: "< 81",
  womenRange: "< 79",
  isMatch: (ic: number, isFemale: boolean) => isFemale ? ic < 79 : ic < 81,
  sports: [{
    name: "Atletismo-Corredor (Larga distancia y Maratón)",
    sex: "both"
  }, {
    name: "Halterofilia",
    sex: "both"
  }, {
    name: "Powerlifting",
    sex: "both"
  }, {
    name: "Strongman",
    sex: "M"
  }, {
    name: "CrossFit",
    sex: "both"
  }, {
    name: "Lanzamientos en atletismo (Lanzamiento de peso/bala, disco y martillo)",
    sex: "both"
  }, {
    name: "Lucha libre olímpica",
    sex: "both"
  }, {
    name: "Lucha grecorromana",
    sex: "M"
  }, {
    name: "Judo",
    sex: "both"
  }, {
    name: "Jiu-Jitsu brasileño (BJJ)",
    sex: "both"
  }, {
    name: "Sumo",
    sex: "M"
  }, {
    name: "Sambo",
    sex: "both"
  }, {
    name: "Ciclismo de pista",
    sex: "both"
  }, {
    name: "Ciclismo de montaña (Downhill o descenso)",
    sex: "both"
  }, {
    name: "Gimnasia artística (anillas, suelo, salto)",
    sex: "M"
  }, {
    name: "Gimnasia artística (barras asimétricas, viga, suelo, salto)",
    sex: "F"
  }, {
    name: "Clavados",
    sex: "both"
  }, {
    name: "Esquí alpino",
    sex: "both"
  }, {
    name: "Gimnasia rítmica",
    sex: "F"
  }, {
    name: "Patinaje artístico sobre hielo",
    sex: "both"
  }, {
    name: "Snowboard (halfpipe/slalom)",
    sex: "both"
  }, {
    name: "Salto de esquí",
    sex: "both"
  }, {
    name: "Bobsleigh y Skeleton (en la fase crítica de empuje explosivo inicial)",
    sex: "both"
  }, {
    name: "Fútbol americano (línea ofensiva y defensiva)",
    sex: "M"
  }, {
    name: "Deportes de Precisión y Postura Estable",
    sex: "both"
  }, {
    name: "Tiro con arco",
    sex: "both"
  }, {
    name: "Tiro deportivo",
    sex: "both"
  }, {
    name: "Golf",
    sex: "both"
  }, {
    name: "Rugby (Delanteros/Forwards)",
    sex: "both"
  }]
}, {
  id: "mediano",
  name: "Mediano",
  reference: "Relación muslo-pierna equilibrada",
  menRange: "81 - 86",
  womenRange: "79 - 84",
  isMatch: (ic: number, isFemale: boolean) => isFemale ? ic >= 79 && ic <= 84 : ic >= 81 && ic <= 86,
  sports: [{
    name: "Fútbol (mediocampistas y extremos)",
    sex: "both"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol americano (receptores, esquineros)",
    sex: "M"
  }, {
    name: "Rugby (en las posiciones de backs o tres cuartos)",
    sex: "both"
  }, {
    name: "Decatlón",
    sex: "M"
  }, {
    name: "Heptatlón",
    sex: "F"
  }, {
    name: "Hockey sobre césped",
    sex: "both"
  }, {
    name: "Hockey sobre hielo",
    sex: "both"
  }, {
    name: "Fútbol australiano",
    sex: "M"
  }, {
    name: "Fútbol sala",
    sex: "both"
  }, {
    name: "Taekwondo (facilita patadas altas con buen alcance y velocidad)",
    sex: "both"
  }, {
    name: "Kickboxing",
    sex: "both"
  }, {
    name: "Muay Thai",
    sex: "both"
  }, {
    name: "Artes marciales mixtas (MMA)",
    sex: "both"
  }, {
    name: "Esgrima (equilibrio entre la estocada larga y la recuperación rápida)",
    sex: "both"
  }, {
    name: "Natación (estilos libre y mariposa) (Velocidad)",
    sex: "both"
  }, {
    name: "Remo (embarcaciones cortas y largas)",
    sex: "both"
  }, {
    name: "Piragüismo / Canotaje",
    sex: "both"
  }, {
    name: "Patinaje de velocidad sobre hielo",
    sex: "both"
  }, {
    name: "Waterpolo",
    sex: "both"
  }, {
    name: "Tenis",
    sex: "both"
  }, {
    name: "Bádminton",
    sex: "both"
  }, {
    name: "Pádel",
    sex: "both"
  }, {
    name: "Squash",
    sex: "both"
  }, {
    name: "Tenis de mesa",
    sex: "both"
  }, {
    name: "Balonmano",
    sex: "both"
  }]
}, {
  id: "alto",
  name: "Alto",
  reference: "Pierna larga respecto al muslo",
  menRange: "> 86",
  womenRange: "> 84",
  isMatch: (ic: number, isFemale: boolean) => isFemale ? ic > 84 : ic > 86,
  sports: [{
    name: "Ciclismo (Ruta-Pista)",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "both"
  }, {
    name: "Carreras de velocidad (100m, 200m, 400m)",
    sex: "both"
  }, {
    name: "Carreras de media distancia (800m, 1500m)",
    sex: "both"
  }, {
    name: "Carreras de fondo y Maratón",
    sex: "both"
  }, {
    name: "Carreras con vallas (110m, 400m vallas)",
    sex: "M"
  }, {
    name: "Carreras con vallas (100m, 400m vallas)",
    sex: "F"
  }, {
    name: "Carreras de obstáculos (3000m obstáculos)",
    sex: "both"
  }, {
    name: "Marcha atlética",
    sex: "both"
  }, {
    name: "Salto de altura",
    sex: "both"
  }, {
    name: "Salto de longitud",
    sex: "both"
  }, {
    name: "Triple salto",
    sex: "both"
  }, {
    name: "Salto con pértiga",
    sex: "both"
  }, {
    name: "Baloncesto (bases, escoltas y aleros)",
    sex: "both"
  }, {
    name: "Voleibol (especialmente centrales y atacantes)",
    sex: "both"
  }, {
    name: "Voleibol (centrales, opuestas y receptoras)",
    sex: "F"
  }, {
    name: "Baloncesto (aleros y pívots móviles)",
    sex: "F"
  }, {
    name: "Voleibol de playa",
    sex: "both"
  }, {
    name: "Netball",
    sex: "F"
  }, {
    name: "Korfbal",
    sex: "both"
  }, {
    name: "Tenis (jugadores de saque y red)",
    sex: "both"
  }, {
    name: "Bádminton",
    sex: "both"
  }, {
    name: "Taekwondo",
    sex: "both"
  }, {
    name: "Esgrima",
    sex: "both"
  }]
}].map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports as StatureSportItem[])
}));
export const ACROMIO_ILIAC_CATEGORIES = [{
  id: "trapezoidal",
  name: "Tronco Trapezoidal",
  reference: "Hombros notablemente anchos respecto a la pelvis",
  menRange: "< 70",
  womenRange: "< 75",
  isMatch: (iai: number, isFemale: boolean) => isFemale ? iai < 75 : iai < 70,
  sports: [{
    name: "Remero de canoa y kayak",
    sex: "M"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "both"
  }, {
    name: "Rugby (URBA): Ala",
    sex: "M"
  }, {
    name: "Rugby (URBA): Centro (Interior y Exterior)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Hooker / Talonador",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Backs defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Corredores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Receptores abiertos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Boxeo",
    sex: "both"
  }, {
    name: "Natación",
    sex: "both"
  }, {
    name: "Waterpolo",
    sex: "both"
  }, {
    name: "Lanzamientos (bala, disco, jabalina)",
    sex: "both"
  }, {
    name: "Béisbol",
    sex: "M"
  }, {
    name: "Escalada Deportiva",
    sex: "both"
  }, {
    name: "CrossFit",
    sex: "both"
  }, {
    name: "Halterofilia",
    sex: "both"
  }, {
    name: "Gimnasia Artística",
    sex: "both"
  }, {
    name: "Piragüismo y Remo",
    sex: "F"
  }, {
    name: "Bádminton y Tenis",
    sex: "both"
  }]
}, {
  id: "intermedio",
  name: "Tronco Intermedio (cuadrado)",
  reference: "Relación acromio-ilíaca equilibrada",
  menRange: "70 - 74.9",
  womenRange: "75 - 80",
  isMatch: (iai: number, isFemale: boolean) => isFemale ? iai >= 75 && iai <= 80 : iai >= 70 && iai < 75,
  sports: [{
    name: "Ballet",
    sex: "both"
  }, {
    name: "Fútbol Americano (LFA): Apoyadores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Mariscales de campo (Mexicano)",
    sex: "M"
  }, {
    name: "Rugby",
    sex: "both"
  }, {
    name: "Rugby (URBA): Apertura",
    sex: "M"
  }, {
    name: "Rugby (URBA): Fullback / Zaguero",
    sex: "M"
  }, {
    name: "Rugby (URBA): Medio Scrum",
    sex: "M"
  }, {
    name: "Rugby (URBA): Pilar (Izquierdo y Derecho)",
    sex: "M"
  }, {
    name: "Rugby (URBA): Segunda Línea",
    sex: "M"
  }, {
    name: "Rugby (URBA): Tercera línea (Alas y Octavo)",
    sex: "M"
  }, {
    name: "Balonmano",
    sex: "both"
  }, {
    name: "Gimnasia Rítmica",
    sex: "F"
  }, {
    name: "Atletismo (Fondo y Marcha)",
    sex: "both"
  }, {
    name: "Fútbol",
    sex: "both"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }, {
    name: "Taekwondo",
    sex: "both"
  }, {
    name: "Boxeo",
    sex: "both"
  }, {
    name: "Atletismo (Velocidad y Vallas)",
    sex: "both"
  }, {
    name: "Baloncesto",
    sex: "both"
  }, {
    name: "Voleibol",
    sex: "both"
  }]
}, {
  id: "rectangular",
  name: "Tronco Rectangular",
  reference: "Pelvis proporcionalmente ancha respecto a hombros",
  menRange: "≥ 75",
  womenRange: "> 80",
  isMatch: (iai: number, isFemale: boolean) => isFemale ? iai > 80 : iai >= 75,
  sports: [{
    name: "Ciclismo",
    sex: "both"
  }, {
    name: "Fútbol Americano (LFA): Linieros ofensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Gimnasia",
    sex: "both"
  }, {
    name: "Atletismo (Maratón)",
    sex: "both"
  }, {
    name: "Ballet",
    sex: "both"
  }, {
    name: "Deportes de combate de agarre y Powerlifting",
    sex: "M"
  }, {
    name: "Piragüismo",
    sex: "both"
  }, {
    name: "Halterofilia (Cat. Medias/Pesadas)",
    sex: "F"
  }, {
    name: "Rugby (Delanteras / Forwards)",
    sex: "F"
  }, {
    name: "Lanzamientos (Peso, Disco, Martillo)",
    sex: "both"
  }, {
    name: "Judo",
    sex: "F"
  }, {
    name: "Lucha Olímpica",
    sex: "F"
  }, {
    name: "Powerlifting",
    sex: "F"
  }]
}].map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports as StatureSportItem[])
}));
export const RELATIVE_SPAN_CATEGORIES = [{
  id: "menor",
  name: "Envergadura menor a la Estatura",
  reference: "Brazos proporcionalmente cortos (< 99.5%)",
  range: "< 99.5%",
  isMatch: (relSpan: number) => relSpan < 99.5,
  sports: [{
    name: "Gimnasia Artística (anillas, paralelas)",
    sex: "M"
  }, {
    name: "Gimnasia Artística (barras asimétricas, viga, suelo)",
    sex: "F"
  }, {
    name: "Halterofilia",
    sex: "both"
  }, {
    name: "Powerlifting",
    sex: "both"
  }]
}, {
  id: "igual",
  name: "Envergadura y Estatura iguales",
  reference: "Relación 1:1 equilibrada (99.5% - 100.5%)",
  range: "99.5% - 100.5%",
  isMatch: (relSpan: number) => relSpan >= 99.5 && relSpan <= 100.5,
  sports: [{
    name: "CrossFit",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "F"
  }, {
    name: "Fútbol (Jugadores de campo)",
    sex: "both"
  }, {
    name: "Atletismo (Velocidad)",
    sex: "both"
  }, {
    name: "Judo",
    sex: "both"
  }, {
    name: "Lucha Olímpica",
    sex: "both"
  }, {
    name: "Fútbol (Porteros)",
    sex: "both"
  }, {
    name: "Tenis",
    sex: "both"
  }, {
    name: "Balonmano",
    sex: "both"
  }, {
    name: "Bádminton",
    sex: "both"
  }]
}, {
  id: "mayor",
  name: "Envergadura mayor a la Estatura",
  reference: "Brazos largos y mayor alcance (> 100.5%)",
  range: "> 100.5%",
  isMatch: (relSpan: number) => relSpan > 100.5,
  sports: [{
    name: "Atletismo (Afro-americanos)",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Apoyadores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Backs defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Corredores (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros defensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Linieros ofensivos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Mariscales de campo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Americano (LFA): Receptores abiertos (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }, {
    name: "Baloncesto",
    sex: "both"
  }, {
    name: "Boxeo",
    sex: "both"
  }, {
    name: "Remo",
    sex: "both"
  }, {
    name: "Natación (Velocidad/Mariposa)",
    sex: "both"
  }, {
    name: "Lanzamientos (bala, disco, jabalina)",
    sex: "both"
  }, {
    name: "Voleibol",
    sex: "both"
  }, {
    name: "Remo y Piragüismo",
    sex: "both"
  }, {
    name: "Taekwondo",
    sex: "both"
  }, {
    name: "Natación",
    sex: "both"
  }, {
    name: "Escalada Deportiva",
    sex: "both"
  }, {
    name: "Waterpolo",
    sex: "both"
  }]
}].map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports as StatureSportItem[])
}));
export const FOOT_LENGTH_CATEGORIES = [{
  id: "macropodio",
  name: "Macropodio / Largo",
  reference: "Pie largo respecto a la estatura",
  menRange: "> 15.6%",
  womenRange: "> 15.1%",
  isMatch: (lrp: number, isFemale: boolean) => isFemale ? lrp > 15.1 : lrp > 15.6,
  sports: [{
    name: "Natación (Velocidad)",
    sex: "both"
  }, {
    name: "Atletismo (Velocidad)",
    sex: "both"
  }, {
    name: "Remo",
    sex: "both"
  }, {
    name: "Piragüismo",
    sex: "both"
  }, {
    name: "Baloncesto",
    sex: "both"
  }, {
    name: "Voleibol",
    sex: "both"
  }, {
    name: "Waterpolo",
    sex: "both"
  }, {
    name: "Saltos (Altura y Longitud)",
    sex: "both"
  }]
}, {
  id: "metriopodio",
  name: "Metriopodio / Media",
  reference: "Longitud de pie intermedia",
  menRange: "14.8% – 15.6%",
  womenRange: "14.3% – 15.1%",
  isMatch: (lrp: number, isFemale: boolean) => isFemale ? lrp >= 14.3 && lrp <= 15.1 : lrp >= 14.8 && lrp <= 15.6,
  sports: [{
    name: "Natación de corta y media Distancia",
    sex: "both"
  }, {
    name: "FlagFootball (IFAF)",
    sex: "both"
  }, {
    name: "Balonmano",
    sex: "both"
  }, {
    name: "Tenis",
    sex: "both"
  }, {
    name: "Bádminton",
    sex: "both"
  }, {
    name: "Lanzamientos (bala, disco, jabalina)",
    sex: "both"
  }, {
    name: "Atletismo (Velocidad/Vallas)",
    sex: "both"
  }, {
    name: "Atletismo (Fondo y Marcha)",
    sex: "both"
  }, {
    name: "Judo",
    sex: "both"
  }, {
    name: "Lucha Olímpica",
    sex: "both"
  }, {
    name: "Taekwondo",
    sex: "both"
  }, {
    name: "Boxeo",
    sex: "both"
  }, {
    name: "Fútbol (Jugadores de campo)",
    sex: "both"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Central (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Defensa Lateral (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Delantero (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Defensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Medio Ofensivo (Mexicano)",
    sex: "M"
  }, {
    name: "Fútbol Profesional (Mexfut-Pro): Portero (Mexicano)",
    sex: "M"
  }, {
    name: "CrossFit",
    sex: "both"
  }]
}, {
  id: "braquipodio",
  name: "Braquipodio / Corto",
  reference: "Pie corto respecto a la estatura",
  menRange: "< 14.8%",
  womenRange: "< 14.3%",
  isMatch: (lrp: number, isFemale: boolean) => isFemale ? lrp < 14.3 : lrp < 14.8,
  sports: [{
    name: "Natación de corta y media Distancia",
    sex: "both"
  }, {
    name: "Gimnasia Artística",
    sex: "both"
  }, {
    name: "Powerlifting",
    sex: "both"
  }, {
    name: "Halterofilia",
    sex: "both"
  }]
}].map(cat => ({
  ...cat,
  sports: normalizeAndSortSportItems(cat.sports as StatureSportItem[])
}));
export const isSportApplicableForSex = (sport: string | StatureSportItem, isFemale: boolean): boolean => {
  if (typeof sport !== "string") return isStatureSportApplicableForSex(sport, isFemale);
  const lower = sport.toLowerCase();
  if (!isFemale) return !lower.includes("mujer");
  return !(
    lower.includes("grecorromana") ||
    lower.includes("decatl") ||
    lower.includes("110m vallas") ||
    lower.includes("110 m vallas") ||
    lower.includes("futbol americano") ||
    lower.includes("fútbol americano") ||
    lower.includes("futbol australiano") ||
    lower.includes("fútbol australiano") ||
    lower.includes("beisbol") ||
    lower.includes("béisbol") ||
    lower.includes("cricket") ||
    lower.includes("críquet") ||
    lower.includes("criket") ||
    lower.includes("strongman") ||
    lower.includes("piloto")
  );
};
export const TRIAL_CATEGORY_LABELS: Record<TrialCategoryId, string> = {
  basic: "Básicas",
  skinfolds: "Pliegues Cutáneos",
  girths: "Circunferencias (Perímetros)",
  lengths: "Longitudes y Alturas",
  breadths: "Diámetros Óseos"
};
export const ISAK_TRIAL_MEASURES: IsakTrialMeasure[] = [{
  key: "bodyMass",
  label: "Masa Corporal",
  unit: "kg",
  category: "basic",
  level: 1
}, {
  key: "stature",
  label: "Estatura",
  unit: "cm",
  category: "basic",
  level: 1
}, {
  key: "sittingHeight",
  label: "Estatura Sentado",
  unit: "cm",
  category: "basic",
  level: 2
}, {
  key: "armSpan",
  label: "Envergadura",
  unit: "cm",
  category: "basic",
  level: 2
}, {
  key: "triceps",
  label: "Tríceps",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "subscapular",
  label: "Subescapular",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "biceps",
  label: "Bíceps",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "pectoral",
  label: "Pectoral",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "axillary",
  label: "Axilar",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "iliacCrest",
  label: "Cresta Ilíaca",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "supraspinale",
  label: "Supraespinal",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "abdominal",
  label: "Abdominal",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "frontThigh",
  label: "Muslo Frontal",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "medialCalf",
  label: "Pantorrilla Medial",
  unit: "mm",
  category: "skinfolds",
  level: 1
}, {
  key: "headGirth",
  label: "Cabeza",
  unit: "cm",
  category: "girths",
  level: 2
}, {
  key: "neckGirth",
  label: "Cuello",
  unit: "cm",
  category: "girths",
  level: 2
}, {
  key: "armRelaxedGirth",
  label: "Brazo (relajado)",
  unit: "cm",
  category: "girths",
  level: 1
}, {
  key: "armFlexedGirth",
  label: "Brazo (contraído)",
  unit: "cm",
  category: "girths",
  level: 1
}, {
  key: "forearmGirth",
  label: "Antebrazo (máximo)",
  unit: "cm",
  category: "girths",
  level: 2
}, {
  key: "wristGirth",
  label: "Muñeca (estiloideo distal)",
  unit: "cm",
  category: "girths",
  level: 2
}, {
  key: "chestGirth",
  label: "Tórax (mesoesternal)",
  unit: "cm",
  category: "girths",
  level: 2
}, {
  key: "waistGirth",
  label: "Cintura (mínima)",
  unit: "cm",
  category: "girths",
  level: 1
}, {
  key: "hipGirth",
  label: "Caderas (máximo)",
  unit: "cm",
  category: "girths",
  level: 1
}, {
  key: "thighGlutealGirth",
  label: "Muslo (1 cm glúteo)",
  unit: "cm",
  category: "girths",
  level: 2
}, {
  key: "thighMidGirth",
  label: "Muslo medio (troch-tib-lat)",
  unit: "cm",
  category: "girths",
  level: 2
}, {
  key: "calfGirth",
  label: "Pantorrilla / Pierna (máximo)",
  unit: "cm",
  category: "girths",
  level: 1
}, {
  key: "ankleGirth",
  label: "Tobillo (mínimo)",
  unit: "cm",
  category: "girths",
  level: 2
}, {
  key: "acromialeRadiale",
  label: "Acromiale-radiale",
  unit: "cm",
  category: "lengths",
  level: 2
}, {
  key: "radialeStylion",
  label: "Radiale-stylion",
  unit: "cm",
  category: "lengths",
  level: 2
}, {
  key: "midstylionDactylion",
  label: "Midstylion-dactylion",
  unit: "cm",
  category: "lengths",
  level: 2
}, {
  key: "iliospinaleHeight",
  label: "Altura Iliospinale",
  unit: "cm",
  category: "lengths",
  level: 2
}, {
  key: "trochantericHeight",
  label: "Altura Trochanteria",
  unit: "cm",
  category: "lengths",
  level: 2
}, {
  key: "trochTibialeLat",
  label: "Troch-tibiale laterale",
  unit: "cm",
  category: "lengths",
  level: 2
}, {
  key: "tibialeLatHeight",
  label: "Altura Tibiale laterale",
  unit: "cm",
  category: "lengths",
  level: 2
}, {
  key: "tibMedSphyrionTib",
  label: "Tib med-sphyrion tibiale",
  unit: "cm",
  category: "lengths",
  level: 2
}, {
  key: "biacromial",
  label: "Biacromial",
  unit: "cm",
  category: "breadths",
  level: 2
}, {
  key: "apAbdominal",
  label: "Abdominal A-P",
  unit: "cm",
  category: "breadths",
  level: 2
}, {
  key: "biiliocristal",
  label: "Biiliocristal",
  unit: "cm",
  category: "breadths",
  level: 2
}, {
  key: "footLength",
  label: "Longitud del pié",
  unit: "cm",
  category: "breadths",
  level: 2
}, {
  key: "transverseChest",
  label: "Tórax transverso",
  unit: "cm",
  category: "breadths",
  level: 2
}, {
  key: "apChest",
  label: "Tórax A-P",
  unit: "cm",
  category: "breadths",
  level: 2
}, {
  key: "humeral",
  label: "Humeral",
  unit: "cm",
  category: "breadths",
  level: 1
}, {
  key: "biestyloid",
  label: "Biestiloideo",
  unit: "cm",
  category: "breadths",
  level: 2
}, {
  key: "femoral",
  label: "Femoral",
  unit: "cm",
  category: "breadths",
  level: 1
}];
export function roundTrialValue(n: number): number {
  return Math.round((n + 1e-9) * 100) / 100;
}
export function computeTrialSummary(
  rawTrials: string[] | undefined,
  mode: 'auto' | 'mean' | 'median',
  category: TrialCategoryId = "basic",
): TrialSummaryResult {
  const thresholdPercent = category === "skinfolds" ? 5 : 1;
  if (!rawTrials) return {
    value: null,
    methodUsed: null,
    count: 0,
    diffPercent: null,
    thresholdPercent,
    requiresThird: false,
    hasThird: false
  };
  const parseVal = (s: string) => {
    const n = parseFloat(s.replace(",", ".").trim());
    return !isNaN(n) && n >= 0 ? n : null;
  };
  const n1 = parseVal(rawTrials[0]);
  const n2 = parseVal(rawTrials[1]);
  const n3 = parseVal(rawTrials[2]);
  let diffPercent: number | null = null;
  if (n1 !== null && n2 !== null) {
    const mean12 = (n1 + n2) / 2;
    diffPercent = n1 === n2 ? 0 : mean12 > 0 ? Math.abs(n1 - n2) / mean12 * 100 : 100;
  }
  const requiresThird = diffPercent !== null && diffPercent > thresholdPercent;
  const hasThird = requiresThird && n3 !== null;
  const nums = [n1, n2, requiresThird ? n3 : null].filter((n): n is number => n !== null);
  if (nums.length === 0) return {
    value: null,
    methodUsed: null,
    count: 0,
    diffPercent,
    thresholdPercent,
    requiresThird,
    hasThird
  };
  if (nums.length === 1) return {
    value: roundTrialValue(nums[0]),
    methodUsed: "Valor",
    count: 1,
    diffPercent,
    thresholdPercent,
    requiresThird,
    hasThird
  };
  if (mode === "auto" && requiresThird && !hasThird) return {
    value: null,
    methodUsed: null,
    count: nums.length,
    diffPercent,
    thresholdPercent,
    requiresThird: true,
    hasThird: false
  };
  const mean = nums.reduce((acc, n) => acc + n, 0) / nums.length;
  const sorted = [...nums].sort((a, b) => a - b);
  const median = sorted.length === 2 ? (sorted[0] + sorted[1]) / 2 : sorted[Math.floor(sorted.length / 2)];
  if (mode === "mean") return {
    value: roundTrialValue(mean),
    methodUsed: "Media",
    count: nums.length,
    diffPercent,
    thresholdPercent,
    requiresThird,
    hasThird
  };
  if (mode === "median") return {
    value: roundTrialValue(median),
    methodUsed: nums.length === 2 ? "Media" : "Mediana",
    count: nums.length,
    diffPercent,
    thresholdPercent,
    requiresThird,
    hasThird
  };
  if (nums.length === 2) return {
    value: roundTrialValue(mean),
    methodUsed: "Media",
    count: 2,
    diffPercent,
    thresholdPercent,
    requiresThird,
    hasThird
  };
  return {
    value: roundTrialValue(median),
    methodUsed: "Mediana",
    count: nums.length,
    diffPercent,
    thresholdPercent,
    requiresThird,
    hasThird
  };
}
export const MeasurementsPanel: React.FC<MeasurementsPanelProps> = ({
  isakProfile,
  onIsakProfileChange,
  landmarks,
  dimensions,
  onApplyPreset,
  selectedPresetId,
  onSyncWithCanvas,
  onBackToCanvas,
  folderStore,
  loadedSession,
  tabTrigger,
  onSessionExtrasChange,
  onOpenNewFileModal,
  onTriggerLoadFile,
  onSaveToFolder,
  onLoadFolderRecord,
  onDeleteFolderRecord,
  onDeleteUserFolder,
  onExportGeneralZip
}) => {
  const [activeTab, setActiveTab] = useState<PanelTabId>("variables");
  const [expandedFolderId, setExpandedFolderId] = useState<string | null>(null);
  const [folderSearch, setFolderSearch] = useState("");
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [activeVariableSection, setActiveVariableSection] = useState<TrialCategoryId>("basic");
  const [trialProfileMode, setTrialProfileMode] = useState<'restricted' | 'complete'>("restricted");
  const [trialCategoryFilter, setTrialCategoryFilter] = useState<'all' | TrialCategoryId>("all");
  const [trialInputs, setTrialInputs] = useState<Record<string, [string, string, string]>>({});
  const [selectedSportId, setSelectedSportId] = useState("soccer");
  const [lastActiveSportId, setLastActiveSportId] = useState("soccer");
  const [isCustomSport, setIsCustomSport] = useState(false);
  const [customSportData, setCustomSportData] = useState<CustomSportSnapshot>({
    name: "Deporte Personalizado",
    targetEndo: 2.5,
    targetMeso: 5,
    targetEcto: 2.5,
    targetFatMin: 8,
    targetFatMax: 12,
    targetImoMin: 4.2,
    targetImoMax: 5.2
  });
  const [isExportingReport, setIsExportingReport] = useState<'pdf' | 'docx' | null>(null);
  const [compositionSubTab, setCompositionSubTab] = useState<'formulas' | 'models'>("formulas");
  const [proportionsSubTab, setProportionsSubTab] = useState<'indices' | 'phantom'>("indices");
  const [selectedFatFormulaId, setSelectedFatFormulaId] = useState("faulkner");
  const [enabledOutOfScopeFormulas, setEnabledOutOfScopeFormulas] = useState<string[]>([]);
  const [slaughterEthnicity, setSlaughterEthnicity] = useState<SlaughterEthnicity>("white");
  const [slaughterMaturation, setSlaughterMaturation] = useState<SlaughterMaturationStage>("auto");
  const [useLeeFormula, setUseLeeFormula] = useState(false);
  const [ethnicityLee, setEthnicityLee] = useState<EthnicityType>("caucasian");
  const [isEditingThigh, setIsEditingThigh] = useState(false);
  const [benchSittingDeducted, setBenchSittingDeducted] = useState(false);
  const [benchShoulderDeducted, setBenchShoulderDeducted] = useState(false);
  const [benchIlioAdded, setBenchIlioAdded] = useState(false);
  useEffect(() => {
    if (!loadedSession) return;
    setTrialInputs(loadedSession.trialInputs || {});
    if (loadedSession.trialProfileMode) setTrialProfileMode(loadedSession.trialProfileMode);
    if (loadedSession.selectedSportId) setSelectedSportId(loadedSession.selectedSportId);
    if (typeof loadedSession.isCustomSport === "boolean") setIsCustomSport(loadedSession.isCustomSport);
    if (loadedSession.customSportData) setCustomSportData(loadedSession.customSportData);
    if (loadedSession.selectedFatFormulaId) setSelectedFatFormulaId(loadedSession.selectedFatFormulaId);
    setEnabledOutOfScopeFormulas(loadedSession.enabledOutOfScopeFormulas || []);
    if (loadedSession.slaughterEthnicity) setSlaughterEthnicity(loadedSession.slaughterEthnicity);
    if (loadedSession.slaughterMaturation) setSlaughterMaturation(loadedSession.slaughterMaturation);
    if (typeof loadedSession.useLeeFormula === "boolean") setUseLeeFormula(loadedSession.useLeeFormula);
    if (loadedSession.ethnicityLee) setEthnicityLee(loadedSession.ethnicityLee);
    if (typeof loadedSession.benchSittingDeducted === "boolean") setBenchSittingDeducted(loadedSession.benchSittingDeducted);
    if (typeof loadedSession.benchShoulderDeducted === "boolean") setBenchShoulderDeducted(loadedSession.benchShoulderDeducted);
    if (typeof loadedSession.benchIlioAdded === "boolean") setBenchIlioAdded(loadedSession.benchIlioAdded);
  }, [loadedSession]);
  useEffect(() => {
    if (!tabTrigger) return;
    setActiveTab(tabTrigger.tab);
  }, [tabTrigger]);
  useEffect(() => {
    if (!onSessionExtrasChange) return;
    onSessionExtrasChange({
      trialInputs,
      trialProfileMode,
      selectedSportId,
      isCustomSport,
      customSportData,
      selectedFatFormulaId,
      enabledOutOfScopeFormulas,
      slaughterEthnicity,
      slaughterMaturation,
      useLeeFormula,
      ethnicityLee,
      benchSittingDeducted,
      benchShoulderDeducted,
      benchIlioAdded
    });
  }, [
    trialInputs,
    trialProfileMode,
    selectedSportId,
    isCustomSport,
    customSportData,
    selectedFatFormulaId,
    enabledOutOfScopeFormulas,
    slaughterEthnicity,
    slaughterMaturation,
    useLeeFormula,
    ethnicityLee,
    benchSittingDeducted,
    benchShoulderDeducted,
    benchIlioAdded,
    onSessionExtrasChange
  ]);
  const [phantomOnlyMeasured, setPhantomOnlyMeasured] = useState(false);
  const [phantomCategoryFilter, setPhantomCategoryFilter] = useState("all");
  const [phantomSearch, setPhantomSearch] = useState("");
  const [selectedCormicTab, setSelectedCormicTab] = useState<string | null>(null);
  const [selectedStatureTab, setSelectedStatureTab] = useState<StatureCategoryId | null>(null);
  const [selectedLresTab, setSelectedLresTab] = useState<string | null>(null);
  const [selectedBrachialTab, setSelectedBrachialTab] = useState<string | null>(null);
  const [selectedLreiTab, setSelectedLreiTab] = useState<string | null>(null);
  const [selectedIrmiTab, setSelectedIrmiTab] = useState<string | null>(null);
  const [selectedCruralTab, setSelectedCruralTab] = useState<string | null>(null);
  const [selectedAcromioTab, setSelectedAcromioTab] = useState<string | null>(null);
  const [selectedSpanTab, setSelectedSpanTab] = useState<string | null>(null);
  const [selectedFootTab, setSelectedFootTab] = useState<string | null>(null);
  const [showAllRankedSports, setShowAllRankedSports] = useState(false);
  const [expandedRankedSport, setExpandedRankedSport] = useState<string | null>(null);
  const handleToggleBenchSitting = () => {
    const bench = isakProfile.benchHeight || 0;
    if (bench <= 0) return;
    if (!benchSittingDeducted) {
      const net = Math.max(0, Number(((isakProfile.sittingHeight || 0) - bench).toFixed(1)));
      updateIsakField("sittingHeight", net);
      setBenchSittingDeducted(true);
    } else {
      const restored = Number(((isakProfile.sittingHeight || 0) + bench).toFixed(1));
      updateIsakField("sittingHeight", restored);
      setBenchSittingDeducted(false);
    }
  };
  const handleEstimateSittingHeight = () => {
    if (!isakProfile.stature || isakProfile.stature <= 0) return;
    const est = Number((isakProfile.stature * CONSTANTES.PHANTOM.RATIO_ESTIMACION_TALLA_SENTADO).toFixed(1));
    setBenchSittingDeducted(false);
    onIsakProfileChange({
      ...isakProfile,
      sittingHeight: est,
      sittingHeightEstimated: true,
      legLength: Number(Math.max(0, isakProfile.stature - est).toFixed(1)),
    });
  };
  const handleToggleBenchShoulder = () => {
    const bench = isakProfile.benchHeight || 0;
    if (bench <= 0) return;
    const current = isakProfile.sittingShoulderHeight || 0;
    if (!benchShoulderDeducted) {
      const net = Math.max(0, Number((current - bench).toFixed(1)));
      updateIsakField("sittingShoulderHeight", net);
      setBenchShoulderDeducted(true);
    } else {
      const restored = Number((current + bench).toFixed(1));
      updateIsakField("sittingShoulderHeight", restored);
      setBenchShoulderDeducted(false);
    }
  };
  const isSlaughterSelected = selectedFatFormulaId === "slaughter";
  const fatFormulas = useMemo(() => {
    return computeFatFormulas(isakProfile, slaughterEthnicity, slaughterMaturation);
  }, [isakProfile, slaughterEthnicity, slaughterMaturation]);
  const activeFatFormula = useMemo(() => {
    return fatFormulas.find(f => f.id === selectedFatFormulaId);
  }, [fatFormulas, selectedFatFormulaId]);
  const leeResult = useMemo(() => {
    return computeLeeMuscleMass(isakProfile, ethnicityLee);
  }, [isakProfile, ethnicityLee]);
  const fourComponent = useMemo(() => {
    const isCustomFat = selectedFatFormulaId !== "faulkner" && !isSlaughterSelected;
    const isCustomReady = Boolean(activeFatFormula && activeFatFormula.isAvailable);
    const missingCustom = isCustomFat && activeFatFormula && !isCustomReady
      ? activeFatFormula.missingSkinfolds
      : [];
    return computeFourComponent(
      isakProfile,
      selectedFatFormulaId !== "faulkner" && isCustomReady ? activeFatFormula!.fatPercent : void 0,
      selectedFatFormulaId !== "faulkner" && isCustomReady ? `${activeFatFormula!.name} (${activeFatFormula!.equationType})` : void 0,
      isSlaughterSelected ? false : useLeeFormula,
      ethnicityLee,
      void 0,
      isSlaughterSelected,
      isCustomFat,
      missingCustom
    );
  }, [isakProfile, selectedFatFormulaId, activeFatFormula, useLeeFormula, ethnicityLee, isSlaughterSelected]);
  const sumThreeSkinfolds = useMemo(() => {
    const val = (isakProfile.subscapular || 0) + (isakProfile.supraspinale || 0) + (isakProfile.abdominal || 0);
    return Number(val.toFixed(1));
  }, [isakProfile.subscapular, isakProfile.supraspinale, isakProfile.abdominal]);
  const sumSixSkinfolds = useMemo(() => {
    const val = (isakProfile.triceps || 0) + (isakProfile.subscapular || 0) + (isakProfile.supraspinale || 0) + (isakProfile.abdominal || 0) + (isakProfile.frontThigh || 0) + (isakProfile.medialCalf || 0);
    return Number(val.toFixed(1));
  }, [isakProfile.triceps, isakProfile.subscapular, isakProfile.supraspinale, isakProfile.abdominal, isakProfile.frontThigh, isakProfile.medialCalf]);
  const fiveComponent = useMemo(() => {
    return computeFiveComponent(isakProfile);
  }, [isakProfile]);
  const somatotype = useMemo(() => {
    return computeSomatotype(isakProfile);
  }, [isakProfile]);
  const isNoSportCompare = !isCustomSport && selectedSportId === "none";
  const selectedSport = useMemo<ExtendedSportProfile | undefined>(() => {
    if (isNoSportCompare) return void 0;
    if (isCustomSport || selectedSportId === "custom") {
      const endo = Number(customSportData.targetEndo) || 0;
      const meso = Number(customSportData.targetMeso) || 0;
      const ecto = Number(customSportData.targetEcto) || 0;
      return {
        id: "custom",
        name: customSportData.name || "Deporte Personalizado",
        sport: customSportData.name || "Personalizado",
        targetEndo: endo,
        targetMeso: meso,
        targetEcto: ecto,
        targetFatMin: Number(customSportData.targetFatMin) || 8,
        targetFatMax: Number(customSportData.targetFatMax) || 12,
        targetImoMin: Number(customSportData.targetImoMin) || 4.2,
        targetImoMax: Number(customSportData.targetImoMax) || 5.2,
        description: `Somatotipo objetivo definido manualmente: Endomorfia ${endo}, Mesomorfia ${meso}, Ectomorfia ${ecto}.`,
        morphologicalKeys: [`Endomorfia Objetivo: ${endo}`, `Mesomorfia Objetivo: ${meso}`, `Ectomorfia Objetivo: ${ecto}`, `Coordenadas de Referencia: X = ${(ecto - endo).toFixed(1)}, Y = ${(2 * meso - (endo + ecto)).toFixed(1)}`]
      };
    }
    return SPORT_PROFILES.find(s => s.id === selectedSportId) || SPORT_PROFILES[0];
  }, [selectedSportId, isCustomSport, isNoSportCompare, customSportData]);
  const effectiveAge = useMemo(() => getEffectiveChronologicalAge(isakProfile), [isakProfile]);
  const validationResult = useMemo(() => validateAnthropometricProfile(isakProfile), [isakProfile]);
  const phvData = useMemo(() => {
    const computedLeg = isakProfile.stature > 0 && isakProfile.sittingHeight > 0 ? Number(Math.max(0, isakProfile.stature - isakProfile.sittingHeight).toFixed(1)) : void 0;
    return computePhv({
      sex: isakProfile.sex || "M",
      age: effectiveAge,
      stature: isakProfile.stature,
      sittingHeight: isakProfile.sittingHeight,
      legLength: computedLeg,
      bodyMass: isakProfile.bodyMass,
      measurementDate: isakProfile.measurementDate,
      birthDate: isakProfile.birthDate
    });
  }, [isakProfile, effectiveAge]);
  const phvMissingFields = phvData.missingFields || [];
  const hasPhvInputs = Boolean(phvData.isValid);
  const proportionalityIndices = useMemo(() => {
    const st = isakProfile.stature || 0;
    const sit = isakProfile.sittingHeight || 0;
    const span = isakProfile.armSpan || 0;
    const biac = isakProfile.biacromial || 0;
    const bicrest = isakProfile.biiliocristal || 0;
    const cormic = st > 0 && sit > 0 ? Number((sit / st * 100).toFixed(1)) : null;
    const isFemale = isakProfile.sex === "F";
    const cormicCategory = cormic !== null ? CORMIC_CATEGORIES.find(c => c.isMatch(cormic, isFemale)) || null : null;
    const cormicClass = cormicCategory ? `${cormicCategory.name} (${cormicCategory.reference})` : "";
    const relativeSpan = st > 0 && span > 0 ? Number((span / st * 100).toFixed(1)) : null;
    const spanCategory = relativeSpan !== null ? RELATIVE_SPAN_CATEGORIES.find(c => c.isMatch(relativeSpan)) || null : null;
    let spanClass = "";
    if (relativeSpan !== null && spanCategory) {
      const diff = Number((span - st).toFixed(1));
      spanClass = `${spanCategory.name} (${diff >= 0 ? `+${diff}` : diff} cm vs estatura)`;
    }
    const acromioIliac = biac > 0 && bicrest > 0 ? Number((bicrest / biac * 100).toFixed(1)) : null;
    const acromioCategory = acromioIliac !== null ? ACROMIO_ILIAC_CATEGORIES.find(c => c.isMatch(acromioIliac, isFemale)) || null : null;
    const acromioClass = acromioCategory ? `${acromioCategory.name} (${acromioCategory.reference})` : "";
    const lowerLimbLen = st > 0 && sit > 0 ? Number((st - sit).toFixed(1)) : null;
    const relLowerLimb = lowerLimbLen !== null && st > 0 ? Number((lowerLimbLen / st * 100).toFixed(1)) : null;
    const imo = fiveComponent.muscleToBoneRatio;
    const imoCeiling = isakProfile.sex === "F" ? CONSTANTES.IMO_HOLWAY.TECHO_MUJERES : CONSTANTES.IMO_HOLWAY.TECHO_HOMBRES;
    const iam = fiveComponent.adiposeToMuscleRatio;
    const statureCategory = st > 0 ? STATURE_CATEGORIES.find(c => c.isMatch(st, isFemale)) || null : null;
    const statureClass = statureCategory ? `${statureCategory.name} (${statureCategory.reference})` : "";
    const acroRad = isakProfile.acromialeRadiale || 0;
    const radStyl = isakProfile.radialeStylion || 0;
    const midDact = isakProfile.midstylionDactylion || 0;
    const upperLimbLen = acroRad > 0 && radStyl > 0 && midDact > 0 ? Number((acroRad + radStyl + midDact).toFixed(1)) : null;
    const lres = upperLimbLen !== null && st > 0 ? Number((upperLimbLen / st * 100).toFixed(1)) : null;
    const lresCategory = lres !== null ? LRES_CATEGORIES.find(c => c.isMatch(lres, isFemale)) || null : null;
    const lresClass = lresCategory ? `${lresCategory.name} (${lresCategory.reference})` : "";
    const brachialIndex = radStyl > 0 && acroRad > 0 ? Number((radStyl / acroRad * 100).toFixed(1)) : null;
    const brachialCategory = brachialIndex !== null ? BRACHIAL_CATEGORIES.find(c => c.isMatch(brachialIndex)) || null : null;
    const brachialClass = brachialCategory ? `${brachialCategory.name} (${brachialCategory.reference})` : "";
    const ilioHeight = isakProfile.iliospinaleHeight || 0;
    const benchH = isakProfile.benchHeight || 0;
    const alturaIleoespinal = ilioHeight > 0 ? Number((ilioHeight + (benchIlioAdded ? benchH : 0)).toFixed(1)) : null;
    const lrei = alturaIleoespinal !== null && st > 0 ? Number((alturaIleoespinal / st * 100).toFixed(1)) : null;
    const lreiCategory = lrei !== null ? LREI_CATEGORIES.find(c => c.isMatch(lrei)) || null : null;
    const lreiClass = lreiCategory ? `${lreiCategory.name} (${lreiCategory.reference})` : "";
    const lowerLimbManouvrier = st > 0 && sit > 0 ? Number((st - sit).toFixed(1)) : null;
    const irmi = lowerLimbManouvrier !== null && sit > 0 ? Number((lowerLimbManouvrier / sit * 100).toFixed(1)) : null;
    const irmiCategory = irmi !== null ? IRMI_CATEGORIES.find(c => c.isMatch(irmi)) || null : null;
    const irmiClass = irmiCategory ? `${irmiCategory.name} (${irmiCategory.reference})` : "";
    const longPierna = (isakProfile.tibMedSphyrionTib || 0) > 0 ? isakProfile.tibMedSphyrionTib : null;
    const tibLatH = isakProfile.tibialeLatHeight || 0;
    const trochTibLat = isakProfile.trochTibialeLat || 0;
    const trochH = isakProfile.trochantericHeight || 0;
    let longMuslo: number | null = null;
    let longMusloSource: "direct" | "troch-diff" | "derived" | null = null;
    if (trochTibLat > 0) {
      longMuslo = Number(trochTibLat.toFixed(1));
      longMusloSource = "direct";
    } else if (trochH > 0 && tibLatH > 0 && trochH > tibLatH) {
      longMuslo = Number((trochH - tibLatH).toFixed(1));
      longMusloSource = "troch-diff";
    } else if (alturaIleoespinal !== null && tibLatH > 0 && alturaIleoespinal > tibLatH) {
      longMuslo = Number((alturaIleoespinal - tibLatH).toFixed(1));
      longMusloSource = "derived";
    }
    const cruralIndex = longPierna !== null && longMuslo !== null && longMuslo > 0 ? Number((longPierna / longMuslo * 100).toFixed(1)) : null;
    const cruralCategory = cruralIndex !== null ? CRURAL_CATEGORIES.find(c => c.isMatch(cruralIndex, isFemale)) || null : null;
    const cruralClass = cruralCategory ? `${cruralCategory.name} (${cruralCategory.reference})` : "";
    const footLen = isakProfile.footLength || 0;
    const footRelative = footLen > 0 && st > 0 ? Number((footLen / st * 100).toFixed(1)) : null;
    const footCategory = footRelative !== null ? FOOT_LENGTH_CATEGORIES.find(c => c.isMatch(footRelative, isFemale)) || null : null;
    const footClass = footCategory ? `${footCategory.name} (${footCategory.reference})` : "";
    const mass = isakProfile.bodyMass || 0;
    const bmi = mass > 0 && st > 0 ? Number((mass / Math.pow(st / 100, 2)).toFixed(1)) : null;
    const bmiCuts = CONSTANTES.INDICES_ANTROPOMETRICOS.IMC_CORTES;
    const bmiCategory = bmi !== null
      ? bmi < bmiCuts.BAJO_PESO
        ? "Bajo peso"
        : bmi <= bmiCuts.NORMAL_MAX
          ? "Normopeso"
          : bmi <= bmiCuts.SOBREPESO_MAX
            ? "Sobrepeso"
            : bmi <= bmiCuts.OBESIDAD_I_MAX
              ? "Obesidad grado I"
              : bmi <= bmiCuts.OBESIDAD_II_MAX
                ? "Obesidad grado II"
                : "Obesidad grado III"
      : null;
    const waist = isakProfile.waistGirth || 0;
    const hip = isakProfile.hipGirth || 0;
    const whr = waist > 0 && hip > 0 ? Number((waist / hip).toFixed(2)) : null;
    const whrThreshold = isFemale ? CONSTANTES.INDICES_ANTROPOMETRICOS.ICC_RIESGO.MUJERES_ALTO : CONSTANTES.INDICES_ANTROPOMETRICOS.ICC_RIESGO.HOMBRES_ALTO;
    const whrCategory = whr !== null
      ? whr >= whrThreshold
        ? `Riesgo elevado (OMS ≥ ${whrThreshold.toFixed(2)})`
        : `Riesgo bajo / normal (OMS < ${whrThreshold.toFixed(2)})`
      : null;
    return {
      cormic,
      cormicCategory,
      cormicClass,
      statureCategory,
      statureClass,
      upperLimbLen,
      lres,
      lresCategory,
      lresClass,
      brachialIndex,
      brachialCategory,
      brachialClass,
      alturaIleoespinal,
      lrei,
      lreiCategory,
      lreiClass,
      lowerLimbManouvrier,
      irmi,
      irmiCategory,
      irmiClass,
      longPierna,
      longMuslo,
      longMusloSource,
      cruralIndex,
      cruralCategory,
      cruralClass,
      relativeSpan,
      spanCategory,
      spanClass,
      acromioIliac,
      acromioCategory,
      acromioClass,
      footRelative,
      footCategory,
      footClass,
      lowerLimbLen,
      relLowerLimb,
      imo,
      imoCeiling,
      iam,
      bmi,
      bmiCategory,
      whr,
      whrCategory,
      whrThreshold
    };
  }, [isakProfile, fiveComponent, benchIlioAdded]);
  const sportRanking = useMemo(() => {
    const isFemale = isakProfile.sex === "F";
    return computeSportRanking({
      indices: [
        {
          id: "stature",
          label: "Clasificación por Estatura",
          shortLabel: "Estatura",
          hasData: Boolean(proportionalityIndices.statureCategory),
          isPrincipal: true,
          sports: (proportionalityIndices.statureCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "cormic",
          label: "Índice Córmico",
          shortLabel: "Í. Córmico",
          hasData: Boolean(proportionalityIndices.cormicCategory),
          isPrincipal: true,
          sports: (proportionalityIndices.cormicCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "lres",
          label: "Long. Relativa Ext. Superior (L.R.E.S)",
          shortLabel: "L.R.E.S",
          hasData: Boolean(proportionalityIndices.lresCategory),
          isPrincipal: false,
          sports: (proportionalityIndices.lresCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "brachial",
          label: "Índice Braquial (I.B)",
          shortLabel: "Í. Braquial",
          hasData: Boolean(proportionalityIndices.brachialCategory),
          isPrincipal: true,
          sports: (proportionalityIndices.brachialCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "lrei",
          label: "Long. Relativa Ext. Inferior (L.R.E.I)",
          shortLabel: "L.R.E.I",
          hasData: Boolean(proportionalityIndices.lreiCategory),
          isPrincipal: false,
          sports: (proportionalityIndices.lreiCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "irmi",
          label: "Índice Relativo Miembros Inf. (IRMI)",
          shortLabel: "IRMI",
          hasData: Boolean(proportionalityIndices.irmiCategory),
          isPrincipal: false,
          sports: (proportionalityIndices.irmiCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "crural",
          label: "Índice Crural (I.C)",
          shortLabel: "Í. Crural",
          hasData: Boolean(proportionalityIndices.cruralCategory),
          isPrincipal: true,
          sports: (proportionalityIndices.cruralCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "acromio",
          label: "Índice Acromio-Ilíaco",
          shortLabel: "Acromio-Ilíaco",
          hasData: Boolean(proportionalityIndices.acromioCategory),
          isPrincipal: true,
          sports: (proportionalityIndices.acromioCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "span",
          label: "Envergadura Relativa",
          shortLabel: "Envergadura",
          hasData: Boolean(proportionalityIndices.spanCategory),
          isPrincipal: true,
          sports: (proportionalityIndices.spanCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
        {
          id: "foot",
          label: "Longitud Relativa de Pie",
          shortLabel: "Long. Pie",
          hasData: Boolean(proportionalityIndices.footCategory),
          isPrincipal: false,
          sports: (proportionalityIndices.footCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name),
        },
      ],
      somatotype,
      sex: isFemale ? "F" : "M",
      bodyFatPercent: fourComponent.isComplete ? fourComponent.fatMassPercent : 0,
      imo: fiveComponent.isComplete ? fiveComponent.muscleToBoneRatio : 0,
    });
  }, [isakProfile.sex, proportionalityIndices, somatotype, fourComponent.isComplete, fourComponent.fatMassPercent, fiveComponent.isComplete, fiveComponent.muscleToBoneRatio]);
  const phantomCalculatedList = useMemo(() => {
    const H = isakProfile.stature || 0;
    const PHANTOM_H = CONSTANTES.PHANTOM.ESTATURA_CM;
    return PHANTOM_TABLE.map(item => {
      let measuredVal: number | null = null;
      const d = item.d ?? 1;
      switch (`${item.category}:${item.name}`) {
        case "Básicos:Masa corporal":
          if (isakProfile.bodyMass > 0) measuredVal = isakProfile.bodyMass;
          break;
        case "Básicos:Estatura":
          if (isakProfile.stature > 0) measuredVal = isakProfile.stature;
          break;
        case "Básicos:Talla sentado":
          if (isakProfile.sittingHeight > 0) measuredVal = isakProfile.sittingHeight;
          break;
        case "Básicos:Envergadura":
          if (isakProfile.armSpan > 0) measuredVal = isakProfile.armSpan;
          break;
        case "Longitudes:Brazo":
          if (isakProfile.acromialeRadiale > 0) measuredVal = isakProfile.acromialeRadiale;
          break;
        case "Longitudes:Antebrazo":
          if (isakProfile.radialeStylion > 0) measuredVal = isakProfile.radialeStylion;
          break;
        case "Longitudes:Mano":
          if (isakProfile.midstylionDactylion > 0) measuredVal = isakProfile.midstylionDactylion;
          break;
        case "Longitudes:Ilioespinal":
          if (isakProfile.iliospinaleHeight > 0) measuredVal = Number((isakProfile.iliospinaleHeight + (benchIlioAdded ? (isakProfile.benchHeight || 0) : 0)).toFixed(1));
          break;
        case "Longitudes:Trocantérea":
          if (isakProfile.trochantericHeight > 0) measuredVal = isakProfile.trochantericHeight;
          break;
        case "Longitudes:Troc.-tibial lateral":
          if (isakProfile.trochTibialeLat > 0) measuredVal = isakProfile.trochTibialeLat;
          break;
        case "Longitudes:Tibial lateral":
          if (isakProfile.tibialeLatHeight > 0) measuredVal = isakProfile.tibialeLatHeight;
          break;
        case "Longitudes:Tibia":
          if (isakProfile.tibMedSphyrionTib > 0) measuredVal = isakProfile.tibMedSphyrionTib;
          break;
        case "Longitudes:Pie":
          if (isakProfile.footLength > 0) measuredVal = isakProfile.footLength;
          break;
        case "Diámetros:Biacromial":
          if (isakProfile.biacromial > 0) measuredVal = isakProfile.biacromial;
          break;
        case "Diámetros:Tórax TV (transverso)":
          if (isakProfile.transverseChest > 0) measuredVal = isakProfile.transverseChest;
          break;
        case "Diámetros:Tórax anteroposterior":
          if (isakProfile.apChest > 0) measuredVal = isakProfile.apChest;
          break;
        case "Diámetros:Bi-iliocrestídeo":
          if (isakProfile.biiliocristal > 0) measuredVal = isakProfile.biiliocristal;
          break;
        case "Diámetros:Humeral":
          if (isakProfile.humeral > 0) measuredVal = isakProfile.humeral;
          break;
        case "Diámetros:Femoral":
          if (isakProfile.femoral > 0) measuredVal = isakProfile.femoral;
          break;
        case "Diámetros:Muñeca":
          if (isakProfile.biestyloid > 0) measuredVal = isakProfile.biestyloid;
          break;
        case "Perímetros:Cabeza":
          if (isakProfile.headGirth > 0) measuredVal = isakProfile.headGirth;
          break;
        case "Perímetros:Cuello":
          if (isakProfile.neckGirth > 0) measuredVal = isakProfile.neckGirth;
          break;
        case "Perímetros:Brazo":
          if (isakProfile.armRelaxedGirth > 0) measuredVal = isakProfile.armRelaxedGirth;
          break;
        case "Perímetros:Brazo flexionado":
          if (isakProfile.armFlexedGirth > 0) measuredVal = isakProfile.armFlexedGirth;
          break;
        case "Perímetros:Antebrazo":
          if (isakProfile.forearmGirth > 0) measuredVal = isakProfile.forearmGirth;
          break;
        case "Perímetros:Muñeca":
          if (isakProfile.wristGirth > 0) measuredVal = isakProfile.wristGirth;
          break;
        case "Perímetros:Tórax":
          if (isakProfile.chestGirth > 0) measuredVal = isakProfile.chestGirth;
          break;
        case "Perímetros:Cintura":
          if (isakProfile.waistGirth > 0) measuredVal = isakProfile.waistGirth;
          break;
        case "Perímetros:Cadera":
          if (isakProfile.hipGirth > 0) measuredVal = isakProfile.hipGirth;
          break;
        case "Perímetros:Muslo máximo":
          if (isakProfile.thighGlutealGirth > 0) measuredVal = isakProfile.thighGlutealGirth;
          break;
        case "Perímetros:Muslo medio":
          if (isakProfile.thighMidGirth > 0) measuredVal = isakProfile.thighMidGirth;
          break;
        case "Perímetros:Pantorrilla":
          if (isakProfile.calfGirth > 0) measuredVal = isakProfile.calfGirth;
          break;
        case "Perímetros:Tobillo":
          if (isakProfile.ankleGirth > 0) measuredVal = isakProfile.ankleGirth;
          break;
        case "Pliegues:Tríceps":
          if (isakProfile.triceps > 0) measuredVal = isakProfile.triceps;
          break;
        case "Pliegues:Subescapular":
          if (isakProfile.subscapular > 0) measuredVal = isakProfile.subscapular;
          break;
        case "Pliegues:Bíceps":
          if (isakProfile.biceps > 0) measuredVal = isakProfile.biceps;
          break;
        case "Pliegues:Cresta ilíaca":
          if (isakProfile.iliacCrest > 0) measuredVal = isakProfile.iliacCrest;
          break;
        case "Pliegues:Supraespinal":
          if (isakProfile.supraspinale > 0) measuredVal = isakProfile.supraspinale;
          break;
        case "Pliegues:Abdominal":
          if (isakProfile.abdominal > 0) measuredVal = isakProfile.abdominal;
          break;
        case "Pliegues:Muslo medial (frontal)":
          if (isakProfile.frontThigh > 0) measuredVal = isakProfile.frontThigh;
          break;
        case "Pliegues:Pantorrilla":
          if (isakProfile.medialCalf > 0) measuredVal = isakProfile.medialCalf;
          break;
        case "Perímetros corregidos:Brazo relajado":
          if (isakProfile.armRelaxedGirth > 0 && isakProfile.triceps > 0) measuredVal = Number(Math.max(0, isakProfile.armRelaxedGirth - Math.PI * isakProfile.triceps / 10).toFixed(2));
          break;
        case "Perímetros corregidos:Pectoral (Tórax)":
          if (isakProfile.chestGirth > 0 && isakProfile.subscapular > 0) measuredVal = Number(Math.max(0, isakProfile.chestGirth - Math.PI * isakProfile.subscapular / 10).toFixed(2));
          break;
        case "Perímetros corregidos:Muslo":
          if (isakProfile.thighGlutealGirth > 0 && isakProfile.frontThigh > 0) measuredVal = Number(Math.max(0, isakProfile.thighGlutealGirth - Math.PI * isakProfile.frontThigh / 10).toFixed(2));
          break;
        case "Perímetros corregidos:Pantorrilla":
          if (isakProfile.calfGirth > 0 && isakProfile.medialCalf > 0) measuredVal = Number(Math.max(0, isakProfile.calfGirth - Math.PI * isakProfile.medialCalf / 10).toFixed(2));
          break;
        case "Masas 4C:Grasa":
          if (fourComponent.isComplete) measuredVal = fourComponent.fatMassKg;
          break;
        case "Masas 4C:Porcentaje graso":
          if (fourComponent.isComplete) measuredVal = fourComponent.fatMassPercent;
          break;
        case "Masas 4C:Ósea":
          if (fourComponent.isComplete) measuredVal = fourComponent.boneMassKg;
          break;
        case "Masas 4C:Muscular":
          if (fourComponent.isComplete) measuredVal = fourComponent.muscleMassKg;
          break;
        case "Masas 4C:Residual":
          if (fourComponent.isComplete) measuredVal = fourComponent.residualMassKg;
          break;
        case "Masas 5C:Adiposa":
          if (fiveComponent.isComplete) measuredVal = fiveComponent.rawAdiposeKg;
          break;
        case "Masas 5C:Ósea: Cabeza":
          if (fiveComponent.isComplete && fiveComponent.rawHeadBoneKg !== void 0) measuredVal = fiveComponent.rawHeadBoneKg;
          break;
        case "Masas 5C:Ósea: Cuerpo":
          if (fiveComponent.isComplete && fiveComponent.rawBodyBoneKg !== void 0) measuredVal = fiveComponent.rawBodyBoneKg;
          break;
        case "Masas 5C:Muscular":
          if (fiveComponent.isComplete) measuredVal = fiveComponent.rawMuscleKg;
          break;
        case "Masas 5C:Residual":
          if (fiveComponent.isComplete) measuredVal = fiveComponent.rawResidualKg;
      }
      let scaledVal: number | null = null;
      let zScore: number | null = null;
      if (measuredVal !== null && H > 0) {
        if (`${item.category}:${item.name}` === "Masas 5C:Residual") {
          const sitHt = isakProfile.sittingHeight && isakProfile.sittingHeight > 0 ? isakProfile.sittingHeight : 0;
          scaledVal = sitHt > 0 ? measuredVal * Math.pow(CONSTANTES.PHANTOM.TALLA_SENTADO_CM / sitHt, 3) : null;
        } else if (d === 0) scaledVal = measuredVal;else scaledVal = measuredVal * Math.pow(PHANTOM_H / H, d);
        if (scaledVal !== null) zScore = (scaledVal - item.p) / item.s;
        if (item.category === "Masas 5C") {
          if (item.name === "Adiposa" && fiveComponent.zAdipose !== void 0) zScore = fiveComponent.zAdipose;
          else if (item.name === "Ósea: Cabeza" && fiveComponent.zBoneHead !== void 0) zScore = fiveComponent.zBoneHead;
          else if (item.name === "Ósea: Cuerpo" && fiveComponent.zBoneBody !== void 0) zScore = fiveComponent.zBoneBody;
          else if (item.name === "Muscular" && fiveComponent.zMuscle !== void 0) zScore = fiveComponent.zMuscle;
          else if (item.name === "Residual" && fiveComponent.zResidual !== void 0) zScore = fiveComponent.zResidual;
          if (zScore !== null) scaledVal = zScore * item.s + item.p;
        }
      }
      return {
        ...item,
        measuredVal: measuredVal !== null ? Number(measuredVal.toFixed(2)) : null,
        scaledVal: scaledVal !== null ? Number(scaledVal.toFixed(2)) : null,
        zScore: zScore !== null ? Number(zScore.toFixed(2)) : null
      };
    });
  }, [isakProfile, fourComponent, fiveComponent, leeResult, benchIlioAdded]);
  const applyFieldUpdate = (field: keyof IsakProfile, val: string | number) => {
    const updated = {
      ...isakProfile,
      [field]: val
    };
    if (field === "sittingHeight") {
      updated.sittingHeightEstimated = false;
    } else if (field === "stature" && isakProfile.sittingHeightEstimated) {
      const stNum = Number(val);
      if (stNum > 0) {
        updated.sittingHeight = Number((stNum * CONSTANTES.PHANTOM.RATIO_ESTIMACION_TALLA_SENTADO).toFixed(1));
      } else {
        updated.sittingHeight = 0;
        updated.sittingHeightEstimated = false;
      }
    }
    if (field === "stature" || field === "sittingHeight") {
      const st = field === "stature" ? Number(val) : updated.stature || 0;
      const sit = field === "sittingHeight" ? Number(val) : updated.sittingHeight || 0;
      if (st > 0 && sit > 0) updated.legLength = Number(Math.max(0, st - sit).toFixed(1));
    }
    onIsakProfileChange(updated);
  };
  const updateIsakField = (field: keyof IsakProfile, val: string | number) => {
    const fieldKey = String(field);
    if (trialInputs[fieldKey]) {
      setTrialInputs(prev => {
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    }
    if (field === "sex") {
      if (val === "F" && selectedSportId === "soccer") {
        setSelectedSportId("mx_f_futbol");
        setLastActiveSportId("mx_f_futbol");
      } else if (val === "M" && selectedSportId === "mx_f_futbol") {
        setSelectedSportId("soccer");
        setLastActiveSportId("soccer");
      }
    }
    applyFieldUpdate(field, val);
  };
  const handleDateChange = (field: 'measurementDate' | 'birthDate', val: string) => {
    const updated = {
      ...isakProfile,
      [field]: val
    };
    const mStr = field === "measurementDate" ? val : isakProfile.measurementDate || "";
    const bStr = field === "birthDate" ? val : isakProfile.birthDate || "";
    if (mStr && bStr) {
      const mDate = new Date(mStr);
      const bDate = new Date(bStr);
      if (!isNaN(mDate.getTime()) && !isNaN(bDate.getTime())) {
        const diffMs = mDate.getTime() - bDate.getTime();
        if (diffMs >= 0) updated.age = Math.round(diffMs / 315576e5 * 10) / 10;
      }
    }
    onIsakProfileChange(updated);
  };
  const handleTrialInputChange = (measure: IsakTrialMeasure, trialIdx: number, rawVal: string) => {
    const key = String(measure.key);
    const current: [string, string, string] = trialInputs[key] ? ([...trialInputs[key]] as [string, string, string]) : ["", "", ""];
    current[trialIdx] = rawVal;
    setTrialInputs(prev => ({
      ...prev,
      [key]: current
    }));
    const {
      value,
      count
    } = computeTrialSummary(current, "auto", measure.category);
    if (value !== null) {
      applyFieldUpdate(measure.key, value);
    } else if (count === 0) {
      applyFieldUpdate(measure.key, 0);
    }
  };
  const handleClearTrials = () => {
    setTrialInputs({});
  };
  const buildFullReportPayload = (): ReportPayload => {
    const isFemale = isakProfile.sex === "F";
    const categories: TrialCategoryId[] = ["basic", "skinfolds", "girths", "lengths", "breadths"];
    const activeFolder = findMatchingUserFolder(folderStore, isakProfile.athleteName);
    const monthlyGroups = categories.map(cat => ({
      category: TRIAL_CATEGORY_LABELS[cat],
      rows: ISAK_TRIAL_MEASURES.filter(m => m.category === cat).map(m => {
        const val = Number(isakProfile[m.key] || 0);
        return {
          key: m.key,
          label: m.label,
          unit: m.unit,
          level: m.level,
          currentValue: val > 0 ? String(val) : ""
        };
      })
    })).filter(g => g.rows.length > 0);
    const proportionalities = [{
      indexName: "Clasificación por Estatura",
      resultValue: isakProfile.stature > 0 ? `${isakProfile.stature} cm` : "Sin datos",
      classification: proportionalityIndices.statureCategory?.name || "Pendiente",
      sports: (proportionalityIndices.statureCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Índice Córmico",
      resultValue: proportionalityIndices.cormic !== null ? `${proportionalityIndices.cormic}%` : "Sin datos",
      classification: proportionalityIndices.cormicCategory?.name || "Pendiente",
      sports: (proportionalityIndices.cormicCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Long. Relativa Ext. Superior (L.R.E.S)",
      resultValue: proportionalityIndices.lres !== null ? `${proportionalityIndices.lres}%` : "Sin datos",
      classification: proportionalityIndices.lresCategory?.name || "Pendiente",
      sports: (proportionalityIndices.lresCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Índice Braquial (I.B)",
      resultValue: proportionalityIndices.brachialIndex !== null ? `${proportionalityIndices.brachialIndex}%` : "Sin datos",
      classification: proportionalityIndices.brachialCategory?.name || "Pendiente",
      sports: (proportionalityIndices.brachialCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Long. Relativa Ext. Inferior (L.R.E.I)",
      resultValue: proportionalityIndices.lrei !== null ? `${proportionalityIndices.lrei}%` : "Sin datos",
      classification: proportionalityIndices.lreiCategory?.name || "Pendiente",
      sports: (proportionalityIndices.lreiCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Índice Relativo Miembros Inf. (IRMI - Manouvrier)",
      resultValue: proportionalityIndices.irmi !== null ? `${proportionalityIndices.irmi}%` : "Sin datos",
      classification: proportionalityIndices.irmiCategory?.name || "Pendiente",
      sports: (proportionalityIndices.irmiCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Índice Crural (I.C)",
      resultValue: proportionalityIndices.cruralIndex !== null ? `${proportionalityIndices.cruralIndex}%${proportionalityIndices.longMusloSource === "derived" ? " (ESTIMADO)" : ""}` : "Sin datos",
      classification: proportionalityIndices.cruralCategory?.name ? `${proportionalityIndices.cruralCategory.name}${proportionalityIndices.longMusloSource === "derived" ? " [ESTIMADO: Alt. Iliospinale − Tibial]" : ""}` : "Pendiente",
      sports: (proportionalityIndices.cruralCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Índice Acromio-Ilíaco",
      resultValue: proportionalityIndices.acromioIliac !== null ? `${proportionalityIndices.acromioIliac}%` : "Sin datos",
      classification: proportionalityIndices.acromioCategory?.name || "Pendiente",
      sports: (proportionalityIndices.acromioCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Envergadura Relativa",
      resultValue: proportionalityIndices.relativeSpan !== null ? `${proportionalityIndices.relativeSpan}%` : "Sin datos",
      classification: proportionalityIndices.spanCategory?.name || "Pendiente",
      sports: (proportionalityIndices.spanCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Long. Relativa de Pie (L.R.P)",
      resultValue: proportionalityIndices.footRelative !== null ? `${proportionalityIndices.footRelative}%` : "Sin datos",
      classification: proportionalityIndices.footCategory?.name || "Pendiente",
      sports: (proportionalityIndices.footCategory?.sports || []).filter(s => isStatureSportApplicableForSex(s, isFemale)).map(s => s.name)
    }, {
      indexName: "Índice de Masa Corporal (IMC)",
      resultValue: proportionalityIndices.bmi !== null ? `${proportionalityIndices.bmi} kg/m²` : "Sin datos",
      classification: proportionalityIndices.bmiCategory || "Pendiente",
      sports: []
    }, {
      indexName: "Índice Cintura-Cadera (ICC)",
      resultValue: proportionalityIndices.whr !== null ? `${proportionalityIndices.whr}` : "Sin datos",
      classification: proportionalityIndices.whrCategory || "Pendiente",
      sports: []
    }];
    return {
      isakProfile,
      landmarks,
      dimensions,
      monthlyGroups,
      historicalRecords: activeFolder?.records,
      phvData,
      fourComponent,
      selectedFatFormulaId,
      selectedFatFormula: activeFatFormula,
      slaughterEthnicity,
      slaughterMaturation,
      sumThreeSkinfolds,
      sumSixSkinfolds,
      fatFormulas,
      fiveComponent,
      proportionalities,
      sportRanking,
      somatotype,
      selectedSport,
      trialProfileMode
    };
  };
  const handleExportPdf = async () => {
    setIsExportingReport("pdf");
    try {
      await exportAnthropometryPdf(buildFullReportPayload(), { action: "save" });
    } catch (err) {
      console.error("Error al exportar reporte PDF:", err);
    } finally {
      setIsExportingReport(null);
    }
  };
  const handleExportDocx = async () => {
    setIsExportingReport("docx");
    try {
      await exportAnthropometryDocx(buildFullReportPayload());
    } catch (err) {
      console.error("Error al exportar reporte Word:", err);
    } finally {
      setIsExportingReport(null);
    }
  };
  const handleExportJson = () => {
    const activeFolder = findMatchingUserFolder(folderStore, isakProfile.athleteName);
    downloadUserJsonFile(buildUserJsonObject({
      athleteName: isakProfile.athleteName || `Usuario_${isakProfile.stature || 170}cm`,
      isakProfile,
      landmarks,
      dimensions,
      trialInputs,
      trialProfileMode,
      selectedSportId,
      isCustomSport,
      customSportData,
      selectedFatFormulaId,
      enabledOutOfScopeFormulas,
      slaughterEthnicity,
      slaughterMaturation,
      useLeeFormula,
      ethnicityLee,
      benchSittingDeducted,
      benchShoulderDeducted,
      benchIlioAdded,
      fatFormulas,
      fourComponent,
      fiveComponent,
      somatotype,
      followUpHistory: activeFolder?.records
    }));
  };
  return <div className={`w-full min-w-0 ${activeTab === "somatochart" || activeTab === "proportions" || activeTab === "trials" || activeTab === "export" ? "lg:w-[560px] xl:w-[660px] 2xl:w-[740px]" : "lg:w-[460px] xl:w-[540px] 2xl:w-[600px]"} h-full min-h-0 flex flex-col bg-white lg:border-l border-slate-200 text-slate-800 select-none overflow-hidden shrink-0 shadow-xs transition-all duration-200`}>{onBackToCanvas && <div className="lg:hidden w-full min-w-0 flex items-center justify-between gap-1.5 px-2 sm:px-3 py-1 bg-gradient-to-r from-sky-50 to-slate-50 border-b border-sky-100 text-[11px] shrink-0"><div className="flex items-center gap-1.5 font-bold text-sky-950 min-w-0"><span className="w-6 h-6 rounded-md bg-sky-600 p-1 flex items-center justify-center shrink-0 shadow-2xs"><img src="/assets/aistudio/Gemini_Generated_Image_6e3ovn6e3ovn6e3o_8c34956a.png" alt="Panel de Medidas & Evaluación" className="w-full h-full object-contain brightness-0 invert drop-shadow-[0_0_0.8px_rgba(255,255,255,0.95)]" /></span><span className="leading-tight truncate sm:hidden">Medidas</span><span className="hidden sm:inline leading-tight truncate">Panel de Medidas & Evaluación</span></div><div className="flex items-center gap-1 shrink-0"><button type="button" onClick={onOpenNewFileModal} className="flex items-center justify-center gap-1 px-2 py-0.5 min-h-[26px] rounded-md border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition-all shadow-2xs cursor-pointer whitespace-nowrap shrink-0" title="Crear nuevo archivo / nuevo usuario en blanco" aria-label="Nuevo archivo"><FilePlus className="w-3.5 h-3.5 text-emerald-600 shrink-0" /><span>Nuevo</span></button><button type="button" onClick={onTriggerLoadFile} className="flex items-center justify-center gap-1 px-2 py-0.5 min-h-[26px] rounded-md border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-semibold transition-all shadow-2xs cursor-pointer whitespace-nowrap shrink-0" title="Cargar archivo .json de usuario o carpeta general (.zip) desde PC o celular" aria-label="Cargar usuario"><FolderOpen className="w-3.5 h-3.5 text-sky-600 shrink-0" /><span className="sm:hidden">Cargar</span><span className="hidden sm:inline">Cargar usuario</span></button><button type="button" onClick={() => setActiveTab("export")} className="flex items-center justify-center gap-1 px-2 py-0.5 min-h-[26px] rounded-md border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-semibold transition-all shadow-2xs cursor-pointer whitespace-nowrap shrink-0" title="Abrir Carpeta General con las carpetas de cada usuario y seguimiento" aria-label="Abrir Carpeta General"><Folder className="w-3.5 h-3.5 text-teal-600 shrink-0" /><span className="hidden sm:inline">Carpetas</span><span className="text-[10px] px-1.5 py-0.2 rounded-full bg-teal-600 text-white font-mono font-bold shrink-0">{folderStore.folders.length}</span></button></div></div>}<div className="flex flex-wrap border-b border-slate-200 bg-slate-50/90 p-1 lg:p-1.5 gap-0.5 lg:gap-1 text-[10px] lg:text-[11px] shrink-0 w-full min-w-0 select-none"><button onClick={() => setActiveTab("trials")} className={`flex-auto min-w-fit min-h-[26px] lg:min-h-[34px] flex items-center justify-center gap-1 lg:gap-1.5 py-0.5 lg:py-1 px-1.5 lg:px-2.5 font-medium rounded-lg transition-colors cursor-pointer text-center whitespace-nowrap ${activeTab === "trials" ? "bg-white text-sky-700 shadow-2xs border border-slate-200 font-semibold" : "text-slate-600 hover:text-slate-900 active:bg-slate-100"}`} title="Hoja de anotación: registro de 3 mediciones, media/mediana y selector de Perfil Restringido o Completo"><img src="/assets/aistudio/hoja_anotacion_clean.png" alt="Hoja de anotación" className="w-[19px] h-[17px] lg:w-[35px] lg:h-[30px] object-contain shrink-0" /><span>Hoja de anotación</span></button><button onClick={() => setActiveTab("variables")} className={`flex-auto min-w-fit min-h-[26px] lg:min-h-[34px] flex items-center justify-center gap-1 lg:gap-1.5 py-0.5 lg:py-1 px-1.5 lg:px-2.5 font-medium rounded-lg transition-colors cursor-pointer text-center whitespace-nowrap ${activeTab === "variables" ? "bg-white text-sky-700 shadow-2xs border border-slate-200 font-semibold" : "text-slate-600 hover:text-slate-900 active:bg-slate-100"}`} title="Medidas antropométricas (Básicas, Pliegues, Circunferencias, Longitudes, Diámetros)"><img src="/assets/aistudio/medidas_clean.png" alt="Medidas" className="w-[20px] h-[18px] lg:w-[39px] lg:h-[35px] object-contain shrink-0" /><span>Medidas</span></button><button onClick={() => setActiveTab("composition")} className={`flex-auto min-w-fit min-h-[26px] lg:min-h-[34px] flex items-center justify-center gap-1 lg:gap-1.5 py-0.5 lg:py-1 px-1.5 lg:px-2.5 font-medium rounded-lg transition-colors cursor-pointer text-center whitespace-nowrap ${activeTab === "composition" ? "bg-white text-sky-700 shadow-2xs border border-slate-200 font-semibold" : "text-slate-600 hover:text-slate-900 active:bg-slate-100"}`} title="Composición Corporal de 4 y 5 Componentes"><img src="/assets/aistudio/composicion_clean.png" alt="Composición corporal" className="w-[21px] h-[20px] lg:w-[40px] lg:h-[39px] object-contain shrink-0" /><span>Composición corporal</span></button><button onClick={() => setActiveTab("proportions")} className={`flex-auto min-w-fit min-h-[26px] lg:min-h-[34px] flex items-center justify-center gap-1 lg:gap-1.5 py-0.5 px-1.5 lg:px-2.5 font-medium rounded-lg transition-colors cursor-pointer text-center whitespace-nowrap ${activeTab === "proportions" ? "bg-white text-sky-700 shadow-2xs border border-slate-200 font-semibold" : "text-slate-600 hover:text-slate-900 active:bg-slate-100"}`} title="Proporcionalidades, Scores Phantom Z e Índices Antropométricos"><img src="/assets/aistudio/proporcionalidades_clean.png" alt="Proporcionalidades" className="w-[13px] h-[20px] lg:w-[24px] lg:h-[40px] object-contain shrink-0" /><span>Proporcionalidades</span></button><button onClick={() => setActiveTab("somatochart")} className={`flex-auto min-w-fit min-h-[26px] lg:min-h-[34px] flex items-center justify-center gap-1 lg:gap-1.5 py-0.5 px-1.5 lg:px-2.5 font-medium rounded-lg transition-colors cursor-pointer text-center whitespace-nowrap ${activeTab === "somatochart" ? "bg-white text-sky-700 shadow-2xs border border-slate-200 font-semibold" : "text-slate-600 hover:text-slate-900 active:bg-slate-100"}`} title="Somatocarta 2D y Diagnóstico Deportivo"><img src="/assets/aistudio/somatotipo_clean.png" alt="Somatotipo" className="w-[19px] h-[18px] lg:w-[39px] lg:h-[37px] object-contain shrink-0" /><span>Somatotipo</span></button><button onClick={() => setActiveTab("export")} className={`flex-auto min-w-fit min-h-[26px] lg:min-h-[34px] flex items-center justify-center gap-1 lg:gap-1.5 py-0.5 lg:py-1 px-1.5 lg:px-2.5 font-medium rounded-lg transition-colors cursor-pointer text-center whitespace-nowrap ${activeTab === "export" ? "bg-white text-sky-700 shadow-2xs border border-slate-200 font-semibold" : "text-slate-600 hover:text-slate-900 active:bg-slate-100"}`} title="Exportar informe y planos"><img src="/assets/aistudio/descarga_clean.png" alt="Archivo & Reporte" className="w-[22px] h-[16px] lg:w-[30px] lg:h-[22px] object-contain shrink-0" /><span>Archivo & Reporte</span></button></div><div className="w-full min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-2.5 sm:p-3 lg:p-4 space-y-3 lg:space-y-4">{activeTab === "variables" && <div className="w-full min-w-0 space-y-3.5">{validationResult.allWarnings.length > 0 && <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[10.5px] space-y-1"><div className="font-bold flex items-center gap-1.5 text-amber-900"><AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" /><span>Validación de entradas ({validationResult.allWarnings.length})</span></div><ul className="list-disc pl-4 space-y-0.5 text-[10px] leading-snug">{validationResult.allWarnings.map((w, i) => <li key={i}>{w}</li>)}</ul></div>}<div className="flex flex-wrap sm:flex-nowrap bg-slate-100 p-1 rounded-lg border border-slate-200 text-[11px] font-medium gap-1"><button onClick={() => setActiveVariableSection("basic")} className={`flex-auto sm:flex-1 py-1.5 px-2 rounded transition-colors whitespace-nowrap text-center cursor-pointer ${activeVariableSection === "basic" ? "bg-white text-sky-800 font-bold shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}>Básicas</button><button onClick={() => setActiveVariableSection("skinfolds")} className={`flex-auto sm:flex-1 py-1.5 px-2 rounded transition-colors whitespace-nowrap text-center cursor-pointer ${activeVariableSection === "skinfolds" ? "bg-white text-sky-800 font-bold shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}>Pliegues</button><button onClick={() => setActiveVariableSection("girths")} className={`flex-auto sm:flex-1 py-1.5 px-2 rounded transition-colors whitespace-nowrap text-center cursor-pointer ${activeVariableSection === "girths" ? "bg-white text-sky-800 font-bold shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}>Circunferencias</button><button onClick={() => setActiveVariableSection("lengths")} className={`flex-auto sm:flex-1 py-1.5 px-2 rounded transition-colors whitespace-nowrap text-center cursor-pointer ${activeVariableSection === "lengths" ? "bg-white text-sky-800 font-bold shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}>Longitudes</button><button onClick={() => setActiveVariableSection("breadths")} className={`flex-auto sm:flex-1 py-1.5 px-2 rounded transition-colors whitespace-nowrap text-center cursor-pointer ${activeVariableSection === "breadths" ? "bg-white text-sky-800 font-bold shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}>Diámetros</button></div>{activeVariableSection === "basic" && <div className="space-y-3"><div className="p-3 bg-white border-2 border-sky-400 rounded-xl shadow-xs space-y-2"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 text-xs py-1"><label className="text-slate-700 font-medium leading-snug">Nombre del Paciente/Atleta</label><input type="text" value={isakProfile.athleteName || ""} onChange={e => updateIsakField("athleteName", e.target.value)} placeholder="Ej. Paulo Villegas" className="w-full sm:w-52 px-2.5 py-1.5 sm:py-1 text-xs border border-slate-200 rounded-md bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 text-slate-800" /></div><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 text-xs py-1"><label className="text-slate-700 font-medium flex items-center gap-1.5 leading-snug"><Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span>Fecha de medición</span></label><input type="date" value={isakProfile.measurementDate || ""} onChange={e => handleDateChange("measurementDate", e.target.value)} className="w-full sm:w-44 px-2.5 py-1.5 sm:py-1 text-xs border border-slate-200 rounded-md bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 text-slate-800 cursor-pointer" /></div><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 text-xs py-1"><label className="text-slate-700 font-medium flex items-center gap-1.5 leading-snug"><Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span>Fecha de nacimiento</span></label><input type="date" value={isakProfile.birthDate || ""} onChange={e => handleDateChange("birthDate", e.target.value)} className="w-full sm:w-44 px-2.5 py-1.5 sm:py-1 text-xs border border-slate-200 rounded-md bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 text-slate-800 cursor-pointer" /></div><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 text-xs py-1"><span className="text-slate-700 font-medium">Sexo</span><div className="flex bg-slate-100 rounded-lg p-0.5 border border-slate-200 w-full sm:w-auto"><button type="button" onClick={() => updateIsakField("sex", "M")} className={`flex-1 sm:flex-none px-3 py-1.5 sm:py-1 text-xs rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${isakProfile.sex === "M" ? "bg-sky-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}>Masculino</button><button type="button" onClick={() => updateIsakField("sex", "F")} className={`flex-1 sm:flex-none px-3 py-1.5 sm:py-1 text-xs rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${isakProfile.sex === "F" ? "bg-sky-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}>Femenino</button></div></div><NumberRow label="Edad" value={isakProfile.age} unit="años" step={1} warning={validationResult.fieldWarnings.age} onChange={v => updateIsakField("age", v)} /><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 text-xs py-1"><label className="text-slate-700 font-medium leading-snug">Nombre del Evaluador</label><input type="text" value={isakProfile.evaluatorName || ""} onChange={e => updateIsakField("evaluatorName", e.target.value)} placeholder="Nombre completo" className="w-full sm:w-52 px-2.5 py-1.5 sm:py-1 text-xs border border-slate-200 rounded-md bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 text-slate-800" /></div><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 text-xs py-1"><label className="text-slate-700 font-medium leading-snug">Deporte</label><input type="text" value={isakProfile.sport || ""} onChange={e => updateIsakField("sport", e.target.value)} placeholder="Ej. Fútbol" className="w-full sm:w-52 px-2.5 py-1.5 sm:py-1 text-xs border border-slate-200 rounded-md bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 text-slate-800" /></div></div><div className="p-3 bg-white border-2 border-indigo-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Masa Corporal" value={isakProfile.bodyMass} unit="kg" step={.5} warning={validationResult.fieldWarnings.bodyMass} onChange={v => updateIsakField("bodyMass", v)} /><NumberRow label="Estatura" badge="N-M" value={isakProfile.stature} unit="cm" step={.5} warning={validationResult.fieldWarnings.stature} onChange={v => updateIsakField("stature", v)} /></div><div className="p-3 bg-white border-2 border-teal-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Estatura Sentado" subtitle={benchSittingDeducted && isakProfile.benchHeight > 0 ? `(Banco de ${isakProfile.benchHeight} cm restado)` : void 0} value={isakProfile.sittingHeight} unit="cm" step={.5} warning={validationResult.fieldWarnings.sittingHeight} onChange={v => {
              setBenchSittingDeducted(false);
              updateIsakField("sittingHeight", v);
            }} />{isakProfile.sittingHeightEstimated && <div className="px-2 py-1 rounded bg-amber-50 border border-amber-300 text-amber-900 text-[10.5px] font-bold flex items-center justify-between"><span>Talla sentado: ESTIMADA (52% de la estatura)</span><span className="px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 text-[9.5px] font-mono">ESTIMADA</span></div>}<div className="flex flex-wrap gap-1.5"><button type="button" onClick={handleToggleBenchSitting} disabled={!isakProfile.benchHeight || isakProfile.benchHeight <= 0} className={`flex-1 min-w-[170px] py-1.5 px-2.5 rounded-md text-[11px] font-semibold flex items-center justify-between transition-all cursor-pointer shadow-xs active:scale-[0.99] ${benchSittingDeducted ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200/50" : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-300 hover:border-slate-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-slate-50"}`} title={!isakProfile.benchHeight || isakProfile.benchHeight <= 0 ? "Ingresa la altura del banco abajo para habilitar la resta" : benchSittingDeducted ? "Deshacer y restaurar valor con banco" : "Restar la altura del banco"}><span className="flex items-center gap-1.5 text-left leading-snug"><span className="shrink-0">{benchSittingDeducted ? "✓" : "🪑"}</span><span>{benchSittingDeducted ? `Banco descontado (-${isakProfile.benchHeight} cm)` : `Restar medida de banco${isakProfile.benchHeight && isakProfile.benchHeight > 0 ? ` (-${isakProfile.benchHeight} cm)` : " (definir abajo)"}`}</span></span><span className={`text-[10px] font-medium shrink-0 ml-1.5 px-2 py-0.5 rounded ${benchSittingDeducted ? "bg-emerald-700 text-emerald-100 underline" : "bg-white text-slate-600 border border-slate-200"}`}>{benchSittingDeducted ? "Deshacer" : "Restar"}</span></button><button type="button" onClick={handleEstimateSittingHeight} disabled={!isakProfile.stature || isakProfile.stature <= 0} className="py-1.5 px-2.5 rounded-md text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors" title="Estimar explícitamente talla sentado como 52% de la estatura (quedará marcada como ESTIMADA)">Estimar 52%</button></div></div><div className="p-3 bg-white border-2 border-amber-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Altura del hombro sentado" badge="A-C / B-D" subtitle={benchShoulderDeducted && isakProfile.benchHeight > 0 ? `(Banco de ${isakProfile.benchHeight} cm restado)` : void 0} value={isakProfile.sittingShoulderHeight || 0} unit="cm" step={.5} onChange={v => {
              setBenchShoulderDeducted(false);
              updateIsakField("sittingShoulderHeight", v);
            }} /><p className="text-[10.5px] text-slate-500 leading-snug px-0.5">(Medida complementaria de tronco). Es meramente tomar la altura solo del tronco superior sin tomar en cuenta cuello y cabeza. Esta medida no se encuentra en el protocolo ISAK.</p><div><button type="button" onClick={handleToggleBenchShoulder} disabled={!isakProfile.benchHeight || isakProfile.benchHeight <= 0} className={`w-full py-1.5 px-2.5 rounded-md text-[11px] font-semibold flex items-center justify-between transition-all cursor-pointer shadow-xs active:scale-[0.99] ${benchShoulderDeducted ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200/50" : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-300 hover:border-slate-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-slate-50"}`} title={!isakProfile.benchHeight || isakProfile.benchHeight <= 0 ? "Ingresa la altura del banco abajo para habilitar la resta" : benchShoulderDeducted ? "Deshacer y restaurar valor con banco" : "Restar la altura del banco"}><span className="flex items-center gap-1.5 text-left leading-snug"><span className="shrink-0">{benchShoulderDeducted ? "✓" : "🪑"}</span><span>{benchShoulderDeducted ? `Banco descontado (-${isakProfile.benchHeight} cm)` : `Restar medida de banco${isakProfile.benchHeight && isakProfile.benchHeight > 0 ? ` (-${isakProfile.benchHeight} cm)` : " (definir abajo)"}`}</span></span><span className={`text-[10px] font-medium shrink-0 ml-1.5 px-2 py-0.5 rounded ${benchShoulderDeducted ? "bg-emerald-700 text-emerald-100 underline" : "bg-white text-slate-600 border border-slate-200"}`}>{benchShoulderDeducted ? "Deshacer" : "Restar"}</span></button></div></div><div className="p-3 bg-white border-2 border-cyan-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Altura de banco" subtitle={(benchSittingDeducted || benchShoulderDeducted) && isakProfile.benchHeight > 0 ? `Descontado en: ${[benchSittingDeducted ? "Estatura sentado" : null, benchShoulderDeducted ? "Hombro sentado" : null].filter(Boolean).join(", ")}` : void 0} value={isakProfile.benchHeight} unit="cm" step={.5} onChange={v => updateIsakField("benchHeight", v)} /><NumberRow label="Envergadura" value={isakProfile.armSpan} unit="cm" step={.5} warning={validationResult.fieldWarnings.armSpan} onChange={v => updateIsakField("armSpan", v)} /></div></div>}{activeVariableSection === "skinfolds" && <div className="space-y-3"><div className="p-3 bg-white border-2 border-sky-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Tríceps" value={isakProfile.triceps} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.triceps} onChange={v => updateIsakField("triceps", v)} /><NumberRow label="Subescapular" value={isakProfile.subscapular} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.subscapular} onChange={v => updateIsakField("subscapular", v)} /><NumberRow label="Bíceps" value={isakProfile.biceps} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.biceps} onChange={v => updateIsakField("biceps", v)} /><NumberRow label="Pectoral" value={isakProfile.pectoral} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.pectoral} onChange={v => updateIsakField("pectoral", v)} /><NumberRow label="Axilar" value={isakProfile.axillary} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.axillary} onChange={v => updateIsakField("axillary", v)} /></div><div className="p-3 bg-white border-2 border-amber-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Cresta Ilíaca" value={isakProfile.iliacCrest} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.iliacCrest} onChange={v => updateIsakField("iliacCrest", v)} /><NumberRow label="Supraespinal" value={isakProfile.supraspinale} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.supraspinale} onChange={v => updateIsakField("supraspinale", v)} /><NumberRow label="Abdominal" value={isakProfile.abdominal} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.abdominal} onChange={v => updateIsakField("abdominal", v)} /></div><div className="p-3 bg-white border-2 border-emerald-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Muslo Frontal" value={isakProfile.frontThigh} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.frontThigh} onChange={v => updateIsakField("frontThigh", v)} /><NumberRow label="Pantorrilla Medial" value={isakProfile.medialCalf} unit="mm" min={0} step={.5} warning={validationResult.fieldWarnings.medialCalf} onChange={v => updateIsakField("medialCalf", v)} /></div></div>}{activeVariableSection === "girths" && <div className="space-y-3"><div className="px-1 text-[10.5px] font-semibold text-slate-600">Circunferencias / Perímetros (cm) <span className="font-normal text-slate-400">— ambas denominaciones corresponden a la misma medida</span></div><div className="p-3 bg-white border-2 border-sky-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Cabeza" value={isakProfile.headGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.headGirth} onChange={v => updateIsakField("headGirth", v)} /><NumberRow label="Cuello" value={isakProfile.neckGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.neckGirth} onChange={v => updateIsakField("neckGirth", v)} /></div><div className="p-3 bg-white border-2 border-indigo-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Brazo (relajado)" value={isakProfile.armRelaxedGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.armRelaxedGirth} onChange={v => updateIsakField("armRelaxedGirth", v)} /><NumberRow label="Brazo (contraído)" value={isakProfile.armFlexedGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.armFlexedGirth} onChange={v => updateIsakField("armFlexedGirth", v)} /><NumberRow label="Antebrazo (máximo)" value={isakProfile.forearmGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.forearmGirth} onChange={v => updateIsakField("forearmGirth", v)} /><NumberRow label="Muñeca (estiloideo distal)" value={isakProfile.wristGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.wristGirth} onChange={v => updateIsakField("wristGirth", v)} /></div><div className="p-3 bg-white border-2 border-teal-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Tórax (mesoesternal)" value={isakProfile.chestGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.chestGirth} onChange={v => updateIsakField("chestGirth", v)} /><NumberRow label="Cintura (mínima)" value={isakProfile.waistGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.waistGirth} onChange={v => updateIsakField("waistGirth", v)} /><NumberRow label="Caderas (máximo)" value={isakProfile.hipGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.hipGirth} onChange={v => updateIsakField("hipGirth", v)} /></div><div className="p-3 bg-white border-2 border-rose-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Muslo (1 cm glúteo)" value={isakProfile.thighGlutealGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.thighGlutealGirth} onChange={v => updateIsakField("thighGlutealGirth", v)} /><NumberRow label="Muslo medio (troch-tib-lat)" value={isakProfile.thighMidGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.thighMidGirth} onChange={v => updateIsakField("thighMidGirth", v)} /><NumberRow label="Pantorrilla / Pierna (máximo)" value={isakProfile.calfGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.calfGirth} onChange={v => updateIsakField("calfGirth", v)} /><NumberRow label="Tobillo (mínimo)" value={isakProfile.ankleGirth} unit="cm" step={.5} warning={validationResult.fieldWarnings.ankleGirth} onChange={v => updateIsakField("ankleGirth", v)} /></div></div>}{activeVariableSection === "lengths" && <div className="space-y-3"><div className="p-3 bg-white border-2 border-sky-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Acromiale-radiale" badge="A-E / B-F" value={isakProfile.acromialeRadiale} unit="cm" step={.5} warning={validationResult.fieldWarnings.acromialeRadiale} onChange={v => updateIsakField("acromialeRadiale", v)} /><NumberRow label="Radiale-stylion" badge="E-G / F-H (antebrazo)" value={isakProfile.radialeStylion} unit="cm" step={.5} warning={validationResult.fieldWarnings.radialeStylion} onChange={v => updateIsakField("radialeStylion", v)} /><NumberRow label="Midstylion-dactylion" badge="E-G / F-H (mano)" value={isakProfile.midstylionDactylion} unit="cm" step={.5} warning={validationResult.fieldWarnings.midstylionDactylion} onChange={v => updateIsakField("midstylionDactylion", v)} /></div><div className="p-3 bg-white border-2 border-emerald-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Altura Iliospinale" subtitle={isakProfile.benchHeight > 0 && isakProfile.iliospinaleHeight > 0 ? (benchIlioAdded ? `Banco sumado (+${isakProfile.benchHeight} cm) -> Total: ${(isakProfile.iliospinaleHeight + isakProfile.benchHeight).toFixed(1)} cm` : `Si se midió sobre cajón (+${isakProfile.benchHeight} cm): ${(isakProfile.iliospinaleHeight + isakProfile.benchHeight).toFixed(1)} cm`) : void 0} value={isakProfile.iliospinaleHeight} unit="cm" step={.5} warning={validationResult.fieldWarnings.iliospinaleHeight} onChange={v => updateIsakField("iliospinaleHeight", v)} />{isakProfile.benchHeight > 0 && <button type="button" onClick={() => setBenchIlioAdded(!benchIlioAdded)} className={`w-full py-1 px-2.5 rounded-md text-[10.5px] font-semibold flex items-center justify-between transition-all cursor-pointer ${benchIlioAdded ? "bg-emerald-600 text-white" : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-300"}`}><span>{benchIlioAdded ? `✓ Banco sumado (+${isakProfile.benchHeight} cm) en L.R.E.I / Phantom` : `Sumar altura de banco (+${isakProfile.benchHeight} cm) si se midió sobre cajón`}</span><span className="text-[10px] underline ml-1.5 shrink-0">{benchIlioAdded ? "Quitar" : "Sumar"}</span></button>}<NumberRow label="Altura Trochanteria" value={isakProfile.trochantericHeight} unit="cm" step={.5} warning={validationResult.fieldWarnings.trochantericHeight} onChange={v => updateIsakField("trochantericHeight", v)} /><NumberRow label="Troch-tibiale laterale" badge="C-I / D-J" value={isakProfile.trochTibialeLat} unit="cm" step={.5} warning={validationResult.fieldWarnings.trochTibialeLat} onChange={v => updateIsakField("trochTibialeLat", v)} /><NumberRow label="Altura Tibiale laterale" badge="I-K / J-L" value={isakProfile.tibialeLatHeight} unit="cm" step={.5} warning={validationResult.fieldWarnings.tibialeLatHeight} onChange={v => updateIsakField("tibialeLatHeight", v)} /><NumberRow label="Tib med-sphyrion tibiale" badge="Long. Pierna" value={isakProfile.tibMedSphyrionTib} unit="cm" step={.5} warning={validationResult.fieldWarnings.tibMedSphyrionTib} onChange={v => updateIsakField("tibMedSphyrionTib", v)} /></div></div>}{activeVariableSection === "breadths" && <div className="space-y-3"><div className="p-3 bg-white border-2 border-cyan-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Biacromial" badge="A-B" value={isakProfile.biacromial} unit="cm" step={.5} warning={validationResult.fieldWarnings.biacromial} onChange={v => updateIsakField("biacromial", v)} /><NumberRow label="Abdominal A-P" value={isakProfile.apAbdominal ?? 0} unit="cm" step={.5} warning={validationResult.fieldWarnings.apAbdominal} onChange={v => updateIsakField("apAbdominal", v)} /><NumberRow label="Biiliocristal" badge="C-D" value={isakProfile.biiliocristal} unit="cm" step={.5} warning={validationResult.fieldWarnings.biiliocristal} onChange={v => updateIsakField("biiliocristal", v)} /><NumberRow label="Longitud del pié" badge="M" value={isakProfile.footLength} unit="cm" step={.5} warning={validationResult.fieldWarnings.footLength} onChange={v => updateIsakField("footLength", v)} /><NumberRow label="Tórax transverso" value={isakProfile.transverseChest} unit="cm" step={.5} warning={validationResult.fieldWarnings.transverseChest} onChange={v => updateIsakField("transverseChest", v)} /><NumberRow label="Tórax A-P" value={isakProfile.apChest} unit="cm" step={.5} warning={validationResult.fieldWarnings.apChest} onChange={v => updateIsakField("apChest", v)} /></div><div className="p-3 bg-white border-2 border-purple-400 rounded-xl shadow-xs space-y-1.5"><NumberRow label="Humeral" value={isakProfile.humeral} unit="cm" step={.1} warning={validationResult.fieldWarnings.humeral} onChange={v => updateIsakField("humeral", v)} /><NumberRow label="Biestiloideo" value={isakProfile.biestyloid} unit="cm" step={.1} warning={validationResult.fieldWarnings.biestyloid} onChange={v => updateIsakField("biestyloid", v)} /><NumberRow label="Femoral" value={isakProfile.femoral} unit="cm" step={.1} warning={validationResult.fieldWarnings.femoral} onChange={v => updateIsakField("femoral", v)} /></div></div>}</div>}{activeTab === "trials" && <div className="space-y-3.5">{validationResult.allWarnings.length > 0 && <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[10.5px] space-y-1"><div className="font-bold flex items-center gap-1.5 text-amber-900"><AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" /><span>Validación de entradas ({validationResult.allWarnings.length})</span></div><ul className="list-disc pl-4 space-y-0.5 text-[10px] leading-snug">{validationResult.allWarnings.map((w, i) => <li key={i}>{w}</li>)}</ul></div>}<div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5 shadow-2xs">                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2"><div className="flex items-center gap-1.5"><h4 className="text-xs font-bold text-slate-900">Registro de 3 Mediciones</h4></div></div><div><label className="text-[11px] font-semibold text-slate-700 block mb-1">Activar medidas por perfil:</label><select value={trialProfileMode} onChange={e => setTrialProfileMode(e.target.value as 'restricted' | 'complete')} className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800 font-semibold outline-none focus:border-teal-500 cursor-pointer"><option value="restricted">Perfil restringido (Nivel 1)</option><option value="complete">Perfil completo (Nivel 1 y Nivel 2)</option></select></div><div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100"><div className="flex flex-wrap gap-1">{[{
                id: "all",
                label: "Todas"
              }, {
                id: "basic",
                label: "Básicas"
              }, {
                id: "skinfolds",
                label: "Pliegues"
              }, {
                id: "girths",
                label: "Circunferencias"
              }, {
                id: "lengths",
                label: "Longitudes"
              }, {
                id: "breadths",
                label: "Diámetros"
              }].map(cat => <button type="button" onClick={() => setTrialCategoryFilter(cat.id as 'all' | TrialCategoryId)} className={`px-2 py-1 rounded text-[10.5px] font-semibold transition-colors cursor-pointer border ${trialCategoryFilter === cat.id ? "bg-teal-600 text-white border-teal-600" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`} key={cat.id}>{cat.label}</button>)}</div>{Object.keys(trialInputs).length > 0 && <button type="button" onClick={handleClearTrials} className="px-2 py-1 rounded text-[10px] font-semibold text-slate-600 hover:text-rose-700 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer">Limpiar tomas</button>}</div></div>{(["basic", "skinfolds", "girths", "lengths", "breadths"] as TrialCategoryId[]).filter(cat => trialCategoryFilter === "all" || trialCategoryFilter === cat).map(cat => {
          const measuresInCat = ISAK_TRIAL_MEASURES.filter(m => m.category === cat && (trialProfileMode === "complete" || m.level === 1));
          if (measuresInCat.length === 0) {
            if (trialCategoryFilter === cat) return <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center text-[11px] text-slate-600" key={cat}>{"Las medidas de "}<strong>{TRIAL_CATEGORY_LABELS[cat]}</strong>{" pertenecen al"}{" "}<strong>Perfil completo (Nivel 2)</strong>. Cambia el selector arriba para activarlas.</div>;
            return null;
          }
          return <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-2xs" key={cat}><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-100 pb-1.5"><div className="flex flex-wrap items-center gap-1.5"><span className="text-xs font-bold text-slate-900">{TRIAL_CATEGORY_LABELS[cat]}</span></div><div className="grid grid-cols-4 gap-1.5 w-full sm:w-[270px] md:w-[285px] text-center text-[9.5px] font-bold text-slate-500 uppercase shrink-0"><span>Med. 1</span><span>Med. 2</span><span>Med. 3</span><span className="text-teal-700">Media/Med.</span></div></div><div className="divide-y divide-slate-100">{measuresInCat.map(measure => {
                const key = String(measure.key);
                const trials = trialInputs[key] || ["", "", ""];
                const summary = computeTrialSummary(trials, "auto", measure.category);
                const profileVal = Number(isakProfile[measure.key] || 0);
                return <div className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2" key={key}><div className="min-w-0 space-y-0.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-medium text-slate-800 leading-snug break-words">{measure.label}</span><span className="text-[9.5px] text-slate-400 shrink-0">({measure.unit})</span><span className={`text-[9px] font-bold px-1 py-0.5 rounded border shrink-0 ${measure.level === 1 ? "bg-teal-50 text-teal-800 border-teal-200" : "bg-indigo-50 text-indigo-800 border-indigo-200"}`}>{measure.level === 1 ? "N1" : "N2"}</span></div>{summary.requiresThird && !summary.hasThird && <div className="text-[10px] font-mono leading-tight text-amber-700 font-semibold">Realiza una 3° medida</div>}</div><div className="grid grid-cols-4 gap-1.5 w-full sm:w-[270px] md:w-[285px] shrink-0">{[0, 1, 2].map(idx => {
                      const isThird = idx === 2;
                      const isDisabled = isThird && !summary.requiresThird;
                      return <input type="text" inputMode="decimal" disabled={isDisabled} value={isDisabled ? "" : trials[idx]} onChange={e => handleTrialInputChange(measure, idx, e.target.value)} placeholder={isThird ? summary.requiresThird ? "M3*" : "—" : `M${idx + 1}`} title={isThird ? summary.requiresThird ? `Tercera toma obligatoria (diferencia > ${summary.thresholdPercent}%).` : summary.diffPercent !== null ? `Med. 3 desactivada (diferencia ${summary.diffPercent.toFixed(2)}% ≤ ${summary.thresholdPercent}%).` : "Med. 3 desactivada hasta ingresar Med. 1 y Med. 2." : `Medición ${idx + 1}`} className={`w-full px-1.5 py-1 text-right font-mono text-xs border rounded focus:outline-none ${isDisabled ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60" : isThird && summary.requiresThird && !summary.hasThird ? "bg-amber-50 border-amber-400 text-amber-950 ring-1 ring-amber-300 focus:bg-white focus:ring-amber-500" : isThird && summary.hasThird ? "bg-teal-50/60 border-teal-400 text-slate-900 focus:bg-white focus:ring-1 focus:ring-teal-500" : "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:ring-1 focus:ring-teal-500"}`} key={idx} />;
                    })}<div className={`w-full px-1.5 py-1 rounded border font-mono text-xs font-bold text-right flex items-center justify-end ${summary.requiresThird && !summary.hasThird ? "bg-amber-50 border-amber-300 text-amber-900 text-[10.5px]" : summary.value !== null ? "bg-teal-50 border-teal-300 text-teal-900" : "bg-slate-100 border-slate-200 text-slate-500"}`} title={summary.requiresThird && !summary.hasThird ? `Diferencia de ${summary.diffPercent?.toFixed(2)}% (> ${summary.thresholdPercent}%): ingresa Med. 3 para calcular la Mediana.` : summary.value !== null ? `${summary.methodUsed}: ${summary.value} ${measure.unit}` : `Valor actual en perfil: ${profileVal} ${measure.unit}`}>{summary.requiresThird && !summary.hasThird ? "Req. M3" : summary.value !== null ? summary.value : profileVal > 0 ? profileVal : "—"}</div></div></div>;
              })}</div></div>;
        })}</div>}{activeTab === "composition" && <div className="space-y-3"><div className="flex bg-slate-100 p-0.5 rounded-lg text-[11px] sm:text-xs font-medium border border-slate-200 gap-0.5"><button onClick={() => setCompositionSubTab("formulas")} className={`flex-1 py-1 px-2 rounded-md flex items-center justify-center gap-1.5 text-center leading-tight transition-colors cursor-pointer ${compositionSubTab === "formulas" ? "bg-white text-amber-950 shadow-2xs font-semibold" : "text-slate-600 hover:text-slate-900"}`}><img src="/assets/aistudio/dd9a02a5-9910-43dc-8392-79c60daca370_c3b97f18.webp" alt="Fórmulas de Masa Grasa" className="w-[46px] h-[32px] object-contain rounded-[4px] shrink-0" /><span>Fórmulas de Masa Grasa</span></button><button onClick={() => setCompositionSubTab("models")} className={`flex-1 py-1 px-2 rounded-md flex items-center justify-center gap-1.5 text-center leading-tight transition-colors cursor-pointer ${compositionSubTab === "models" ? "bg-white text-sky-950 shadow-2xs font-semibold" : "text-slate-600 hover:text-slate-900"}`}><img src="/assets/aistudio/baf05afc-6a8f-4946-9e08-ea47cb72813f_8d2027da.webp" alt="Modelo de 4 y 5 componentes" className="w-8 h-8 object-contain rounded-[4px] shrink-0" /><span>Modelo de 4 y 5 componentes</span></button></div>{compositionSubTab === "formulas" && <div className="space-y-3"><div className="space-y-2.5">            {fatFormulas.map((formula, idx) => {
              const isSelected = selectedFatFormulaId === formula.id;
              const isSlaughterCard = formula.id === "slaughter";
              const isOutOfScope = !formula.applicable;
              const isUserForced = isOutOfScope && (isSelected || enabledOutOfScopeFormulas.includes(formula.id));
              const showCalculatedValues = formula.applicable || isUserForced;
              const handleToggleFormula = () => {
                if (isSelected) {
                  setSelectedFatFormulaId("faulkner");
                  if (isOutOfScope) {
                    setEnabledOutOfScopeFormulas(prev => prev.filter(id => id !== formula.id));
                  }
                  return;
                }
                if (isOutOfScope && !enabledOutOfScopeFormulas.includes(formula.id)) {
                  setEnabledOutOfScopeFormulas(prev => [...prev, formula.id]);
                }
                setSelectedFatFormulaId(formula.id);
              };
              const isButtonDisabled = !isSelected && formula.applicable && !formula.isAvailable;
              return <div className={`p-3 rounded-lg border transition-all ${isSelected ? "bg-amber-50/50 border-amber-300 ring-1 ring-amber-300/80" : "bg-white border-slate-200 hover:border-slate-300"}`} key={formula.id}><div className="flex items-start justify-between gap-2 mb-2"><div className="min-w-0"><h5 className="text-xs font-bold text-slate-800 leading-snug">{idx + 1}{". "}{formula.name}</h5><p className="text-[10.5px] text-slate-600 mt-1 leading-relaxed"><strong className="font-semibold text-slate-800">Pliegues necesarios:</strong>{" "}{formula.skinfoldsRequired.join(", ")}</p></div><button onClick={handleToggleFormula} disabled={isButtonDisabled} className={`text-[10px] px-2 py-1 rounded font-medium transition-colors flex items-center gap-1 shrink-0 ${isSelected ? "bg-amber-600 hover:bg-amber-700 text-white shadow-2xs font-semibold cursor-pointer" : !isButtonDisabled ? "bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer" : "bg-slate-100 text-slate-400 cursor-not-allowed opacity-60"}`} title={isSelected ? (formula.id === "faulkner" ? "Fórmula predeterminada activa en el modelo de 4 componentes" : "Desactivar fórmula (volver a Faulkner)") : "Activar fórmula para cálculo y modelo de 4 componentes"}>{isSelected && <Check className="w-3 h-3" />}Activo</button></div>{isSlaughterCard && formula.slaughterMeta && (isSelected || formula.isAvailable) && (!formula.slaughterMeta.isAbove35 ? <div className="mb-2.5 p-2.5 rounded-lg bg-sky-50/90 border border-sky-200 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><span className="text-[10.5px] font-bold text-sky-950">Etnia (Slaughter et al., 1988):</span><span className="text-[10px] font-mono font-semibold text-sky-800 bg-white px-1.5 py-0.5 rounded border border-sky-200">Σ2 = {formula.slaughterMeta.sum2} mm (≤ 35 mm)</span></div><div className="grid grid-cols-2 gap-1.5"><button type="button" onClick={() => setSlaughterEthnicity("white")} className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 border ${slaughterEthnicity === "white" ? "bg-sky-600 text-white border-sky-600 shadow-2xs" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`}>{slaughterEthnicity === "white" && <Check className="w-3 h-3 shrink-0" />}<span>Etnia Blanca</span></button><button type="button" onClick={() => setSlaughterEthnicity("black")} className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 border ${slaughterEthnicity === "black" ? "bg-sky-600 text-white border-sky-600 shadow-2xs" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`}>{slaughterEthnicity === "black" && <Check className="w-3 h-3 shrink-0" />}<span>Etnia Negra</span></button></div>{isakProfile.sex === "M" && <div className="space-y-1 pt-1 border-t border-sky-200/70"><div className="flex items-center justify-between text-[10px]"><span className="font-semibold text-slate-700">Estadio madurativo (Tanner) · Varones Σ ≤ 35 mm:</span><span className="font-mono font-bold text-sky-900">{formula.slaughterMeta.intercept !== undefined ? `I = ${formula.slaughterMeta.intercept}` : "Sin I"}</span></div><select value={slaughterMaturation} onChange={e => setSlaughterMaturation(e.target.value as SlaughterMaturationStage)} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[11px] text-slate-800 font-medium outline-none focus:border-sky-500"><option value="auto">{effectiveAge > 0 ? `Automático (${effectiveAge} años): ${formula.slaughterMeta.stageLabel} · ${formula.slaughterMeta.tannerLabel} (I = ${formula.slaughterMeta.intercept})` : "Automático sin edad (ingresa edad o selecciona estadio Tanner)"}</option><option value="prepuber">Prepúber (&lt; 12 años) · Tanner 1 y 2 ({slaughterEthnicity === "black" ? "I = 3.2" : "I = 1.7"})</option><option value="puber">Púber (12–13.9 años) · Tanner 3 ({slaughterEthnicity === "black" ? "I = 5.2" : "I = 3.4"})</option><option value="pospuber">Pospúber (≥ 14 años) · Tanner 4 y 5 ({slaughterEthnicity === "black" ? "I = 6.8" : "I = 5.5"})</option></select>{!formula.slaughterMeta.hasExplicitAge && slaughterMaturation === "auto" && <p className="text-[9.5px] text-rose-700 font-bold">Falta edad (no se asume etapa por defecto): ingresa la edad o selecciona el estadio Tanner.</p>}</div>}{formula.slaughterMeta.ageOutOfRange && <p className="text-[9.5px] text-rose-700 font-semibold">Fuera de rango de edad (8–18 años): edad actual {effectiveAge} años.</p>}</div> : formula.slaughterMeta.ageOutOfRange ? <p className="mb-2 text-[9.5px] text-rose-700 font-semibold">Fuera de rango de edad (8–18 años): edad actual {effectiveAge} años.</p> : null)}<div className="grid grid-cols-2 gap-2 mb-2"><div className={`p-2 rounded-md border ${showCalculatedValues && formula.isAvailable ? "bg-amber-50/80 border-amber-200" : "bg-slate-50 border-slate-200"}`}><div className="flex items-center justify-between gap-1 text-[10px] text-amber-900 font-semibold"><span>Porcentaje Grasa %</span>{isUserForced && <span className="text-[9px] text-rose-700 font-semibold">No aplica</span>}</div><div className="text-base font-bold font-mono text-amber-950 mt-0.5">{!showCalculatedValues ? <span className="text-xs font-medium text-rose-600">No aplica</span> : !formula.isAvailable ? <span className="text-xs font-normal text-slate-400">—</span> : `${formula.fatPercent}%`}</div></div><div className={`p-2 rounded-md border ${showCalculatedValues && formula.isAvailable ? "bg-amber-50/80 border-amber-200" : "bg-slate-50 border-slate-200"}`}><div className="flex items-center justify-between gap-1 text-[10px] text-amber-900 font-semibold"><span>Kilogramos Grasa kg</span>{isUserForced && <span className="text-[9px] text-rose-700 font-semibold">No aplica</span>}</div><div className="text-base font-bold font-mono text-amber-950 mt-0.5">{!showCalculatedValues ? <span className="text-xs font-medium text-rose-600">No aplica</span> : !formula.isAvailable ? <span className="text-xs font-normal text-slate-400">—</span> : `${formula.fatKg} kg`}</div></div></div><div className="text-[10px] space-y-1 bg-slate-50 p-2 rounded border border-slate-200/80 text-slate-600"><p><strong className="font-semibold text-slate-700">Pob:</strong>{" "}{formula.population}</p><div className="flex items-center justify-between"><p><strong className="font-semibold text-slate-700">Plicómetro:</strong>{" "}{formula.caliper}</p>{formula.bodyDensity && showCalculatedValues && <div className="text-slate-500 font-mono text-[9px]">{"D: "}{formula.bodyDensity}{" g/cm³"}</div>}</div>{showCalculatedValues && formula.isAvailable && formula.belowMinFatWarning && <p className="text-rose-700 font-bold text-[9.5px] pt-1 border-t border-rose-200">Advertencia: % grasa &lt; 3 % (por debajo del mínimo fisiológico).</p>}{!formula.isAvailable && showCalculatedValues && (formula.missingAge ? <p className="text-rose-700 font-bold text-[9.5px] pt-1 border-t border-rose-200">{"Faltan: "}{formula.missingSkinfolds?.join(", ")}</p> : <p className="text-amber-800 font-medium text-[9px] pt-1 border-t border-slate-200">{"Faltan: "}{formula.missingSkinfolds?.join(", ")}{" "}(ingresar en pestaña Medidas)</p>)}{!formula.applicable && <p className="text-rose-700 font-semibold text-[9.5px] pt-1 border-t border-slate-200">{formula.reasonNotApplicable}{" (Sujeto:"}{" "}{isakProfile.sex === "M" ? "Masculino" : "Femenino"}{effectiveAge > 0 ? `, ${effectiveAge} años` : ""}{")"}{isUserForced ? " · Activada por decisión del usuario" : ""}</p>}</div></div>;
            })}</div></div>}{compositionSubTab === "models" && <div className="space-y-4"><div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3 shadow-2xs"><div className="border-b border-slate-100 pb-2 h-[45px] flex items-center"><h4 className="text-xs font-bold text-slate-900 flex items-center gap-2"><img src="/assets/aistudio/4_5cd11a05.png" alt="Modelo de 4 Componentes" className="w-[72px] h-[69px] object-contain rounded-[4px] shrink-0 mix-blend-multiply" />Modelo de 4 Componentes</h4></div><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] bg-slate-50 p-2 rounded border border-slate-200"><span className="text-slate-700 font-medium shrink-0">Fórmula de Grasa:</span><select value={selectedFatFormulaId} onChange={e => {
              const nextId = e.target.value;
              setSelectedFatFormulaId(nextId);
              const chosen = fatFormulas.find(f => f.id === nextId);
              if (chosen && !chosen.applicable) {
                setEnabledOutOfScopeFormulas(prev => prev.includes(nextId) ? prev : [...prev, nextId]);
              }
            }} className="w-full sm:w-auto sm:max-w-[70%] bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 font-medium outline-none focus:border-amber-500">{fatFormulas.map(f => <option value={f.id} key={f.id}>{f.name}{!f.applicable ? " [No aplica]" : ""}</option>)}</select></div>{activeFatFormula && !activeFatFormula.applicable && selectedFatFormulaId !== "faulkner" && <div className="px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-300 text-amber-950 text-[10px] leading-snug flex flex-wrap items-center justify-between gap-1.5"><span><strong>No aplica al perfil actual:</strong>{" "}{activeFatFormula.reasonNotApplicable}{" (activada por decisión del usuario)."}</span><button type="button" onClick={() => setSelectedFatFormulaId("faulkner")} className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-[9.5px] font-semibold cursor-pointer shrink-0">Usar Faulkner</button></div>}{isSlaughterSelected && ((isakProfile.triceps || 0) + (isakProfile.subscapular || 0)) <= 35 && <div className="p-2.5 rounded-lg bg-sky-50/90 border border-sky-200 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><span className="text-[11px] font-bold text-sky-950">Etnia (Slaughter et al., 1988)</span><span className="text-[10px] font-mono font-semibold text-sky-800 bg-white px-1.5 py-0.5 rounded border border-sky-200">Σ2 = {Number(((isakProfile.triceps || 0) + (isakProfile.subscapular || 0)).toFixed(1))} mm (≤ 35 mm)</span></div><div className="grid grid-cols-2 gap-1.5"><button type="button" onClick={() => setSlaughterEthnicity("white")} className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 border ${slaughterEthnicity === "white" ? "bg-sky-600 text-white border-sky-600 shadow-2xs" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`}>{slaughterEthnicity === "white" && <Check className="w-3 h-3 shrink-0" />}<span>Etnia Blanca</span></button><button type="button" onClick={() => setSlaughterEthnicity("black")} className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 border ${slaughterEthnicity === "black" ? "bg-sky-600 text-white border-sky-600 shadow-2xs" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`}>{slaughterEthnicity === "black" && <Check className="w-3 h-3 shrink-0" />}<span>Etnia Negra</span></button></div>{isakProfile.sex === "M" && activeFatFormula?.slaughterMeta && <div className="space-y-1 pt-1 border-t border-sky-200/70"><div className="flex items-center justify-between text-[10px]"><span className="font-semibold text-slate-700">Estadio madurativo (Tanner) · Varones Σ ≤ 35 mm:</span><span className="font-mono font-bold text-sky-900">{activeFatFormula.slaughterMeta.intercept !== undefined ? `I = ${activeFatFormula.slaughterMeta.intercept}` : "Sin I"}</span></div><select value={slaughterMaturation} onChange={e => setSlaughterMaturation(e.target.value as SlaughterMaturationStage)} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[11px] text-slate-800 font-medium outline-none focus:border-sky-500"><option value="auto">{effectiveAge > 0 ? `Automático (${effectiveAge} años): ${activeFatFormula.slaughterMeta.stageLabel} · ${activeFatFormula.slaughterMeta.tannerLabel} (I = ${activeFatFormula.slaughterMeta.intercept})` : "Automático sin edad (ingresa edad o selecciona estadio Tanner)"}</option><option value="prepuber">Prepúber (&lt; 12 años) · Tanner 1 y 2 ({slaughterEthnicity === "black" ? "I = 3.2" : "I = 1.7"})</option><option value="puber">Púber (12–13.9 años) · Tanner 3 ({slaughterEthnicity === "black" ? "I = 5.2" : "I = 3.4"})</option><option value="pospuber">Pospúber (≥ 14 años) · Tanner 4 y 5 ({slaughterEthnicity === "black" ? "I = 6.8" : "I = 5.5"})</option></select>{!activeFatFormula.slaughterMeta.hasExplicitAge && slaughterMaturation === "auto" && <p className="text-[9.5px] text-rose-700 font-bold">Falta edad (sin asumir edad): selecciona estadio Tanner o ingresa la edad.</p>}</div>}</div>}{(() => {
              const fourCompSumPct = fourComponent.fatMassPercent + fourComponent.muscleMassPercent + fourComponent.boneMassPercent + fourComponent.residualMassPercent;
              const barDenom = Math.max(100, fourCompSumPct || 100);
              return <div className="space-y-1"><div className="h-4 w-full bg-slate-100 rounded-md overflow-hidden flex shadow-inner"><div style={{
                    width: `${fourComponent.fatMassPercent / barDenom * 100}%`
                  }} className="bg-amber-400 hover:opacity-90 transition-all" title={`Masa Grasa: ${fourComponent.fatMassPercent}%`} /><div style={{
                    width: `${fourComponent.muscleMassPercent / barDenom * 100}%`
                  }} className="bg-sky-500 hover:opacity-90 transition-all" title={`Masa Muscular: ${fourComponent.muscleMassPercent}%`} /><div style={{
                    width: `${fourComponent.boneMassPercent / barDenom * 100}%`
                  }} className="bg-purple-500 hover:opacity-90 transition-all" title={`Masa Ósea: ${fourComponent.boneMassPercent}%`} /><div style={{
                    width: `${fourComponent.residualMassPercent / barDenom * 100}%`
                  }} className="bg-slate-400 hover:opacity-90 transition-all" title={`Masa Residual: ${fourComponent.residualMassPercent}%`} /></div>{!isSlaughterSelected && fourComponent.useLeeFormula && fourComponent.leeResult?.isAvailable && <div className="flex items-center justify-between text-[10px] text-sky-800 px-0.5"><span>Suma 4C con Lee (2000) independiente:</span><span className="font-mono font-semibold">{(fourComponent.fatMassKg + fourComponent.muscleMassKg + fourComponent.boneMassKg + fourComponent.residualMassKg).toFixed(2)}{" "}kg ({fourCompSumPct.toFixed(1)}{"% vs. "}{isakProfile.bodyMass || 0}{" kg)"}</span></div>}{isSlaughterSelected && fourComponent.fatMassKg > 0 && fourComponent.muscleMassKg > 0 && fourComponent.boneMassKg > 0 && <div className="flex items-center justify-between text-[10px] text-sky-800 px-0.5"><span>Total 4C (Slaughter + Poortmans + Von Döbeln-Rocha + Diferencia):</span><span className="font-mono font-semibold">{(fourComponent.fatMassKg + fourComponent.muscleMassKg + fourComponent.boneMassKg + fourComponent.residualMassKg).toFixed(2)}{" kg ("}{fourCompSumPct.toFixed(1)}{"%)"}</span></div>}</div>;
            })()}<div className="grid grid-cols-2 gap-2 text-xs"><div className="p-2 bg-amber-50/70 border border-amber-200 rounded-lg"><div className="flex items-center justify-between gap-1 text-[11px] text-amber-900 font-semibold mb-0.5"><span>Masa Grasa</span><span>{fourComponent.isComplete ? `${fourComponent.fatMassPercent}%` : "—"}</span></div><div className="font-mono text-sm font-bold text-amber-950">{fourComponent.isComplete ? `${fourComponent.fatMassKg} kg` : "—"}</div><div className="text-[10px] text-amber-700 mt-0.5 leading-snug break-words">{isSlaughterSelected ? activeFatFormula && activeFatFormula.isAvailable ? activeFatFormula.slaughterMeta?.isAbove35 ? `Slaughter (1988) · Σ2 = ${activeFatFormula.slaughterMeta.sum2} mm (> 35 mm)` : isakProfile.sex === "M" && activeFatFormula.slaughterMeta ? `Slaughter (1988) · ${slaughterEthnicity === "black" ? "Etnia Negra" : "Etnia Blanca"} · ${activeFatFormula.slaughterMeta.tannerLabel}` : "Slaughter (1988) · Σ2 ≤ 35 mm" : "Slaughter et al. (1988) (pendiente Tríceps/Subescapular)" : selectedFatFormulaId === "faulkner" ? "Faulkner Σ4" : activeFatFormula && activeFatFormula.isAvailable ? `${activeFatFormula.name}${!activeFatFormula.applicable ? " · No aplica (usuario)" : ""}` : `${activeFatFormula?.name || "Fórmula"} (faltan datos requeridos)`}</div></div><div className="p-2 bg-sky-50/70 border border-sky-200 rounded-lg"><div className="flex items-center justify-between gap-1 text-[11px] text-sky-900 font-semibold mb-0.5"><span>Masa Muscular</span><span>{fourComponent.isComplete ? `${fourComponent.muscleMassPercent}%` : "—"}</span></div><div className="font-mono text-sm font-bold text-sky-950">{fourComponent.isComplete ? `${fourComponent.muscleMassKg} kg` : "—"}</div><div className="text-[10px] text-sky-700 mt-0.5 leading-snug flex items-center gap-1 flex-wrap">{isSlaughterSelected ? <span className="font-semibold text-sky-900 flex items-center gap-0.5">{fourComponent.poortmansResult?.isAvailable && <CircleCheck className="w-3 h-3 text-sky-600 inline shrink-0" />}<span>Poortmans et al. (2005){fourComponent.poortmansResult?.isAgeBlocked ? " · Fuera de rango ≤18 a." : ""}</span></span> : fourComponent.useLeeFormula && fourComponent.leeResult?.isAvailable ? <span className="font-semibold text-sky-900 flex items-center gap-0.5"><CircleCheck className="w-3 h-3 text-sky-600 inline shrink-0" />Lee (2000) MME{fourComponent.leeResult.isAgeBlocked ? " · Fuera de rango ≥18 a." : ""}</span> : <span>Sustracción 4C</span>}</div></div><div className="p-2 bg-purple-50/70 border border-purple-200 rounded-lg"><div className="flex items-center justify-between gap-1 text-[11px] text-purple-900 font-semibold mb-0.5"><span>Masa Ósea</span><span>{fourComponent.isComplete ? `${fourComponent.boneMassPercent}%` : "—"}</span></div><div className="font-mono text-sm font-bold text-purple-950">{fourComponent.isComplete ? `${fourComponent.boneMassKg} kg` : "—"}</div><div className="text-[10px] text-purple-700 mt-0.5 leading-snug">{isSlaughterSelected ? "Von Döbeln (mod. Rocha, 1975)" : "Rocha (1975)"}</div></div><div className="p-2 bg-slate-50 border border-slate-200 rounded-lg"><div className="flex items-center justify-between gap-1 text-[11px] text-slate-800 font-semibold mb-0.5"><span>Masa Residual</span><span>{fourComponent.isComplete ? `${fourComponent.residualMassPercent}%` : "—"}</span></div><div className="font-mono text-sm font-bold text-slate-900">{fourComponent.isComplete ? `${fourComponent.residualMassKg} kg` : "—"}</div><div className="text-[10px] text-slate-600 mt-0.5 leading-snug">{isSlaughterSelected ? "Por Diferencia" : `Würch (${isakProfile.sex === "F" ? CONSTANTES.MODELO_4C.WURCH_1974.RESIDUAL_MUJERES_PORC : CONSTANTES.MODELO_4C.WURCH_1974.RESIDUAL_HOMBRES_PORC}%)`}</div></div></div>{!isSlaughterSelected ? <div className={`p-2.5 rounded-lg border transition-all ${useLeeFormula ? "bg-sky-50/70 border-sky-300 ring-1 ring-sky-300/60" : "bg-slate-50 border-slate-200"}`}><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-1.5 min-w-0"><img src="/assets/aistudio/a937b2a7-983a-4fbf-9738-9ac729693624_6b60ae86.webp" alt="Fórmula de Lee (2000) en Masa Muscular" className="w-[72px] h-[69px] object-contain shrink-0" /><span className="text-[11px] font-bold text-slate-800 leading-tight">Fórmula de Lee (2000) en Masa Muscular</span></div><button type="button" onClick={() => setUseLeeFormula(!useLeeFormula)} className={`text-[11px] px-2 py-1 rounded font-semibold transition-all cursor-pointer shadow-2xs flex items-center gap-1 shrink-0 ${useLeeFormula ? "bg-sky-600 hover:bg-sky-700 text-white shadow-sky-200" : "bg-slate-200 hover:bg-slate-300 text-slate-700"}`} title={useLeeFormula ? "Desactivar fórmula de Lee" : "Activar fórmula de Lee para calcular la masa muscular"}>{useLeeFormula ? <><CircleCheck className="w-3.5 h-3.5 text-white" /><span>Activada</span></> : <span>Desactivada</span>}</button></div>{useLeeFormula && <div className="mt-2.5 pt-2 border-t border-sky-200/80 space-y-2"><div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><div className="space-y-1"><label className="text-[10px] font-semibold text-slate-700 block">Etnia / Raza:</label><select value={ethnicityLee} onChange={e => setEthnicityLee(e.target.value as EthnicityType)} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 font-medium outline-none focus:border-sky-500 shadow-2xs"><option value="caucasian">Caucásico: 0</option><option value="african">Afrodescendiente: +1.1</option><option value="asian">Asiático: -2.0</option></select></div><div className="space-y-1"><div className="flex items-center justify-between text-[10px] font-semibold text-slate-700"><span>Circunferencia / Perímetro de Muslo:</span>{isakProfile.thighMidGirth > 0 && <span className="text-emerald-700 font-mono text-[10px]">{isakProfile.thighMidGirth}{" cm"}</span>}</div>{!isEditingThigh && (!isakProfile.thighMidGirth || isakProfile.thighMidGirth === 0) ? <button type="button" onClick={() => setIsEditingThigh(true)} className="w-full py-1 px-2 bg-amber-500 hover:bg-amber-600 text-white rounded text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer shadow-2xs" title="Ingresar dato de circunferencia / perímetro de muslo"><span>+ Agregar dato de muslo</span></button> : <div className="flex items-center gap-1.5"><input type="number" step="0.5" min="20" max="120" value={isakProfile.thighMidGirth || ""} onChange={e => updateIsakField("thighMidGirth", parseFloat(e.target.value) || 0)} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-bold text-slate-900 outline-none focus:border-sky-500 shadow-2xs" placeholder="0.0" /><span className="text-xs text-slate-500 font-medium shrink-0">cm</span></div>}</div></div>{leeResult.isAgeBlocked && <div className="p-1.5 rounded bg-amber-50 border border-amber-300 text-amber-900 text-[10px]"><strong className="font-semibold">{"Aviso: "}</strong><span>{"Lee (2000) aplica solo a adultos (≥ 18 años); activada por decisión del usuario."}</span></div>}{!leeResult.isAvailable && <div className="p-1.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[10px]"><strong className="font-semibold">{"Faltan datos: "}</strong><span>{leeResult.missingFields.join(", ")}</span></div>}</div>}</div> : null}{isSlaughterSelected && fourComponent.poortmansResult?.isAgeBlocked && <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[10px] leading-snug"><strong className="font-semibold">{"Aviso: "}</strong><span>{"Poortmans et al. (2005) aplica solo a niños y adolescentes (≤ 18 años); activada por decisión del usuario."}</span></div>}{!fourComponent.isComplete && fourComponent.missingFields4C && fourComponent.missingFields4C.length > 0 && <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[10.5px] leading-snug space-y-1"><div><strong className="font-semibold">{"Datos faltantes para 4C (sin cálculos parciales): "}</strong><span>{fourComponent.missingFields4C.join(", ")}</span></div></div>}<div className="w-full py-2 px-3 rounded-lg border border-emerald-200 bg-emerald-50/70 flex items-center justify-between gap-2 shadow-2xs"><span className="text-xs font-bold text-emerald-950">Masa libre de grasa</span><span className="font-mono text-sm font-bold text-emerald-950 bg-white px-2.5 py-0.5 rounded border border-emerald-200">{fourComponent.isComplete ? `${Number((isakProfile.bodyMass - fourComponent.fatMassKg).toFixed(2))} kg` : "—"}</span></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-100"><div className="bg-sky-50/80 border border-sky-200 rounded-lg p-2.5 shadow-2xs"><div className="flex items-center justify-between"><div><h5 className="text-[11px] font-bold text-sky-950">Sumatoria de Σ3 pliegues</h5><p className="text-[9.5px] text-sky-700 mt-0.5">(Subescapular + Supraespinal + Abdominal)</p></div><div className="text-right"><div className="text-xs font-mono font-bold text-sky-900">{sumThreeSkinfolds}{" mm"}</div></div></div></div><div className="bg-amber-50/80 border border-amber-200 rounded-lg p-2.5 shadow-2xs"><div className="flex items-center justify-between"><div><h5 className="text-[11px] font-bold text-amber-950">Sumatoria de Σ6 pliegues</h5><p className="text-[9.5px] text-amber-700 mt-0.5">(Tríceps + Subescapular + Supraespinal + Abdominal + Muslo Frontal + Pantorrilla Medial)</p></div><div className="text-right"><div className="text-xs font-mono font-bold text-amber-900">{sumSixSkinfolds}{" mm"}</div></div></div></div></div></div><div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3 shadow-2xs"><div className="border-b border-slate-100 pb-2 h-[44px] flex items-center justify-between gap-2"><h4 className="text-xs font-bold text-slate-900 flex items-center gap-2"><img src="/assets/aistudio/5_d9910eeb.png" alt="Modelo de 5 Componentes" className="w-[72px] h-[69px] object-contain rounded-[4px] shrink-0 mix-blend-multiply" />Modelo de 5 Componentes</h4>{isakProfile.sittingHeightEstimated && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[9.5px] font-bold shrink-0">Talla sent. ESTIMADA</span>}</div>{!fiveComponent.isComplete && fiveComponent.missingFields && fiveComponent.missingFields.length > 0 && <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[10.5px] leading-snug space-y-1.5"><div><strong className="font-semibold">{"Medidas faltantes en Kerr 5C (sin cálculos parciales): "}</strong><span>{fiveComponent.missingFields.join(", ")}</span></div>{(!isakProfile.sittingHeight || isakProfile.sittingHeight <= 0) && isakProfile.stature > 0 && <button type="button" onClick={handleEstimateSittingHeight} className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-semibold cursor-pointer">Estimar talla sentado (52% estatura)</button>}</div>}<div className="space-y-1.5 text-xs"><ComponentRow5C label="1. Masa Adiposa" kg={fiveComponent.adiposeMassKg} percent={fiveComponent.adiposeMassPercent} colorClass="bg-amber-400" isComplete={Boolean(fiveComponent.isComplete)} isOutOfRange={Boolean(fiveComponent.isComplete && fiveComponent.adiposeMassKg <= 0)} /><ComponentRow5C label="2. Masa Muscular" kg={fiveComponent.muscleMassKg} percent={fiveComponent.muscleMassPercent} colorClass="bg-sky-500" isComplete={Boolean(fiveComponent.isComplete)} isOutOfRange={Boolean(fiveComponent.isComplete && fiveComponent.muscleMassKg <= 0)} /><ComponentRow5C label="3. Masa Ósea" kg={fiveComponent.boneMassKg} percent={fiveComponent.boneMassPercent} colorClass="bg-purple-500" isComplete={Boolean(fiveComponent.isComplete)} isOutOfRange={Boolean(fiveComponent.isComplete && (fiveComponent.boneMassKg <= 0 || fiveComponent.outOfRangeTissues?.some(t => t.includes("Ósea"))))} /><ComponentRow5C label="4. Masa Residual" kg={fiveComponent.residualMassKg} percent={fiveComponent.residualMassPercent} colorClass="bg-slate-400" isComplete={Boolean(fiveComponent.isComplete)} isOutOfRange={Boolean(fiveComponent.isComplete && fiveComponent.residualMassKg <= 0)} /><ComponentRow5C label="5. Masa de la Piel" kg={fiveComponent.skinMassKg} percent={fiveComponent.skinMassPercent} colorClass="bg-rose-300" isComplete={Boolean(fiveComponent.isComplete)} isOutOfRange={Boolean(fiveComponent.isComplete && fiveComponent.skinMassKg <= 0)} /></div><div className="p-2.5 bg-gradient-to-r from-indigo-50/90 to-purple-50/90 rounded-lg border border-indigo-200 space-y-1.5 shadow-2xs"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><span className="text-xs font-bold text-indigo-950">6. Suma de los 5 tejidos</span></div><div className="font-mono text-xs font-bold text-indigo-950 shrink-0">{fiveComponent.isComplete ? `${fiveComponent.rawTotalKg} kg` : "—"}</div></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10.5px] pt-1.5 border-t border-indigo-200/60"><div className="bg-white/80 p-1.5 rounded border border-indigo-100"><span className="text-slate-500 block text-[9.5px] font-medium">Peso medido (W):</span><span className="font-mono font-bold text-slate-900 text-xs">{isakProfile.bodyMass > 0 ? `${isakProfile.bodyMass} kg` : "—"}</span></div><div className="bg-white/80 p-1.5 rounded border border-indigo-100"><span className="text-slate-500 block text-[9.5px] font-medium">Error de cierre (Suma − Peso):</span><span className={`font-mono font-bold text-xs ${fiveComponent.isComplete && fiveComponent.closureExceeded ? "text-amber-700" : "text-emerald-700"}`}>{fiveComponent.isComplete ? `${fiveComponent.differenceKg > 0 ? `+${fiveComponent.differenceKg}` : fiveComponent.differenceKg} kg (${fiveComponent.closureErrorPercent > 0 ? `+${fiveComponent.closureErrorPercent}` : fiveComponent.closureErrorPercent}%)` : "—"}</span></div><div className="bg-white/80 p-1.5 rounded border border-indigo-100"><span className="text-slate-500 block text-[9.5px] font-medium">Cierre 5C:</span><span className="font-mono font-bold text-indigo-900 text-xs">{fiveComponent.isComplete ? (fiveComponent.closureExceeded ? "Excede ±5%" : "Aceptable (≤5%)") : "—"}</span></div></div>{fiveComponent.isComplete && fiveComponent.closureExceeded && <div className="p-2 rounded bg-amber-100/90 border border-amber-400 text-amber-950 text-[10.5px] font-semibold">El cierre excede ±5 %: revisa pliegues, perímetros y talla sentado</div>}{fiveComponent.isComplete && fiveComponent.outOfRangeTissues && fiveComponent.outOfRangeTissues.length > 0 && <div className="p-2 rounded bg-rose-50 border border-rose-300 text-rose-900 text-[10.5px] font-semibold">{"valor fuera de rango (≤ 0): "}{fiveComponent.outOfRangeTissues.join(", ")}</div>}</div><div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-100"><div className="bg-sky-50/80 border border-sky-200 rounded-lg p-2.5 shadow-2xs"><div className="flex items-center justify-between"><div><h5 className="text-[11px] font-bold text-sky-950">Sumatoria de Σ3 pliegues</h5><p className="text-[9.5px] text-sky-700 mt-0.5">(Subescapular + Supraespinal + Abdominal)</p></div><div className="text-right"><div className="text-xs font-mono font-bold text-sky-900">{sumThreeSkinfolds}{" mm"}</div></div></div></div><div className="bg-amber-50/80 border border-amber-200 rounded-lg p-2.5 shadow-2xs"><div className="flex items-center justify-between"><div><h5 className="text-[11px] font-bold text-amber-950">Sumatoria de Σ6 pliegues</h5><p className="text-[9.5px] text-amber-700 mt-0.5">(Tríceps + Subescapular + Supraespinal + Abdominal + Muslo Frontal + Pantorrilla Medial)</p></div><div className="text-right"><div className="text-xs font-mono font-bold text-amber-900">{sumSixSkinfolds}{" mm"}</div></div></div></div></div><div className="pt-2 border-t border-slate-100 text-xs"><div className="p-2.5 bg-sky-50 rounded-lg border border-sky-200 space-y-2"><div className="flex items-center justify-between"><div><div className="text-[10px] text-sky-800 font-bold uppercase tracking-wider">Índice Músculo Óseo (IMO)</div><div className="text-[9.5px] text-sky-600 font-mono mt-0.5">Fórmula: kg de músculo / kg de masa ósea ({fiveComponent.isComplete ? `${fiveComponent.muscleMassKg} kg / ${fiveComponent.boneMassKg} kg` : "—"})</div></div><div className="text-right"><div className="text-base font-bold text-sky-950 font-mono">{fiveComponent.isComplete ? `${fiveComponent.muscleToBoneRatio} ` : "—"}<span className="text-xs font-normal text-sky-700">{fiveComponent.isComplete ? "kg/kg" : ""}</span></div></div></div><div className="pt-1.5 border-t border-sky-200/80 text-[10.5px] space-y-1.5"><div className="flex items-center justify-between"><span className="text-slate-700 font-medium">Techo muscular ({isakProfile.sex === "F" ? "Mujeres" : "Hombres"} · ref. Holway):</span><span className="font-mono font-bold text-sky-900">{isakProfile.sex === "F" ? CONSTANTES.IMO_HOLWAY.TECHO_MUJERES : CONSTANTES.IMO_HOLWAY.TECHO_HOMBRES}{" kg/kg"}</span></div>{(() => {
                    const ceiling = isakProfile.sex === "F" ? CONSTANTES.IMO_HOLWAY.TECHO_MUJERES : CONSTANTES.IMO_HOLWAY.TECHO_HOMBRES;
                    const ratio = fiveComponent.isComplete ? fiveComponent.muscleToBoneRatio : 0;
                    const pct = Math.min(100, Math.max(0, ratio / ceiling * 100));
                    const reached = fiveComponent.isComplete && ratio >= ceiling;
                      return <div className="space-y-1"><div className="h-2 w-full bg-sky-100 rounded-full overflow-hidden flex shadow-inner"><div style={{
                          width: `${pct}%`
                        }} className={`transition-all rounded-full ${reached ? "bg-emerald-500" : "bg-sky-500"}`} /></div><div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px]"><span className={reached ? "text-emerald-700 font-semibold" : "text-sky-700"}>{!fiveComponent.isComplete ? "Pendiente de 5C completo" : reached ? "✓ Techo muscular fisiológico alcanzado" : `${pct.toFixed(1)}% del techo alcanzado`}</span>{fiveComponent.isComplete && fiveComponent.boneMassKg > 0 && <span className="font-mono font-medium text-slate-600">{"Máx potencial (Holway): "}{(fiveComponent.boneMassKg * ceiling).toFixed(1)}{" kg músculo"}</span>}</div></div>;
                  })()}</div></div></div></div><div className="bg-white border-2 border-emerald-400 rounded-xl p-3 space-y-3 shadow-xs"><div className="border-b border-emerald-100 pb-2 h-[57px] flex items-center justify-between"><h4 className="text-xs font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide"><img src="/assets/aistudio/image_227bc90b_2d39f6b4.jpg" alt="Velocidad Pico de Crecimiento (PVC)" className="w-[60px] h-[55px] object-contain rounded-[4px] shrink-0 mix-blend-multiply" />VELOCIDAD PICO DE CRECIMIENTO (PVC)</h4></div>{phvData.isAgeOutOfRange ? <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg text-[11px] text-slate-800 font-semibold">Maturity offset solo válido de 8 a 18 años</div> : hasPhvInputs ? <><div className="p-3 bg-emerald-50/90 border border-emerald-200 rounded-lg shadow-2xs"><div className="flex flex-wrap items-center justify-between gap-1"><span className="text-[10.5px] font-semibold text-emerald-900">Maturity Offset (PHV)</span><span className="text-[9.5px] text-emerald-700 font-medium">{phvData.maturityOffset < 0 ? "Pre-pico" : "Post-pico"} · Error estándar ± 0.57 años</span></div><div className="text-xl font-bold font-mono text-emerald-950 mt-1">{phvData.maturityOffset > 0 ? `+${phvData.maturityOffset}` : phvData.maturityOffset}{" "}<span className="text-xs font-normal text-emerald-800">años (± 0.57)</span></div><p className="text-[9.5px] text-emerald-800 mt-1">{phvData.maturityOffset < 0 ? `Faltan ~${Math.abs(phvData.maturityOffset).toFixed(1)} años para la velocidad pico de crecimiento (estimación ± 0.57 años).` : phvData.maturityOffset === 0 ? "En el momento aproximado del pico de crecimiento (estimación ± 0.57 años)." : `Han transcurrido ~${phvData.maturityOffset.toFixed(1)} años desde el pico de crecimiento (estimación ± 0.57 años).`}</p></div><div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1"><div className="flex items-center gap-1.5 text-xs font-bold text-slate-900"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /><span>{"Estimación orientativa: "}{phvData.statusBadge}</span></div><p className="text-[10.5px] text-slate-600 leading-normal">{phvData.statusDescription}</p><p className="text-[9.5px] text-slate-500 font-medium pt-0.5">Error estándar del método: ± 0.57 años · Es una estimación estadística, no un diagnóstico clínico.</p></div></> : <div className="p-3 bg-amber-50/90 border border-amber-200 rounded-lg text-[11px] text-amber-900 space-y-1"><div className="font-bold flex items-center gap-1.5"><Info className="w-3.5 h-3.5 text-amber-600 shrink-0" /><span>Pendiente de cálculo (Mirwald 2002)</span></div><p className="text-[10px] leading-snug">Falta ingresar: <strong className="font-semibold">{phvMissingFields.join(", ")}</strong>.</p></div>}</div></div>}</div>}{activeTab === "proportions" && <div className="space-y-3.5"><div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-medium border border-slate-200"><button onClick={() => setProportionsSubTab("indices")} className={`flex-1 py-1.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${proportionsSubTab === "indices" ? "bg-white text-emerald-950 shadow-2xs font-semibold" : "text-slate-600 hover:text-slate-900"}`}><span>Índices</span></button><button onClick={() => setProportionsSubTab("phantom")} className={`flex-1 py-1.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${proportionsSubTab === "phantom" ? "bg-white text-sky-950 shadow-2xs font-semibold" : "text-slate-600 hover:text-slate-900"}`}><span>Z-Scores Phantom</span></button></div>{proportionsSubTab === "indices" && <div className="space-y-3"><div className="bg-gradient-to-r from-emerald-50 to-teal-50/50 px-2.5 sm:px-3 py-2 rounded-lg border border-emerald-200/80 min-h-[83.875px] flex items-center overflow-hidden"><div className="flex items-center gap-2.5 sm:gap-3 w-full min-w-0"><img src="/assets/aistudio/1795992148267_eac24bcc.png" alt="Índices Antropométricos de Proporcionalidad" className="w-11 h-10 sm:w-[52px] sm:h-[45px] max-w-full object-contain shrink-0" /><div className="min-w-0 flex-1"><h4 className="text-xs font-bold text-emerald-950 leading-tight break-words">Índices Antropométricos de Proporcionalidad</h4><p className="text-[11px] text-emerald-800 mt-0.5 leading-snug break-words">Evaluación de proporciones corporales relativas respecto a la estatura, tronco, extremidades y composición tisular según los criterios antropométricos.</p></div></div></div><div className="grid grid-cols-1 gap-2.5">{(() => {
              const activeStatureTabId = selectedStatureTab || proportionalityIndices.statureCategory?.id || "alto";
              const currentStatureInfo = STATURE_CATEGORIES.find(c => c.id === activeStatureTabId) || STATURE_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasStature = (isakProfile.stature || 0) > 0;
              return <div className="p-4 bg-white border-2 border-sky-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_estatura.png" alt="Clasificación por Estatura" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Clasificación por Estatura</h4><span className="text-[10.5px] text-slate-500 font-mono">Variable: Estatura de pie (E)</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasStature ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-sky-700 tracking-tight">{isakProfile.stature}{" cm"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200">{proportionalityIndices.statureCategory?.name}</span><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{isAthleteFemale ? "Baremos Mujeres" : "Baremos Hombres"}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Estatura de pie (E)</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"La "}<strong className="text-slate-900 font-semibold">Estatura</strong>{" es un factor determinante en la biomecánica deportiva, influyendo en el alcance espacial, centro de gravedad, radio de giro, inercia segmental y potencia en palancas de propulsión."}</p><p className="text-[10.5px] text-slate-600 italic border-t border-slate-200/60 pt-1.5">Clasificación antropométrica diferencial por sexo: Alto, Promedio y Bajo con rangos adaptados para Hombres y Mujeres.</p></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Estatura ingresada (E)</span><span className="font-mono font-bold text-slate-800 text-xs">{hasStature ? `${isakProfile.stature} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Diagnóstico actual</span><span className="font-bold text-sky-800 text-xs">{proportionalityIndices.statureCategory?.name || "Pendiente"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70 col-span-2 sm:col-span-1"><span className="text-[10px] text-slate-500 block">Sexo evaluado</span><span className="font-semibold text-slate-800 text-xs">{isAthleteFemale ? "Mujeres" : "Hombres"}</span></div></div><div className="space-y-1.5"><div className="flex flex-wrap items-center justify-between gap-1 text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación por Estatura</span><span className="text-[10px] text-slate-500">{"Columna de referencia: "}<strong className="text-sky-700">{isAthleteFemale ? "Mujeres" : "Hombres"}</strong></span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className={`py-2 px-3 ${!isAthleteFemale ? "bg-sky-100/70 text-sky-950 font-bold" : ""}`}>Hombres</th><th className={`py-2 px-3 ${isAthleteFemale ? "bg-sky-100/70 text-sky-950 font-bold" : ""}`}>Mujeres</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{STATURE_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.statureCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-sky-50/90 font-medium text-sky-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className={`py-2.5 px-3 font-mono ${!isAthleteFemale ? "font-bold text-sky-900 bg-sky-50/50" : ""}`}>{row.menRange}</td><td className={`py-2.5 px-3 font-mono ${isAthleteFemale ? "font-bold text-sky-900 bg-sky-50/50" : ""}`}>{row.womenRange}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-sky-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableStatureSports = currentStatureInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por Estatura</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableStatureSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{STATURE_CATEGORIES.map(cat => {
                        const isSelected = activeStatureTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.statureCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedStatureTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({isAthleteFemale ? cat.womenRange : cat.menRange})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" title="Tu estatura actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentStatureInfo.name}</span><span className="text-[11px] text-slate-500">{"— Rango: "}<strong className="text-sky-700">{isAthleteFemale ? currentStatureInfo.womenRange : currentStatureInfo.menRange}</strong></span></div></div><div className="flex flex-wrap gap-1.5">{applicableStatureSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.statureCategory?.id === currentStatureInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          const isMexican = /\s+mexicano$/i.test(sport.name);
                          const displaySportName = isMexican ? sport.name.replace(/\s+mexicano$/i, "").trim() : sport.name;
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-sky-50 text-sky-900 border-sky-200/90 hover:bg-sky-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{displaySportName}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span>{isMexican && <span className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 bg-amber-100/80 text-amber-800 border-amber-200">Mexicano</span>}</span>;
                        })}</div></div></div>;
                })()}</div>;
            })()}{(() => {
              const activeCormicTabId = selectedCormicTab || proportionalityIndices.cormicCategory?.id || "braquicormico";
              const currentCategoryInfo = CORMIC_CATEGORIES.find(c => c.id === activeCormicTabId) || CORMIC_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              return <div className="p-4 bg-white border-2 border-teal-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_cormico.png" alt="Índice Córmico" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Índice Córmico (IC) o Esquelético</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: IC = (TS / E) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{proportionalityIndices.cormic !== null ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-emerald-700 tracking-tight">{proportionalityIndices.cormic}%</span><span className="text-[10px] text-slate-400 font-mono">({isakProfile.sittingHeight}{" / "}{isakProfile.stature}{" cm)"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">{proportionalityIndices.cormicCategory?.name}</span><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{proportionalityIndices.cormicCategory?.reference}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Talla sentado (TS) y Estatura (E)</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"El "}<strong className="text-slate-900 font-semibold">Índice Córmico (IC) o Esquelético</strong>{" es la relación proporcional entre la talla sentado y la estatura. El IC contribuye a determinar la relación lineal existente entre las longitudes de las extremidades inferiores y la longitud de la cabeza, nuca y tronco."}</p><p className="text-[10.5px] text-slate-600 italic border-t border-slate-200/60 pt-1.5">Variaciones étnicas y raciales: El IC suele ser menor en la raza negra (extremidades más largas), intermedio en la raza blanca y mayor en los asiáticos (tronco proporcionalmente más largo).</p></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">TS (Talla sentado)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.sittingHeight ? `${isakProfile.sittingHeight} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">E (Estatura de pie)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.stature ? `${isakProfile.stature} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70 col-span-2 sm:col-span-1"><span className="text-[10px] text-slate-500 block">Baremos aplicados</span><span className="font-semibold text-teal-800 text-xs">{isAthleteFemale ? "Mujeres" : "Varones"}</span></div></div><div className="space-y-1.5"><div className="flex flex-wrap items-center justify-between gap-1 text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación (Ross et al.)</span><span className="text-[10px] text-slate-500">{"Columna de referencia: "}<strong className="text-teal-700">{isAthleteFemale ? "Mujeres" : "Varones"}</strong></span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className={`py-2 px-3 ${!isAthleteFemale ? "bg-teal-100/70 text-teal-950 font-bold" : ""}`}>Varones</th><th className={`py-2 px-3 ${isAthleteFemale ? "bg-teal-100/70 text-teal-950 font-bold" : ""}`}>Mujeres</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{CORMIC_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.cormicCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-emerald-50/90 font-medium text-emerald-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className={`py-2.5 px-3 font-mono ${!isAthleteFemale ? "font-bold text-teal-900 bg-teal-50/50" : ""}`}>{row.menRange}</td><td className={`py-2.5 px-3 font-mono ${isAthleteFemale ? "font-bold text-teal-900 bg-teal-50/50" : ""}`}>{row.womenRange}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableCormicSports = currentCategoryInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por Categoría Córmica</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableCormicSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{CORMIC_CATEGORIES.map(cat => {
                        const isSelected = activeCormicTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.cormicCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedCormicTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({cat.reference})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Tu categoría antropométrica" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{currentCategoryInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-emerald-700">{currentCategoryInfo.reference}</strong></span></div></div><div className="flex flex-wrap gap-1.5">{applicableCormicSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.cormicCategory?.id === currentCategoryInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-emerald-50 text-emerald-900 border-emerald-200/90 hover:bg-emerald-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div></div></div>;
                })()}</div>;
            })()}{(() => {
              const activeLresTabId = selectedLresTab || proportionalityIndices.lresCategory?.id || "braquibraquial";
              const currentLresInfo = LRES_CATEGORIES.find(c => c.id === activeLresTabId) || LRES_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasData = proportionalityIndices.lres !== null;
              return <div className="p-4 bg-white border-2 border-indigo-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_lres.png" alt="Longitud Relativa de la Extremidad Superior" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Longitud Relativa de la Extremidad Superior (L.R.E.S)</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: L.R.E.S = (Long. Ext. Sup. (cm) / Estatura (cm)) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasData ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-indigo-700 tracking-tight">{proportionalityIndices.lres}%</span><span className="text-[10px] text-slate-400 font-mono">({proportionalityIndices.upperLimbLen}{" / "}{isakProfile.stature}{" cm)"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">{proportionalityIndices.lresCategory?.name}</span><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{proportionalityIndices.lresCategory?.reference}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Estatura y Segmentos del Brazo</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"La "}<strong className="text-slate-900 font-semibold">Longitud de la Extremidad Superior</strong>{" consta desde el acromion a la punta del dedo medial (dactylion). Determina la ventaja de palanca articular en disciplinas de lanzamiento, agarre, braceo y alcance deportivo."}</p><p className="text-[10.5px] text-slate-600 font-mono border-t border-slate-200/60 pt-1.5">Long. Extre. Sup. = Acromiale-radiale + Radiale-stylion + Midstylion-dactylion</p></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Acromiale-radiale</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.acromialeRadiale ? `${isakProfile.acromialeRadiale} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Radiale-stylion</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.radialeStylion ? `${isakProfile.radialeStylion} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Midstylion-dactylion</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.midstylionDactylion ? `${isakProfile.midstylionDactylion} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-indigo-50/60 border border-indigo-200/70"><span className="text-[10px] text-indigo-700 font-semibold block">Long. Total Extremidad</span><span className="font-mono font-bold text-indigo-950 text-xs">{proportionalityIndices.upperLimbLen ? `${proportionalityIndices.upperLimbLen} cm` : "Incompleta"}</span></div></div><div className="space-y-1.5"><div className="flex flex-wrap items-center justify-between gap-1 text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación L.R.E.S</span><span className="text-[10px] text-slate-500">{"Columna de referencia: "}<strong className="text-indigo-700">{isAthleteFemale ? "Mujeres" : "Varones"}</strong></span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className={`py-2 px-3 ${!isAthleteFemale ? "bg-indigo-100/70 text-indigo-950 font-bold" : ""}`}>Varones</th><th className={`py-2 px-3 ${isAthleteFemale ? "bg-indigo-100/70 text-indigo-950 font-bold" : ""}`}>Mujeres</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{LRES_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.lresCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-indigo-50/90 font-medium text-indigo-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className={`py-2.5 px-3 font-mono ${!isAthleteFemale ? "font-bold text-indigo-900 bg-indigo-50/50" : ""}`}>{row.menRange}</td><td className={`py-2.5 px-3 font-mono ${isAthleteFemale ? "font-bold text-indigo-900 bg-indigo-50/50" : ""}`}>{row.womenRange}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableLresSports = currentLresInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por Longitud de Extremidad Superior</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableLresSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{LRES_CATEGORIES.map(cat => {
                        const isSelected = activeLresTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.lresCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedLresTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({isAthleteFemale ? cat.womenRange : cat.menRange})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" title="Tu proporción actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentLresInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-indigo-700">{currentLresInfo.reference}</strong></span></div></div><div className="flex flex-wrap gap-1.5">{applicableLresSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.lresCategory?.id === currentLresInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-indigo-50 text-indigo-900 border-indigo-200/90 hover:bg-indigo-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div></div></div>;
                })()}</div>;
            })()}{(() => {
              const activeBrachialTabId = selectedBrachialTab || proportionalityIndices.brachialCategory?.id || "braquipico";
              const currentBrachialInfo = BRACHIAL_CATEGORIES.find(c => c.id === activeBrachialTabId) || BRACHIAL_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasData = proportionalityIndices.brachialIndex !== null;
              return <div className="p-4 bg-white border-2 border-amber-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_braquial.png" alt="Índice Braquial" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Índice Braquial (I.B)</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: I.B = (Long. Antebrazo (cm) / Long. Brazo (cm)) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasData ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-amber-700 tracking-tight">{proportionalityIndices.brachialIndex}%</span><span className="text-[10px] text-slate-400 font-mono">({isakProfile.radialeStylion}{" / "}{isakProfile.acromialeRadiale}{" cm)"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">{proportionalityIndices.brachialCategory?.name}</span><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{proportionalityIndices.brachialCategory?.reference}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Radiale-stylion y Acromiale-radiale</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"El "}<strong className="text-slate-900 font-semibold">Índice Braquial</strong>{" es la relación proporcional que hay entre la longitud del antebrazo y la del brazo. Evalúa la longitud de la palanca de acción distal respecto a la fuerza proximal."}</p><p className="text-[10.5px] text-slate-600 font-mono border-t border-slate-200/60 pt-1.5">Long Antebrazo = Radiale-stylion | Long Brazo = Acromiale-radiale</p></div><div className="grid grid-cols-2 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Long. Antebrazo (Radiale-stylion)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.radialeStylion ? `${isakProfile.radialeStylion} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Long. Brazo (Acromiale-radiale)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.acromialeRadiale ? `${isakProfile.acromialeRadiale} cm` : "Sin medir"}</span></div></div><div className="space-y-1.5"><div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación del Índice Braquial</span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className="py-2 px-3">Rango Normativo</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{BRACHIAL_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.brachialCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-amber-50/90 font-medium text-amber-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className="py-2.5 px-3 font-mono font-medium text-slate-800">{row.range}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableBrachialSports = currentBrachialInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por Índice Braquial</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableBrachialSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{BRACHIAL_CATEGORIES.map(cat => {
                        const isSelected = activeBrachialTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.brachialCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedBrachialTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({cat.range})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" title="Tu proporción actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentBrachialInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-amber-700">{currentBrachialInfo.reference}</strong></span></div></div><div className="flex flex-wrap gap-1.5">{applicableBrachialSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.brachialCategory?.id === currentBrachialInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-amber-50 text-amber-900 border-amber-200/90 hover:bg-amber-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div></div></div>;
                })()}</div>;
            })()}{(() => {
              const activeLreiTabId = selectedLreiTab || proportionalityIndices.lreiCategory?.id || "braquiesquelico";
              const currentLreiInfo = LREI_CATEGORIES.find(c => c.id === activeLreiTabId) || LREI_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasData = proportionalityIndices.lrei !== null;
              return <div className="p-4 bg-white border-2 border-purple-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_lrei.png" alt="Longitud Relativa de la Extremidad Inferior" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Longitud Relativa de la Extremidad Inferior (L.R.E.I)</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: L.R.E.I = (Altura Ileoes (cm) / Estatura (cm)) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasData ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-teal-700 tracking-tight">{proportionalityIndices.lrei}%</span><span className="text-[10px] text-slate-400 font-mono">({proportionalityIndices.alturaIleoespinal}{" / "}{isakProfile.stature}{" cm)"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">{proportionalityIndices.lreiCategory?.name}</span><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{proportionalityIndices.lreiCategory?.reference}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Altura Iliospinale y Estatura</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"La "}<strong className="text-slate-900 font-semibold">Longitud de la Extremidad Inferior</strong>{" es la distancia del punto iliospinale al piso en bipedestación con respecto a la estatura total. Determina la longitud efectiva del miembro locomotor."}</p><p className="text-[10.5px] text-slate-600 font-mono border-t border-slate-200/60 pt-1.5">Altura Ileoespinal = Altura Iliospinale (+ altura del banco solo si se midió sobre cajón)</p></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Altura Iliospinale</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.iliospinaleHeight ? `${isakProfile.iliospinaleHeight} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Banco (sobre cajón)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.benchHeight > 0 ? (benchIlioAdded ? `+${isakProfile.benchHeight} cm` : `0 cm (disp. ${isakProfile.benchHeight})`) : "0 cm"}</span></div><div className="p-2 rounded-lg bg-teal-50/60 border border-teal-200/70"><span className="text-[10px] text-teal-700 font-semibold block">Altura Ileoespinal Total</span><span className="font-mono font-bold text-teal-950 text-xs">{proportionalityIndices.alturaIleoespinal ? `${proportionalityIndices.alturaIleoespinal} cm` : "Incompleta"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Estatura de pie (E)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.stature ? `${isakProfile.stature} cm` : "Sin medir"}</span></div></div>{isakProfile.benchHeight > 0 && <button type="button" onClick={() => setBenchIlioAdded(!benchIlioAdded)} className={`w-full py-1.5 px-2.5 rounded-md text-[11px] font-semibold flex items-center justify-between transition-all cursor-pointer shadow-xs ${benchIlioAdded ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-300"}`}><span>{benchIlioAdded ? `✓ Altura de banco sumada (+${isakProfile.benchHeight} cm)` : `Sumar altura de banco (+${isakProfile.benchHeight} cm) si el sujeto estuvo sobre el cajón`}</span><span className="text-[10px] underline ml-2 shrink-0">{benchIlioAdded ? "Quitar" : "Sumar"}</span></button>}<div className="space-y-1.5"><div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación L.R.E.I</span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className="py-2 px-3">Rango Normativo</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{LREI_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.lreiCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-teal-50/90 font-medium text-teal-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className="py-2.5 px-3 font-mono font-medium text-slate-800">{row.range}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-teal-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableLreiSports = currentLreiInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por L.R.E.I</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableLreiSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{LREI_CATEGORIES.map(cat => {
                        const isSelected = activeLreiTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.lreiCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedLreiTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({cat.range})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0" title="Tu proporción actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentLreiInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-teal-700">{currentLreiInfo.reference}</strong></span></div></div><div className="flex flex-wrap gap-1.5">{applicableLreiSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.lreiCategory?.id === currentLreiInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-teal-50 text-teal-900 border-teal-200/90 hover:bg-teal-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div></div></div>;
                })()}</div>;
            })()}{(() => {
              const activeIrmiTabId = selectedIrmiTab || proportionalityIndices.irmiCategory?.id || "braquisquelico";
              const currentIrmiInfo = IRMI_CATEGORIES.find(c => c.id === activeIrmiTabId) || IRMI_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasData = proportionalityIndices.irmi !== null;
              return <div className="p-4 bg-white border-2 border-emerald-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_irmi.png" alt="Índice Relativo de los Miembros Inferiores" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Índice Relativo de los Miembros Inferiores (IRMI - Manouvrier)</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: IRMI = ((Estatura de pie - Estatura sentado) / Estatura sentado) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasData ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-emerald-700 tracking-tight">{proportionalityIndices.irmi}%</span><span className="text-[10px] text-slate-400 font-mono">({proportionalityIndices.lowerLimbManouvrier}{" / "}{isakProfile.sittingHeight}{" cm)"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">{proportionalityIndices.irmiCategory?.name}</span><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{proportionalityIndices.irmiCategory?.reference}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Estatura de pie y Talla sentado</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"El "}<strong className="text-slate-900 font-semibold">Índice Relativo de los Miembros Inferiores (IRMI)</strong>{" o Índice Esquelético de Manouvrier es la relación proporcional entre la estatura de pie y la talla sentado en cm. Relaciona la longitud del tronco con la longitud de la extremidad inferior."}</p><p className="text-[10.5px] text-slate-600 font-mono border-t border-slate-200/60 pt-1.5">ET = Estatura Total | ES = Estatura Sentado | Longitud Miembro Inferior (LMI) = ET - ES</p></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Estatura Total (ET)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.stature ? `${isakProfile.stature} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Estatura Sentado (ES)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.sittingHeight ? `${isakProfile.sittingHeight} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-emerald-50/60 border border-emerald-200/70 col-span-2 sm:col-span-1"><span className="text-[10px] text-emerald-700 font-semibold block">Longitud Miembro Inf. (LMI)</span><span className="font-mono font-bold text-emerald-950 text-xs">{proportionalityIndices.lowerLimbManouvrier ? `${proportionalityIndices.lowerLimbManouvrier} cm` : "Incompleta"}</span></div></div><div className="space-y-1.5"><div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación IRMI (Manouvrier)</span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className="py-2 px-3">Rango Normativo</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{IRMI_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.irmiCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-emerald-50/90 font-medium text-emerald-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className="py-2.5 px-3 font-mono font-medium text-slate-800">{row.range}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableIrmiSports = currentIrmiInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por IRMI (Manouvrier)</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableIrmiSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{IRMI_CATEGORIES.map(cat => {
                        const isSelected = activeIrmiTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.irmiCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedIrmiTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({cat.range})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Tu proporción actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentIrmiInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-emerald-700">{currentIrmiInfo.reference}</strong></span></div></div><div className="flex flex-wrap gap-1.5">{applicableIrmiSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.irmiCategory?.id === currentIrmiInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-emerald-50 text-emerald-900 border-emerald-200/90 hover:bg-emerald-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div></div></div>;
                })()}</div>;
            })()}{(() => {
              const activeCruralTabId = selectedCruralTab || proportionalityIndices.cruralCategory?.id || "bajo";
              const currentCruralInfo = CRURAL_CATEGORIES.find(c => c.id === activeCruralTabId) || CRURAL_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasData = proportionalityIndices.cruralIndex !== null;
              const musloSourceLabel = proportionalityIndices.longMusloSource === "direct"
                ? "Long. Muslo (Troch–tibiale lat.)"
                : proportionalityIndices.longMusloSource === "troch-diff"
                  ? "Long. Muslo (Alt. Troc − Tibial)"
                  : "Long. Muslo (Est. Ilio − Tibial)";
              return <div className="p-4 bg-white border-2 border-rose-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_crural.png" alt="Índice Crural" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Índice Crural (I.C)</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: I.C = (Long. Pierna (cm) / Long. Muslo (cm)) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasData ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-rose-700 tracking-tight">{proportionalityIndices.cruralIndex}%</span><span className="text-[10px] text-slate-400 font-mono">({proportionalityIndices.longPierna}{" / "}{proportionalityIndices.longMuslo}{" cm)"}</span></div><div className="flex flex-wrap items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">{proportionalityIndices.cruralCategory?.name}</span><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{proportionalityIndices.cruralCategory?.reference}</span>{proportionalityIndices.longMusloSource === "derived" && <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">ESTIMADO</span>}</div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Long. Pierna y Long. Muslo</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"El "}<strong className="text-slate-900 font-semibold">Índice Crural</strong>{" es la relación proporcional entre la pierna y el muslo, determinante para identificar ventajas biomecánicas según la longitud del tren inferior en diferentes deportes."}</p><p className="text-[10.5px] text-slate-600 font-mono border-t border-slate-200/60 pt-1.5">Long. Pierna = Tib med-sphyrion tibiale | Long. Muslo = Troch–tibiale laterale (o Alt. Trocantería − Alt. Tibial)</p>{proportionalityIndices.longMusloSource === "derived" && <p className="text-[10px] text-amber-900 font-semibold">ESTIMADO: Usando Alt. Iliospinale − Alt. Tibial como último recurso por falta de Troch–tibiale laterale (subestima el índice).</p>}</div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Long. Pierna (Tibial-Maleolar)</span><span className="font-mono font-bold text-slate-800 text-xs">{proportionalityIndices.longPierna ? `${proportionalityIndices.longPierna} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">{musloSourceLabel}</span><span className="font-mono font-bold text-slate-800 text-xs">{proportionalityIndices.longMuslo ? `${proportionalityIndices.longMuslo} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-rose-50/60 border border-rose-200/70 col-span-2 sm:col-span-1"><span className="text-[10px] text-rose-700 font-semibold block">Baremos aplicados</span><span className="font-semibold text-rose-950 text-xs">{isAthleteFemale ? "Mujeres" : "Hombres"}</span></div></div><div className="space-y-1.5"><div className="flex flex-wrap items-center justify-between gap-1 text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación del Índice Crural</span><span className="text-[10px] text-slate-500">{"Columna de referencia: "}<strong className="text-rose-700">{isAthleteFemale ? "Mujeres" : "Hombres"}</strong></span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className={`py-2 px-3 ${!isAthleteFemale ? "bg-rose-100/70 text-rose-950 font-bold" : ""}`}>Hombres</th><th className={`py-2 px-3 ${isAthleteFemale ? "bg-rose-100/70 text-rose-950 font-bold" : ""}`}>Mujeres</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{CRURAL_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.cruralCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-rose-50/90 font-medium text-rose-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-rose-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className={`py-2.5 px-3 font-mono ${!isAthleteFemale ? "font-bold text-rose-900 bg-rose-50/50" : ""}`}>{row.menRange}</td><td className={`py-2.5 px-3 font-mono ${isAthleteFemale ? "font-bold text-rose-900 bg-rose-50/50" : ""}`}>{row.womenRange}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableCruralSports = currentCruralInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por Índice Crural</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableCruralSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{CRURAL_CATEGORIES.map(cat => {
                        const isSelected = activeCruralTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.cruralCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedCruralTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({isAthleteFemale ? cat.womenRange : cat.menRange})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" title="Tu proporción actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentCruralInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-rose-700">{currentCruralInfo.reference}</strong></span></div></div>{applicableCruralSports.length > 0 ? <div className="flex flex-wrap gap-1.5">{applicableCruralSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.cruralCategory?.id === currentCruralInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-rose-50 text-rose-900 border-rose-200/90 hover:bg-rose-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div> : <p className="text-[11px] text-slate-500 italic">No hay deportes registrados específicamente para mujer en esta categoría.</p>}</div></div>;
                })()}</div>;
            })()}{(() => {
              const activeAcromioTabId = selectedAcromioTab || proportionalityIndices.acromioCategory?.id || "trapezoidal";
              const currentAcromioInfo = ACROMIO_ILIAC_CATEGORIES.find(c => c.id === activeAcromioTabId) || ACROMIO_ILIAC_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasData = proportionalityIndices.acromioIliac !== null;
              return <div className="p-4 bg-white border-2 border-cyan-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_acromio.png" alt="Índice Acromio-Ilíaco" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Índice Acromio-Ilíaco (I.A.I)</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: I.A.I = (Diámetro Bicrestal (cm) / Diámetro Biacromial (cm)) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasData ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-cyan-700 tracking-tight">{proportionalityIndices.acromioIliac}%</span><span className="text-[10px] text-slate-400 font-mono">({isakProfile.biiliocristal}{" / "}{isakProfile.biacromial}{" cm)"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-200">{proportionalityIndices.acromioCategory?.name}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Diámetro Biiliocristal y Biacromial</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"El "}<strong className="text-slate-900 font-semibold">Índice Acromio-Ilíaco</strong>{" expresa la relación entre el diámetro bicrestal (pelvis) y el diámetro biacromial (hombros) para determinar la morfología y silueta del tronco (trapezoidal, intermedio/cuadrado o rectangular)."}</p><p className="text-[10.5px] text-slate-600 font-mono border-t border-slate-200/60 pt-1.5">Diámetro Bicrestal = Cresta ilíaca a cresta ilíaca | Diámetro Biacromial = Acromion a acromion</p></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Diámetro Bicrestal</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.biiliocristal ? `${isakProfile.biiliocristal} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Diámetro Biacromial</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.biacromial ? `${isakProfile.biacromial} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-cyan-50/60 border border-cyan-200/70 col-span-2 sm:col-span-1"><span className="text-[10px] text-cyan-700 font-semibold block">Baremos aplicados</span><span className="font-semibold text-cyan-950 text-xs">{isAthleteFemale ? "Mujeres" : "Hombres"}</span></div></div><div className="space-y-1.5"><div className="flex flex-wrap items-center justify-between gap-1 text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación Acromio-Ilíaco</span><span className="text-[10px] text-slate-500">{"Columna de referencia: "}<strong className="text-cyan-700">{isAthleteFemale ? "Mujeres" : "Hombres"}</strong></span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className={`py-2 px-3 ${!isAthleteFemale ? "bg-cyan-100/70 text-cyan-950 font-bold" : ""}`}>Hombres</th><th className={`py-2 px-3 ${isAthleteFemale ? "bg-cyan-100/70 text-cyan-950 font-bold" : ""}`}>Mujeres</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{ACROMIO_ILIAC_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.acromioCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-cyan-50/90 font-medium text-cyan-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-cyan-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className={`py-2.5 px-3 font-mono ${!isAthleteFemale ? "font-bold text-cyan-900 bg-cyan-50/50" : ""}`}>{row.menRange}</td><td className={`py-2.5 px-3 font-mono ${isAthleteFemale ? "font-bold text-cyan-900 bg-cyan-50/50" : ""}`}>{row.womenRange}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-cyan-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableAcromioSports = currentAcromioInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por Índice Acromio-Ilíaco</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableAcromioSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{ACROMIO_ILIAC_CATEGORIES.map(cat => {
                        const isSelected = activeAcromioTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.acromioCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedAcromioTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({isAthleteFemale ? cat.womenRange : cat.menRange})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" title="Tu proporción actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentAcromioInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-cyan-700">{currentAcromioInfo.reference}</strong></span></div></div>{applicableAcromioSports.length > 0 ? <div className="flex flex-wrap gap-1.5">{applicableAcromioSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.acromioCategory?.id === currentAcromioInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-cyan-50 text-cyan-900 border-cyan-200/90 hover:bg-cyan-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div> : <p className="text-[11px] text-slate-500 italic">No hay deportes registrados específicamente para mujer en esta categoría.</p>}</div></div>;
                })()}</div>;
            })()}{(() => {
              const activeSpanTabId = selectedSpanTab || proportionalityIndices.spanCategory?.id || "igual";
              const currentSpanInfo = RELATIVE_SPAN_CATEGORIES.find(c => c.id === activeSpanTabId) || RELATIVE_SPAN_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasData = proportionalityIndices.relativeSpan !== null;
              return <div className="p-4 bg-white border-2 border-violet-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_envergadura.png" alt="Envergadura Relativa" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Envergadura Relativa</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: Envergadura Relativa = (Envergadura (cm) / Estatura (cm)) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasData ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-violet-700 tracking-tight">{proportionalityIndices.relativeSpan}%</span><span className="text-[10px] text-slate-400 font-mono">({isakProfile.armSpan}{" / "}{isakProfile.stature}{" cm)"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-800 border border-violet-200">{proportionalityIndices.spanCategory?.name}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Envergadura y Estatura</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"La "}<strong className="text-slate-900 font-semibold">Envergadura</strong>{" mide la distancia horizontal máxima entre los puntos dactylion izquierdo y derecho con ambos brazos extendidos en paralelo al suelo. La envergadura relativa expresa su proporción frente a la estatura."}</p><p className="text-[10.5px] text-slate-600 font-mono border-t border-slate-200/60 pt-1.5">Envergadura = Distancia máxima entre extremos de los dedos medios (derecho e izquierdo)</p></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Envergadura ingresada</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.armSpan ? `${isakProfile.armSpan} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Estatura de pie (E)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.stature ? `${isakProfile.stature} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-violet-50/60 border border-violet-200/70 col-span-2 sm:col-span-1"><span className="text-[10px] text-violet-700 font-semibold block">Diferencia (Env. - Est.)</span><span className="font-mono font-bold text-violet-950 text-xs">{isakProfile.armSpan && isakProfile.stature ? `${isakProfile.armSpan - isakProfile.stature >= 0 ? "+" : ""}${(isakProfile.armSpan - isakProfile.stature).toFixed(1)} cm` : "Incompleta"}</span></div></div><div className="space-y-1.5"><div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación de Envergadura Relativa</span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className="py-2 px-3">Rango Normativo</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{RELATIVE_SPAN_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.spanCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-violet-50/90 font-medium text-violet-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-violet-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className="py-2.5 px-3 font-mono font-medium text-slate-800">{row.range}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-violet-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableSpanSports = currentSpanInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por Envergadura Relativa</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableSpanSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{RELATIVE_SPAN_CATEGORIES.map(cat => {
                        const isSelected = activeSpanTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.spanCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedSpanTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.range}</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" title="Tu proporción actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentSpanInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-violet-700">{currentSpanInfo.range}</strong></span></div></div>{applicableSpanSports.length > 0 ? <div className="flex flex-wrap gap-1.5">{applicableSpanSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.spanCategory?.id === currentSpanInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-violet-50 text-violet-900 border-violet-200/90 hover:bg-violet-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div> : <p className="text-[11px] text-slate-500 italic">No hay deportes registrados específicamente para mujer en esta categoría.</p>}</div></div>;
                })()}</div>;
            })()}{(() => {
              const activeFootTabId = selectedFootTab || proportionalityIndices.footCategory?.id || "macropodio";
              const currentFootInfo = FOOT_LENGTH_CATEGORIES.find(c => c.id === activeFootTabId) || FOOT_LENGTH_CATEGORIES[0];
              const isAthleteFemale = isakProfile.sex === "F";
              const hasData = proportionalityIndices.footRelative !== null;
              return <div className="p-4 bg-white border-2 border-orange-400 rounded-xl shadow-xs space-y-4 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100"><div><div className="flex items-center gap-2.5"><img src="/assets/aistudio/prop_pie.png" alt="Longitud Relativa de Pie" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" /><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Longitud Relativa de Pie</h4><span className="text-[10.5px] text-slate-500 font-mono">Fórmula: Longitud Relativa de Pie = (Longitud del pie (cm) / Estatura (cm)) × 100</span></div></div></div><div className="flex items-center gap-2 sm:justify-end">{hasData ? <div className="text-left sm:text-right"><div className="flex items-baseline gap-1.5 sm:justify-end"><span className="text-2xl font-mono font-black text-orange-700 tracking-tight">{proportionalityIndices.footRelative}%</span><span className="text-[10px] text-slate-400 font-mono">({isakProfile.footLength}{" / "}{isakProfile.stature}{" cm)"}</span></div><div className="flex items-center gap-1.5 mt-0.5 sm:justify-end"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200">{proportionalityIndices.footCategory?.name}</span><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{proportionalityIndices.footCategory?.reference}</span></div></div> : <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium flex items-center gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 text-amber-600" /><span>Requiere Longitud de pie y Estatura</span></div>}</div></div><div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 text-[11px] text-slate-700 space-y-1.5 leading-relaxed"><p>{"La "}<strong className="text-slate-900 font-semibold">Longitud Relativa de Pie</strong>{" evalúa el tamaño proporcional del pie respecto a la estatura total, determinante para la base de sustentación, palanca propulsiva en carrera, salto e impulso hidrodinámico."}</p></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]"><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Longitud de Pie</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.footLength ? `${isakProfile.footLength} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70"><span className="text-[10px] text-slate-500 block">Estatura de pie (E)</span><span className="font-mono font-bold text-slate-800 text-xs">{isakProfile.stature ? `${isakProfile.stature} cm` : "Sin medir"}</span></div><div className="p-2 rounded-lg bg-orange-50/60 border border-orange-200/70 col-span-2 sm:col-span-1"><span className="text-[10px] text-orange-700 font-semibold block">Baremos aplicados</span><span className="font-semibold text-orange-950 text-xs">{isAthleteFemale ? "Mujeres" : "Hombres"}</span></div></div><div className="space-y-1.5"><div className="flex flex-wrap items-center justify-between gap-1 text-xs"><span className="font-bold text-slate-800">Baremos de Clasificación por Longitud de Pie</span><span className="text-[10px] text-slate-500">{"Columna de referencia: "}<strong className="text-orange-700">{isAthleteFemale ? "Mujeres" : "Hombres"}</strong></span></div><div className="overflow-x-auto border border-slate-200 rounded-lg"><table className="w-full text-left text-[11px]"><thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200"><tr><th className="py-2 px-3">Categoría</th><th className="py-2 px-3">Referencia</th><th className={`py-2 px-3 ${!isAthleteFemale ? "bg-orange-100/70 text-orange-950 font-bold" : ""}`}>Hombres</th><th className={`py-2 px-3 ${isAthleteFemale ? "bg-orange-100/70 text-orange-950 font-bold" : ""}`}>Mujeres</th><th className="py-2 px-3 text-center">Diagnóstico</th></tr></thead><tbody className="divide-y divide-slate-200">{FOOT_LENGTH_CATEGORIES.map(row => {
                          const isCurrent = proportionalityIndices.footCategory?.id === row.id;
                          return <tr className={`transition-colors ${isCurrent ? "bg-orange-50/90 font-medium text-orange-950" : "hover:bg-slate-50 text-slate-700"}`} key={row.id}><td className="py-2.5 px-3 font-semibold"><div className="flex items-center gap-1.5">{isCurrent && <CircleCheck className="w-3.5 h-3.5 text-orange-600 shrink-0" />}<span>{row.name}</span></div></td><td className="py-2.5 px-3 text-slate-600">{row.reference}</td><td className={`py-2.5 px-3 font-mono ${!isAthleteFemale ? "font-bold text-orange-900 bg-orange-50/50" : ""}`}>{row.menRange}</td><td className={`py-2.5 px-3 font-mono ${isAthleteFemale ? "font-bold text-orange-900 bg-orange-50/50" : ""}`}>{row.womenRange}</td><td className="py-2.5 px-3 text-center">{isCurrent ? <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-orange-600 text-white text-[9.5px] font-bold tracking-wide shadow-2xs">ACTUAL</span> : <span className="text-slate-400 text-[10px]">—</span>}</td></tr>;
                        })}</tbody></table></div></div>{(() => {
                  const applicableFootSports = currentFootInfo.sports.filter(s => isStatureSportApplicableForSex(s, isAthleteFemale));
                  return <div className="space-y-2.5 pt-2 border-t border-slate-100"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Deportes Recomendados" className="w-8 h-8 object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><h5 className="text-xs font-bold text-slate-800">Deportes Recomendados por Longitud Relativa de Pie</h5></div><span className="text-[10px] font-mono text-slate-500">{applicableFootSports.length}{" deportes listados ("}{isAthleteFemale ? "Mujer / Ambos" : "Hombre / Ambos"})</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">{FOOT_LENGTH_CATEGORIES.map(cat => {
                        const isSelected = activeFootTabId === cat.id;
                        const isAthletesCat = proportionalityIndices.footCategory?.id === cat.id;
                        return <button type="button" onClick={() => setSelectedFootTab(cat.id)} className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all text-center flex flex-wrap items-center justify-center gap-1 leading-tight cursor-pointer ${isSelected ? "bg-white text-slate-900 font-bold shadow-xs border border-slate-200" : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"}`} key={cat.id}><span>{cat.name}</span><span className="text-[10px] text-slate-400 font-normal">({isAthleteFemale ? cat.womenRange : cat.menRange})</span>{isAthletesCat && <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" title="Tu proporción actual" />}</button>;
                      })}</div><div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span className="text-xs font-bold text-slate-800">{"Categoría: "}{currentFootInfo.name}</span><span className="text-[11px] text-slate-500">{"— Referencia: "}<strong className="text-orange-700">{currentFootInfo.reference}</strong></span></div></div>{applicableFootSports.length > 0 ? <div className="flex flex-wrap gap-1.5">{applicableFootSports.map((sport, idx) => {
                          const isCurrentBiotipo = proportionalityIndices.footCategory?.id === currentFootInfo.id;
                          const sexTarget = getStatureSportSex(sport);
                          const sexLabel = sexTarget === "both" ? "Ambos" : sexTarget === "F" ? "Mujer" : "Hombre";
                          const sexTagClass = sexTarget === "both" ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : sexTarget === "F" ? "bg-rose-100/80 text-rose-800 border-rose-200" : "bg-sky-100/80 text-sky-800 border-sky-200";
                          return <span className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] border font-medium max-w-full break-words transition-colors ${isCurrentBiotipo ? "bg-orange-50 text-orange-900 border-orange-200/90 hover:bg-orange-100" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"}`} key={idx}><span className="break-words">{sport.name}</span><span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border leading-none shrink-0 ${sexTagClass}`}>{sexLabel}</span></span>;
                        })}</div> : <p className="text-[11px] text-slate-500 italic">No hay deportes registrados específicamente para mujer en esta categoría.</p>}</div></div>;
                })()}</div>;
            })()}{(() => {
              const sourceItems = sportRanking.items;
              const visibleItems = showAllRankedSports ? sourceItems : sourceItems.slice(0, 10);
              const sexLabelText = isakProfile.sex === "F" ? "Mujeres / Ambos" : "Hombres / Ambos";
              return <div className="p-4 bg-white border-2 border-indigo-400 rounded-xl shadow-xs space-y-3.5 transition-all hover:shadow-md"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100"><div className="flex items-center gap-2.5"><div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0"><Trophy className="w-5 h-5 text-indigo-600" /></div><div><h4 className="text-sm font-bold text-slate-900 leading-tight">Ranking de Deportes Compatibles</h4><span className="text-[10.5px] text-slate-500">100% Índices de Proporcionalidad · Cercanía por Somatotipo · Comp. Corporal aparte ({sexLabelText})</span></div></div><div className="flex flex-wrap items-center gap-1.5 sm:justify-end"><span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-200 text-[10.5px] font-mono font-bold">{sportRanking.principalActiveCount}/6 principales · {sportRanking.activeIndicesCount}/{sportRanking.totalIndicesCount} índices</span>{sourceItems.length > 0 && <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10.5px] font-mono font-semibold">{sourceItems.length}{" deportes"}</span>}</div></div><div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-[11px] font-semibold"><button type="button" className="flex-1 py-1.5 px-2.5 rounded-md bg-white text-indigo-950 shadow-2xs border border-indigo-200 font-bold text-center">Ranking 100% Proporcionalidad (Cercanía Somatotípica)</button></div><div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80 text-[10.5px] text-slate-600 space-y-2"><div className="p-2 bg-indigo-50/70 rounded border border-indigo-200/80 text-slate-700 leading-snug"><strong className="text-indigo-950">¿Cómo se evaluó? </strong>El porcentaje y el puesto se calculan al <strong>100% con los índices de proporcionalidad</strong> (estructura ósea). Cuando varios deportes empatan, sube primero el que tiene el <strong>somatotipo más cercano</strong> al atleta medido (menor distancia <span className="font-mono">d</span>). La <strong>composición corporal</strong> (% grasa e IMO) se evalúa aparte para conocer el estado físico actual.</div><div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5"><div className="bg-white p-2 rounded border border-purple-200/80"><div className="flex items-center justify-between gap-1 mb-0.5"><span className="font-bold text-purple-900">1. Proporcionalidad (100%)</span></div><p className="leading-snug"><strong className="text-slate-800">6 Principales (×2 pts):</strong> Estatura, Córmico, Envergadura, Crural, Braquial y Acromio-Ilíaco. Complementarios (×1 pt).</p></div><div className="bg-white p-2 rounded border border-indigo-200/80"><div className="flex items-center justify-between gap-1 mb-0.5"><span className="font-bold text-indigo-900">2. Somatotipo (Cercanía)</span></div><p className="leading-snug">Cercanía en la somatocarta (<span className="font-mono">SDD d</span>) respecto al atleta para desempatar deportes compatibles.</p></div><div className="bg-white p-2 rounded border border-emerald-200/80"><div className="flex items-center justify-between gap-1 mb-0.5"><span className="font-bold text-emerald-900">3. Comp. Corporal (Aparte)</span></div><p className="leading-snug">Referencia aparte del rango objetivo de <strong className="text-slate-800">% Grasa</strong> y <strong className="text-slate-800">Músculo/Hueso (IMO)</strong>.</p></div></div>{sportRanking.missingPrincipalLabels.length > 0 && <p className="text-amber-800 font-medium pt-0.5">{"Índices principales pendientes ("}{sportRanking.missingPrincipalLabels.length}{"): "}{sportRanking.missingPrincipalLabels.join(", ")}.</p>}</div>{sportRanking.activeIndicesCount === 0 ? <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2"><Info className="w-4 h-4 shrink-0 text-amber-600" /><span>Ingresa las medidas en la pestaña <strong>Medidas</strong> para calcular los índices de proporcionalidad y generar el ranking deportivo.</span></div> : visibleItems.length === 0 ? <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 text-xs">No se encontraron deportes coincidentes para los índices actuales.</div> : <div className="space-y-2">{visibleItems.map(item => {
                const isExpanded = expandedRankedSport === item.canonicalName;
                const displayRank = item.rank;
                const isTied = item.isTiedRank;
                const mainScore = item.proportionalityScore;
                const isTopRank = displayRank <= 3;
                const cardBorderClass = displayRank === 1 ? "border-amber-300 bg-amber-50/40" : displayRank <= 3 ? "border-indigo-200 bg-indigo-50/25" : "border-slate-200 bg-white";
                const barClass = displayRank === 1 ? "bg-amber-500" : isTopRank ? "bg-indigo-500" : "bg-teal-500";
                const principalMatches = item.matchedIndices.filter(m => m.isPrincipal);
                const complementMatches = item.matchedIndices.filter(m => !m.isPrincipal);
                const principalMissing = item.missingIndices.filter(m => m.isPrincipal);
                const complementMissing = item.missingIndices.filter(m => !m.isPrincipal);
                return <div className={`p-3 rounded-lg border transition-colors ${cardBorderClass}`} key={item.canonicalName}><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1 space-y-1.5"><div className="flex flex-wrap items-center gap-1.5"><span className="text-xs font-mono font-black text-slate-900">#{displayRank}{isTied ? " (Empate)" : ""}</span><span className="text-xs sm:text-[13px] font-bold text-slate-900 break-words">{item.canonicalName}</span>{item.hasMexicanTag && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9.5px] font-semibold leading-none">Mexicano</span>}{item.readinessStatus === "ideal" && <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-900 border border-teal-300 text-[9.5px] font-bold leading-none">Ideal (Estructura + Físico)</span>}{item.readinessStatus === "potential" && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[9.5px] font-semibold leading-none">Potencial Óseo (Ajustar Físico)</span>}</div><div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono"><span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-900 border border-purple-200 font-semibold">Prop: {item.proportionalityScore}% ({item.principalMatchedCount}/{item.principalActiveCount} princ. · {item.matchCount}/{item.activeIndicesCount})</span><span className={`px-1.5 py-0.5 rounded border font-semibold ${item.somatotypeScore !== null ? "bg-indigo-50 text-indigo-900 border-indigo-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>{item.somatotypeScore !== null ? `Somato: ${item.somatotypeScore}% (d=${item.somatotypeRef?.sdd?.toFixed(2)})` : "Somato: Sin ref."}</span><span className={`px-1.5 py-0.5 rounded border font-semibold ${item.compositionScore !== null ? "bg-emerald-50 text-emerald-900 border-emerald-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>{item.compositionScore !== null ? `Comp. Corporal (aparte): ${item.compositionScore}% (${[item.somatotypeRef?.fatInRange === null ? null : item.somatotypeRef?.fatInRange ? "Grasa ✓" : "Grasa fuera", item.somatotypeRef?.imoInRange === null ? null : item.somatotypeRef?.imoInRange ? "IMO ✓" : "IMO fuera"].filter(Boolean).join(" · ")})` : "Comp. Corporal (aparte): Sin ref."}</span></div></div><div className="flex flex-col items-end shrink-0 gap-1"><div className="text-sm font-mono font-black text-indigo-950">{mainScore}%</div><button type="button" onClick={() => setExpandedRankedSport(isExpanded ? null : item.canonicalName)} className="text-[10px] font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-0.5 cursor-pointer"><span>{isExpanded ? "Ocultar detalle" : "Ver detalle"}</span>{isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}</button></div></div><div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden"><div style={{ width: `${mainScore}%` }} className={`h-full rounded-full transition-all ${barClass}`} /></div>{isExpanded && <div className="mt-2.5 pt-2 border-t border-slate-200/80 space-y-1.5 text-[10.5px]"><div><span className="font-semibold text-purple-900">Principales coincidentes ({principalMatches.length}/{item.principalActiveCount}): </span><span className="text-slate-700">{principalMatches.length > 0 ? principalMatches.map(m => m.shortLabel).join(", ") : "Ninguno"}</span></div>{principalMissing.length > 0 && <div><span className="font-semibold text-slate-500">Principales no coincidentes ({principalMissing.length}): </span><span className="text-slate-500">{principalMissing.map(m => m.shortLabel).join(", ")}</span></div>}{complementMatches.length > 0 && <div><span className="font-semibold text-emerald-800">Complementarios coincidentes ({complementMatches.length}/{item.complementActiveCount}): </span><span className="text-slate-700">{complementMatches.map(m => m.shortLabel).join(", ")}</span></div>}{complementMissing.length > 0 && <div><span className="font-semibold text-slate-500">Complementarios no coincidentes: </span><span className="text-slate-500">{complementMissing.map(m => m.shortLabel).join(", ")}</span></div>}{item.variants.length > 0 && <div><span className="font-semibold text-slate-700">Modalidades en tablas: </span><span className="text-slate-600">{item.variants.join(" · ")}</span></div>}{item.somatotypeRef && <div className="text-slate-600"><span className="font-semibold text-indigo-800">Ref. Deporte ({item.somatotypeRef.profileName}): </span><span>Grasa {item.somatotypeRef.targetFatRange} · IMO {item.somatotypeRef.targetImoRange}</span></div>}</div>}</div>;
              })}</div>}{sourceItems.length > 10 && <div className="pt-1 flex justify-center"><button type="button" onClick={() => setShowAllRankedSports(!showAllRankedSports)} className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-semibold transition-colors cursor-pointer">{showAllRankedSports ? "Mostrar solo Top 10" : `Ver todos los deportes (${sourceItems.length})`}</button></div>}</div>;
            })()}</div></div>}{proportionsSubTab === "phantom" && <div className="space-y-3"><div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2"><div className="min-w-0"><span className="text-xs font-bold text-slate-800 block">Modelo Phantom (Ross & Marfell-Jones, 1991)</span><span className="text-[10.5px] text-slate-600">Referencia universal unisex: 170.18 cm y 64.58 kg</span></div>{isakProfile.stature > 0 ? <span className="px-2 py-1 rounded bg-sky-100 text-sky-800 text-[10.5px] font-mono font-bold shrink-0">{"HT: "}{isakProfile.stature}{" cm"}</span> : <span className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">Falta Estatura</span>}</div><div className="space-y-2"><div className="relative"><Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" /><input type="text" value={phantomSearch} onChange={e => setPhantomSearch(e.target.value)} placeholder="Buscar variable (ej. Biacromial, Bíceps, Tórax...)" className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:border-sky-500" /></div><div className="flex flex-wrap gap-1 text-[10px]">{[{
                id: "all",
                label: "Todas"
              }, {
                id: "Básicos",
                label: "Básicos"
              }, {
                id: "Longitudes",
                label: "Longitudes"
              }, {
                id: "Diámetros",
                label: "Diámetros"
              }, {
                id: "Perímetros",
                label: "Perímetros / Circunf."
              }, {
                id: "Pliegues",
                label: "Pliegues"
              }, {
                id: "Perímetros corregidos",
                label: "Perím. Corregidos"
              }, {
                id: "Masas 4C",
                label: "Masas 4C"
              }, {
                id: "Masas 5C",
                label: "Masas 5C"
              }].map(cat => <button onClick={() => setPhantomCategoryFilter(cat.id)} className={`px-2 py-1 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${phantomCategoryFilter === cat.id ? "bg-sky-600 text-white font-bold" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`} key={cat.id}>{cat.label}</button>)}</div><div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] px-1 text-slate-600"><label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={phantomOnlyMeasured} onChange={e => setPhantomOnlyMeasured(e.target.checked)} className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 shrink-0" /><span>Mostrar sólo variables con medidas cargadas</span></label><span className="font-mono text-[10px] text-slate-500">{phantomCalculatedList.filter(item => item.zScore !== null).length}{" de "}{phantomCalculatedList.length}{" calculadas"}</span></div></div><div className="space-y-2 max-h-[440px] xl:max-h-[560px] overflow-y-auto pr-1">{phantomCalculatedList.filter(item => {
              if (phantomCategoryFilter !== "all" && item.category !== phantomCategoryFilter) return false;
              if (phantomSearch.trim()) {
                const q = phantomSearch.toLowerCase();
                if (!item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) return false;
              }
              if (phantomOnlyMeasured && item.zScore === null) return false;
              return true;
            }).map((item, idx) => {
              const hasData = item.zScore !== null;
              const z = item.zScore ?? 0;
              const clampedZ = Math.max(-4, Math.min(4, z));
              const barPercent = (clampedZ + 4) / 8 * 100;
              let zColorClass = "text-slate-500 bg-slate-100 border-slate-200";
              if (hasData) {
                if (z < -2) zColorClass = "text-rose-700 bg-rose-50 border-rose-200";else if (z < -.5) zColorClass = "text-amber-700 bg-amber-50 border-amber-200";else if (z <= .5) zColorClass = "text-emerald-700 bg-emerald-50 border-emerald-200";else if (z <= 2) zColorClass = "text-sky-700 bg-sky-50 border-sky-200";else zColorClass = "text-purple-700 bg-purple-50 border-purple-200";
              }
              return <div className={`p-2.5 rounded-lg border transition-all ${hasData ? "bg-white border-slate-200 shadow-2xs" : "bg-slate-50/70 border-slate-200/80 opacity-70"}`} key={`${item.category}-${item.name}-${idx}`}><div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="flex items-center gap-1.5 flex-wrap"><span className="font-bold text-xs text-slate-900">{item.name}</span><span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">{item.category}</span></div><div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-500 mt-1 font-mono"><span>{"P: "}<strong>{item.p}</strong>{" "}{item.unit}</span><span>•</span><span>{"s: "}<strong>{item.s}</strong></span>{item.measuredVal !== null && <><span>•</span><span className="text-slate-700 font-semibold">{"Medido: "}{item.measuredVal}{" "}{item.unit}</span></>}</div></div><div className="text-right shrink-0 flex flex-col items-end gap-1">{hasData ? <span className={`inline-block font-mono text-xs font-bold px-2 py-0.5 rounded border ${zColorClass}`}>{"Z: "}{z > 0 ? `+${z.toFixed(2)}` : z.toFixed(2)}</span> : <span className="text-[10px] text-slate-400 italic font-mono">Sin datos</span>}</div></div>{hasData && <div className="mt-2.5 pt-1.5 border-t border-slate-100 space-y-1"><div className="relative h-2 bg-slate-100 rounded-full border border-slate-200 overflow-hidden"><div className="absolute top-0 bottom-0 left-1/2 w-[1.5px] bg-slate-400 z-10" /><div className={`absolute top-0 bottom-0 transition-all duration-300 ${clampedZ >= 0 ? "bg-sky-500" : "bg-amber-500"}`} style={{
                      left: clampedZ >= 0 ? "50%" : `${barPercent}%`,
                      width: `${Math.abs(barPercent - 50)}%`
                    }} /></div><div className="flex justify-between text-[8.5px] font-mono text-slate-400 px-0.5"><span>-4s</span><span>-2s</span><span className="font-bold text-slate-600">0 (Phantom)</span><span>+2s</span><span>+4s</span></div></div>}</div>;
            })}</div></div>}</div>}{activeTab === "somatochart" && <div className="space-y-4"><Somatochart somatotype={somatotype} selectedSport={selectedSport} /><div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center text-xs"><div className="p-1.5 sm:p-2 bg-amber-50 border border-amber-200 rounded-lg min-w-0"><span className="text-[9.5px] sm:text-[10px] font-bold text-amber-800 uppercase block leading-tight">Endomorfia</span><span className="font-mono text-base font-bold text-amber-950">{Number(somatotype.endomorphy || 0).toFixed(1)}</span><span className="text-[9px] text-amber-700 block">Adiposidad</span></div><div className="p-1.5 sm:p-2 bg-sky-50 border border-sky-200 rounded-lg min-w-0"><span className="text-[9.5px] sm:text-[10px] font-bold text-sky-800 uppercase block leading-tight">Mesomorfia</span><span className="font-mono text-base font-bold text-sky-950">{Number(somatotype.mesomorphy || 0).toFixed(1)}</span><span className="text-[9px] text-sky-700 block">Muscularidad</span></div><div className="p-1.5 sm:p-2 bg-emerald-50 border border-emerald-200 rounded-lg min-w-0"><span className="text-[9.5px] sm:text-[10px] font-bold text-emerald-800 uppercase block leading-tight">Ectomorfia</span><span className="font-mono text-base font-bold text-emerald-950">{Number(somatotype.ectomorphy || 0).toFixed(1)}</span><span className="text-[9px] text-emerald-700 block">Linealidad</span></div></div><div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"><span className="font-semibold text-slate-700">Coordenadas Somatotípicas:</span><div className="flex items-center gap-2 font-mono font-bold text-slate-900"><span className="bg-white px-2 py-0.5 rounded border border-slate-200">{"X = "}{Number(somatotype.x) > 0 ? `+${Number(somatotype.x).toFixed(1)}` : Number(somatotype.x || 0).toFixed(1)}</span><span className="bg-white px-2 py-0.5 rounded border border-slate-200">{"Y = "}{Number(somatotype.y) > 0 ? `+${Number(somatotype.y).toFixed(1)}` : Number(somatotype.y || 0).toFixed(1)}</span></div></div><div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-center"><span className="text-xs font-bold text-slate-900">{somatotype.classification}</span></div>{somatotype.classification === "Esperando datos" && somatotype.missingFields && somatotype.missingFields.length > 0 && <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-[11px] leading-snug"><strong className="font-semibold">{"Faltan medidas para Somatotipo Heath-Carter: "}</strong><span>{somatotype.missingFields.join(", ")}</span></div>}{somatotype.classification !== "Esperando datos" && (() => {
          const tableClass = classifySomatotypeComponents(somatotype.endomorphy, somatotype.mesomorphy, somatotype.ectomorphy);
          const athleteNarrative = buildAthleteSomatotypeDescription({
            sex: isakProfile.sex,
            ageYears: effectiveAge,
            bodyMass: isakProfile.bodyMass,
            statureCm: isakProfile.stature,
            endomorphy: somatotype.endomorphy,
            mesomorphy: somatotype.mesomorphy,
            ectomorphy: somatotype.ectomorphy,
          });
          return <><div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2"><div className="text-[11px] font-bold text-slate-800 border-b border-slate-100 pb-1.5">Clasificación somatotipo</div><div className="p-2 bg-amber-50/70 border border-amber-200 rounded-md"><div className="flex flex-wrap items-center justify-between gap-1.5 mb-0.5"><span className="text-[11px] font-bold text-amber-900">Endomorfia ({Number(somatotype.endomorphy || 0).toFixed(1)})</span><span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-amber-200 text-amber-800">{tableClass.endomorphy.level}{" ("}{tableClass.endomorphy.range})</span></div><p className="text-[11px] text-amber-950/90 leading-snug">{tableClass.endomorphy.description}</p></div><div className="p-2 bg-sky-50/70 border border-sky-200 rounded-md"><div className="flex flex-wrap items-center justify-between gap-1.5 mb-0.5"><span className="text-[11px] font-bold text-sky-900">Mesomorfia ({Number(somatotype.mesomorphy || 0).toFixed(1)})</span><span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-sky-200 text-sky-800">{tableClass.mesomorphy.level}{" ("}{tableClass.mesomorphy.range})</span></div><p className="text-[11px] text-sky-950/90 leading-snug">{tableClass.mesomorphy.description}</p></div><div className="p-2 bg-emerald-50/70 border border-emerald-200 rounded-md"><div className="flex flex-wrap items-center justify-between gap-1.5 mb-0.5"><span className="text-[11px] font-bold text-emerald-900">Ectomorfia ({Number(somatotype.ectomorphy || 0).toFixed(1)})</span><span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-emerald-200 text-emerald-800">{tableClass.ectomorphy.level}{" ("}{tableClass.ectomorphy.range})</span></div><p className="text-[11px] text-emerald-950/90 leading-snug">{tableClass.ectomorphy.description}</p></div></div><div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1"><div className="text-[11px] font-bold text-slate-800">Descripción del individuo/atleta:</div><p className="text-[11.5px] text-slate-700 leading-relaxed">{athleteNarrative}</p></div></>;
        })()}<div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3 shadow-2xs"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2"><span className="text-xs font-bold text-slate-900 flex items-center gap-2"><img src="/assets/aistudio/448e039a-4346-448e-bac4-7c402d93c479_38f8702f.webp" alt="Comparativa con Deporte Objetivo" className="h-12 w-auto object-contain rounded-[4px] shrink-0 mix-blend-multiply" /><span>Comparativa con Deporte Objetivo</span></span><div className="flex flex-wrap items-center gap-1.5"><button type="button" onClick={() => {
              const next = !isCustomSport;
              setIsCustomSport(next);
              if (next) {
                if (selectedSportId !== "none" && selectedSportId !== "custom") setLastActiveSportId(selectedSportId);
                setSelectedSportId("custom");
              } else {
                setSelectedSportId(lastActiveSportId || (isakProfile.sex === "F" ? "mx_f_futbol" : "soccer"));
              }
            }} className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-all flex items-center gap-1.5 cursor-pointer border shadow-2xs whitespace-nowrap ${isCustomSport ? "bg-amber-600 hover:bg-amber-700 text-white border-amber-600" : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"}`} title={isCustomSport ? "Volver a la lista de deportes predefinidos" : "Ingresar valores propios de Endomorfia, Mesomorfia y Ectomorfia"}><SlidersVertical className="w-3 h-3 shrink-0" /><span>{isCustomSport ? "Deportes" : "+ Personalizar Deporte"}</span></button><button type="button" onClick={() => {
              if (isNoSportCompare) {
                setIsCustomSport(false);
                setSelectedSportId(lastActiveSportId || (isakProfile.sex === "F" ? "mx_f_futbol" : "soccer"));
              } else {
                if (selectedSportId !== "none" && selectedSportId !== "custom") setLastActiveSportId(selectedSportId);
                setIsCustomSport(false);
                setSelectedSportId("none");
              }
            }} className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-all flex items-center gap-1.5 cursor-pointer border shadow-2xs whitespace-nowrap ${isNoSportCompare ? "bg-slate-800 hover:bg-slate-900 text-white border-slate-800" : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"}`} title={isNoSportCompare ? "Volver a comparar con un deporte" : "No comparar con ningún deporte en la somatocarta ni en los reportes"}><Ban className="w-3 h-3 shrink-0" /><span>No comparar</span></button></div></div><p className="text-[10.5px] text-slate-500 leading-snug">(Selecciona el somatotipo del deporte como referencia predeterminado, ingresa valores propios o desactiva la comparación deportiva).</p>{!isNoSportCompare && (!isCustomSport ? selectedSport ? <div className="space-y-2.5"><div><div className="flex flex-wrap items-center justify-between gap-1.5 mb-1"><label className="text-[11px] text-slate-600 font-medium">Deporte a evaluar:</label><div className="flex flex-wrap items-center gap-1">{selectedSport.origin === "mexico" && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">Deporte/México</span>}{selectedSport.sex && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">{selectedSport.sex === "F" ? "Sexo Femenino" : "Sexo Masculino"}</span>}</div></div><select value={selectedSportId} onChange={e => {
                if (e.target.value === "custom") {
                  setIsCustomSport(true);
                } else if (e.target.value !== "none") {
                  setLastActiveSportId(e.target.value);
                }
                setSelectedSportId(e.target.value);
              }} className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800 font-semibold outline-none focus:border-sky-500 shadow-2xs cursor-pointer">{(() => {
                  const formatSportOptionName = (sport: ExtendedSportProfile) => formatTargetSportDisplayName(sport, {
                    sentenceCase: true
                  });
                  const sortAlphabetically = (list: ExtendedSportProfile[]) => [...list].sort((a, b) => formatSportOptionName(a).localeCompare(formatSportOptionName(b), "es", {
                    sensitivity: "base"
                  }));
                  const femaleProfiles = sortAlphabetically(SPORT_PROFILES.filter(s => s.sex === "F" && s.origin !== "mexico"));
                  const maleProfiles = sortAlphabetically(SPORT_PROFILES.filter(s => s.sex === "M" && s.origin !== "mexico"));
                  const mexicoFemaleProfiles = sortAlphabetically(SPORT_PROFILES.filter(s => s.sex === "F" && s.origin === "mexico"));
                  const mexicoMaleProfiles = sortAlphabetically(SPORT_PROFILES.filter(s => s.sex === "M" && s.origin === "mexico"));
                  const generalProfiles = sortAlphabetically(SPORT_PROFILES.filter(s => !s.sex));
                  return <>{isakProfile.sex === "F" ? <><optgroup label="Tabla referencia — sexo femenino">{femaleProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup><optgroup label="Tabla referencia — sexo masculino">{maleProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup><optgroup label="Deporte/México — Femenino">{mexicoFemaleProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup><optgroup label="Deporte/México — Masculino">{mexicoMaleProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup></> : <><optgroup label="Tabla referencia — sexo masculino">{maleProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup><optgroup label="Tabla referencia — sexo femenino">{femaleProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup><optgroup label="Deporte/México — Masculino">{mexicoMaleProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup><optgroup label="Deporte/México — Femenino">{mexicoFemaleProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup></>}{generalProfiles.length > 0 && <optgroup label="Perfiles generales">{generalProfiles.map(s => <option value={s.id} key={s.id}>{formatSportOptionName(s)}</option>)}</optgroup>}<option value="custom">Ingresar valores personalizados...</option></>;
                })()}</select></div><div className="grid grid-cols-3 gap-2 text-center"><div className="p-1.5 bg-amber-50/70 border border-amber-200 rounded-md"><span className="text-[9.5px] font-bold text-amber-800 uppercase block">Endo Ref.</span><span className="font-mono text-sm font-bold text-amber-950">{Number(selectedSport.targetEndo).toFixed(1)}</span></div><div className="p-1.5 bg-sky-50/70 border border-sky-200 rounded-md"><span className="text-[9.5px] font-bold text-sky-800 uppercase block">Meso Ref.</span><span className="font-mono text-sm font-bold text-sky-950">{Number(selectedSport.targetMeso).toFixed(1)}</span></div><div className="p-1.5 bg-emerald-50/70 border border-emerald-200 rounded-md"><span className="text-[9.5px] font-bold text-emerald-800 uppercase block">Ecto Ref.</span><span className="font-mono text-sm font-bold text-emerald-950">{Number(selectedSport.targetEcto).toFixed(1)}</span></div></div></div> : null : <div className="p-3 bg-gradient-to-br from-amber-50/60 via-sky-50/40 to-emerald-50/50 border border-amber-200/90 rounded-lg space-y-2.5"><div className="flex flex-wrap items-center justify-between gap-1.5"><span className="text-[11px] font-bold text-amber-950 uppercase tracking-wide">Somatotipo Objetivo del Deporte</span><span className="text-[9.5px] text-amber-900 bg-amber-100/90 px-2 py-0.5 rounded font-mono font-semibold border border-amber-200">Entrada Manual</span></div><div><label className="text-[10px] font-semibold text-slate-700 block mb-1">Nombre de la disciplina o deporte:</label><input type="text" value={customSportData.name} onChange={e => setCustomSportData({
                ...customSportData,
                name: e.target.value
              })} placeholder="Ej: Gimnasia Artística, Rugby, Escalada..." className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-900 font-semibold outline-none focus:border-amber-500 shadow-2xs" /></div><div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2"><div className="p-2 bg-white rounded-lg border border-amber-200 shadow-2xs space-y-1"><span className="text-[10px] font-bold text-amber-900 uppercase block text-center">Endomorfia</span><input type="number" step="0.1" min="0.1" max="15" value={customSportData.targetEndo} onChange={e => setCustomSportData({
                  ...customSportData,
                  targetEndo: parseFloat(e.target.value) || 0
                })} className="w-full bg-amber-50/60 border border-amber-300 rounded px-1.5 py-1 text-xs font-mono font-bold text-amber-950 outline-none focus:border-amber-500 text-center" placeholder="2.5" /><span className="text-[8.5px] text-amber-700 block text-center font-medium">Adiposidad</span></div><div className="p-2 bg-white rounded-lg border border-sky-200 shadow-2xs space-y-1"><span className="text-[10px] font-bold text-sky-900 uppercase block text-center">Mesomorfia</span><input type="number" step="0.1" min="0.1" max="15" value={customSportData.targetMeso} onChange={e => setCustomSportData({
                  ...customSportData,
                  targetMeso: parseFloat(e.target.value) || 0
                })} className="w-full bg-sky-50/60 border border-sky-300 rounded px-1.5 py-1 text-xs font-mono font-bold text-sky-950 outline-none focus:border-sky-500 text-center" placeholder="5.0" /><span className="text-[8.5px] text-sky-700 block text-center font-medium">Muscularidad</span></div><div className="p-2 bg-white rounded-lg border border-emerald-200 shadow-2xs space-y-1"><span className="text-[10px] font-bold text-emerald-900 uppercase block text-center">Ectomorfia</span><input type="number" step="0.1" min="0.1" max="15" value={customSportData.targetEcto} onChange={e => setCustomSportData({
                  ...customSportData,
                  targetEcto: parseFloat(e.target.value) || 0
                })} className="w-full bg-emerald-50/60 border border-emerald-300 rounded px-1.5 py-1 text-xs font-mono font-bold text-emerald-950 outline-none focus:border-emerald-500 text-center" placeholder="2.5" /><span className="text-[8.5px] text-emerald-700 block text-center font-medium">Linealidad</span></div></div></div>)}</div></div>}{activeTab === "export" && <div className="space-y-4"><div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-1.5"><img src="/assets/aistudio/user_silhouette_white.png" alt="Usuario Activo" className="w-4 h-4 object-contain shrink-0" /><h4 className="text-xs font-bold text-slate-900">Usuario Activo y Seguimiento (.JSON)</h4></div></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-2"><div className="sm:col-span-2"><label className="block text-[11px] font-semibold text-slate-700 mb-1">Nombre del usuario / carpeta individual</label><input type="text" value={isakProfile.athleteName || ""} onChange={e => onIsakProfileChange({
                ...isakProfile,
                athleteName: e.target.value
              })} placeholder="Ej. Carlos Mendoza" className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500" /></div><div><label className="block text-[11px] font-semibold text-slate-700 mb-1">Fecha de toma</label><input type="date" value={isakProfile.measurementDate || ""} onChange={e => onIsakProfileChange({
                ...isakProfile,
                measurementDate: e.target.value
              })} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500" /></div></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><button onClick={onOpenNewFileModal} className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"><FilePlus className="w-3.5 h-3.5 shrink-0" /><span>Nuevo archivo</span></button><button onClick={onTriggerLoadFile} className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"><FolderOpen className="w-3.5 h-3.5 shrink-0" /><span>Cargar usuario (.JSON)</span></button></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><button onClick={() => onSaveToFolder()} className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"><Save className="w-3.5 h-3.5 shrink-0" /><span>Guardar en su carpeta</span></button><button onClick={handleExportJson} className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer"><FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-slate-600" /><span>Descargar usuario (.JSON)</span></button></div></div><div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3 shadow-2xs"><div className="flex items-center justify-between gap-2 flex-wrap"><div className="flex items-center gap-1.5"><Folder className="w-4 h-4 text-amber-600" /><h4 className="text-xs font-bold text-slate-900">Carpeta General</h4></div><span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">{folderStore.folders.length}{" "}{folderStore.folders.length === 1 ? "usuario" : "usuarios"}</span></div><p className="text-[11px] text-slate-500 leading-relaxed">{"Cada usuario tiene su propia subcarpeta con sus evaluaciones históricas. Descarga la "}<strong>Carpeta General (.ZIP)</strong>{" para llevar todos los usuarios de tu PC al celular o viceversa."}</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><button onClick={async () => {
              setIsExportingZip(true);
              try {
                await onExportGeneralZip();
              } finally {
                setIsExportingZip(false);
              }
            }} disabled={isExportingZip || folderStore.folders.length === 0} className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"><FolderArchive className="w-3.5 h-3.5 shrink-0" /><span>{isExportingZip ? "Empaquetando .ZIP..." : "Descargar Carpeta General (.ZIP)"}</span></button><button onClick={onTriggerLoadFile} className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer"><Upload className="w-3.5 h-3.5 shrink-0 text-slate-600" /><span>Importar .ZIP o .JSON</span></button></div>{folderStore.folders.length > 0 && <div className="relative"><Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" /><input type="text" value={folderSearch} onChange={e => setFolderSearch(e.target.value)} placeholder="Buscar carpeta de usuario..." className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30" /></div>}{folderStore.folders.length === 0 ? <div className="text-center py-5 px-3 bg-slate-50 rounded-lg border border-dashed border-slate-300 text-[11px] text-slate-500">{"Aún no hay carpetas de usuarios guardadas. Escribe el nombre arriba y pulsa "}<strong>Guardar en su carpeta</strong>{" o carga un archivo "}<strong>.JSON / .ZIP</strong>.</div> : <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">{folderStore.folders.filter(f => f.folderName.toLowerCase().includes(folderSearch.trim().toLowerCase())).map(folder => {
              const isExpanded = expandedFolderId === folder.folderId;
              const latestRec = folder.records[folder.records.length - 1];
              return <div className="rounded-lg border border-slate-200 bg-slate-50/60 overflow-hidden" key={folder.folderId}><div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2"><button onClick={() => setExpandedFolderId(isExpanded ? null : folder.folderId)} className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"><Folder className="w-4 h-4 text-amber-500 shrink-0" /><div className="min-w-0"><div className="text-xs font-bold text-slate-900 leading-snug break-words">{folder.folderName}</div><div className="text-[10px] text-slate-500">{folder.records.length}{" "}{folder.records.length === 1 ? "toma" : "tomas"}{" · Última:"}{" "}{latestRec?.evaluationDate || folder.updatedAt.slice(0, 10)}</div></div>{isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-auto" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-auto" />}</button><div className="flex items-center gap-1 shrink-0 ml-auto">{latestRec && <button onClick={() => onLoadFolderRecord(latestRec, "followup")} className="flex items-center gap-1 px-2 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[10px] font-semibold cursor-pointer whitespace-nowrap" title="Iniciar nueva toma mensual de seguimiento para este usuario"><Plus className="w-3 h-3 shrink-0" /><span>Seguimiento</span></button>}<button onClick={() => onDeleteUserFolder(folder.folderId)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer" title="Eliminar carpeta completa del usuario"><Trash2 className="w-3.5 h-3.5" /></button></div></div>{isExpanded && <div className="border-t border-slate-200 bg-white divide-y divide-slate-100">{folder.records.map((rec, idx) => <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]" key={rec.id}><div className="min-w-0"><div className="font-semibold text-slate-800 flex items-center gap-1.5"><History className="w-3 h-3 text-sky-600 shrink-0" /><span>Toma #{idx + 1}{" · "}{rec.evaluationDate}</span></div><div className="text-[10px] text-slate-500">{"Peso: "}{rec.isakProfile.bodyMass || 0}{" kg · Estatura:"}{" "}{rec.isakProfile.stature || 0}{" cm"}</div></div><div className="flex items-center gap-1 shrink-0 ml-auto"><button onClick={() => onLoadFolderRecord(rec, "load")} className="px-2 py-1 rounded bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-semibold cursor-pointer" title="Cargar esta evaluación para ver o editar">Abrir</button><button onClick={() => {
                        downloadUserJsonFile(buildUserJsonObject({
                          athleteName: folder.folderName,
                          isakProfile: rec.isakProfile,
                          landmarks: rec.landmarks,
                          trialInputs: rec.trialInputs,
                          trialProfileMode: rec.trialProfileMode,
                          selectedSportId: rec.selectedSportId,
                          isCustomSport: rec.isCustomSport,
                          customSportData: rec.customSportData,
                          selectedFatFormulaId: rec.selectedFatFormulaId,
                          enabledOutOfScopeFormulas: rec.enabledOutOfScopeFormulas,
                          slaughterEthnicity: rec.slaughterEthnicity,
                          slaughterMaturation: rec.slaughterMaturation,
                          useLeeFormula: rec.useLeeFormula,
                          ethnicityLee: rec.ethnicityLee,
                          benchSittingDeducted: rec.benchSittingDeducted,
                          benchShoulderDeducted: rec.benchShoulderDeducted,
                          benchIlioAdded: rec.benchIlioAdded,
                          followUpHistory: folder.records
                        }));
                      }} className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-[10px] font-semibold cursor-pointer" title="Descargar archivo .JSON individual de esta toma">.JSON</button><button onClick={() => onDeleteFolderRecord(folder.folderId, rec.id)} className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer" title="Eliminar esta evaluación"><Trash2 className="w-3 h-3" /></button></div></div>)}</div>}</div>;
            })}</div>}</div><div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"><div><h4 className="text-xs font-bold text-slate-900 mb-1">Imprimir y Guardar Reporte (PDF y Word)</h4><p className="text-[11px] text-slate-500 leading-normal">{trialProfileMode === "restricted" ? "Incluye todas las medidas llenadas en Perfil Restringido (Nivel 1), 4 Componentes y Somatotipo." : "Incluye Silueta 2D, VPC/PHV, Perfil Completo (Nivel 1 y Nivel 2), 4C, 5C, Proporcionalidades y Somatotipo."}{" "}Archivo: <strong className="text-slate-700">{buildReportFilename(isakProfile.athleteName, isakProfile.measurementDate, "pdf").documentTitle}</strong></p></div><button onClick={handleExportPdf} disabled={isExportingReport !== null} className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-teal-700 hover:bg-teal-600 disabled:opacity-60 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"><Download className="w-4 h-4" /><span>{isExportingReport === "pdf" ? "Generando Reporte PDF..." : "Guardar Reporte (.PDF)"}</span></button><button onClick={handleExportDocx} disabled={isExportingReport !== null} className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-sky-700 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"><FileText className="w-4 h-4" /><span>{isExportingReport === "docx" ? "Generando Documento Word..." : "Guardar Documento Word (.DOCX)"}</span></button></div></div>}</div></div>;
};
export function findMatchingUserFolder(store: GeneralFolderStore, athleteName: string) {
  const clean = (athleteName || "").trim();
  if (!clean) return void 0;
  const slug = sanitizePathSegment(clean, "Usuario").toLowerCase();
  return store.folders.find(f => f.folderId === slug || sanitizePathSegment(f.folderName, "Usuario").toLowerCase() === slug);
}

export interface NumberRowProps {
  label: string;
  value: number;
  unit: string;
  min?: number;
  max?: number;
  step?: number;
  badge?: string;
  subtitle?: string;
  warning?: string;
  onChange: (val: number) => void;
}

export const NumberRow: React.FC<NumberRowProps> = ({
  label,
  value,
  unit,
  badge,
  subtitle,
  warning,
  onChange
}) => {
  const [localVal, setLocalVal] = useState(!value || value === 0 ? "" : value.toString());
  const isFocusedRef = React.useRef(false);
  useEffect(() => {
    if (!isFocusedRef.current) {
      setLocalVal(!value || value === 0 ? "" : value.toString());
    }
  }, [value]);
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setLocalVal(raw);
    if (raw.trim() === "") {
      onChange(0);
      return;
    }
    const normalized = raw.replace(",", ".");
    const parsed = parseFloat(normalized);
    if (!isNaN(parsed)) onChange(parsed);
  };
  const handleBlur = () => {
    isFocusedRef.current = false;
    if (localVal.trim() === "") {
      setLocalVal("");
      onChange(0);
      return;
    }
    const normalized = localVal.replace(",", ".");
    const parsed = parseFloat(normalized);
    if (isNaN(parsed)) {
      setLocalVal(!value || value === 0 ? "" : value.toString());
    } else {
      setLocalVal(parsed === 0 ? "" : parsed.toString());
      onChange(parsed);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleBlur();
      e.currentTarget.blur();
    }
  };
  return <div className="py-2 sm:py-1.5 px-2 hover:bg-slate-50/80 rounded transition-colors border-b border-slate-100 last:border-b-0 text-xs"><div className="flex items-center justify-between gap-2"><div className="min-w-0 flex-1 flex items-center gap-x-1.5 gap-y-0.5 flex-wrap"><span className="text-slate-700 font-medium leading-snug break-words" title={label}>{label}</span>{badge && <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200/80 shrink-0" title={`Punto en modelo 2D: ${badge}`}>{badge}</span>}{subtitle && <span className="text-[10px] text-slate-400 font-normal leading-snug break-words" title={subtitle}>{subtitle}</span>}</div><div className="flex items-center gap-1.5 shrink-0"><input type="text" inputMode="decimal" value={localVal} onChange={handleInputChange} onBlur={handleBlur} onKeyDown={handleKeyDown} onFocus={e => { isFocusedRef.current = true; e.target.select(); }} className={`w-20 sm:w-18 h-9 sm:h-7 bg-white border ${warning ? "border-amber-400 bg-amber-50/40 focus:border-amber-500 focus:ring-amber-400/40" : "border-slate-300 focus:border-sky-500 focus:ring-sky-500/40"} focus:ring-1 rounded px-2 text-right text-sm sm:text-xs font-mono font-bold text-slate-900 outline-none transition-all shadow-2xs`} placeholder="" title={`Ingrese manualmente el valor en ${unit}`} /><span className="w-8 text-[11px] text-slate-500 font-medium pl-0.5 text-left shrink-0">{unit}</span></div></div>{warning && <p className="text-[10px] text-amber-800 font-semibold leading-tight mt-0.5">{warning}</p>}</div>;
};

export interface ComponentRow5CProps {
  label: string;
  kg: number;
  percent: number;
  colorClass: string;
  formulaDetail?: string;
  isComplete?: boolean;
  isOutOfRange?: boolean;
}

export const ComponentRow5C: React.FC<ComponentRow5CProps> = ({
  label,
  kg,
  percent,
  colorClass,
  formulaDetail,
  isComplete = true,
  isOutOfRange = false,
}) => {
  return <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1"><div className="flex flex-wrap items-center justify-between gap-1.5"><div className="flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${colorClass} shrink-0`} /><span className="text-slate-700 font-medium text-xs">{label}</span>{isComplete && isOutOfRange && <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300">valor fuera de rango</span>}</div><div className="text-right font-mono text-xs ml-auto">{isComplete ? <><span className="font-bold text-slate-900">{kg}{" kg"}</span>{" "}<span className="text-sky-700 font-semibold">({percent}%)</span><span className="text-[10px] text-slate-400 block font-normal">sin ajustar (Kerr 1988)</span></> : <span className="font-bold text-slate-400">—</span>}</div></div>{formulaDetail && <div className="text-[9.5px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200/60 leading-snug break-words">{formulaDetail}</div>}</div>;
};
