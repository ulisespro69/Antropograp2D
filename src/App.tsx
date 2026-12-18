import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { CircleCheck, FilePlus, Info, X } from 'lucide-react';
import { HeaderBar } from './components/HeaderBar';
import { GridCanvas, GridCanvasRef } from './components/GridCanvas';
import { MeasurementsPanel, PanelTabId, SessionExtrasSnapshot } from './components/MeasurementsPanel';
import { SplashCurtain } from './components/SplashCurtain';
import {
  AnthropometricPreset,
  EthnicityType,
  IsakProfile,
  LandmarkId,
  Point2D,
  SlaughterEthnicity,
  SlaughterMaturationStage,
} from './types/anthropometry';
import { ANTHROPOMETRIC_PRESETS, DEFAULT_LANDMARKS } from './utils/presets';
import { DEFAULT_ISAK_PROFILE, syncLandmarksFromIsak } from './utils/isakCalculations';
import { computeBodyDimensions } from './utils/geometry';
import {
  CustomSportSnapshot,
  GeneralFolderStore,
  UserEvaluationRecord,
  deleteRecordFromStore,
  deleteUserFolderFromStore,
  downloadGeneralFolderZip,
  importFilesIntoStore,
  loadGeneralFolderStore,
  upsertUserEvaluationInStore,
} from './utils/userFoldersStorage';

export interface LoadedSessionState {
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
}

export default function App() {
  const gridCanvasRef = useRef<GridCanvasRef | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isakProfile, setIsakProfile] = useState<IsakProfile>({
    ...DEFAULT_ISAK_PROFILE
  });
  const [landmarks, setLandmarks] = useState<Record<LandmarkId, Point2D>>({
    ...DEFAULT_LANDMARKS
  });
  const depths = {
    torsoDepth: 22,
    headDepth: 20,
    limbThickness: 8
  };
  const [selectedPresetId, setSelectedPresetId] = useState("adult-standard");
  const [zoomPercent, setZoomPercent] = useState(100);
  const [showPoints, setShowPoints] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [folderStore, setFolderStore] = useState<GeneralFolderStore>(() => loadGeneralFolderStore());
  const [loadedSession, setLoadedSession] = useState<LoadedSessionState | null>(null);
  const [tabTrigger, setTabTrigger] = useState<{ tab: PanelTabId; nonce: number } | null>(null);
  const [newFileModalOpen, setNewFileModalOpen] = useState(false);
  const [newUserNameInput, setNewUserNameInput] = useState("");
  const [newUserDateInput, setNewUserDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const sessionExtrasRef = useRef<SessionExtrasSnapshot>({
    trialInputs: {},
    trialProfileMode: "restricted",
    selectedSportId: "soccer",
    isCustomSport: false
  });
  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToastMsg({
      type,
      text
    });
  }, []);
  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 4500);
    return () => clearTimeout(t);
  }, [toastMsg]);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    StatusBar.setOverlaysWebView({
      overlay: false
    }).catch(() => {});
    StatusBar.setStyle({
      style: Style.Light
    }).catch(() => {});
    StatusBar.setBackgroundColor({
      color: "#ffffff"
    }).catch(() => {});
  }, []);
  const pixelsPerCm = 37.8;
  const dimensions = useMemo(() => {
    return computeBodyDimensions(landmarks, depths);
  }, [landmarks]);
  const GEOMETRIC_PROFILE_KEYS: (keyof IsakProfile)[] = [
    "stature",
    "sittingHeight",
    "sittingShoulderHeight",
    "biacromial",
    "biiliocristal",
    "acromialeRadiale",
    "radialeStylion",
    "midstylionDactylion",
    "trochantericHeight",
    "trochTibialeLat",
    "tibialeLatHeight",
    "tibMedSphyrionTib",
    "footLength"
  ];
  const handleIsakProfileChange = (newProfile: IsakProfile) => {
    const geometricChanged = GEOMETRIC_PROFILE_KEYS.some(
      k => Number(newProfile[k] || 0) !== Number(isakProfile[k] || 0)
    );
    setIsakProfile(newProfile);
    setSelectedPresetId("custom");
    if (geometricChanged) {
      const synced = syncLandmarksFromIsak(newProfile);
      setLandmarks(synced);
    }
  };
  const handleLandmarksChange = (newLandmarks: Record<LandmarkId, Point2D>) => {
    setLandmarks(newLandmarks);
    setSelectedPresetId("custom");
    if (Math.abs(newLandmarks.N.y - isakProfile.stature) > .5) setIsakProfile(prev => ({
      ...prev,
      stature: Number(newLandmarks.N.y.toFixed(1))
    }));
  };
  const handleSyncWithCanvas = () => {
    const synced = syncLandmarksFromIsak(isakProfile);
    setLandmarks(synced);
    gridCanvasRef.current?.fitToScreen();
  };
  const handleApplyPreset = (preset: AnthropometricPreset) => {
    if (preset.isakProfile) setIsakProfile({
      ...DEFAULT_ISAK_PROFILE,
      ...preset.isakProfile
    });
    setLandmarks({
      ...preset.landmarks
    });
    setSelectedPresetId(preset.id);
    setLoadedSession({
      nonce: Date.now(),
      trialInputs: {},
      trialProfileMode: preset.id === "adult-standard" ? "restricted" : "complete",
      selectedSportId: preset.isakProfile?.sex === "F" ? "mx_f_futbol" : "soccer",
      isCustomSport: false,
      selectedFatFormulaId: "faulkner",
      slaughterEthnicity: "white",
      slaughterMaturation: "auto",
      useLeeFormula: false,
      ethnicityLee: "caucasian",
      benchSittingDeducted: false,
      benchShoulderDeducted: false,
      benchIlioAdded: false
    });
    gridCanvasRef.current?.fitToScreen();
  };
  const handleReset = () => {
    const std = ANTHROPOMETRIC_PRESETS[0];
    setIsakProfile({
      ...DEFAULT_ISAK_PROFILE
    });
    setLandmarks({
      ...std.landmarks
    });
    setSelectedPresetId(std.id);
    setLoadedSession({
      nonce: Date.now(),
      trialInputs: {},
      trialProfileMode: "restricted",
      selectedSportId: "soccer",
      isCustomSport: false,
      selectedFatFormulaId: "faulkner",
      slaughterEthnicity: "white",
      slaughterMaturation: "auto",
      useLeeFormula: false,
      ethnicityLee: "caucasian",
      benchSittingDeducted: false,
      benchShoulderDeducted: false,
      benchIlioAdded: false
    });
    gridCanvasRef.current?.fitToScreen();
  };
  const [mobileView, setMobileView] = useState<'canvas' | 'panel'>("canvas");
  const handleMobileViewChange = (view: 'canvas' | 'panel') => {
    setMobileView(view);
    if (view === "canvas") setTimeout(() => {
      gridCanvasRef.current?.fitToScreen();
    }, 60);
  };
  const handleOpenNewFileModal = () => {
    setNewUserNameInput("");
    setNewUserDateInput(new Date().toISOString().slice(0, 10));
    setNewFileModalOpen(true);
  };
  const handleConfirmNewFile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanName = newUserNameInput.trim() || "Nuevo Usuario";
    const cleanDate = newUserDateInput || new Date().toISOString().slice(0, 10);
    const freshProfile: IsakProfile = {
      ...DEFAULT_ISAK_PROFILE,
      athleteName: cleanName,
      evaluationNumber: "1",
      measurementDate: cleanDate
    };
    setIsakProfile(freshProfile);
    setLandmarks({
      ...DEFAULT_LANDMARKS
    });
    setSelectedPresetId("custom");
    setLoadedSession({
      nonce: Date.now(),
      trialInputs: {},
      trialProfileMode: "restricted",
      selectedSportId: "soccer",
      isCustomSport: false,
      selectedFatFormulaId: "faulkner",
      slaughterEthnicity: "white",
      slaughterMaturation: "auto",
      useLeeFormula: false,
      ethnicityLee: "caucasian",
      benchSittingDeducted: false,
      benchShoulderDeducted: false,
      benchIlioAdded: false
    });
    setNewFileModalOpen(false);
    setTabTrigger({
      tab: "trials",
      nonce: Date.now()
    });
    setMobileView("panel");
    showToast("success", `Nuevo archivo creado para "${cleanName}".`);
  };
  const applyRecordToWorkspace = useCallback((record: UserEvaluationRecord, mode: 'load' | 'followup', overrideFolders?: GeneralFolderStore['folders']) => {
    const today = new Date().toISOString().slice(0, 10);
    const targetName = (record.athleteName || record.isakProfile.athleteName || "").trim();
    const matchingFolder = (overrideFolders ?? folderStore.folders).find(f => f.folderName.toLowerCase() === targetName.toLowerCase());
    if (mode === "followup") {
      const nextEvalNum = String((matchingFolder?.records.length || 1) + 1);
      const followUpProfile = {
        ...DEFAULT_ISAK_PROFILE,
        athleteName: targetName,
        evaluatorName: record.isakProfile.evaluatorName || "",
        sport: record.isakProfile.sport || "",
        evaluationNumber: nextEvalNum,
        sex: record.isakProfile.sex,
        birthDate: record.isakProfile.birthDate,
        age: record.isakProfile.age,
        stature: record.isakProfile.stature,
        bodyMass: record.isakProfile.bodyMass,
        measurementDate: today
      };
      setIsakProfile(followUpProfile);
      setLandmarks(syncLandmarksFromIsak(followUpProfile));
      setSelectedPresetId("custom");
      setLoadedSession({
        nonce: Date.now(),
        trialInputs: {},
        trialProfileMode: record.trialProfileMode || "restricted",
        selectedSportId: record.selectedSportId || (record.isakProfile.sex === "F" ? "mx_f_futbol" : "soccer"),
        isCustomSport: record.isCustomSport || false,
        customSportData: record.customSportData,
        selectedFatFormulaId: record.selectedFatFormulaId || "faulkner",
        enabledOutOfScopeFormulas: record.enabledOutOfScopeFormulas || [],
        slaughterEthnicity: record.slaughterEthnicity || "white",
        slaughterMaturation: record.slaughterMaturation || "auto",
        useLeeFormula: Boolean(record.useLeeFormula),
        ethnicityLee: record.ethnicityLee || "caucasian",
        benchSittingDeducted: false,
        benchShoulderDeducted: false,
        benchIlioAdded: false
      });
      setTabTrigger({
        tab: "trials",
        nonce: Date.now()
      });
      setMobileView("panel");
      showToast("success", `Nueva toma de seguimiento (#${nextEvalNum}) lista para "${followUpProfile.athleteName || "Usuario"}".`);
    } else {
      const recIdx = matchingFolder ? matchingFolder.records.findIndex(r => r.id === record.id) : -1;
      const resolvedEvalNum = recIdx >= 0 ? String(recIdx + 1) : record.isakProfile.evaluationNumber || "1";
      const merged = {
        ...DEFAULT_ISAK_PROFILE,
        ...record.isakProfile,
        sittingHeightEstimated: Boolean(record.isakProfile.sittingHeightEstimated),
        athleteName: targetName,
        evaluationNumber: resolvedEvalNum
      };
      setIsakProfile(merged);
      const restoredLandmarks = record.landmarks ? {
        ...record.landmarks
      } : syncLandmarksFromIsak(merged);
      setLandmarks(restoredLandmarks);
      setSelectedPresetId("custom");
      setLoadedSession({
        nonce: Date.now(),
        trialInputs: record.trialInputs || {},
        trialProfileMode: record.trialProfileMode || "restricted",
        selectedSportId: record.selectedSportId || (record.isakProfile.sex === "F" ? "mx_f_futbol" : "soccer"),
        isCustomSport: record.isCustomSport || false,
        customSportData: record.customSportData,
        selectedFatFormulaId: record.selectedFatFormulaId || "faulkner",
        enabledOutOfScopeFormulas: record.enabledOutOfScopeFormulas || [],
        slaughterEthnicity: record.slaughterEthnicity || "white",
        slaughterMaturation: record.slaughterMaturation || "auto",
        useLeeFormula: Boolean(record.useLeeFormula),
        ethnicityLee: record.ethnicityLee || "caucasian",
        benchSittingDeducted: Boolean(record.benchSittingDeducted),
        benchShoulderDeducted: Boolean(record.benchShoulderDeducted),
        benchIlioAdded: Boolean(record.benchIlioAdded)
      });
      setMobileView("panel");
      setTimeout(() => {
        gridCanvasRef.current?.fitToScreen();
      }, 80);
      showToast("success", `Usuario cargado para seguimiento: "${merged.athleteName || "Usuario"}" (${record.evaluationDate}).`);
    }
  }, [showToast, folderStore.folders]);
  const handleTriggerLoadFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };
  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const result = await importFilesIntoStore(files, folderStore);
      if (result.importedCount === 0 || !result.activeRecord) {
        showToast("error", "No se encontraron datos antropométricos válidos en el archivo seleccionado.");
        return;
      }
      setFolderStore(result.nextStore);
      applyRecordToWorkspace(result.activeRecord, "load", result.nextStore.folders);
      if (result.importedUsersCount > 1 || result.importedCount > 1) {
        setTabTrigger({
          tab: "export",
          nonce: Date.now()
        });
        showToast("success", `Se cargaron ${result.importedCount} evaluación(es) de ${result.importedUsersCount} usuario(s) en la Carpeta General.`);
      }
    } catch {
      showToast("error", "No se pudo leer el archivo. Verifica que sea un archivo .json o .zip válido de Antropograp2D.");
    }
  };
  const handleSaveCurrentToFolder = (overrideName?: string) => {
    const cleanName = (overrideName ?? isakProfile.athleteName ?? "").trim();
    if (!cleanName) {
      showToast("error", "Escribe el nombre del usuario antes de guardarlo en la Carpeta General.");
      setTabTrigger({
        tab: "export",
        nonce: Date.now()
      });
      setMobileView("panel");
      return;
    }
    const extras = sessionExtrasRef.current;
    const evalDate = isakProfile.measurementDate || new Date().toISOString().slice(0, 10);
    const existingFolder = folderStore.folders.find(f => f.folderName.toLowerCase() === cleanName.toLowerCase());
    const sameDateIdx = existingFolder ? existingFolder.records.findIndex(r => r.evaluationDate === evalDate) : -1;
    const sameDateRec = sameDateIdx >= 0 ? existingFolder?.records[sameDateIdx] : void 0;
    const computedEvalNumber = sameDateIdx >= 0 ? String(sameDateIdx + 1) : String((existingFolder?.records.length || 0) + 1);
    const updatedProfile = {
      ...isakProfile,
      athleteName: cleanName,
      measurementDate: evalDate,
      evaluationNumber: computedEvalNumber
    };
    setIsakProfile(updatedProfile);
    const record: UserEvaluationRecord = {
      id: sameDateRec?.id || `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
      evaluationDate: evalDate,
      athleteName: cleanName,
      isakProfile: updatedProfile,
      landmarks,
      trialInputs: extras.trialInputs,
      trialProfileMode: extras.trialProfileMode,
      selectedSportId: extras.selectedSportId,
      isCustomSport: extras.isCustomSport,
      customSportData: extras.customSportData,
      selectedFatFormulaId: extras.selectedFatFormulaId,
      enabledOutOfScopeFormulas: extras.enabledOutOfScopeFormulas,
      slaughterEthnicity: extras.slaughterEthnicity,
      slaughterMaturation: extras.slaughterMaturation,
      useLeeFormula: extras.useLeeFormula,
      ethnicityLee: extras.ethnicityLee,
      benchSittingDeducted: extras.benchSittingDeducted,
      benchShoulderDeducted: extras.benchShoulderDeducted,
      benchIlioAdded: extras.benchIlioAdded,
      summary: {
        bodyMass: updatedProfile.bodyMass,
        stature: updatedProfile.stature
      }
    };
    const nextStore = upsertUserEvaluationInStore(folderStore, record);
    setFolderStore(nextStore);
    showToast("success", `Guardado en Carpeta General → "${cleanName}" (${evalDate}).`);
  };
  const handleDeleteFolderRecord = (folderId: string, recordId: string) => {
    const nextStore = deleteRecordFromStore(folderStore, folderId, recordId);
    setFolderStore(nextStore);
    showToast("success", "Evaluación eliminada de la carpeta del usuario.");
  };
  const handleDeleteUserFolder = (folderId: string) => {
    const nextStore = deleteUserFolderFromStore(folderStore, folderId);
    setFolderStore(nextStore);
    showToast("success", "Carpeta del usuario eliminada de la Carpeta General.");
  };
  const handleExportGeneralZip = async () => {
    if (folderStore.folders.length === 0) {
      showToast("error", "Aún no hay usuarios guardados en la Carpeta General. Guarda al menos un usuario primero.");
      return;
    }
    try {
      await downloadGeneralFolderZip(folderStore);
      showToast("success", "Carpeta General (.ZIP) descargada con todas las carpetas individuales de usuarios.");
    } catch {
      showToast("error", "No se pudo exportar la Carpeta General (.ZIP). Intenta nuevamente.");
    }
  };
  const handleOpenFolders = () => {
    setTabTrigger({
      tab: "export",
      nonce: Date.now()
    });
    setMobileView("panel");
  };
  return <div className="flex flex-col w-full h-dvh min-h-0 overflow-hidden bg-slate-100 font-sans text-slate-900"><SplashCurtain /><input ref={fileInputRef} type="file" accept=".json,.zip,application/json,application/zip,text/plain" multiple className="hidden" onChange={handleFileInputChange} /><HeaderBar onZoomIn={() => gridCanvasRef.current?.zoomIn()} onZoomOut={() => gridCanvasRef.current?.zoomOut()} onFitToScreen={() => gridCanvasRef.current?.fitToScreen()} onResetModel={handleReset} zoomPercent={zoomPercent} showPoints={showPoints} onTogglePoints={() => setShowPoints(!showPoints)} showGrid={showGrid} onToggleGrid={() => setShowGrid(!showGrid)} showDimensions={showDimensions} onToggleDimensions={() => setShowDimensions(!showDimensions)} mobileView={mobileView} onMobileViewChange={handleMobileViewChange} onNewFile={handleOpenNewFileModal} onLoadUserFile={handleTriggerLoadFile} onOpenFolders={handleOpenFolders} folderCount={folderStore.folders.length} activeUserName={isakProfile.athleteName} />{toastMsg && <div className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-2 rounded-lg shadow-lg border text-xs font-medium max-w-[92vw] ${toastMsg.type === "success" ? "bg-emerald-950 text-emerald-50 border-emerald-700" : "bg-rose-950 text-rose-50 border-rose-700"}`}>{toastMsg.type === "success" ? <CircleCheck className="w-4 h-4 text-emerald-400 shrink-0" /> : <Info className="w-4 h-4 text-rose-400 shrink-0" />}<span className="whitespace-normal break-words leading-snug">{toastMsg.text}</span><button onClick={() => setToastMsg(null)} className="ml-1 text-slate-300 hover:text-white cursor-pointer" aria-label="Cerrar aviso"><X className="w-3.5 h-3.5" /></button></div>}{newFileModalOpen && <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"><form onSubmit={handleConfirmNewFile} className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden"><div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200"><div className="flex items-center gap-2 text-slate-900 font-bold text-sm"><FilePlus className="w-4 h-4 text-emerald-600" /><span>Nuevo Archivo de Usuario</span></div><button type="button" onClick={() => setNewFileModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"><X className="w-4 h-4" /></button></div><div className="p-4 space-y-3 text-xs"><p className="text-slate-600 leading-relaxed">{"Inicia una ficha antropométrica limpia. Al guardarla, se creará automáticamente su carpeta individual dentro de la "}<strong>Carpeta General</strong>.</p><div><label className="block font-semibold text-slate-700 mb-1">Nombre completo del usuario / evaluado</label><input type="text" autoFocus value={newUserNameInput} onChange={e => setNewUserNameInput(e.target.value)} placeholder="Ej. María Fernanda López" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500" /></div><div><label className="block font-semibold text-slate-700 mb-1">Fecha de evaluación</label><input type="date" value={newUserDateInput} onChange={e => setNewUserDateInput(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500" /></div></div><div className="flex items-center justify-end gap-2 px-4 py-3 bg-slate-50 border-t border-slate-200"><button type="button" onClick={() => setNewFileModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer">Cancelar</button><button type="submit" className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs cursor-pointer">Crear Archivo Limpio</button></div></form></div>}<main className="flex-1 flex w-full min-w-0 min-h-0 relative overflow-hidden bg-slate-100 flex-col lg:flex-row"><div className={`relative h-full flex-col min-w-0 bg-white ${mobileView === "canvas" ? "flex flex-1 w-full" : "hidden lg:flex lg:flex-1"}`}><GridCanvas ref={gridCanvasRef} landmarks={landmarks} onLandmarksChange={handleLandmarksChange} pixelsPerCm={pixelsPerCm} onZoomPercentChange={setZoomPercent} showPoints={showPoints} onTogglePoints={() => setShowPoints(!showPoints)} showGrid={showGrid} onToggleGrid={() => setShowGrid(!showGrid)} showDimensions={showDimensions} onToggleDimensions={() => setShowDimensions(!showDimensions)} isakProfile={isakProfile} /><button onClick={() => handleMobileViewChange("panel")} className="lg:hidden absolute bottom-3.5 right-3.5 z-20 flex items-center gap-2 min-h-[44px] px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-full shadow-lg font-semibold text-xs whitespace-nowrap active:scale-95 transition-all cursor-pointer border border-sky-400/40" title="Abrir panel de medidas y evaluación"><img src="/assets/aistudio/Gemini_Generated_Image_6e3ovn6e3ovn6e3o_8c34956a.png" alt="Medidas" className="w-5 h-5 object-contain shrink-0 brightness-0 invert drop-shadow-[0_0_0.6px_rgba(255,255,255,0.9)]" /><span>Medidas</span></button></div><div className={`h-full min-w-0 flex-col ${mobileView === "panel" ? "flex flex-1 w-full lg:flex-none lg:w-auto" : "hidden lg:flex"}`}><MeasurementsPanel isakProfile={isakProfile} onIsakProfileChange={handleIsakProfileChange} landmarks={landmarks} dimensions={dimensions} onLandmarksChange={handleLandmarksChange} onApplyPreset={handleApplyPreset} selectedPresetId={selectedPresetId} onSyncWithCanvas={handleSyncWithCanvas} onBackToCanvas={() => handleMobileViewChange("canvas")} folderStore={folderStore} loadedSession={loadedSession} tabTrigger={tabTrigger} onSessionExtrasChange={(extras: SessionExtrasSnapshot) => {
          sessionExtrasRef.current = extras;
        }} onOpenNewFileModal={handleOpenNewFileModal} onTriggerLoadFile={handleTriggerLoadFile} onSaveToFolder={handleSaveCurrentToFolder} onLoadFolderRecord={applyRecordToWorkspace} onDeleteFolderRecord={handleDeleteFolderRecord} onDeleteUserFolder={handleDeleteUserFolder} onExportGeneralZip={handleExportGeneralZip} /></div></main></div>;
}
