import React from 'react';
import { formatTargetSportDisplayName, SomatotypeCalcResult } from '../utils/isakCalculations';
import { ExtendedSportProfile } from '../utils/mexicoSportsData';

export interface SomatochartProps {
  somatotype: SomatotypeCalcResult;
  selectedSport?: ExtendedSportProfile;
}

export const Somatochart: React.FC<SomatochartProps> = ({
  somatotype,
  selectedSport
}) => {
  const centerX = 500;
  const centerY = 607.5;
  const scaleX = 50.588235;
  const scaleY = 30.714286;
  const athX = somatotype?.x ?? 0;
  const athY = somatotype?.y ?? 0;
  const athleteScreenX = centerX + athX * scaleX;
  const athleteScreenY = centerY - athY * scaleY;
  const hasValidCoords = typeof somatotype?.x === "number" && typeof somatotype?.y === "number" && !isNaN(somatotype.x) && !isNaN(somatotype.y);
  const sport = selectedSport;
  const hasSportTarget = sport && typeof sport.targetEndo === "number" && typeof sport.targetMeso === "number" && typeof sport.targetEcto === "number";
  const sportX = hasSportTarget ? Number((sport.targetEcto - sport.targetEndo).toFixed(2)) : 0;
  const sportY = hasSportTarget ? Number((2 * sport.targetMeso - (sport.targetEndo + sport.targetEcto)).toFixed(2)) : 0;
  const sportScreenX = centerX + sportX * scaleX;
  const sportScreenY = centerY - sportY * scaleY;
  const somatotypeDistance = hasValidCoords && hasSportTarget ? Math.sqrt(Math.pow(athX - sportX, 2) + Math.pow(athY - sportY, 2)).toFixed(2) : null;
  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));
  const sportLabel = sport ? formatTargetSportDisplayName(sport) || "Objetivo" : "Objetivo";
  const sportFontSize = sportLabel.length > 28 ? 12 : sportLabel.length > 20 ? 13.5 : 15;
  const sportRectW = Math.max(130, Math.min(340, sportLabel.length * (sportFontSize * .58) + 28));
  const sportHalfW = sportRectW / 2;
  const dx = athleteScreenX - sportScreenX;
  const dy = athleteScreenY - sportScreenY;
  const segLen = Math.hypot(dx, dy);
  const nearlySameY = hasValidCoords && hasSportTarget && Math.abs(dy) < 42;
  let athBadgeX = athleteScreenX;
  let athBadgeY = athleteScreenY > 250 ? athleteScreenY - 48 : athleteScreenY + 48;
  if (hasValidCoords && hasSportTarget) {
    if (athleteScreenY <= sportScreenY) athBadgeY = athleteScreenY > 245 ? athleteScreenY - 48 : athleteScreenY + 48;else athBadgeY = athleteScreenY < 805 ? athleteScreenY + 48 : athleteScreenY - 48;
    if (nearlySameY) athBadgeX = athleteScreenX + (dx <= 0 ? -42 : 42);
  }
  athBadgeX = clamp(athBadgeX, 153, 847);
  athBadgeY = clamp(athBadgeY, 200, 850);
  let sportBadgeX = sportScreenX;
  let sportBadgeY = sportScreenY < 805 ? sportScreenY + 46 : sportScreenY - 46;
  if (hasValidCoords && hasSportTarget) {
    if (athleteScreenY <= sportScreenY) sportBadgeY = sportScreenY < 805 ? sportScreenY + 46 : sportScreenY - 46;else sportBadgeY = sportScreenY > 245 ? sportScreenY - 46 : sportScreenY + 46;
    if (nearlySameY) sportBadgeX = sportScreenX + (dx <= 0 ? 42 : -42);
  }
  sportBadgeX = clamp(sportBadgeX, 65 + sportHalfW + 10, 935 - sportHalfW - 10);
  sportBadgeY = clamp(sportBadgeY, 200, 850);
  const midX = (athleteScreenX + sportScreenX) / 2;
  const midY = (athleteScreenY + sportScreenY) / 2;
  let sddBadgeX = midX;
  let sddBadgeY = midY - 42;
  if (hasValidCoords && hasSportTarget) {
    const ux = segLen > 1 ? -dy / segLen : 1;
    const uy = segLen > 1 ? dx / segLen : 0;
    const obstacles = [{
      x: athleteScreenX,
      y: athleteScreenY,
      hw: 32,
      hh: 32
    }, {
      x: sportScreenX,
      y: sportScreenY,
      hw: 28,
      hh: 28
    }, {
      x: athBadgeX,
      y: athBadgeY,
      hw: 84,
      hh: 22
    }, {
      x: sportBadgeX,
      y: sportBadgeY,
      hw: sportHalfW + 6,
      hh: 20
    }];
    const sddHw = 52;
    const sddHh = 13;
    const candidates: Array<{ x: number; y: number }> = [];
    for (const dist of [42, 66, 90, 114]) {
      candidates.push({
        x: midX + ux * dist,
        y: midY + uy * dist
      });
      candidates.push({
        x: midX - ux * dist,
        y: midY - uy * dist
      });
      candidates.push({
        x: midX + dist,
        y: midY
      });
      candidates.push({
        x: midX - dist,
        y: midY
      });
    }
    const validCandidate = candidates.find(cand => {
      const cx = clamp(cand.x, 127, 873);
      const cy = clamp(cand.y, 205, 845);
      return obstacles.every(obs => Math.abs(cx - obs.x) >= sddHw + obs.hw || Math.abs(cy - obs.y) >= sddHh + obs.hh);
    });
    if (validCandidate) {
      sddBadgeX = clamp(validCandidate.x, 127, 873);
      sddBadgeY = clamp(validCandidate.y, 205, 845);
    } else {
      sddBadgeX = clamp(midX + 110, 127, 873);
      sddBadgeY = clamp(midY, 205, 845);
    }
  }
  return <div className="w-full flex flex-col items-stretch select-none bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden"><div className="w-full bg-slate-50/90 px-3.5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-center gap-2"><div className="flex items-center justify-center gap-2 min-w-0"><div className="w-9 h-9 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden p-0.5"><img src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp" alt="Somatocarta" className="w-full h-full object-contain mix-blend-multiply" /></div><div className="min-w-0"><div className="flex flex-wrap items-center justify-center gap-1.5"><span className="text-xs font-bold text-slate-900 tracking-tight">Somatocarta</span><span className="text-[10px] font-semibold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">Heath-Carter</span></div></div></div></div><div className="relative w-full aspect-[870/705] min-h-[280px] sm:min-h-[420px] lg:min-h-[500px] xl:min-h-[560px] max-h-[680px] bg-white select-none flex items-center justify-center p-2 sm:p-3"><svg xmlns="http://www.w3.org/2000/svg" viewBox="65 175 870 705" className="w-full h-full block font-sans" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="somatoGrad" cx="50%" cy="58%" r="48%"><stop offset="0%" stopColor="#ffffff" stopOpacity="1" /><stop offset="70%" stopColor="#f8fafc" stopOpacity="1" /><stop offset="100%" stopColor="#f1f5f9" stopOpacity="1" /></radialGradient><filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.18" /></filter></defs><path d="M 500 238.92857142857144 Q 125 470 196.47058823529414 791.7857142857142 Q 500 853.22 803.5294117647059 791.7857142857142 Q 875 470 500 238.92857142857144 Z" fill="url(#somatoGrad)" stroke="#0f172a" strokeWidth="3.5" /><line x1={centerX} y1={centerY} x2={centerX} y2="238.9" stroke="#0f172a" strokeWidth="2.5" /><line x1={centerX} y1={centerY} x2={centerX} y2="821.8" stroke="#64748b" strokeWidth="1.8" strokeDasharray="6,5" /><line x1={centerX} y1={centerY} x2="196.5" y2="791.8" stroke="#0f172a" strokeWidth="2.5" /><line x1={centerX} y1={centerY} x2="738" y2="475" stroke="#64748b" strokeWidth="1.8" strokeDasharray="6,5" /><line x1={centerX} y1={centerY} x2="803.5" y2="791.8" stroke="#0f172a" strokeWidth="2.5" /><line x1={centerX} y1={centerY} x2="262" y2="475" stroke="#64748b" strokeWidth="1.8" strokeDasharray="6,5" />{[-6, -4, -2, 2, 4, 6, 8, 10].map(val => {
          const yPos = centerY - val * scaleY;
          return <g key={`y-tick-${val}`}><line x1={493} y1={yPos} x2={507} y2={yPos} stroke="#0f172a" strokeWidth="1.5" /><text x={511} y={yPos + 4.5} fill="#1e293b" fontSize="12" fontWeight="700">{val > 0 ? `+${val}` : val}</text></g>;
        })}{[-6, -4, -2, 2, 4, 6].map(val => {
          const xPos = centerX + val * scaleX;
          return <g key={`x-tick-${val}`}><line x1={xPos} y1={600.5} x2={xPos} y2={614.5} stroke="#0f172a" strokeWidth="1.5" /><text x={xPos} y={626.5} textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="700">{val > 0 ? `+${val}` : val}</text></g>;
        })}<circle cx={centerX} cy={centerY} r="4" fill="#0f172a" /><text x={490} y={623.5} textAnchor="end" fill="#334155" fontSize="12.5" fontWeight="bold">(0, 0)</text><text x="500" y="214" textAnchor="middle" fill="#0f172a" fontSize="18" fontWeight="900" letterSpacing="0.08em">MESOMORFIA</text><text x="160" y="826" textAnchor="middle" fill="#0f172a" fontSize="16.5" fontWeight="900" letterSpacing="0.08em" transform="rotate(30, 160, 826)">ENDOMORFIA</text><text x="840" y="826" textAnchor="middle" fill="#0f172a" fontSize="16.5" fontWeight="900" letterSpacing="0.08em" transform="rotate(-30, 840, 826)">ECTOMORFIA</text>{hasValidCoords && hasSportTarget && <g><line x1={athleteScreenX} y1={athleteScreenY} x2={sportScreenX} y2={sportScreenY} stroke="#2563eb" strokeWidth="3" strokeDasharray="7,5" opacity="0.85" />{somatotypeDistance && <line x1={midX} y1={midY} x2={sddBadgeX} y2={sddBadgeY} stroke="#2563eb" strokeWidth="1.3" strokeDasharray="3,3" opacity="0.7" />}{somatotypeDistance && <g transform={`translate(${sddBadgeX}, ${sddBadgeY})`}><rect x="-52" y="-13" width="104" height="26" rx="6" fill="#ffffff" stroke="#2563eb" strokeWidth="1.8" /><text x="0" y="5" textAnchor="middle" fill="#1d4ed8" fontSize="13.5" fontWeight="bold">{"d = "}{somatotypeDistance}</text></g>}</g>}{hasSportTarget && <g filter="url(#softGlow)"><line x1={sportScreenX} y1={sportScreenY} x2={sportBadgeX} y2={sportBadgeY} stroke="#2563eb" strokeWidth="1.5" opacity="0.45" /><circle cx={sportScreenX} cy={sportScreenY} r="24" fill="#2563eb" fillOpacity="0.22" /><circle cx={sportScreenX} cy={sportScreenY} r="12" fill="#ffffff" stroke="#2563eb" strokeWidth="4" /><circle cx={sportScreenX} cy={sportScreenY} r="5.5" fill="#2563eb" /><g transform={`translate(${sportBadgeX}, ${sportBadgeY})`}><rect x={-sportHalfW} y="-15" width={sportRectW} height="30" rx="7" fill="#1d4ed8" stroke="#ffffff" strokeWidth="1.8" /><text x="0" y="5.5" textAnchor="middle" fill="#ffffff" fontSize={sportFontSize} fontWeight="bold">{sportLabel}</text></g></g>}{hasValidCoords && <g filter="url(#softGlow)"><line x1={athleteScreenX} y1={athleteScreenY} x2={athBadgeX} y2={athBadgeY} stroke="#0f172a" strokeWidth="1.5" opacity="0.4" /><circle cx={athleteScreenX} cy={athleteScreenY} r="28" fill="#dc2626" fillOpacity="0.22" /><circle cx={athleteScreenX} cy={athleteScreenY} r="13" fill="#ffffff" stroke="#dc2626" strokeWidth="4.5" /><circle cx={athleteScreenX} cy={athleteScreenY} r="6" fill="#dc2626" /><g transform={`translate(${athBadgeX}, ${athBadgeY})`}><rect x="-75" y="-17" width="150" height="34" rx="8" fill="#0f172a" fillOpacity="0.96" stroke="#ffffff" strokeWidth="2" /><text x="0" y="6" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="bold" letterSpacing="0.02em">{`Atleta (${Number(athX) > 0 ? "+" : ""}${Number(athX).toFixed(1)}, ${Number(athY) > 0 ? "+" : ""}${Number(athY).toFixed(1)})`}</text></g></g>}</svg></div></div>;
};
