import React from 'react';
import {
  Eye,
  EyeOff,
  FilePlus,
  Folder,
  FolderOpen,
  Grid3x3,
  Maximize2,
  RefreshCw,
  Ruler,
  User,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export interface HeaderBarProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToScreen: () => void;
  onResetModel: () => void;
  zoomPercent: number;
  showPoints: boolean;
  onTogglePoints: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  mobileView?: 'canvas' | 'panel';
  onMobileViewChange?: (view: 'canvas' | 'panel') => void;
  onNewFile: () => void;
  onLoadUserFile: () => void;
  onOpenFolders: () => void;
  folderCount: number;
  activeUserName?: string;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  onResetModel,
  zoomPercent,
  showPoints,
  onTogglePoints,
  showGrid,
  onToggleGrid,
  showDimensions,
  onToggleDimensions,
  mobileView = "canvas",
  onMobileViewChange,
  onNewFile,
  onLoadUserFile,
  onOpenFolders,
  folderCount,
  activeUserName
}) => {
  return <header className="w-full min-w-0 min-h-10 lg:min-h-14 flex flex-wrap xl:flex-nowrap items-center justify-between px-2 sm:px-3 md:px-4 lg:px-5 py-1 lg:py-0 bg-white border-b border-slate-200 shrink-0 z-30 select-none shadow-xs gap-x-2 gap-y-1 lg:gap-y-1.5"><div className="flex items-center gap-2 shrink-0"><span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 font-sans flex items-center gap-1.5 whitespace-nowrap shrink-0"><img src="/assets/aistudio/logo_antropograp2d_clean.png" alt="Antropograp2D by A|SCIENCE" className="hidden sm:block h-7 md:h-8 lg:h-12 w-auto object-contain shrink-0" /><span className="sm:hidden">Antropo2D</span></span>{activeUserName && <button onClick={onOpenFolders} className="hidden xl:flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-semibold max-w-[180px] cursor-pointer hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0" title={`Usuario activo: ${activeUserName} (clic para abrir carpeta)`}><User className="w-3 h-3 shrink-0 text-teal-600" /><span className="truncate">{activeUserName}</span></button>}{onMobileViewChange && <div className="flex lg:hidden bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs shrink-0"><button onClick={() => onMobileViewChange("canvas")} className={`flex items-center gap-1 px-2 py-0.5 min-h-[28px] rounded-md font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${mobileView === "canvas" ? "bg-white text-sky-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"}`} title="Ver Silueta y Lienzo 2D"><img src="/assets/aistudio/39659a92-c144-4d26-ad98-434fbff4a9c8_5aa97e6f.webp" alt="Silueta" className="w-4 h-4 sm:w-5 sm:h-5 object-contain shrink-0 mix-blend-multiply" /><span className="text-[11px] sm:text-xs">Silueta</span></button><button onClick={() => onMobileViewChange("panel")} className={`flex items-center gap-1 px-2 py-0.5 min-h-[28px] rounded-md font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${mobileView === "panel" ? "bg-white text-sky-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"}`} title="Ver Panel de Evaluación Antropométrica"><img src="/assets/aistudio/istockphoto-1290327280-612x612_67b4db38.jpg" alt="Panel" className="w-4 h-4 sm:w-5 sm:h-5 object-contain rounded-[3px] shrink-0 mix-blend-multiply" /><span className="text-[11px] sm:text-xs">Panel</span></button></div>}</div><div className="flex items-center gap-1 sm:gap-1.5 shrink-0 lg:order-3"><PWAInstallButton /><button onClick={onNewFile} className="hidden lg:flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0" title="Crear nuevo archivo / nuevo usuario en blanco" aria-label="Nuevo archivo"><FilePlus className="w-3.5 h-3.5 text-emerald-600 shrink-0" /><span className="hidden sm:inline">Nuevo</span></button><button onClick={onLoadUserFile} className="hidden lg:flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0" title="Cargar archivo .json de usuario o carpeta general (.zip) desde PC o celular" aria-label="Cargar usuario"><FolderOpen className="w-3.5 h-3.5 text-sky-600 shrink-0" /><span className="hidden sm:inline">Cargar usuario</span></button><button onClick={onOpenFolders} className="hidden lg:flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0" title="Abrir Carpeta General con las carpetas de cada usuario y seguimiento" aria-label="Abrir Carpeta General"><Folder className="w-3.5 h-3.5 text-teal-600 shrink-0" /><span className="hidden md:inline">Carpetas</span><span className="text-[10px] px-1.5 py-0.2 rounded-full bg-teal-600 text-white font-mono font-bold shrink-0">{folderCount}</span></button></div><nav className={`${mobileView === "canvas" ? "flex" : "hidden lg:flex"} w-full md:w-auto lg:order-2 flex-wrap sm:flex-nowrap items-center justify-between sm:justify-start lg:justify-center gap-1 sm:gap-1.5 pt-1 border-t border-slate-100 md:border-t-0 md:pt-0 shrink-0`}><button onClick={onToggleGrid} className={`flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1 lg:py-1.5 min-h-[28px] lg:min-h-[34px] rounded-lg border text-xs font-medium transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0 ${showGrid ? "bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100 ring-1 ring-sky-300/60" : "bg-white text-slate-600 border-slate-300 hover:text-slate-900 hover:bg-slate-50"}`} title={showGrid ? "Quitar papel milimetrado" : "Poner papel milimetrado"} aria-label="Alternar papel milimetrado"><Grid3x3 className={`w-3.5 h-3.5 shrink-0 ${showGrid ? "text-sky-600" : "text-slate-400"}`} /><span className="font-semibold text-[11px] sm:text-xs">Papel</span><span className={`hidden lg:inline text-[10px] px-1.5 py-0.2 rounded font-mono font-bold uppercase transition-colors ${showGrid ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-600"}`}>{showGrid ? "ON" : "OFF"}</span></button><button onClick={onToggleDimensions} className={`flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1 lg:py-1.5 min-h-[28px] lg:min-h-[34px] rounded-lg border text-xs font-medium transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0 ${showDimensions ? "bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100 ring-1 ring-sky-300/60" : "bg-white text-slate-600 border-slate-300 hover:text-slate-900 hover:bg-slate-50"}`} title={showDimensions ? "Ocultar cotas de medidas" : "Mostrar cotas de medidas"} aria-label="Alternar cotas de medidas"><Ruler className={`w-3.5 h-3.5 shrink-0 ${showDimensions ? "text-sky-600" : "text-slate-400"}`} /><span className="font-semibold text-[11px] sm:text-xs">Medidas</span><span className={`hidden lg:inline text-[10px] px-1.5 py-0.2 rounded font-mono font-bold uppercase transition-colors ${showDimensions ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-600"}`}>{showDimensions ? "ON" : "OFF"}</span></button><button onClick={onTogglePoints} className={`flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1 lg:py-1.5 min-h-[28px] lg:min-h-[34px] rounded-lg border text-xs font-medium transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0 ${showPoints ? "bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100 ring-1 ring-sky-300/60" : "bg-white text-slate-600 border-slate-300 hover:text-slate-900 hover:bg-slate-50"}`} title={showPoints ? "Ocultar puntos A-N" : "Mostrar puntos A-N"} aria-label="Alternar puntos A-N">{showPoints ? <Eye className="w-3.5 h-3.5 text-sky-600 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />}<span className="font-semibold text-[11px] sm:text-xs">Puntos A-N</span><span className={`hidden lg:inline text-[10px] px-1.5 py-0.2 rounded font-mono font-bold uppercase transition-colors ${showPoints ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-600"}`}>{showPoints ? "ON" : "OFF"}</span></button><button onClick={onFitToScreen} className="flex items-center gap-1 px-2 py-1 lg:py-1.5 min-h-[28px] lg:min-h-[34px] rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-medium transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0" title="Ajustar cuadrícula y modelo a la pantalla para visualizar completamente" aria-label="Ajustar cuadrícula y modelo a la pantalla"><Maximize2 className="w-3.5 h-3.5 shrink-0" /><span className="hidden xl:inline">Ajustar</span></button><div className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:block shrink-0" /><div className="hidden sm:flex items-center gap-1 shrink-0"><button onClick={onZoomOut} className="flex items-center justify-center p-1 sm:px-2 min-h-[28px] lg:min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors shadow-xs cursor-pointer shrink-0" title="Alejar zoom" aria-label="Alejar zoom"><ZoomOut className="w-3.5 h-3.5 text-sky-600" /></button><span className="px-1.5 sm:px-2 py-0.5 lg:py-1 text-xs font-mono text-slate-700 bg-slate-50 rounded border border-slate-200 min-w-[44px] text-center font-medium tabular-nums">{zoomPercent}%</span><button onClick={onZoomIn} className="flex items-center justify-center p-1 sm:px-2 min-h-[28px] lg:min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors shadow-xs cursor-pointer shrink-0" title="Aumentar zoom" aria-label="Aumentar zoom"><ZoomIn className="w-3.5 h-3.5 text-sky-600" /></button></div><button onClick={onResetModel} className="flex items-center gap-1 px-2 py-1 lg:py-1.5 min-h-[28px] lg:min-h-[34px] text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0" title="Restablecer posiciones originales del modelo" aria-label="Restablecer posiciones originales"><RefreshCw className="w-3.5 h-3.5 text-slate-500 shrink-0" /><span className="hidden xl:inline">Restablecer</span></button></nav></header>;
};
