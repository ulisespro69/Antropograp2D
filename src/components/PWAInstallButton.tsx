import React, { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton = () => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isNativeApp,
    install
  } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  if (isInstalled || isNativeApp) return null;
  if (isInstallable) return <button onClick={install} className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0" title="Instalar Antropograp2D como aplicación en tu dispositivo"><Smartphone className="w-3.5 h-3.5 shrink-0" /><span className="hidden sm:inline">Instalar App</span></button>;
  if (isIOS) return <><button onClick={() => setShowIOSGuide(true)} className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0" title="Cómo instalar en iPhone o iPad"><Smartphone className="w-3.5 h-3.5 shrink-0 text-sky-600" /><span className="hidden sm:inline">Instalar</span></button>{showIOSGuide && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"><div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl border border-slate-200 space-y-3"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold text-slate-900">Instalar Antropograp2D</h3><button onClick={() => setShowIOSGuide(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer" aria-label="Cerrar"><X className="w-4 h-4" /></button></div><p className="text-xs text-slate-600 leading-relaxed">{"1. Pulsa el botón "}<strong>Compartir</strong>{" en la barra inferior de Safari."}<br />{"2. Desplázate y elige "}<strong>Agregar a inicio</strong>.</p><button onClick={() => setShowIOSGuide(false)} className="w-full rounded-lg bg-sky-600 hover:bg-sky-700 py-2 text-xs font-semibold text-white cursor-pointer transition-colors">Entendido</button></div></div>}</>;
  return null;
};
