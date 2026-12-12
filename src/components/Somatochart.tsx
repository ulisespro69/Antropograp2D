import React, { useState } from 'react';
import { Maximize2, ZoomIn } from 'lucide-react';
import { formatTargetSportDisplayName, SomatotypeCalcResult } from '../utils/isakCalculations';
import { ExtendedSportProfile } from '../utils/mexicoSportsData';

export interface SomatochartProps {
  somatotype: SomatotypeCalcResult;
  selectedSport?: ExtendedSportProfile;
}

export const Somatochart: React.FC<SomatochartProps> = ({
  somatotype,
  selectedSport,
}) => {
  const [viewMode, setViewMode] = useState<'auto' | 'focus'>('auto');

  const centerX = 500;
  const centerY = 607.5;
  const scaleX = 50.588235;
  const scaleY = 30.714286;

  const athX = somatotype?.x ?? 0;
  const athY = somatotype?.y ?? 0;
  const athleteScreenX = centerX + athX * scaleX;
  const athleteScreenY = centerY - athY * scaleY;
  const hasValidCoords =
    Boolean(somatotype?.classification) &&
    somatotype.classification !== 'Esperando datos' &&
    typeof somatotype?.x === 'number' &&
    typeof somatotype?.y === 'number' &&
    !isNaN(somatotype.x) &&
    !isNaN(somatotype.y);

  const sport = selectedSport;
  const hasSportTarget =
    Boolean(sport) &&
    typeof sport?.targetEndo === 'number' &&
    typeof sport?.targetMeso === 'number' &&
    typeof sport?.targetEcto === 'number';
  const sportX = hasSportTarget
    ? Number((sport!.targetEcto - sport!.targetEndo).toFixed(2))
    : 0;
  const sportY = hasSportTarget
    ? Number((2 * sport!.targetMeso - (sport!.targetEndo + sport!.targetEcto)).toFixed(2))
    : 0;
  const sportScreenX = centerX + sportX * scaleX;
  const sportScreenY = centerY - sportY * scaleY;

  const somatotypeDistance =
    hasValidCoords && hasSportTarget
      ? Math.sqrt(Math.pow(athX - sportX, 2) + Math.pow(athY - sportY, 2)).toFixed(2)
      : null;

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  const athLabel = `Atleta (${Number(athX) > 0 ? '+' : ''}${Number(athX).toFixed(1)}, ${
    Number(athY) > 0 ? '+' : ''
  }${Number(athY).toFixed(1)})`;
  const athRectW = Math.max(158, athLabel.length * 8.6 + 24);
  const athRectH = 32;
  const athHalfW = athRectW / 2;
  const athHalfH = athRectH / 2;

  const sportLabel = sport ? formatTargetSportDisplayName(sport) || 'Objetivo' : 'Objetivo';
  const sportFontSize = sportLabel.length > 32 ? 11.5 : sportLabel.length > 22 ? 12.5 : 14;
  const sportRectW = Math.max(138, Math.min(360, sportLabel.length * (sportFontSize * 0.58) + 30));
  const sportRectH = 30;
  const sportHalfW = sportRectW / 2;
  const sportHalfH = sportRectH / 2;

  // Base Reuleaux somatochart bounds
  const baseMinX = 65;
  const baseMaxX = 935;
  const baseMinY = 175;
  const baseMaxY = 880;

  // Initial viewBox bounds before badge expansion
  let vbMinX = baseMinX;
  let vbMaxX = baseMaxX;
  let vbMinY = baseMinY;
  let vbMaxY = baseMaxY;

  if (viewMode === 'focus' && hasValidCoords) {
    const focusPtsX = [athleteScreenX];
    const focusPtsY = [athleteScreenY];
    if (hasSportTarget) {
      focusPtsX.push(sportScreenX);
      focusPtsY.push(sportScreenY);
    }
    const rawMinX = Math.min(...focusPtsX) - Math.max(175, hasSportTarget ? sportHalfW + 50 : 175);
    const rawMaxX = Math.max(...focusPtsX) + Math.max(175, hasSportTarget ? sportHalfW + 50 : 175);
    const rawMinY = Math.min(...focusPtsY) - 135;
    const rawMaxY = Math.max(...focusPtsY) + 135;

    const minSpanW = 460;
    const minSpanH = 380;
    const spanW = Math.max(minSpanW, rawMaxX - rawMinX);
    const spanH = Math.max(minSpanH, rawMaxY - rawMinY);
    const midFocusX = (rawMinX + rawMaxX) / 2;
    const midFocusY = (rawMinY + rawMaxY) / 2;

    vbMinX = midFocusX - spanW / 2;
    vbMaxX = midFocusX + spanW / 2;
    vbMinY = midFocusY - spanH / 2;
    vbMaxY = midFocusY + spanH / 2;
  } else {
    if (hasValidCoords) {
      vbMinX = Math.min(vbMinX, athleteScreenX - (athHalfW + 36));
      vbMaxX = Math.max(vbMaxX, athleteScreenX + (athHalfW + 36));
      vbMinY = Math.min(vbMinY, athleteScreenY - 95);
      vbMaxY = Math.max(vbMaxY, athleteScreenY + 95);
    }
    if (hasSportTarget) {
      vbMinX = Math.min(vbMinX, sportScreenX - (sportHalfW + 36));
      vbMaxX = Math.max(vbMaxX, sportScreenX + (sportHalfW + 36));
      vbMinY = Math.min(vbMinY, sportScreenY - 95);
      vbMaxY = Math.max(vbMaxY, sportScreenY + 95);
    }
  }

  const initialW = vbMaxX - vbMinX;
  const zoomScale = clamp(initialW / 870, 0.58, 1.35);
  const badgeScale = clamp(initialW / 870, 0.85, 1.18);

  // Helper to check overlap between two axis-aligned boxes
  const boxesOverlap = (
    ax: number,
    ay: number,
    ahw: number,
    ahh: number,
    bx: number,
    by: number,
    bhw: number,
    bhh: number
  ) => Math.abs(ax - bx) < ahw + bhw && Math.abs(ay - by) < ahh + bhh;

  interface ObstacleBox {
    x: number;
    y: number;
    hw: number;
    hh: number;
    weight: number;
  }

  const pointObstacles: ObstacleBox[] = [];
  if (hasValidCoords) {
    pointObstacles.push({
      x: athleteScreenX,
      y: athleteScreenY,
      hw: 30 * zoomScale,
      hh: 30 * zoomScale,
      weight: 10000,
    });
  }
  if (hasSportTarget) {
    pointObstacles.push({
      x: sportScreenX,
      y: sportScreenY,
      hw: 26 * zoomScale,
      hh: 26 * zoomScale,
      weight: 10000,
    });
  }

  const softRefObstacles: ObstacleBox[] = [
    { x: centerX - 24, y: centerY + 12, hw: 34 * zoomScale, hh: 18 * zoomScale, weight: 220 },
    { x: 500, y: 210, hw: 95, hh: 18, weight: 300 },
    { x: 160, y: 826, hw: 95, hh: 22, weight: 300 },
    { x: 840, y: 826, hw: 95, hh: 22, weight: 300 },
  ];

  const pickBestBadgePosition = (
    anchorX: number,
    anchorY: number,
    hw: number,
    hh: number,
    preferSideY: number,
    preferSideX: number,
    extraObstacles: ObstacleBox[]
  ): { x: number; y: number } => {
    const scaledHw = hw * badgeScale;
    const scaledHh = hh * badgeScale;
    const padX = scaledHw + 10;
    const padY = scaledHh + 10;

    const minOffY = (hh + 30) * badgeScale + 12;
    const minOffX = (hw + 26) * badgeScale + 12;

    const dirs: Array<[number, number]> = [
      [0, preferSideY],
      [0, -preferSideY],
      [preferSideX, preferSideY * 0.85],
      [-preferSideX, preferSideY * 0.85],
      [preferSideX, -preferSideY * 0.85],
      [-preferSideX, -preferSideY * 0.85],
      [preferSideX, 0],
      [-preferSideX, 0],
    ];

    const candidates: Array<{ x: number; y: number; distRank: number }> = [];
    for (let ring = 0; ring < 3; ring++) {
      const mult = 1 + ring * 0.42;
      dirs.forEach(([dxDir, dyDir], idx) => {
        const cx = anchorX + dxDir * minOffX * mult;
        const cy = anchorY + dyDir * minOffY * mult;
        candidates.push({ x: cx, y: cy, distRank: ring * 10 + idx });
      });
    }

    let best = candidates[0];
    let bestCost = Infinity;
    const allObs = [...pointObstacles, ...extraObstacles, ...softRefObstacles];

    for (const cand of candidates) {
      let cost = cand.distRank * 3;
      // Penalize going outside current viewBox slightly so labels stay visible on-screen
      if (cand.x < vbMinX + padX || cand.x > vbMaxX - padX || cand.y < vbMinY + padY || cand.y > vbMaxY - padY) {
        cost += 600;
      }
      // Penalize overlapping center vertical/horizontal tick lines
      if (Math.abs(cand.x - centerX) < scaledHw + 14) {
        cost += 90;
      }
      if (Math.abs(cand.y - centerY) < scaledHh + 14) {
        cost += 90;
      }
      for (const obs of allObs) {
        if (boxesOverlap(cand.x, cand.y, scaledHw + 6, scaledHh + 6, obs.x, obs.y, obs.hw, obs.hh)) {
          cost += obs.weight;
        }
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = cand;
      }
    }

    return { x: best.x, y: best.y };
  };

  // Place Athlete badge first, then Sport badge avoiding Athlete point, Sport point, and Athlete badge
  const dxBetween = athleteScreenX - sportScreenX;
  const dyBetween = athleteScreenY - sportScreenY;
  const preferAthY = hasSportTarget ? (dyBetween <= 0 ? -1 : 1) : athleteScreenY > vbMinY + 95 ? -1 : 1;
  const preferAthX = hasSportTarget ? (dxBetween <= 0 ? -1 : 1) : athleteScreenX > centerX ? 1 : -1;

  const athBadgePos = hasValidCoords
    ? pickBestBadgePosition(athleteScreenX, athleteScreenY, athHalfW, athHalfH, preferAthY, preferAthX, [])
    : { x: athleteScreenX, y: athleteScreenY - 56 };

  const athBadgeObstacle: ObstacleBox[] = hasValidCoords
    ? [
        {
          x: athBadgePos.x,
          y: athBadgePos.y,
          hw: (athHalfW + 8) * badgeScale,
          hh: (athHalfH + 8) * badgeScale,
          weight: 10000,
        },
      ]
    : [];

  const preferSportY = hasValidCoords ? -preferAthY : sportScreenY < vbMaxY - 95 ? 1 : -1;
  const preferSportX = hasValidCoords ? -preferAthX : sportScreenX > centerX ? 1 : -1;

  const sportBadgePos = hasSportTarget
    ? pickBestBadgePosition(
        sportScreenX,
        sportScreenY,
        sportHalfW,
        sportHalfH,
        preferSportY,
        preferSportX,
        athBadgeObstacle
      )
    : { x: sportScreenX, y: sportScreenY + 56 };

  // Expand viewBox if placed badges extend slightly outside so nothing ever clips or gets pushed onto dots
  if (hasValidCoords) {
    vbMinX = Math.min(vbMinX, athBadgePos.x - (athHalfW + 14) * badgeScale);
    vbMaxX = Math.max(vbMaxX, athBadgePos.x + (athHalfW + 14) * badgeScale);
    vbMinY = Math.min(vbMinY, athBadgePos.y - (athHalfH + 14) * badgeScale);
    vbMaxY = Math.max(vbMaxY, athBadgePos.y + (athHalfH + 14) * badgeScale);
  }
  if (hasSportTarget) {
    vbMinX = Math.min(vbMinX, sportBadgePos.x - (sportHalfW + 14) * badgeScale);
    vbMaxX = Math.max(vbMaxX, sportBadgePos.x + (sportHalfW + 14) * badgeScale);
    vbMinY = Math.min(vbMinY, sportBadgePos.y - (sportHalfH + 14) * badgeScale);
    vbMaxY = Math.max(vbMaxY, sportBadgePos.y + (sportHalfH + 14) * badgeScale);
  }

  const vbW = Math.round(vbMaxX - vbMinX);
  const vbH = Math.round(vbMaxY - vbMinY);

  // Dynamic coordinate ticks across visible range
  const tickStep = viewMode === 'focus' ? 1 : 2;
  const minCoordX = Math.ceil((vbMinX + 25 - centerX) / scaleX);
  const maxCoordX = Math.floor((vbMaxX - 25 - centerX) / scaleX);
  const xTicks: number[] = [];
  for (let v = minCoordX; v <= maxCoordX; v++) {
    if (v !== 0 && v % tickStep === 0) xTicks.push(v);
  }

  const minCoordY = Math.ceil((centerY - (vbMaxY - 25)) / scaleY);
  const maxCoordY = Math.floor((centerY - (vbMinY + 25)) / scaleY);
  const yTicks: number[] = [];
  for (let v = minCoordY; v <= maxCoordY; v++) {
    if (v !== 0 && v % tickStep === 0) yTicks.push(v);
  }

  const isExpandedBeyondBase =
    vbMinX < baseMinX || vbMaxX > baseMaxX || vbMinY < baseMinY || vbMaxY > baseMaxY;

  const minHeightClass = isExpandedBeyondBase
    ? 'min-h-[360px] sm:min-h-[500px] lg:min-h-[560px] xl:min-h-[620px]'
    : 'min-h-[340px] sm:min-h-[460px] lg:min-h-[520px] xl:min-h-[580px]';

  return (
    <div className="w-full flex flex-col items-stretch select-none bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="w-full bg-slate-50/90 px-3.5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center justify-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
            <img
              src="/assets/aistudio/3d34b350-a52d-4cd0-ab6d-ee928ad372ac_4dbbe7ac.webp"
              alt="Somatocarta"
              className="w-full h-full object-contain mix-blend-multiply"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-900 tracking-tight">Somatocarta</span>
              <span className="text-[10px] font-semibold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                Heath-Carter
              </span>
              {somatotypeDistance && (
                <span className="text-[10px] font-mono font-bold text-indigo-800 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                  SDD d = {somatotypeDistance}
                </span>
              )}
              {isExpandedBeyondBase && viewMode === 'auto' && (
                <span className="text-[9.5px] font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                  Escala ampliada
                </span>
              )}
            </div>
          </div>
        </div>
        {hasValidCoords && (
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'auto' ? 'focus' : 'auto')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-semibold border transition-colors cursor-pointer ${
              viewMode === 'focus'
                ? 'bg-indigo-600 text-white border-indigo-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
            title={
              viewMode === 'focus'
                ? 'Volver a la vista completa de la somatocarta'
                : 'Acercar la somatocarta al punto del atleta'
            }
          >
            {viewMode === 'focus' ? (
              <>
                <Maximize2 className="w-3 h-3 shrink-0" />
                <span>Carta completa</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-3 h-3 shrink-0" />
                <span>Enfocar atleta</span>
              </>
            )}
          </button>
        )}
      </div>

      <div
        style={{ aspectRatio: `${vbW} / ${vbH}` }}
        className={`relative w-full ${minHeightClass} max-h-[760px] bg-white select-none flex items-center justify-center p-2 sm:p-3`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`${vbMinX} ${vbMinY} ${vbW} ${vbH}`}
          className="w-full h-full block font-sans"
          preserveAspectRatio="xMidYMid meet"
          textRendering="geometricPrecision"
          shapeRendering="geometricPrecision"
        >
          <defs>
            <radialGradient id="somatoGrad" cx="50%" cy="58%" r="48%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="70%" stopColor="#f8fafc" stopOpacity="1" />
              <stop offset="100%" stopColor="#f1f5f9" stopOpacity="1" />
            </radialGradient>
            <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.18" />
            </filter>
          </defs>

          {/* Subtle dynamic grid reference lines */}
          {xTicks.map((val) => {
            const xPos = centerX + val * scaleX;
            return (
              <line
                key={`grid-x-${val}`}
                x1={xPos}
                y1={vbMinY + 12}
                x2={xPos}
                y2={vbMaxY - 12}
                stroke="#e2e8f0"
                strokeWidth={0.8 * zoomScale}
                strokeDasharray="4,4"
                opacity={viewMode === 'focus' ? 0.75 : 0.45}
              />
            );
          })}
          {yTicks.map((val) => {
            const yPos = centerY - val * scaleY;
            return (
              <line
                key={`grid-y-${val}`}
                x1={vbMinX + 12}
                y1={yPos}
                x2={vbMaxX - 12}
                y2={yPos}
                stroke="#e2e8f0"
                strokeWidth={0.8 * zoomScale}
                strokeDasharray="4,4"
                opacity={viewMode === 'focus' ? 0.75 : 0.45}
              />
            );
          })}

          {/* Reuleaux triangle */}
          <path
            d="M 500 238.92857142857144 Q 125 470 196.47058823529414 791.7857142857142 Q 500 853.22 803.5294117647059 791.7857142857142 Q 875 470 500 238.92857142857144 Z"
            fill="url(#somatoGrad)"
            stroke="#0f172a"
            strokeWidth="3.5"
          />

          {/* Horizontal & Vertical reference extensions */}
          <line
            x1={Math.min(185, vbMinX + 15)}
            y1={centerY}
            x2={Math.max(815, vbMaxX - 15)}
            y2={centerY}
            stroke="#94a3b8"
            strokeWidth="1.4"
            strokeDasharray="5,4"
          />
          <line
            x1={centerX}
            y1={Math.min(238.9, vbMinY + 15)}
            x2={centerX}
            y2={Math.max(821.8, vbMaxY - 15)}
            stroke="#94a3b8"
            strokeWidth="1.4"
            strokeDasharray="5,4"
          />

          {/* Standard Somatotype axes */}
          <line x1={centerX} y1={centerY} x2={centerX} y2="238.9" stroke="#0f172a" strokeWidth="2.5" />
          <line x1={centerX} y1={centerY} x2={centerX} y2="821.8" stroke="#64748b" strokeWidth="1.8" strokeDasharray="6,5" />
          <line x1={centerX} y1={centerY} x2="196.5" y2="791.8" stroke="#0f172a" strokeWidth="2.5" />
          <line x1={centerX} y1={centerY} x2="738" y2="475" stroke="#64748b" strokeWidth="1.8" strokeDasharray="6,5" />
          <line x1={centerX} y1={centerY} x2="803.5" y2="791.8" stroke="#0f172a" strokeWidth="2.5" />
          <line x1={centerX} y1={centerY} x2="262" y2="475" stroke="#64748b" strokeWidth="1.8" strokeDasharray="6,5" />

          {/* Dynamic Y ticks */}
          {yTicks.map((val) => {
            const yPos = centerY - val * scaleY;
            return (
              <g key={`y-tick-${val}`}>
                <line
                  x1={centerX - 7 * zoomScale}
                  y1={yPos}
                  x2={centerX + 7 * zoomScale}
                  y2={yPos}
                  stroke="#0f172a"
                  strokeWidth={1.5 * zoomScale}
                />
                <text
                  x={centerX + 11 * zoomScale}
                  y={yPos + 4.5 * zoomScale}
                  fill="#1e293b"
                  fontSize={12 * zoomScale}
                  fontWeight="700"
                >
                  {val > 0 ? `+${val}` : val}
                </text>
              </g>
            );
          })}

          {/* Dynamic X ticks */}
          {xTicks.map((val) => {
            const xPos = centerX + val * scaleX;
            return (
              <g key={`x-tick-${val}`}>
                <line
                  x1={xPos}
                  y1={centerY - 7 * zoomScale}
                  x2={xPos}
                  y2={centerY + 7 * zoomScale}
                  stroke="#0f172a"
                  strokeWidth={1.5 * zoomScale}
                />
                <text
                  x={xPos}
                  y={centerY + 19 * zoomScale}
                  textAnchor="middle"
                  fill="#1e293b"
                  fontSize={12 * zoomScale}
                  fontWeight="700"
                >
                  {val > 0 ? `+${val}` : val}
                </text>
              </g>
            );
          })}

          <circle cx={centerX} cy={centerY} r={4 * zoomScale} fill="#0f172a" />
          <text
            x={centerX - 10 * zoomScale}
            y={centerY + 16 * zoomScale}
            textAnchor="end"
            fill="#334155"
            fontSize={12.5 * zoomScale}
            fontWeight="bold"
          >
            (0, 0)
          </text>

          <text x="500" y="214" textAnchor="middle" fill="#0f172a" fontSize="18" fontWeight="900" letterSpacing="0.08em">
            MESOMORFIA
          </text>
          <text
            x="160"
            y="826"
            textAnchor="middle"
            fill="#0f172a"
            fontSize="16.5"
            fontWeight="900"
            letterSpacing="0.08em"
            transform="rotate(30, 160, 826)"
          >
            ENDOMORFIA
          </text>
          <text
            x="840"
            y="826"
            textAnchor="middle"
            fill="#0f172a"
            fontSize="16.5"
            fontWeight="900"
            letterSpacing="0.08em"
            transform="rotate(-30, 840, 826)"
          >
            ECTOMORFIA
          </text>

          {/* Target Sport reference marker & clear crisp label */}
          {hasSportTarget && (
            <g>
              <g filter="url(#softGlow)">
                <circle cx={sportScreenX} cy={sportScreenY} r={22 * zoomScale} fill="#2563eb" fillOpacity="0.2" />
                <circle
                  cx={sportScreenX}
                  cy={sportScreenY}
                  r={11 * zoomScale}
                  fill="#ffffff"
                  stroke="#2563eb"
                  strokeWidth={3.8 * zoomScale}
                />
                <circle cx={sportScreenX} cy={sportScreenY} r={5 * zoomScale} fill="#2563eb" />
              </g>
              <g>
                <rect
                  x={Math.round(sportBadgePos.x - sportHalfW * badgeScale)}
                  y={Math.round(sportBadgePos.y - sportHalfH * badgeScale)}
                  width={Math.round(sportRectW * badgeScale)}
                  height={Math.round(sportRectH * badgeScale)}
                  rx={Math.round(7 * badgeScale)}
                  fill="#1d4ed8"
                  stroke="#ffffff"
                  strokeWidth={2 * badgeScale}
                />
                <text
                  x={Math.round(sportBadgePos.x)}
                  y={Math.round(sportBadgePos.y)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#ffffff"
                  fontSize={Number((sportFontSize * badgeScale).toFixed(1))}
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, ui-sans-serif, system-ui, -apple-system, sans-serif"
                  textRendering="geometricPrecision"
                >
                  {sportLabel}
                </text>
              </g>
            </g>
          )}

          {/* Athlete marker & clear crisp label */}
          {hasValidCoords && (
            <g>
              <g filter="url(#softGlow)">
                <circle cx={athleteScreenX} cy={athleteScreenY} r={26 * zoomScale} fill="#dc2626" fillOpacity="0.2" />
                <circle
                  cx={athleteScreenX}
                  cy={athleteScreenY}
                  r={12.5 * zoomScale}
                  fill="#ffffff"
                  stroke="#dc2626"
                  strokeWidth={4 * zoomScale}
                />
                <circle cx={athleteScreenX} cy={athleteScreenY} r={5.5 * zoomScale} fill="#dc2626" />
              </g>
              <g>
                <rect
                  x={Math.round(athBadgePos.x - athHalfW * badgeScale)}
                  y={Math.round(athBadgePos.y - athHalfH * badgeScale)}
                  width={Math.round(athRectW * badgeScale)}
                  height={Math.round(athRectH * badgeScale)}
                  rx={Math.round(8 * badgeScale)}
                  fill="#0f172a"
                  stroke="#ffffff"
                  strokeWidth={2 * badgeScale}
                />
                <text
                  x={Math.round(athBadgePos.x)}
                  y={Math.round(athBadgePos.y)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#ffffff"
                  fontSize={Number((14.5 * badgeScale).toFixed(1))}
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, ui-sans-serif, system-ui, -apple-system, sans-serif"
                  textRendering="geometricPrecision"
                >
                  {athLabel}
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
