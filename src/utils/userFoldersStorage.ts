import JSZip from 'jszip';
import {
  BodyDimensions,
  EthnicityType,
  IsakProfile,
  LandmarkId,
  Point2D,
  SlaughterEthnicity,
  SlaughterMaturationStage,
} from '../types/anthropometry';
import {
  DEFAULT_ISAK_PROFILE,
  FatFormulaResult,
  FiveComponentCalcResult,
  FourComponentCalcResult,
  SomatotypeCalcResult,
} from './isakCalculations';
import { DEFAULT_LANDMARKS } from './presets';
import { saveOrShareBlob } from './nativeFileExport';

export interface CustomSportSnapshot {
  name: string;
  targetEndo: number;
  targetMeso: number;
  targetEcto: number;
  targetFatMin?: number;
  targetFatMax?: number;
  targetImoMin?: number;
  targetImoMax?: number;
}

export interface UserEvaluationRecord {
  id: string;
  athleteName: string;
  evaluationDate: string;
  savedAt: string;
  isakProfile: IsakProfile;
  landmarks: Record<LandmarkId, Point2D>;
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
  notes?: string;
  summary?: {
    bodyMass: number;
    stature: number;
  };
}

export interface UserFolder {
  folderId: string;
  folderName: string;
  updatedAt: string;
  records: UserEvaluationRecord[];
}

export interface GeneralFolderStore {
  rootFolderName: string;
  folders: UserFolder[];
}

export const STORAGE_KEY = "antropograp2d_general_folder_v1";
export function sanitizePathSegment(raw: string, fallback = "Usuario"): string {
  return raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_\-\s]/g, "").trim().replace(/\s+/g, "_") || fallback;
}
export function loadGeneralFolderStore(): GeneralFolderStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {
      rootFolderName: "Carpeta_General_Antropometria",
      folders: []
    };
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.folders)) return {
      rootFolderName: parsed.rootFolderName === "Carpeta_General_ISAK" ? "Carpeta_General_Antropometria" : (parsed.rootFolderName || "Carpeta_General_Antropometria"),
      folders: parsed.folders
    };
  } catch {}
  return {
    rootFolderName: "Carpeta_General_Antropometria",
    folders: []
  };
}
export function saveGeneralFolderStore(store: GeneralFolderStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {}
}
export function upsertUserEvaluationInStore(store: GeneralFolderStore, record: UserEvaluationRecord): GeneralFolderStore {
  const cleanName = (record.athleteName || record.isakProfile.athleteName || "Usuario sin nombre").trim();
  const folderKey = sanitizePathSegment(cleanName, "Usuario").toLowerCase();
  const existingIdx = store.folders.findIndex(f => f.folderId === folderKey || sanitizePathSegment(f.folderName, "Usuario").toLowerCase() === folderKey);
  const normalizedRecord = {
    ...record,
    athleteName: cleanName,
    isakProfile: {
      ...record.isakProfile,
      athleteName: cleanName
    }
  };
  const nextFolders = [...store.folders];
  if (existingIdx >= 0) {
    const existingFolder = nextFolders[existingIdx];
    const recIdx = existingFolder.records.findIndex(r => r.id === normalizedRecord.id);
    const nextRecords = [...existingFolder.records];
    if (recIdx >= 0) nextRecords[recIdx] = normalizedRecord;else nextRecords.push(normalizedRecord);
    nextRecords.sort((a, b) => (a.evaluationDate || a.savedAt).localeCompare(b.evaluationDate || b.savedAt));
    nextFolders[existingIdx] = {
      ...existingFolder,
      folderName: cleanName,
      updatedAt: new Date().toISOString(),
      records: nextRecords
    };
  } else nextFolders.push({
    folderId: folderKey,
    folderName: cleanName,
    updatedAt: new Date().toISOString(),
    records: [normalizedRecord]
  });
  nextFolders.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const nextStore = {
    rootFolderName: store.rootFolderName === "Carpeta_General_ISAK" ? "Carpeta_General_Antropometria" : (store.rootFolderName || "Carpeta_General_Antropometria"),
    folders: nextFolders
  };
  saveGeneralFolderStore(nextStore);
  return nextStore;
}
export function deleteRecordFromStore(store: GeneralFolderStore, folderId: string, recordId: string): GeneralFolderStore {
  const nextFolders = store.folders.map(f => {
    if (f.folderId !== folderId) return f;
    return {
      ...f,
      records: f.records.filter(r => r.id !== recordId),
      updatedAt: new Date().toISOString()
    };
  }).filter(f => f.records.length > 0);
  const nextStore = {
    ...store,
    folders: nextFolders
  };
  saveGeneralFolderStore(nextStore);
  return nextStore;
}
export function deleteUserFolderFromStore(store: GeneralFolderStore, folderId: string): GeneralFolderStore {
  const nextStore = {
    ...store,
    folders: store.folders.filter(f => f.folderId !== folderId)
  };
  saveGeneralFolderStore(nextStore);
  return nextStore;
}
export interface BuildUserJsonParams {
  athleteName: string;
  isakProfile: IsakProfile;
  landmarks: Record<LandmarkId, Point2D>;
  dimensions?: BodyDimensions;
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
  notes?: string;
  fatFormulas?: FatFormulaResult[];
  fourComponent?: FourComponentCalcResult;
  fiveComponent?: FiveComponentCalcResult;
  somatotype?: SomatotypeCalcResult;
  followUpHistory?: UserEvaluationRecord[];
}
export function buildUserJsonObject(params: BuildUserJsonParams) {
  const cleanName = params.athleteName.trim() || "Usuario";
  const profileWithName = {
    ...params.isakProfile,
    athleteName: cleanName
  };
  return {
    app: "Antropograp2D - Evaluación Antropométrica",
    schemaVersion: "2.1",
    evaluationDate: profileWithName.measurementDate || new Date().toISOString().slice(0, 10),
    athleteProfile: {
      athleteName: cleanName,
      measurementDate: profileWithName.measurementDate || null,
      birthDate: profileWithName.birthDate || null,
      sex: profileWithName.sex === "F" ? "Femenino" : "Masculino",
      age: profileWithName.age,
      bodyMassKg: profileWithName.bodyMass,
      statureCm: profileWithName.stature
    },
    isakProfile: profileWithName,
    landmarks2D: params.landmarks,
    canvasDimensions: params.dimensions,
    trialInputs: params.trialInputs,
    trialProfileMode: params.trialProfileMode,
    selectedSportId: params.selectedSportId,
    isCustomSport: params.isCustomSport,
    customSportData: params.customSportData,
    selectedFatFormulaId: params.selectedFatFormulaId,
    enabledOutOfScopeFormulas: params.enabledOutOfScopeFormulas,
    slaughterEthnicity: params.slaughterEthnicity,
    slaughterMaturation: params.slaughterMaturation,
    useLeeFormula: params.useLeeFormula,
    ethnicityLee: params.ethnicityLee,
    benchSittingDeducted: params.benchSittingDeducted,
    benchShoulderDeducted: params.benchShoulderDeducted,
    benchIlioAdded: params.benchIlioAdded,
    notes: params.notes,
    fatFormulas: params.fatFormulas?.map(f => {
      const isForced = Boolean(params.enabledOutOfScopeFormulas?.includes(f.id) || params.selectedFatFormulaId === f.id);
      const canShow = f.isAvailable && (f.applicable || isForced);
      return {
        id: f.id,
        name: f.name,
        equationType: f.equationType,
        population: f.population,
        caliper: f.caliper,
        notes: f.notes || null,
        applicable: f.applicable,
        reasonNotApplicable: f.reasonNotApplicable || null,
        activatedByUser: !f.applicable && isForced,
        fatPercent: canShow ? f.fatPercent : null,
        fatKg: canShow ? f.fatKg : null,
        bodyDensity: canShow ? (f.bodyDensity || null) : null
      };
    }),
    fourComponentFractionation: params.fourComponent,
    fiveComponentKerrFractionation: params.fiveComponent,
    heathCarterSomatotype: params.somatotype,
    followUpHistory: params.followUpHistory
  };
}
export function triggerBlobDownload(blob: Blob, filename: string): void {
  saveOrShareBlob(blob, filename);
}
export function downloadUserJsonFile(payload: ReturnType<typeof buildUserJsonObject>): void {
  const safeName = sanitizePathSegment(payload.athleteProfile.athleteName, "Usuario");
  const dateTag = payload.athleteProfile.measurementDate || new Date().toISOString().slice(0, 10);
  triggerBlobDownload(new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  }), `${safeName}_${dateTag}.json`);
}
export async function downloadGeneralFolderZip(store: GeneralFolderStore): Promise<void> {
  const zip = new JSZip();
  const exportRootName = !store.rootFolderName || store.rootFolderName === "Carpeta_General_ISAK" ? "Carpeta_General_Antropometria" : store.rootFolderName;
  const root = zip.folder(exportRootName);
  if (!root) return;
  root.file("carpeta_general_indice.json", JSON.stringify({ ...store, rootFolderName: exportRootName }, null, 2));
  root.file("LEEME_CARPETA_GENERAL.txt", ["CARPETA GENERAL DE USUARIOS — ANTROPOGRAP2D", `Exportado: ${new Date().toLocaleString("es-MX")}`, `Total de carpetas de usuarios: ${store.folders.length}`, "", "Cada subcarpeta corresponde a un usuario y contiene sus archivos .json de evaluación", "para continuar su seguimiento en PC o dispositivos móviles.", "", ...store.folders.map((f, i) => `${i + 1}. ${f.folderName} (${f.records.length} evaluación/es)`)].join("\n"));
  store.folders.forEach(folder => {
    const folderSlug = sanitizePathSegment(folder.folderName, "Usuario");
    const userSubfolder = root.folder(folderSlug);
    if (!userSubfolder) return;
    folder.records.forEach((rec, idx) => {
      const dateStr = rec.evaluationDate || rec.savedAt.slice(0, 10);
      const fileObj = buildUserJsonObject({
        athleteName: folder.folderName,
        isakProfile: rec.isakProfile,
        landmarks: rec.landmarks,
        trialInputs: rec.trialInputs,
        trialProfileMode: rec.trialProfileMode,
        selectedSportId: rec.selectedSportId,
        isCustomSport: rec.isCustomSport,
        customSportData: rec.customSportData,
        selectedFatFormulaId: rec.selectedFatFormulaId,
        slaughterEthnicity: rec.slaughterEthnicity,
        slaughterMaturation: rec.slaughterMaturation,
        useLeeFormula: rec.useLeeFormula,
        ethnicityLee: rec.ethnicityLee,
        benchSittingDeducted: rec.benchSittingDeducted,
        benchShoulderDeducted: rec.benchShoulderDeducted,
        benchIlioAdded: rec.benchIlioAdded,
        notes: rec.notes,
        followUpHistory: folder.records
      });
      userSubfolder.file(`${folderSlug}_${dateStr}_eval${idx + 1}.json`, JSON.stringify(fileObj, null, 2));
    });
  });
  await saveOrShareBlob(await zip.generateAsync({
    type: "blob"
  }), `${exportRootName}.zip`);
}
export function parseSingleJsonObjectToRecords(rawObj: unknown, fallbackName: string): UserEvaluationRecord[] {
  if (!rawObj || typeof rawObj !== "object") return [];
  const obj = rawObj as Record<string, any>;
  if (Array.isArray(obj.folders)) {
    const all: UserEvaluationRecord[] = [];
    obj.folders.forEach((f: any) => {
      if (Array.isArray(f.records)) f.records.forEach((r: UserEvaluationRecord) => all.push({
        ...r,
        isakProfile: {
          ...DEFAULT_ISAK_PROFILE,
          ...r.isakProfile,
          sittingHeightEstimated: Boolean(r.isakProfile?.sittingHeightEstimated)
        }
      }));
    });
    return all;
  }
  if (obj.isakProfile && typeof obj.isakProfile === "object") {
    const rawProfile = obj.isakProfile;
    const athleteMeta = obj.athleteProfile || {};
    const inferredName = typeof rawProfile.athleteName === "string" && rawProfile.athleteName.trim() || typeof athleteMeta.athleteName === "string" && athleteMeta.athleteName.trim() || fallbackName;
    const mergedProfile: IsakProfile = {
      ...DEFAULT_ISAK_PROFILE,
      ...rawProfile,
      sittingHeightEstimated: Boolean(rawProfile.sittingHeightEstimated),
      athleteName: inferredName
    };
    const landmarksRaw = obj.landmarks2D && typeof obj.landmarks2D === "object" ? obj.landmarks2D : {
      ...DEFAULT_LANDMARKS
    };
    const evalDate = mergedProfile.measurementDate || (typeof obj.evaluationDate === "string" ? obj.evaluationDate.slice(0, 10) : "") || new Date().toISOString().slice(0, 10);
    const primaryRecord: UserEvaluationRecord = {
      id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      evaluationDate: evalDate,
      athleteName: inferredName,
      isakProfile: mergedProfile,
      landmarks: landmarksRaw,
      trialInputs: obj.trialInputs && typeof obj.trialInputs === "object" ? obj.trialInputs : void 0,
      trialProfileMode: obj.trialProfileMode === "complete" || obj.trialProfileMode === "restricted" ? obj.trialProfileMode : void 0,
      selectedSportId: typeof obj.selectedSportId === "string" ? obj.selectedSportId : void 0,
      isCustomSport: typeof obj.isCustomSport === "boolean" ? obj.isCustomSport : void 0,
      customSportData: obj.customSportData && typeof obj.customSportData === "object" ? obj.customSportData : void 0,
      selectedFatFormulaId: typeof obj.selectedFatFormulaId === "string" ? obj.selectedFatFormulaId : void 0,
      enabledOutOfScopeFormulas: Array.isArray(obj.enabledOutOfScopeFormulas) ? obj.enabledOutOfScopeFormulas.filter((x: unknown): x is string => typeof x === "string") : void 0,
      slaughterEthnicity: obj.slaughterEthnicity === "white" || obj.slaughterEthnicity === "black" ? obj.slaughterEthnicity : void 0,
      slaughterMaturation: obj.slaughterMaturation === "auto" || obj.slaughterMaturation === "prepuber" || obj.slaughterMaturation === "puber" || obj.slaughterMaturation === "pospuber" ? obj.slaughterMaturation : void 0,
      useLeeFormula: typeof obj.useLeeFormula === "boolean" ? obj.useLeeFormula : void 0,
      ethnicityLee: obj.ethnicityLee === "caucasian" || obj.ethnicityLee === "african" || obj.ethnicityLee === "asian" ? obj.ethnicityLee : void 0,
      benchSittingDeducted: typeof obj.benchSittingDeducted === "boolean" ? obj.benchSittingDeducted : void 0,
      benchShoulderDeducted: typeof obj.benchShoulderDeducted === "boolean" ? obj.benchShoulderDeducted : void 0,
      benchIlioAdded: typeof obj.benchIlioAdded === "boolean" ? obj.benchIlioAdded : void 0,
      notes: typeof obj.notes === "string" ? obj.notes : void 0,
      summary: {
        bodyMass: mergedProfile.bodyMass,
        stature: mergedProfile.stature
      }
    };
    const history: UserEvaluationRecord[] = Array.isArray(obj.followUpHistory)
      ? obj.followUpHistory.map((h: UserEvaluationRecord) => ({
          ...h,
          isakProfile: {
            ...DEFAULT_ISAK_PROFILE,
            ...h.isakProfile,
            sittingHeightEstimated: Boolean(h.isakProfile?.sittingHeightEstimated)
          }
        }))
      : [];
    if (history.length > 0) {
      const hasMatchingDate = history.some(h => h.evaluationDate === primaryRecord.evaluationDate);
      if (hasMatchingDate) {
        return history.map(h => h.evaluationDate === primaryRecord.evaluationDate ? { ...h, ...primaryRecord, id: h.id || primaryRecord.id } : h);
      }
      return [...history, primaryRecord];
    }
    return [primaryRecord];
  }
  return [];
}
export async function importFilesIntoStore(files: FileList | File[], currentStore: GeneralFolderStore) {
  let nextStore = currentStore;
  let lastRecord: UserEvaluationRecord | null = null;
  let importedCount = 0;
  const touchedFolders = new Set<string>();
  const fileArr: File[] = Array.from(files);
  for (const file of fileArr) {
    const lowerName = file.name.toLowerCase();
    const baseLabel = file.name.replace(/\.(json|zip)$/i, "").replace(/[_-]+/g, " ").trim();
    if (lowerName.endsWith(".zip")) {
      const zip = await JSZip.loadAsync(file);
      const indexEntry = zip.file(/carpeta_general_indice\.json$/i)[0];
      if (indexEntry) {
        const text = await indexEntry.async("string");
        parseSingleJsonObjectToRecords(JSON.parse(text), baseLabel || "Usuario").forEach(rec => {
          nextStore = upsertUserEvaluationInStore(nextStore, rec);
          touchedFolders.add(sanitizePathSegment(rec.athleteName, "Usuario").toLowerCase());
          lastRecord = rec;
          importedCount++;
        });
      } else {
        const jsonEntries = Object.values(zip.files).filter(entry => !entry.dir && entry.name.toLowerCase().endsWith(".json"));
        for (const entry of jsonEntries) try {
          const text = await entry.async("string");
          const parsed = JSON.parse(text);
          const pathParts = entry.name.split("/").filter(Boolean);
          parseSingleJsonObjectToRecords(parsed, (pathParts.length >= 2 ? pathParts[pathParts.length - 2].replace(/[_-]+/g, " ") : entry.name.replace(/\.json$/i, "")) || "Usuario").forEach(rec => {
            nextStore = upsertUserEvaluationInStore(nextStore, rec);
            touchedFolders.add(sanitizePathSegment(rec.athleteName, "Usuario").toLowerCase());
            lastRecord = rec;
            importedCount++;
          });
        } catch {}
      }
    } else if (lowerName.endsWith(".json") || file.type === "application/json") {
      const text = await file.text();
      parseSingleJsonObjectToRecords(JSON.parse(text), baseLabel || "Usuario").forEach(rec => {
        nextStore = upsertUserEvaluationInStore(nextStore, rec);
        touchedFolders.add(sanitizePathSegment(rec.athleteName, "Usuario").toLowerCase());
        lastRecord = rec;
        importedCount++;
      });
    }
  }
  return {
    nextStore,
    activeRecord: lastRecord,
    importedCount,
    importedUsersCount: touchedFolders.size
  };
}
