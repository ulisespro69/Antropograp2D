import React, { useEffect, useState } from 'react';

interface SplashCurtainProps {
  durationMs?: number;
}

export const SplashCurtain: React.FC<SplashCurtainProps> = ({ durationMs = 1500 }) => {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('desktopSplash') === '1') return false;
    return true;
  });
  const [fading, setFading] = useState(false);

  const dismiss = () => {
    setFading(true);
  };

  useEffect(() => {
    if (!visible) return;
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, durationMs);
    return () => window.clearTimeout(fadeTimer);
  }, [visible, durationMs]);

  useEffect(() => {
    if (!fading) return;
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 320);
    return () => window.clearTimeout(hideTimer);
  }, [fading]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        setFading(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Entrar a Antropograp2D"
      onClick={dismiss}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white px-6 select-none cursor-pointer transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <img
        src="/assets/aistudio/2_e7832f0e.jpg"
        alt="Antropograp2D by A|SCIENCE"
        className="w-full max-w-[540px] max-h-[48vh] object-contain"
        draggable={false}
      />
      <div className="mt-6 w-48 h-1 rounded-full bg-slate-200 overflow-hidden" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-700 to-sky-500 transition-all ease-out"
          style={{ width: fading ? '100%' : '82%', transitionDuration: `${durationMs}ms` }}
        />
      </div>
      <p className="mt-3 text-[11px] font-medium tracking-wide text-slate-500">
        Toca o haz clic para abrir
      </p>
    </div>
  );
};
