import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  LineRuleType,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  WidthType,
  ShadingType,
} from 'docx';
import { Capacitor } from '@capacitor/core';
import { BodyDepths, BodyDimensions, IsakProfile, LandmarkId, Point2D, SlaughterEthnicity, SlaughterMaturationStage } from '../types/anthropometry';
import { computeBodyDimensions } from './geometry';
import {
  buildAthleteSomatotypeDescription,
  classifySomatotypeComponents,
  computeFatFormulas,
  computeFiveComponent,
  computeFourComponent,
  computeSomatotype,
  CONSTANTES,
  FatFormulaResult,
  FiveComponentCalcResult,
  FourComponentCalcResult,
  formatTargetSportDisplayName,
  getEffectiveChronologicalAge,
  SomatotypeCalcResult,
  syncLandmarksFromIsak,
} from './isakCalculations';
import { ExtendedSportProfile } from './mexicoSportsData';
import { computePhv, PhvResult } from './phvCalculations';
import { saveOrShareBlob } from './nativeFileExport';
import { computeSportRanking, ProportionalityIndexId, SportRankingSummary } from './sportRanking';
import { UserEvaluationRecord } from './userFoldersStorage';

export function buildReportFilename(
  athleteName: string | undefined,
  measurementDate: string | undefined,
  extension: 'pdf' | 'docx',
): { filename: string; documentTitle: string } {
  const cleanName = (athleteName || '')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim() || 'Paciente';
  const cleanDate = (measurementDate || '')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '-') || new Date().toISOString().slice(0, 10);
  const documentTitle = `${cleanName}-${cleanDate}`;
  return {
    filename: `${documentTitle}.${extension}`,
    documentTitle,
  };
}

function printPdfBlobInIframe(blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  iframe.src = url;
  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 60000);
  };
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      // Ignore sandboxed print restrictions
    }
    cleanup();
  };
  document.body.appendChild(iframe);
}

export interface MonthlyGroupRow {
  key: keyof IsakProfile;
  label: string;
  unit: string;
  currentValue: string;
}

export interface MonthlyGroup {
  category: string;
  rows: MonthlyGroupRow[];
}

export interface ProportionalityReportItem {
  indexName: string;
  resultValue: string;
  classification: string;
  sports: string[];
}

export interface ReportPayload {
  isakProfile: IsakProfile;
  landmarks: Record<LandmarkId, Point2D>;
  dimensions: BodyDimensions;
  monthlyGroups: MonthlyGroup[];
  historicalRecords?: UserEvaluationRecord[];
  phvData?: PhvResult;
  fourComponent: FourComponentCalcResult;
  selectedFatFormulaId: string;
  selectedFatFormula?: FatFormulaResult;
  slaughterEthnicity?: SlaughterEthnicity;
  slaughterMaturation?: SlaughterMaturationStage;
  sumThreeSkinfolds?: number;
  sumSixSkinfolds?: number;
  fatFormulas?: FatFormulaResult[];
  fiveComponent: FiveComponentCalcResult;
  normalizeKerrToWeight?: boolean;
  proportionalities: ProportionalityReportItem[];
  sportRanking?: SportRankingSummary;
  somatotype: SomatotypeCalcResult;
  selectedSport?: ExtendedSportProfile;
  trialProfileMode?: 'restricted' | 'complete';
}

export interface PngRenderResult {
  dataUrl: string;
  bytes: Uint8Array;
  width: number;
  height: number;
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] || "";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
/**
* Renderiza la silueta antropométrica 2D en papel milimetrado sobre un Canvas de alta resolución
*/
export function renderSilhouetteToPng(
  landmarks: Record<LandmarkId, Point2D>,
  dims: BodyDimensions,
  _isakProfile: IsakProfile,
): PngRenderResult {
  const width = 760;
  const height = 960;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return {
    dataUrl: "data:image/png;base64,",
    bytes: new Uint8Array(),
    width,
    height
  };
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  const scale = 840 / (Math.max(175, dims.totalHeight || landmarks.N.y || 175) + 15);
  const originX = width / 2;
  const originY = 895;
  const toX = (cmX: number) => originX + cmX * scale;
  const toY = (cmY: number) => originY - cmY * scale;
  const minCmX = Math.floor(-380 / scale);
  const maxCmX = Math.ceil(380 / scale);
  const maxCmY = Math.ceil(originY / scale);
  ctx.strokeStyle = "rgba(2, 132, 199, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = Math.floor(minCmX / 5) * 5; x <= maxCmX; x += 5) {
    if (x % 25 === 0) continue;
    const sx = toX(x);
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, height);
  }
  for (let y = 0; y <= maxCmY; y += 5) {
    if (y % 25 === 0) continue;
    const sy = toY(y);
    ctx.moveTo(0, sy);
    ctx.lineTo(width, sy);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(3, 105, 161, 0.30)";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let x = Math.floor(minCmX / 25) * 25; x <= maxCmX; x += 25) {
    const sx = toX(x);
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, height);
  }
  for (let y = 0; y <= maxCmY; y += 25) {
    const sy = toY(y);
    ctx.moveTo(0, sy);
    ctx.lineTo(width, sy);
  }
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = "rgba(2, 132, 199, 0.55)";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(originX, 24);
  ctx.lineTo(originX, originY);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(30, originY);
  ctx.lineTo(730, originY);
  ctx.stroke();
  const pts = landmarks;
  const sN = {
    x: toX(pts.N.x),
    y: toY(pts.N.y)
  };
  const sA = {
    x: toX(pts.A.x),
    y: toY(pts.A.y)
  };
  const sB = {
    x: toX(pts.B.x),
    y: toY(pts.B.y)
  };
  const sC = {
    x: toX(pts.C.x),
    y: toY(pts.C.y)
  };
  const sD = {
    x: toX(pts.D.x),
    y: toY(pts.D.y)
  };
  const sE = {
    x: toX(pts.E.x),
    y: toY(pts.E.y)
  };
  const sF = {
    x: toX(pts.F.x),
    y: toY(pts.F.y)
  };
  const sG = {
    x: toX(pts.G.x),
    y: toY(pts.G.y)
  };
  const sH = {
    x: toX(pts.H.x),
    y: toY(pts.H.y)
  };
  const sI = {
    x: toX(pts.I.x),
    y: toY(pts.I.y)
  };
  const sJ = {
    x: toX(pts.J.x),
    y: toY(pts.J.y)
  };
  const sML = {
    x: toX(pts.M_L.x),
    y: toY(pts.M_L.y)
  };
  const sMR = {
    x: toX(pts.M_R.x),
    y: toY(pts.M_R.y)
  };
  const sK = {
    x: toX(pts.K.x),
    y: toY(pts.K.y)
  };
  const sL = {
    x: toX(pts.L.x),
    y: toY(pts.L.y)
  };
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(sA.x, sA.y);
  ctx.lineTo(sB.x, sB.y);
  ctx.lineTo(sD.x, sD.y);
  ctx.lineTo(sC.x, sC.y);
  ctx.closePath();
  ctx.stroke();
  const shoulderMidY = (sA.y + sB.y) / 2;
  const shoulderMidX = (sA.x + sB.x) / 2;
  const headRadiusPx = Math.abs(shoulderMidY - sN.y) / 2;
  const headCenterY = (sN.y + shoulderMidY) / 2;
  ctx.beginPath();
  ctx.arc(shoulderMidX, headCenterY, headRadiusPx, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sA.x, sA.y);
  ctx.lineTo(sE.x, sE.y);
  ctx.lineTo(sG.x, sG.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sB.x, sB.y);
  ctx.lineTo(sF.x, sF.y);
  ctx.lineTo(sH.x, sH.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sC.x, sC.y);
  ctx.lineTo(sI.x, sI.y);
  ctx.lineTo(sML.x, sML.y);
  ctx.lineTo(sK.x, sK.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sD.x, sD.y);
  ctx.lineTo(sJ.x, sJ.y);
  ctx.lineTo(sMR.x, sMR.y);
  ctx.lineTo(sL.x, sL.y);
  ctx.stroke();
  [{
    label: "N",
    ...sN
  }, {
    label: "A",
    ...sA
  }, {
    label: "B",
    ...sB
  }, {
    label: "C",
    ...sC
  }, {
    label: "D",
    ...sD
  }, {
    label: "E",
    ...sE
  }, {
    label: "F",
    ...sF
  }, {
    label: "G",
    ...sG
  }, {
    label: "H",
    ...sH
  }, {
    label: "I",
    ...sI
  }, {
    label: "J",
    ...sJ
  }, {
    label: "M",
    ...sML
  }, {
    label: "M",
    ...sMR
  }, {
    label: "K",
    ...sK
  }, {
    label: "L",
    ...sL
  }].forEach(n => {
    ctx.beginPath();
    ctx.arc(n.x, n.y, 12.5, 0, Math.PI * 2);
    ctx.fillStyle = "#0284c7";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(n.label, n.x, n.y + .5);
  });
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("Silueta Antropométrica 2D · Papel Milimetrado (1 cuadro = 5 cm)", 20, 16);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 758, 958);
  const dataUrl = canvas.toDataURL("image/png");
  return {
    dataUrl,
    bytes: dataUrlToUint8Array(dataUrl),
    width,
    height
  };
}
/**
* Renderiza la Somatocarta 2D oficial de Heath-Carter en un Canvas de alta resolución
*/
export function renderSomatochartToPng(
  somatotype: SomatotypeCalcResult,
  selectedSport?: ExtendedSportProfile,
): PngRenderResult {
  const centerX = 500;
  const centerY = 607.5;
  const scaleX = 50.588235;
  const scaleY = 30.714286;

  const athX = somatotype?.x ?? 0;
  const athY = somatotype?.y ?? 0;
  const athScreenX = centerX + athX * scaleX;
  const athScreenY = centerY - athY * scaleY;
  const hasValidCoords =
    somatotype?.isComplete !== false &&
    somatotype?.classification !== "Esperando datos" &&
    typeof somatotype?.x === "number" &&
    typeof somatotype?.y === "number" &&
    !isNaN(somatotype.x) &&
    !isNaN(somatotype.y);

  const hasSportTarget =
    Boolean(selectedSport) &&
    typeof selectedSport?.targetEndo === "number" &&
    typeof selectedSport?.targetMeso === "number" &&
    typeof selectedSport?.targetEcto === "number";
  const sportX = hasSportTarget
    ? Number((selectedSport!.targetEcto - selectedSport!.targetEndo).toFixed(2))
    : 0;
  const sportY = hasSportTarget
    ? Number((2 * selectedSport!.targetMeso - (selectedSport!.targetEndo + selectedSport!.targetEcto)).toFixed(2))
    : 0;
  const sportScreenX = centerX + sportX * scaleX;
  const sportScreenY = centerY - sportY * scaleY;

  const somatotypeDistance =
    hasValidCoords && hasSportTarget
      ? Math.sqrt(Math.pow(athX - sportX, 2) + Math.pow(athY - sportY, 2)).toFixed(2)
      : null;

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  const athLabel = `Atleta (${athX > 0 ? "+" : ""}${athX.toFixed(1)}, ${athY > 0 ? "+" : ""}${athY.toFixed(1)})`;
  const athRectW = Math.max(158, athLabel.length * 8.6 + 24);
  const athRectH = 32;
  const athHalfW = athRectW / 2;
  const athHalfH = athRectH / 2;

  const rawSportName = selectedSport ? formatTargetSportDisplayName(selectedSport) || "Objetivo" : "Objetivo";
  const sportLabel = rawSportName.length > 38 ? `${rawSportName.slice(0, 36)}…` : rawSportName;
  const sportFontSize = sportLabel.length > 32 ? 11.5 : sportLabel.length > 22 ? 12.5 : 14;
  const sportRectW = Math.max(138, Math.min(360, sportLabel.length * (sportFontSize * 0.58) + 30));
  const sportRectH = 30;
  const sportHalfW = sportRectW / 2;
  const sportHalfH = sportRectH / 2;

  let vbMinX = 65;
  let vbMaxX = 935;
  let vbMinY = 175;
  let vbMaxY = 880;

  if (hasValidCoords) {
    vbMinX = Math.min(vbMinX, athScreenX - (athHalfW + 36));
    vbMaxX = Math.max(vbMaxX, athScreenX + (athHalfW + 36));
    vbMinY = Math.min(vbMinY, athScreenY - 95);
    vbMaxY = Math.max(vbMaxY, athScreenY + 95);
  }
  if (hasSportTarget) {
    vbMinX = Math.min(vbMinX, sportScreenX - (sportHalfW + 36));
    vbMaxX = Math.max(vbMaxX, sportScreenX + (sportHalfW + 36));
    vbMinY = Math.min(vbMinY, sportScreenY - 95);
    vbMaxY = Math.max(vbMaxY, sportScreenY + 95);
  }

  const initialW = vbMaxX - vbMinX;
  const zoomScale = clamp(initialW / 870, 0.58, 1.35);
  const badgeScale = clamp(initialW / 870, 0.85, 1.18);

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
    pointObstacles.push({ x: athScreenX, y: athScreenY, hw: 30 * zoomScale, hh: 30 * zoomScale, weight: 10000 });
  }
  if (hasSportTarget) {
    pointObstacles.push({ x: sportScreenX, y: sportScreenY, hw: 26 * zoomScale, hh: 26 * zoomScale, weight: 10000 });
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
        candidates.push({
          x: anchorX + dxDir * minOffX * mult,
          y: anchorY + dyDir * minOffY * mult,
          distRank: ring * 10 + idx,
        });
      });
    }

    let best = candidates[0];
    let bestCost = Infinity;
    const allObs = [...pointObstacles, ...extraObstacles, ...softRefObstacles];

    for (const cand of candidates) {
      let cost = cand.distRank * 3;
      if (cand.x < vbMinX + padX || cand.x > vbMaxX - padX || cand.y < vbMinY + padY || cand.y > vbMaxY - padY) {
        cost += 600;
      }
      if (Math.abs(cand.x - centerX) < scaledHw + 14) cost += 90;
      if (Math.abs(cand.y - centerY) < scaledHh + 14) cost += 90;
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

  const dxBetween = athScreenX - sportScreenX;
  const dyBetween = athScreenY - sportScreenY;
  const preferAthY = hasSportTarget ? (dyBetween <= 0 ? -1 : 1) : athScreenY > vbMinY + 95 ? -1 : 1;
  const preferAthX = hasSportTarget ? (dxBetween <= 0 ? -1 : 1) : athScreenX > centerX ? 1 : -1;

  const athBadgePos = hasValidCoords
    ? pickBestBadgePosition(athScreenX, athScreenY, athHalfW, athHalfH, preferAthY, preferAthX, [])
    : { x: athScreenX, y: athScreenY - 56 };

  const athBadgeObstacle: ObstacleBox[] = hasValidCoords
    ? [{ x: athBadgePos.x, y: athBadgePos.y, hw: (athHalfW + 8) * badgeScale, hh: (athHalfH + 8) * badgeScale, weight: 10000 }]
    : [];

  const preferSportY = hasValidCoords ? -preferAthY : sportScreenY < vbMaxY - 95 ? 1 : -1;
  const preferSportX = hasValidCoords ? -preferAthX : sportScreenX > centerX ? 1 : -1;

  const sportBadgePos = hasSportTarget
    ? pickBestBadgePosition(sportScreenX, sportScreenY, sportHalfW, sportHalfH, preferSportY, preferSportX, athBadgeObstacle)
    : { x: sportScreenX, y: sportScreenY + 56 };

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
  const dpr = 2;
  const width = vbW * dpr;
  const height = vbH * dpr;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { dataUrl: "data:image/png;base64,", bytes: new Uint8Array(), width, height };
  }

  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, vbW, vbH);
  ctx.save();
  ctx.translate(-vbMinX, -vbMinY);

  // Subtle dynamic grid reference lines matching SVG
  const minCoordX = Math.ceil((vbMinX + 25 - centerX) / scaleX);
  const maxCoordX = Math.floor((vbMaxX - 25 - centerX) / scaleX);
  const xTicks: number[] = [];
  for (let v = minCoordX; v <= maxCoordX; v++) {
    if (v !== 0 && v % 2 === 0) xTicks.push(v);
  }
  const minCoordY = Math.ceil((centerY - (vbMaxY - 25)) / scaleY);
  const maxCoordY = Math.floor((centerY - (vbMinY + 25)) / scaleY);
  const yTicks: number[] = [];
  for (let v = minCoordY; v <= maxCoordY; v++) {
    if (v !== 0 && v % 2 === 0) yTicks.push(v);
  }

  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(226, 232, 240, 0.7)";
  ctx.lineWidth = 0.8 * zoomScale;
  xTicks.forEach(val => {
    const xPos = centerX + val * scaleX;
    ctx.beginPath();
    ctx.moveTo(xPos, vbMinY + 12);
    ctx.lineTo(xPos, vbMaxY - 12);
    ctx.stroke();
  });
  yTicks.forEach(val => {
    const yPos = centerY - val * scaleY;
    ctx.beginPath();
    ctx.moveTo(vbMinX + 12, yPos);
    ctx.lineTo(vbMaxX - 12, yPos);
    ctx.stroke();
  });
  ctx.restore();

  // Reuleaux triangle
  const grad = ctx.createRadialGradient(centerX, 582.5, 30, centerX, 582.5, 390);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.75, "#f8fafc");
  grad.addColorStop(1, "#f1f5f9");
  ctx.beginPath();
  ctx.moveTo(500, 238.92857142857144);
  ctx.quadraticCurveTo(125, 470, 196.47058823529414, 791.7857142857142);
  ctx.quadraticCurveTo(500, 853.22, 803.5294117647059, 791.7857142857142);
  ctx.quadraticCurveTo(875, 470, 500, 238.92857142857144);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#0f172a";
  ctx.stroke();

  // Reference axis extensions
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "#94a3b8";
  ctx.beginPath();
  ctx.moveTo(Math.min(185, vbMinX + 15), centerY);
  ctx.lineTo(Math.max(815, vbMaxX - 15), centerY);
  ctx.moveTo(centerX, Math.min(238.9, vbMinY + 15));
  ctx.lineTo(centerX, Math.max(821.8, vbMaxY - 15));
  ctx.stroke();
  ctx.restore();

  // Main Somatotype axes
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#0f172a";
  ctx.beginPath();
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(centerX, 238.9);
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(196.5, 791.8);
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(803.5, 791.8);
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#64748b";
  ctx.beginPath();
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(centerX, 821.8);
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(738, 475);
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(262, 475);
  ctx.stroke();
  ctx.restore();

  // Dynamic ticks
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.5 * zoomScale;
  ctx.fillStyle = "#1e293b";
  ctx.font = `700 ${Number((12 * zoomScale).toFixed(1))}px sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  yTicks.forEach(val => {
    const yPos = centerY - val * scaleY;
    ctx.beginPath();
    ctx.moveTo(centerX - 7 * zoomScale, yPos);
    ctx.lineTo(centerX + 7 * zoomScale, yPos);
    ctx.stroke();
    ctx.fillText(val > 0 ? `+${val}` : String(val), centerX + 11 * zoomScale, yPos);
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  xTicks.forEach(val => {
    const xPos = centerX + val * scaleX;
    ctx.beginPath();
    ctx.moveTo(xPos, centerY - 7 * zoomScale);
    ctx.lineTo(xPos, centerY + 7 * zoomScale);
    ctx.stroke();
    ctx.fillText(val > 0 ? `+${val}` : String(val), xPos, centerY + 11 * zoomScale);
  });

  ctx.beginPath();
  ctx.arc(centerX, centerY, 4 * zoomScale, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.fillStyle = "#334155";
  ctx.font = `bold ${Number((12.5 * zoomScale).toFixed(1))}px sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillText("(0, 0)", centerX - 10 * zoomScale, centerY + 8 * zoomScale);

  ctx.fillStyle = "#0f172a";
  ctx.font = "900 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MESOMORFIA", 500, 210);
  ctx.save();
  ctx.translate(160, 826);
  ctx.rotate((30 * Math.PI) / 180);
  ctx.font = "900 16.5px sans-serif";
  ctx.fillText("ENDOMORFIA", 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(840, 826);
  ctx.rotate((-30 * Math.PI) / 180);
  ctx.font = "900 16.5px sans-serif";
  ctx.fillText("ECTOMORFIA", 0, 0);
  ctx.restore();

  // Target Sport marker & non-overlapping crisp badge
  if (hasSportTarget) {
    ctx.beginPath();
    ctx.arc(sportScreenX, sportScreenY, 22 * zoomScale, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(37, 99, 235, 0.2)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sportScreenX, sportScreenY, 11 * zoomScale, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3.8 * zoomScale;
    ctx.strokeStyle = "#2563eb";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sportScreenX, sportScreenY, 5 * zoomScale, 0, Math.PI * 2);
    ctx.fillStyle = "#2563eb";
    ctx.fill();

    const bx = Math.round(sportBadgePos.x - sportHalfW * badgeScale);
    const by = Math.round(sportBadgePos.y - sportHalfH * badgeScale);
    const bw = Math.round(sportRectW * badgeScale);
    const bh = Math.round(sportRectH * badgeScale);
    ctx.fillStyle = "#1d4ed8";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2 * badgeScale;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, Math.round(7 * badgeScale));
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${Number((sportFontSize * badgeScale).toFixed(1))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sportLabel, Math.round(sportBadgePos.x), Math.round(sportBadgePos.y));
  }

  // Athlete marker & non-overlapping crisp badge
  if (hasValidCoords) {
    ctx.beginPath();
    ctx.arc(athScreenX, athScreenY, 26 * zoomScale, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(220, 38, 38, 0.2)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(athScreenX, athScreenY, 12.5 * zoomScale, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 4 * zoomScale;
    ctx.strokeStyle = "#dc2626";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(athScreenX, athScreenY, 5.5 * zoomScale, 0, Math.PI * 2);
    ctx.fillStyle = "#dc2626";
    ctx.fill();

    const bx = Math.round(athBadgePos.x - athHalfW * badgeScale);
    const by = Math.round(athBadgePos.y - athHalfH * badgeScale);
    const bw = Math.round(athRectW * badgeScale);
    const bh = Math.round(athRectH * badgeScale);
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2 * badgeScale;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, Math.round(8 * badgeScale));
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${Number((14.5 * badgeScale).toFixed(1))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(athLabel, Math.round(athBadgePos.x), Math.round(athBadgePos.y));
  }

  ctx.restore();

  // SDD corner badge in top-left (outside points, matching header chip)
  if (somatotypeDistance) {
    const sddText = `SDD d = ${somatotypeDistance}`;
    ctx.font = "bold 12px monospace";
    const chipW = Math.max(96, ctx.measureText(sddText).width + 20);
    ctx.fillStyle = "#eef2ff";
    ctx.strokeStyle = "#c7d2fe";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 14, chipW, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3730a3";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sddText, 14 + chipW / 2, 26);
  }

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, vbW - 2, vbH - 2);

  const dataUrl = canvas.toDataURL("image/png");
  return {
    dataUrl,
    bytes: dataUrlToUint8Array(dataUrl),
    width,
    height,
  };
}
export const LEVEL_1_MEASURE_KEYS: (keyof IsakProfile)[] = ["bodyMass", "stature", "triceps", "subscapular", "biceps", "iliacCrest", "supraspinale", "abdominal", "frontThigh", "medialCalf", "armRelaxedGirth", "armFlexedGirth", "waistGirth", "hipGirth", "calfGirth", "humeral", "femoral"];
export const LEVEL_2_ONLY_KEYS: (keyof IsakProfile)[] = ["sittingHeight", "sittingShoulderHeight", "benchHeight", "legLength", "armSpan", "pectoral", "axillary", "headGirth", "neckGirth", "forearmGirth", "wristGirth", "chestGirth", "thighGlutealGirth", "thighMidGirth", "ankleGirth", "acromialeRadiale", "radialeStylion", "midstylionDactylion", "iliospinaleHeight", "trochantericHeight", "trochTibialeLat", "tibialeLatHeight", "tibMedSphyrionTib", "ilioTibialeMed", "biacromial", "apAbdominal", "biiliocristal", "footLength", "transverseChest", "apChest", "biestyloid", "ankleBreadth", "handBreadth", "bitrochanteric"];
export function filterProfileByMode(profile: IsakProfile, mode: 'restricted' | 'complete'): IsakProfile {
  if (mode === "complete") return profile;
  const filtered: IsakProfile = {
    ...profile
  };
  LEVEL_2_ONLY_KEYS.forEach(key => {
    (filtered as unknown as Record<string, number>)[key] = 0;
  });
  return filtered;
}
export function getEffectiveAgeYears(p: IsakProfile): number {
  return getEffectiveChronologicalAge(p);
}
export function buildCanonicalReportContent(data: ReportPayload) {
  const {
    monthlyGroups,
    selectedFatFormulaId,
    selectedSport
  } = data;
  const profileMode = data.trialProfileMode || "restricted";
  const hasEnteredLevel2Data = LEVEL_2_ONLY_KEYS.some(key => Number(data.isakProfile[key] || 0) > 0);
  const effectiveMode: 'restricted' | 'complete' = profileMode === "complete" || hasEnteredLevel2Data ? "complete" : "restricted";
  const isRestricted = effectiveMode === "restricted";
  const p = filterProfileByMode(data.isakProfile, effectiveMode);
  const hasAnyMeasure = (isRestricted ? LEVEL_1_MEASURE_KEYS : [...LEVEL_1_MEASURE_KEYS, ...LEVEL_2_ONLY_KEYS]).some(key => Number(p[key] || 0) > 0);
  const ageYears = getEffectiveChronologicalAge(p);
  const hasAnyProfileMeta = Boolean(p.athleteName?.trim() || p.evaluatorName?.trim() || p.sport?.trim() || p.measurementDate?.trim() || p.birthDate?.trim() || p.evaluationNumber?.trim() || ageYears > 0);
  const historyAll = data.historicalRecords || [];
  const hasHistory = historyAll.length > 0;
  const hasAnyData = hasAnyProfileMeta || hasAnyMeasure || hasHistory;
  const effectiveLandmarks = isRestricted ? syncLandmarksFromIsak(p) : data.landmarks;
  const effectiveDimensions = isRestricted ? computeBodyDimensions(effectiveLandmarks, {
    torsoDepth: data.dimensions.torsoDepth || 22,
    headDepth: data.dimensions.headDepth || 20,
    limbThickness: data.dimensions.limbThickness || 8
  }) : data.dimensions;
  const headerSubtitle = hasAnyData ? `Análisis de la Composición Corporal y Proporcionalidad en el Deporte · ${isRestricted ? "Perfil Restringido (Nivel 1)" : "Perfil Completo (Nivel 1 y Nivel 2)"}` : "Análisis de la Composición Corporal y Proporcionalidad en el Deporte.";
  const todayStr = new Date().toLocaleDateString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  const athleteNameLabel = p.athleteName?.trim() || "";
  const sexLabel = hasAnyData ? p.sex === "F" ? "Femenino" : "Masculino" : "";
  const sexNarrative = p.sex === "F" ? "Mujer" : "Hombre";
  const ageLabel = p.age > 0 ? `${p.age} años` : ageYears > 0 ? `${ageYears} años` : "";
  const massLabel = p.bodyMass > 0 ? `${Number(p.bodyMass)} kg` : "";
  const statureLabel = p.stature > 0 ? `${Number(p.stature)} cm` : "";
  const statureMLabel = p.stature > 0 ? `${(p.stature / 100).toFixed(2)} m` : "";
  const evalDateLabel = p.measurementDate?.trim() || "";
  const birthDateLabel = p.birthDate?.trim() || "";
  let autoEvaluationNumber = 1;
  if (historyAll.length > 0) {
    const matchIdx = evalDateLabel ? historyAll.findIndex(r => (r.evaluationDate || r.savedAt.slice(0, 10)) === evalDateLabel) : -1;
    autoEvaluationNumber = matchIdx >= 0 ? matchIdx + 1 : historyAll.length + 1;
  }
  const explicitEvalNum = Number(p.evaluationNumber || 0);
  const evaluationNumberLabel = explicitEvalNum > 0 ? String(explicitEvalNum) : hasHistory ? String(autoEvaluationNumber) : "";
  const evaluatorNameLabel = p.evaluatorName?.trim() || "";
  const sportLabel = p.sport?.trim() || "";
  const hasSilhouette = !isRestricted && p.stature > 0;
  const silhouetteDimensionsRows: string[][] = [];
  if (hasSilhouette) {
    silhouetteDimensionsRows.push(["N – M", "Estatura total", `${Number(p.stature)} cm`]);
    if (!isRestricted) {
      if (p.biacromial > 0) silhouetteDimensionsRows.push(["A – B", "Ancho de hombros (Biacromial)", `${p.biacromial} cm`]);
      if (p.sittingHeight > 0) silhouetteDimensionsRows.push(["A – C", "Altura del torso / tronco", `${effectiveDimensions.torsoHeight} cm${p.sittingHeightEstimated ? " (Talla sentado ESTIMADA)" : ""}`]);
      if (p.biiliocristal > 0) silhouetteDimensionsRows.push(["C – D", "Ancho de cadera (Biiliocristal)", `${p.biiliocristal} cm`]);
      if (p.acromialeRadiale > 0) silhouetteDimensionsRows.push(["A – E / B – F", "Longitud de brazo (Acromial–Radial)", `${p.acromialeRadiale} cm`]);
      if (p.radialeStylion > 0) silhouetteDimensionsRows.push(["E – G / F – H", "Longitud de antebrazo (Radial–Estiloidea)", `${p.radialeStylion} cm`]);
      if (p.trochTibialeLat > 0) silhouetteDimensionsRows.push(["C – I / D – J", "Longitud de muslo (Trocantérea–Tibial)", `${p.trochTibialeLat} cm`]);
      if (p.tibialeLatHeight > 0) silhouetteDimensionsRows.push(["I – M / J – M", "Longitud de pierna (Tibial–Maleolar)", `${p.tibialeLatHeight} cm`]);
      if (p.footLength > 0) silhouetteDimensionsRows.push(["M – K / M – L", "Longitud del pie", `${p.footLength} cm`]);
    }
  }
  const hasMonthly = hasAnyMeasure || hasHistory;
  const historyList = historyAll.slice(-6);
  const slotProfiles: { dateLabel: string; profile: IsakProfile | null }[] = [];
  for (let i = 0; i < 6; i++) if (i < historyList.length) slotProfiles.push({
    dateLabel: historyList[i].evaluationDate || historyList[i].savedAt.slice(0, 10),
    profile: filterProfileByMode(historyList[i].isakProfile, effectiveMode)
  });else if (i === 0 && historyList.length === 0 && hasAnyMeasure) slotProfiles.push({
    dateLabel: evalDateLabel,
    profile: p
  });else slotProfiles.push({
    dateLabel: "",
    profile: null
  });
  if (historyList.length > 0 && historyList.length < 6 && hasAnyMeasure) {
    const lastHistDate = historyList[historyList.length - 1].evaluationDate;
    if (evalDateLabel && evalDateLabel !== lastHistDate) slotProfiles[historyList.length] = {
      dateLabel: evalDateLabel,
      profile: p
    };
  }
  const getSlotVal = (slotIdx: number, key: keyof IsakProfile) => {
    const prof = slotProfiles[slotIdx]?.profile;
    if (!prof || !key) return "";
    const v = Number(prof[key] || 0);
    return v > 0 ? String(v) : "";
  };
  const getSum3 = (prof: IsakProfile | null) => {
    if (!prof) return "";
    if (!(prof.subscapular > 0 && prof.supraspinale > 0 && prof.abdominal > 0)) return "";
    const v = Number(((prof.subscapular || 0) + (prof.supraspinale || 0) + (prof.abdominal || 0)).toFixed(1));
    return v > 0 ? String(v) : "";
  };
  const getSum6 = (prof: IsakProfile | null) => {
    if (!prof) return "";
    if (!(prof.triceps > 0 && prof.subscapular > 0 && prof.supraspinale > 0 && prof.abdominal > 0 && prof.frontThigh > 0 && prof.medialCalf > 0)) return "";
    const v = Number(((prof.triceps || 0) + (prof.subscapular || 0) + (prof.supraspinale || 0) + (prof.abdominal || 0) + (prof.frontThigh || 0) + (prof.medialCalf || 0)).toFixed(1));
    return v > 0 ? String(v) : "";
  };
  const getSum8 = (prof: IsakProfile | null) => {
    if (!prof) return "";
    if (!(prof.triceps > 0 && prof.subscapular > 0 && prof.biceps > 0 && prof.iliacCrest > 0 && prof.supraspinale > 0 && prof.abdominal > 0 && prof.frontThigh > 0 && prof.medialCalf > 0)) return "";
    const v = Number(((prof.triceps || 0) + (prof.subscapular || 0) + (prof.biceps || 0) + (prof.iliacCrest || 0) + (prof.supraspinale || 0) + (prof.abdominal || 0) + (prof.frontThigh || 0) + (prof.medialCalf || 0)).toFixed(1));
    return v > 0 ? String(v) : "";
  };
  const monthlyTableRows: { cells: string[]; isGroupHeader?: boolean }[] = [];
  if (hasMonthly) {
    monthlyTableRows.push({
      cells: ["Fecha de evaluación", ...slotProfiles.map(s => s.dateLabel)]
    });
    monthlyGroups.forEach(group => {
      if (group.rows.length === 0) return;
      monthlyTableRows.push({
        cells: [group.category.toUpperCase(), "", "", "", "", "", ""],
        isGroupHeader: true
      });
      group.rows.forEach(r => {
        const labelWithUnit = r.unit && r.unit !== "—" ? `${r.label} (${r.unit})` : r.label;
        monthlyTableRows.push({
          cells: [labelWithUnit, ...slotProfiles.map((_, idx) => getSlotVal(idx, r.key))]
        });
      });
    });
    monthlyTableRows.push({
      cells: ["SUMATORIAS DE PLIEGUES", "", "", "", "", "", ""],
      isGroupHeader: true
    });
    const sum6Label = "Suma 6 pliegues (mm)";
    const sum8Label = "Suma 8 pliegues (mm)";
    monthlyTableRows.push({
      cells: ["Suma 3 pliegues (mm)", ...slotProfiles.map(s => getSum3(s.profile))]
    }, {
      cells: [sum6Label, ...slotProfiles.map(s => getSum6(s.profile))]
    }, {
      cells: [sum8Label, ...slotProfiles.map(s => getSum8(s.profile))]
    });
  }
  const computedVpc = !isRestricted ? computePhv({
    sex: p.sex === "F" ? "F" : "M",
    age: ageYears,
    stature: p.stature,
    sittingHeight: p.sittingHeight,
    legLength: p.stature > 0 && p.sittingHeight > 0 ? Number(Math.max(0, p.stature - p.sittingHeight).toFixed(1)) : 0,
    bodyMass: p.bodyMass,
    measurementDate: p.measurementDate,
    birthDate: p.birthDate
  }) : null;
  const hasVpc = Boolean(!isRestricted && computedVpc && computedVpc.isValid);
  const vpcOutOfRangeNote = !isRestricted && computedVpc?.isAgeOutOfRange ? (computedVpc.errorMessage || "Maturity offset solo válido de 8 a 18 años") : "";
  const vpcRows: string[][] = [];
  if (hasVpc && computedVpc) {
    const phvOffsetFormatted = computedVpc.maturityOffset > 0 ? `+${computedVpc.maturityOffset} años (Post-pico)` : computedVpc.maturityOffset === 0 ? "0.0 años (En pico)" : `${computedVpc.maturityOffset} años (Pre-pico)`;
    const sitEstTag = p.sittingHeightEstimated ? " (ESTIMADA)" : "";
    vpcRows.push(
      ["Maturity Offset (PHV)", `${phvOffsetFormatted} (± 0.57 años)`],
      ["Edad Estimada al VPC (APHV)", `${computedVpc.predictedPhvAge} años (± 0.57 años)`],
      ["Talla Sentado / Long. Piernas", `${computedVpc.sittingHeight} cm${sitEstTag} / ${computedVpc.legLength} cm`],
      ["Clasificación Estimada (no es diagnóstico)", computedVpc.statusBadge],
      ["Error Estándar e Interpretación", `${computedVpc.statusDescription} Error estándar del método: ± 0.57 años. Es una estimación, no un diagnóstico.`]
    );
  }
  const safeText = (txt: string) => txt.replace(/Σ\s*/g, "Suma ").replace(/\u2212/g, "-").replace(/≥/g, ">=").replace(/≤/g, "<=");
  const isSlaughterMode = selectedFatFormulaId === "slaughter";
  const effectiveSelectedFat = computeFatFormulas(p, data.slaughterEthnicity || "white", data.slaughterMaturation || "auto").find(f => f.id === selectedFatFormulaId);
  const useCustomFat = selectedFatFormulaId !== "faulkner" && Boolean(effectiveSelectedFat?.isAvailable && effectiveSelectedFat?.applicable);
  const customFatPercent = useCustomFat ? effectiveSelectedFat?.fatPercent : void 0;
  const customMethodName = useCustomFat && effectiveSelectedFat ? `${effectiveSelectedFat.name} (${effectiveSelectedFat.equationType})` : void 0;
  const requireCustomFat = Boolean(selectedFatFormulaId && selectedFatFormulaId !== "faulkner" && !isSlaughterMode);
  const customMissingFields = requireCustomFat && effectiveSelectedFat && !useCustomFat
    ? (effectiveSelectedFat.applicable ? effectiveSelectedFat.missingSkinfolds : [effectiveSelectedFat.reasonNotApplicable || "Fórmula no aplicable"])
    : [];
  const leeActivated = !isRestricted && !isSlaughterMode && Boolean(data.fourComponent.useLeeFormula);
  const profileFor4C = isRestricted ? {
    ...p,
    biestyloid: data.isakProfile.biestyloid > 0 ? data.isakProfile.biestyloid : p.biestyloid,
    thighMidGirth: isSlaughterMode && data.isakProfile.thighMidGirth > 0 ? data.isakProfile.thighMidGirth : p.thighMidGirth
  } : p;
  const effectiveFourComponent = computeFourComponent(profileFor4C, customFatPercent, customMethodName, leeActivated, data.fourComponent.leeResult?.ethnicity || "caucasian", void 0, isSlaughterMode, requireCustomFat, customMissingFields);
  const leeAvailable = Boolean(!isSlaughterMode && leeActivated && effectiveFourComponent.leeResult?.isAvailable);
  let selectedFatLabel = "Faulkner (Suma 4)";
  if (useCustomFat && effectiveSelectedFat) {
    if (isSlaughterMode && effectiveSelectedFat.slaughterMeta) {
      const sMeta = effectiveSelectedFat.slaughterMeta;
      const tannerTxt = sMeta.intercept !== void 0 ? ` · ${sMeta.stageLabel} (${sMeta.tannerLabel}, I=${sMeta.intercept})` : "";
      selectedFatLabel = safeText(`Slaughter et al. (1988) (${effectiveSelectedFat.equationType}${tannerTxt})`);
    } else {
      const densText = effectiveSelectedFat.bodyDensity ? ` · D = ${effectiveSelectedFat.bodyDensity}` : "";
      selectedFatLabel = safeText(`${effectiveSelectedFat.name} (${effectiveSelectedFat.equationType}${densText})`);
    }
  } else if (selectedFatFormulaId && selectedFatFormulaId !== "faulkner" && effectiveSelectedFat) {
    selectedFatLabel = isSlaughterMode
      ? safeText(`${effectiveSelectedFat.name} (pendiente Tríceps/Subescapular)`)
      : !effectiveSelectedFat.applicable
        ? safeText(`${effectiveSelectedFat.name} (${effectiveSelectedFat.reasonNotApplicable || "No aplica"})`)
        : effectiveSelectedFat.missingAge
          ? safeText(`${effectiveSelectedFat.name} (Faltan: ${effectiveSelectedFat.missingSkinfolds.join(", ")})`)
          : safeText(`${effectiveSelectedFat.name} (faltan pliegues: ${effectiveSelectedFat.missingSkinfolds.join(", ")})`);
  }
  const ethnicityLabels: Record<string, string> = {
    caucasian: "Caucásico (0)",
    african: "Afrodescendiente (+1.1)",
    asian: "Asiático (-2.0)"
  };
  const muscleMethodLabel = isSlaughterMode
    ? "Poortmans et al. (2005)"
    : leeAvailable && effectiveFourComponent.leeResult
      ? `Fórmula de Lee (2000) · Etnia: ${ethnicityLabels[effectiveFourComponent.leeResult.ethnicity] || effectiveFourComponent.leeResult.ethnicity}`
      : "Sustracción 4C (100% - Grasa - Ósea - Residual)";
  const boneMethodLabel = isSlaughterMode ? "Von Döbeln (modificada por Rocha, 1975)" : "Ecuación de Rocha";
  const wurchPct = p.sex === "F" ? CONSTANTES.MODELO_4C.WURCH_1974.RESIDUAL_MUJERES_PORC : CONSTANTES.MODELO_4C.WURCH_1974.RESIDUAL_HOMBRES_PORC;
  const residualMethodLabel = isSlaughterMode ? "Por Diferencia (Peso - Grasa - Muscular - Ósea)" : `Constante de Würch (${wurchPct}%)`;
  const bodyMassVal = Number(p.bodyMass || 0);
  const is4CComplete = Boolean(effectiveFourComponent.isComplete);
  const ffmKg = is4CComplete ? Number((bodyMassVal - effectiveFourComponent.fatMassKg).toFixed(2)) : 0;
  const ffmPercent = is4CComplete && bodyMassVal > 0 ? Number((ffmKg / bodyMassVal * 100).toFixed(1)) : 0;
  const comp4CRows: string[][] = [];
  if (is4CComplete) {
    const signedUnexplainedKg = effectiveFourComponent.unexplainedKg > 0 ? `+${effectiveFourComponent.unexplainedKg}` : `${effectiveFourComponent.unexplainedKg}`;
    const signedUnexplainedPct = effectiveFourComponent.unexplainedPercent > 0 ? `+${effectiveFourComponent.unexplainedPercent}` : `${effectiveFourComponent.unexplainedPercent}`;
    comp4CRows.push(
      ["Masa Grasa", `${effectiveFourComponent.fatMassKg} kg`, `${effectiveFourComponent.fatMassPercent}%`, selectedFatLabel],
      ["Masa Muscular", `${effectiveFourComponent.muscleMassKg} kg`, `${effectiveFourComponent.muscleMassPercent}%`, muscleMethodLabel],
      ["Masa Ósea", `${effectiveFourComponent.boneMassKg} kg`, `${effectiveFourComponent.boneMassPercent}%`, boneMethodLabel],
      ["Masa Residual", `${effectiveFourComponent.residualMassKg} kg`, `${effectiveFourComponent.residualMassPercent}%`, residualMethodLabel],
      ["Masa Libre de Grasa (MLG)", `${ffmKg} kg`, `${ffmPercent}%`, "Masa Corporal - Masa Grasa"],
      ["Suma de componentes", `${effectiveFourComponent.sumMassKg} kg`, `${effectiveFourComponent.sumPercent}%`, "Grasa + Muscular + Ósea + Residual"],
      ["% sin explicar", `${signedUnexplainedKg} kg`, `${signedUnexplainedPct}%`, effectiveFourComponent.unexplainedExceeded ? "ADVERTENCIA: supera +/-3% (Peso medido - Suma 4C)" : "Dentro de tolerancia (+/-3%)"]
    );
  } else if (hasAnyMeasure) {
    const missing4CTxt = effectiveFourComponent.missingFields4C?.length ? `Faltan: ${effectiveFourComponent.missingFields4C.join(", ")}` : "Datos incompletos";
    comp4CRows.push(
      ["Masa Grasa", "—", "—", missing4CTxt],
      ["Masa Muscular", "—", "—", missing4CTxt],
      ["Masa Ósea", "—", "—", missing4CTxt],
      ["Masa Residual", "—", "—", missing4CTxt],
      ["Suma de componentes", "—", "—", "No calculado (faltan datos obligatorios)"],
      ["% sin explicar", "—", "—", "No calculado (faltan datos obligatorios)"]
    );
  }
  const comp4CWarningsList: string[] = [];
  if (is4CComplete && effectiveFourComponent.unexplainedExceeded) {
    comp4CWarningsList.push(`Advertencia 4C: El % sin explicar (${effectiveFourComponent.unexplainedPercent > 0 ? `+${effectiveFourComponent.unexplainedPercent}` : effectiveFourComponent.unexplainedPercent}%) supera +/-${CONSTANTES.MODELO_4C.LIMITE_SIN_EXPLICAR_PORC}%.`);
  }
  if (is4CComplete && effectiveFourComponent.fatMassPercent < CONSTANTES.ECUACIONES_GRASA.UMBRAL_MIN_FISIOLOGICO_PORC) {
    comp4CWarningsList.push("Advertencia: % grasa < 3 % (por debajo del mínimo fisiológico).");
  }
  if (is4CComplete && effectiveFourComponent.outOfRangeMessage) {
    comp4CWarningsList.push(`Advertencia 4C: ${effectiveFourComponent.outOfRangeMessage}`);
  }
  const comp4CWarning = comp4CWarningsList.join(" ");
  const comp4CMissingNote = !is4CComplete && hasAnyMeasure && effectiveFourComponent.missingFields4C?.length
    ? `Modelo 4C incompleto (sin cálculos parciales). Faltan datos obligatorios: ${effectiveFourComponent.missingFields4C.join(", ")}.`
    : "";
  const rochaKerrNote = "Nota metodológica: Rocha y Kerr usan modelos distintos; el hueso no es intercambiable entre 4C y 5C.";
  const leeDetailRows: string[][] = is4CComplete && !isSlaughterMode && leeAvailable && effectiveFourComponent.leeResult ? [["Estado Lee (2000)", "Activa y calculada (adultos >= 18 años)"], ["Etnia / Raza aplicada", ethnicityLabels[effectiveFourComponent.leeResult.ethnicity] || effectiveFourComponent.leeResult.ethnicity], ["Perímetros Corregidos (CAG / CTG / CCG)", `Brazo: ${effectiveFourComponent.leeResult.cag} cm · Muslo: ${effectiveFourComponent.leeResult.ctg} cm · Pantorrilla: ${effectiveFourComponent.leeResult.ccg} cm`], ["Masa Muscular Esquelética (MME)", `${effectiveFourComponent.leeResult.muscleMassKg} kg (${effectiveFourComponent.leeResult.muscleMassPercent}% del peso total)`]] : [];
  const formatZ = (z?: number) => z === void 0 ? "—" : `${z > 0 ? "+" : ""}${z}`;
  const normalizeKerr = Boolean(data.normalizeKerrToWeight);
  const effectiveFiveComponent = computeFiveComponent(p, normalizeKerr);
  const is5CComplete = Boolean(!isRestricted && effectiveFiveComponent.isComplete);
  const hasComp5C = !isRestricted && hasAnyMeasure;
  const format5CValue = (kg: number, labelKey: string) => {
    const outTag = kg <= 0 || effectiveFiveComponent.outOfRangeTissues?.includes(labelKey) ? " (valor fuera de rango)" : "";
    return `${kg} kg${outTag}`;
  };
  const comp5CRows: string[][] = is5CComplete
    ? [
        ["1. Masa Adiposa", format5CValue(effectiveFiveComponent.adiposeMassKg, "Masa Adiposa"), `${effectiveFiveComponent.adiposeMassPercent}%`, `${effectiveFiveComponent.rawAdiposeKg} kg`, formatZ(effectiveFiveComponent.zAdipose)],
        ["2. Masa Muscular", format5CValue(effectiveFiveComponent.muscleMassKg, "Masa Muscular"), `${effectiveFiveComponent.muscleMassPercent}%`, `${effectiveFiveComponent.rawMuscleKg} kg`, formatZ(effectiveFiveComponent.zMuscle)],
        ["3. Masa Ósea Total", format5CValue(effectiveFiveComponent.boneMassKg, "Masa Ósea"), `${effectiveFiveComponent.boneMassPercent}%`, `${effectiveFiveComponent.rawBoneKg} kg`, `Cab: ${formatZ(effectiveFiveComponent.zBoneHead)} / Cpo: ${formatZ(effectiveFiveComponent.zBoneBody)}`],
        ["4. Masa Residual", format5CValue(effectiveFiveComponent.residualMassKg, "Masa Residual"), `${effectiveFiveComponent.residualMassPercent}%`, `${effectiveFiveComponent.rawResidualKg} kg`, formatZ(effectiveFiveComponent.zResidual)],
        ["5. Masa de la Piel", format5CValue(effectiveFiveComponent.skinMassKg, "Masa de la Piel"), `${effectiveFiveComponent.skinMassPercent}%`, `${effectiveFiveComponent.rawSkinKg} kg`, "—"]
      ]
    : hasComp5C
      ? [
          ["1. Masa Adiposa", "—", "—", "—", "—"],
          ["2. Masa Muscular", "—", "—", "—", "—"],
          ["3. Masa Ósea Total", "—", "—", "—", "—"],
          ["4. Masa Residual", "—", "—", "—", "—"],
          ["5. Masa de la Piel", "—", "—", "—", "—"]
        ]
      : [];
  const imoCeiling = p.sex === "F" ? String(CONSTANTES.IMO_HOLWAY.TECHO_MUJERES) : String(CONSTANTES.IMO_HOLWAY.TECHO_HOMBRES);
  const adjustFactor = effectiveFiveComponent.rawTotalKg > 0 && bodyMassVal > 0 ? (bodyMassVal / effectiveFiveComponent.rawTotalKg).toFixed(4) : "—";
  const headBoneTxt = effectiveFiveComponent.headBoneMassKg !== void 0 ? format5CValue(effectiveFiveComponent.headBoneMassKg, "Masa Ósea Cabeza") : "—";
  const bodyBoneTxt = effectiveFiveComponent.bodyBoneMassKg !== void 0 ? format5CValue(effectiveFiveComponent.bodyBoneMassKg, "Masa Ósea Cuerpo") : "—";
  const maxMuscleTxt = effectiveFiveComponent.maxPotentialMuscleKg !== void 0 ? `${effectiveFiveComponent.maxPotentialMuscleKg} kg` : "—";
  const signedDiff5CKg = effectiveFiveComponent.differenceKg > 0 ? `+${effectiveFiveComponent.differenceKg}` : `${effectiveFiveComponent.differenceKg}`;
  const signedErr5CPct = effectiveFiveComponent.closureErrorPercent > 0 ? `+${effectiveFiveComponent.closureErrorPercent}` : `${effectiveFiveComponent.closureErrorPercent}`;
  const comp5CIndicatorsRows: string[][] = is5CComplete
    ? [
        ["Suma de los 5 tejidos (sin ajustar)", `${effectiveFiveComponent.rawTotalKg} kg`],
        ["Peso medido (W)", `${massLabel}`],
        ["Error de cierre (Suma - Peso medido)", `${signedDiff5CKg} kg (${signedErr5CPct}%)`],
        ["Modo de cálculo 5C", normalizeKerr ? `Normalizar al peso (no recomendado) · Factor ${adjustFactor}` : "Valores originales sin ajustar (Kerr 1988)"],
        ...(p.sittingHeightEstimated ? [["Talla sentado utilizada", `${p.sittingHeight} cm · ESTIMADA (52% de la estatura)`]] : []),
        ...(effectiveFiveComponent.assumedAdultSkinCsa ? [["Edad para CSA piel", "Sin edad ingresada (CSA adulto >= 12 años asumida)"]] : []),
        ["Desglose Óseo (Cabeza / Cuerpo)", `Cabeza: ${headBoneTxt} · Cuerpo: ${bodyBoneTxt}`],
        ["Índice Músculo-Óseo (IMO)", `${effectiveFiveComponent.muscleToBoneRatio} kg/kg (Techo ref. Holway: ${imoCeiling} kg/kg · Máx. potencial muscular: ${maxMuscleTxt})`],
        ["Índice Adiposo / Muscular (IAM)", `${effectiveFiveComponent.adiposeToMuscleRatio}`],
        ["Área Superficial Corporal (SA)", `${effectiveFiveComponent.bodySurfaceArea} m² (CSA: ${effectiveFiveComponent.csaConstant ?? "—"}, espesor piel: ${effectiveFiveComponent.skinThickness ?? "—"} mm)`]
      ]
    : hasComp5C
      ? [["Estado Kerr 5C (1988)", `Incompleto (sin cálculos parciales). Faltan datos obligatorios: ${effectiveFiveComponent.missingFields?.join(", ") || "—"}`]]
      : [];
  const comp5CWarning = is5CComplete && effectiveFiveComponent.closureExceeded
    ? "El cierre excede +/-5 %: revisa pliegues, perímetros y talla sentado"
    : "";
  const comp5COutOfRangeNote = is5CComplete && effectiveFiveComponent.outOfRangeTissues && effectiveFiveComponent.outOfRangeTissues.length > 0
    ? `Advertencia: valor fuera de rango (<= 0) en ${effectiveFiveComponent.outOfRangeTissues.join(", ")}.`
    : "";
  const comp5CMissingNote = !is5CComplete && hasComp5C && effectiveFiveComponent.missingFields?.length
    ? `Kerr 5C incompleto. Faltan: ${effectiveFiveComponent.missingFields.join(", ")}.`
    : "";
  const comp5CSittingEstNote = is5CComplete && p.sittingHeightEstimated
    ? `Talla sentado ESTIMADA (${p.sittingHeight} cm = 52% de la estatura).`
    : "";
  const hasComp4C = comp4CRows.length > 0;
  const proportionalityRows: string[][] = isRestricted
    ? []
    : data.proportionalities
        .filter(item => item.resultValue !== "Sin datos")
        .map(item => [item.indexName, item.resultValue, item.classification, item.sports.length > 0 ? item.sports.join(", ") : "—"]);
  const hasProportionalities = !isRestricted && proportionalityRows.length > 0;
  const computedSomato = p.bodyMass > 0 && p.stature > 0 && p.triceps > 0 && p.subscapular > 0 && p.supraspinale > 0 && p.medialCalf > 0 && p.armFlexedGirth > 0 && p.calfGirth > 0 && p.humeral > 0 && p.femoral > 0 ? computeSomatotype(p) : null;
  const hasSomatotype = Boolean(computedSomato && computedSomato.isComplete !== false && computedSomato.classification !== "Esperando datos");
  const somatotypeSummaryRows: string[][] = [];
  const somatotypeComponentRows: string[][] = [];
  let athleteDescription = "";
  const sportComparisonRows: string[][] = [];
  const effectiveNarrativeAge = p.age > 0 ? p.age : ageYears;
  if (hasSomatotype && computedSomato) {
    const endoStr = Number(computedSomato.endomorphy || 0).toFixed(1);
    const mesoStr = Number(computedSomato.mesomorphy || 0).toFixed(1);
    const ectoStr = Number(computedSomato.ectomorphy || 0).toFixed(1);
    const coordX = Number(computedSomato.x) > 0 ? `+${Number(computedSomato.x).toFixed(1)}` : Number(computedSomato.x || 0).toFixed(1);
    const coordY = Number(computedSomato.y) > 0 ? `+${Number(computedSomato.y).toFixed(1)}` : Number(computedSomato.y || 0).toFixed(1);
    somatotypeSummaryRows.push(["Endomorfia (Adiposidad)", endoStr], ["Mesomorfia (Muscularidad)", mesoStr], ["Ectomorfia (Linealidad)", ectoStr], ["Coordenadas Somatotípicas", `X = ${coordX}  |  Y = ${coordY}`], ["Clasificación Somatotípica", computedSomato.classification]);
    const tableClass = classifySomatotypeComponents(computedSomato.endomorphy, computedSomato.mesomorphy, computedSomato.ectomorphy);
    somatotypeComponentRows.push(["Endomorfia", endoStr, `${tableClass.endomorphy.level} (${tableClass.endomorphy.range})`, tableClass.endomorphy.description], ["Mesomorfia", mesoStr, `${tableClass.mesomorphy.level} (${tableClass.mesomorphy.range})`, tableClass.mesomorphy.description], ["Ectomorfia", ectoStr, `${tableClass.ectomorphy.level} (${tableClass.ectomorphy.range})`, tableClass.ectomorphy.description]);
    athleteDescription = buildAthleteSomatotypeDescription({
      sex: p.sex,
      ageYears: effectiveNarrativeAge,
      bodyMass: p.bodyMass,
      statureCm: p.stature,
      endomorphy: computedSomato.endomorphy,
      mesomorphy: computedSomato.mesomorphy,
      ectomorphy: computedSomato.ectomorphy,
    });
    if (selectedSport) {
      const sportX = Number((selectedSport.targetEcto - selectedSport.targetEndo).toFixed(2));
      const sportY = Number((2 * selectedSport.targetMeso - (selectedSport.targetEndo + selectedSport.targetEcto)).toFixed(2));
      const sdd = Math.sqrt(Math.pow((computedSomato.x || 0) - sportX, 2) + Math.pow((computedSomato.y || 0) - sportY, 2)).toFixed(2);
      const sportNameClean = formatTargetSportDisplayName(selectedSport);
      sportComparisonRows.push(["Deporte Objetivo", sportNameClean], ["Somatotipo Objetivo (Endo - Meso - Ecto)", `${selectedSport.targetEndo.toFixed(1)} - ${selectedSport.targetMeso.toFixed(1)} - ${selectedSport.targetEcto.toFixed(1)}`], ["Distancia de Dispersión Somatotípica (SDD)", `d = ${sdd}`], ["Rango Referencia % Grasa / IMO", `${selectedSport.targetFatMin}% – ${selectedSport.targetFatMax}%  |  IMO: ${selectedSport.targetImoMin} – ${selectedSport.targetImoMax}`]);
    }
  }
  const effectiveSportRanking: SportRankingSummary | null = (() => {
    if (isRestricted || !hasProportionalities) return null;
    if (data.sportRanking && data.sportRanking.items.length > 0) return data.sportRanking;
    const mapIndexMeta = (name: string): { id: ProportionalityIndexId; shortLabel: string; isPrincipal: boolean } | null => {
      const lower = name.toLowerCase();
      if (lower.includes("estatura")) return { id: "stature", shortLabel: "Estatura", isPrincipal: true };
      if (lower.includes("córmico") || lower.includes("cormico")) return { id: "cormic", shortLabel: "Í. Córmico", isPrincipal: true };
      if (lower.includes("envergadura")) return { id: "span", shortLabel: "Envergadura", isPrincipal: true };
      if (lower.includes("crural")) return { id: "crural", shortLabel: "Í. Crural", isPrincipal: true };
      if (lower.includes("braquial")) return { id: "brachial", shortLabel: "Í. Braquial", isPrincipal: true };
      if (lower.includes("acromio")) return { id: "acromio", shortLabel: "Acromio-Ilíaco", isPrincipal: true };
      if (lower.includes("l.r.e.s") || lower.includes("ext. superior")) return { id: "lres", shortLabel: "L.R.E.S", isPrincipal: false };
      if (lower.includes("l.r.e.i") || lower.includes("ext. inferior")) return { id: "lrei", shortLabel: "L.R.E.I", isPrincipal: false };
      if (lower.includes("irmi") || lower.includes("miembros inf")) return { id: "irmi", shortLabel: "IRMI", isPrincipal: false };
      if (lower.includes("pie") || lower.includes("l.r.p")) return { id: "foot", shortLabel: "Long. Pie", isPrincipal: false };
      return null;
    };
    const rankingInputs = data.proportionalities
      .map(item => {
        const meta = mapIndexMeta(item.indexName);
        if (!meta) return null;
        return {
          id: meta.id,
          label: item.indexName,
          shortLabel: meta.shortLabel,
          hasData: item.resultValue !== "Sin datos",
          isPrincipal: meta.isPrincipal,
          sports: item.sports,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    if (rankingInputs.length === 0) return null;
    return computeSportRanking({
      indices: rankingInputs,
      somatotype: computedSomato || data.somatotype,
      sex: p.sex === "F" ? "F" : "M",
      bodyFatPercent: is4CComplete ? effectiveFourComponent.fatMassPercent : 0,
      imo: is5CComplete ? effectiveFiveComponent.muscleToBoneRatio : 0,
    });
  })();
  const top10SportRankingRows: string[][] = effectiveSportRanking
    ? effectiveSportRanking.items.slice(0, 10).map(item => {
        const rankStr = `#${item.rank}${item.isTiedRank ? " (Empate)" : ""}`;
        const sportStr = `${item.canonicalName}${item.hasMexicanTag ? " (Mexicano)" : ""}`;
        const propStr = `${item.proportionalityScore}% (${item.principalMatchedCount}/${item.principalActiveCount} princ. · ${item.matchCount}/${item.activeIndicesCount})`;
        const somatoStr =
          item.somatotypeScore !== null
            ? `${item.somatotypeScore}% (d=${item.somatotypeRef?.sdd?.toFixed(2) ?? "—"})`
            : "Sin ref.";
        return [rankStr, sportStr, propStr, somatoStr];
      })
    : [];
  const hasTop10Ranking = !isRestricted && top10SportRankingRows.length > 0;
  return {
    hasAnyData,
    isRestricted,
    headerSubtitle,
    effectiveProfile: p,
    effectiveLandmarks,
    effectiveDimensions,
    effectiveSomatotype: computedSomato,
    hasSilhouette,
    hasMonthly,
    hasVpc,
    vpcOutOfRangeNote,
    hasComp4C,
    hasComp5C,
    is5CComplete,
    normalizeKerr,
    comp4CWarning,
    comp4CMissingNote,
    rochaKerrNote,
    comp5CWarning,
    comp5COutOfRangeNote,
    comp5CMissingNote,
    comp5CSittingEstNote,
    hasProportionalities,
    hasTop10Ranking,
    hasSomatotype,
    todayStr,
    athleteNameLabel,
    sexLabel,
    ageLabel,
    massLabel,
    statureLabel,
    statureMLabel,
    evalDateLabel,
    birthDateLabel,
    evaluationNumberLabel,
    evaluatorNameLabel,
    sportLabel,
    silhouetteDimensionsRows,
    monthlyTableRows,
    vpcRows,
    comp4CRows,
    leeDetailRows,
    comp5CRows,
    comp5CIndicatorsRows,
    proportionalityRows,
    top10SportRankingRows,
    somatotypeSummaryRows,
    somatotypeComponentRows,
    athleteDescription,
    sportComparisonRows
  };
}
/**
* EXPORTAR REPORTE COMPLETO EN PDF (.pdf)
*/
export async function exportAnthropometryPdf(
  data: ReportPayload,
  options?: { action?: 'save' | 'print' },
): Promise<void> {
  const content = buildCanonicalReportContent(data);
  const { filename: pdfFilename, documentTitle } = buildReportFilename(
    content.effectiveProfile.athleteName,
    content.effectiveProfile.measurementDate,
    "pdf",
  );
  const silhouetteImg = content.hasSilhouette ? renderSilhouetteToPng(content.effectiveLandmarks, content.effectiveDimensions, content.effectiveProfile) : null;
  const somatoImg = content.hasSomatotype && content.effectiveSomatotype ? renderSomatochartToPng(content.effectiveSomatotype, data.selectedSport) : null;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });
  doc.setProperties({
    title: documentTitle,
    subject: content.headerSubtitle,
    creator: "Antropograp2D"
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const topMargin = content.isRestricted ? 11 : 15;
  const bottomMargin = content.isRestricted ? 12 : 15;
  const contentWidth = pageWidth - 30;
  const getFinalY = (): number => (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? topMargin;
  const ensureSpace = (neededMm: number, currentY: number) => {
    if (currentY + neededMm > pageHeight - bottomMargin - 7) {
      doc.addPage();
      return topMargin;
    }
    return currentY;
  };
  const drawSectionBanner = (title: string, y: number, minSpaceAfter = 28) => {
    const startY = ensureSpace(minSpaceAfter, y);
    const bannerH = content.isRestricted ? 7 : 7.5;
    doc.setFillColor(15, 118, 110);
    doc.roundedRect(margin, startY, contentWidth, bannerH, 1.2, 1.2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(content.isRestricted ? 9.5 : 10);
    doc.setTextColor(255, 255, 255);
    doc.text(title, 18, startY + (content.isRestricted ? 4.8 : 5.1));
    return startY + bannerH + (content.isRestricted ? 1.5 : 2);
  };
  const bannerH = content.isRestricted ? 14.5 : 16;
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, topMargin, contentWidth, bannerH, 1.5, 1.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(content.isRestricted ? 12.5 : 13);
  doc.setTextColor(255, 255, 255);
  doc.text("REPORTE DE EVALUACIÓN ANTROPOMÉTRICA", 19, topMargin + (content.isRestricted ? 6.2 : 7));
  doc.setFont("helvetica", "normal");
  doc.setFontSize(content.isRestricted ? 9 : 9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(content.headerSubtitle, 19, topMargin + (content.isRestricted ? 11.4 : 12.5));
  let y = topMargin + bannerH + (content.isRestricted ? 2.5 : 3);
  autoTable(doc, {
    startY: y,
    margin: {
      left: margin,
      right: margin
    },
    tableWidth: contentWidth,
    theme: "grid",
    styles: {
      fontSize: content.isRestricted ? 8.0 : 8.5,
      cellPadding: content.isRestricted ? 1.5 : 2.1,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: .2,
      overflow: "linebreak"
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: "bold",
      halign: "center"
    },
    head: [[{
      content: "Datos del Evaluado",
      colSpan: 4,
      styles: {
        halign: "center",
        fontStyle: "bold"
      }
    }]],
    body: [["Nombre del Paciente/Atleta:", content.athleteNameLabel, "Sexo:", content.sexLabel], ["Edad:", content.ageLabel, "Masa Corporal:", content.massLabel], ["Fecha de Medición:", content.evalDateLabel, "Estatura:", content.statureLabel], ["Fecha de Nacimiento:", content.birthDateLabel, "Numero de la Evaluación:", content.evaluationNumberLabel], ["Nombre del Evaluador:", content.evaluatorNameLabel, "Deporte:", content.sportLabel]],
    columnStyles: {
      0: {
        fontStyle: "bold",
        fillColor: [248, 250, 252],
        cellWidth: 42
      },
      1: {
        cellWidth: 48
      },
      2: {
        fontStyle: "bold",
        fillColor: [248, 250, 252],
        cellWidth: 42
      },
      3: {
        cellWidth: 48
      }
    }
  });
  y = getFinalY() + (content.isRestricted ? 3.5 : 6);
  if (content.hasSilhouette && silhouetteImg) {
    y = drawSectionBanner("1. SILUETA ANTROPOMÉTRICA 2D: MEDIDAS, PUNTOS Y NOMBRES", y);
    const silStartY = y;
    const silW = 74;
    const silAspect = silhouetteImg.height / silhouetteImg.width;
    const silH = silW * silAspect;
    doc.addImage(silhouetteImg.dataUrl, "PNG", margin, silStartY, silW, silH);
    const silTableLeft = margin + silW + 5;
    const silTableW = contentWidth - (silW + 5);
    autoTable(doc, {
      startY: silStartY,
      margin: {
        left: silTableLeft,
        right: margin
      },
      tableWidth: silTableW,
      theme: "grid",
      styles: {
        fontSize: 7.4,
        cellPadding: 1.75,
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: .2,
        overflow: "linebreak"
      },
      headStyles: {
        fillColor: [3, 105, 161],
        textColor: [255, 255, 255],
        fontStyle: "bold"
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      head: [["Puntos", "Nombre de la Medida", "Medida"]],
      body: content.silhouetteDimensionsRows,
      columnStyles: {
        0: {
          fontStyle: "bold",
          cellWidth: 23,
          halign: "center"
        },
        1: {
          cellWidth: silTableW - 42
        },
        2: {
          halign: "right",
          cellWidth: 19,
          fontStyle: "bold"
        }
      }
    });
    y = Math.max(silStartY + silH, getFinalY()) + 5;
  }
  if (content.hasVpc && content.vpcRows.length > 0) {
    y = drawSectionBanner("2. VELOCIDAD PICO DE CRECIMIENTO (VPC / PHV)", y, 52);
    autoTable(doc, {
      startY: y,
      margin: {
        left: margin,
        right: margin
      },
      tableWidth: contentWidth,
      theme: "grid",
      styles: {
        fontSize: 8.5,
        cellPadding: 2.3,
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: .2,
        overflow: "linebreak"
      },
      headStyles: {
        fillColor: [3, 105, 161],
        textColor: [255, 255, 255],
        fontStyle: "bold"
      },
      head: [["Indicador VPC", "Resultado"]],
      body: content.vpcRows,
      columnStyles: {
        0: {
          cellWidth: 55,
          fontStyle: "bold",
          fillColor: [248, 250, 252]
        },
        1: {
          cellWidth: 125
        }
      }
    });
    y = getFinalY() + 7;
  } else if (content.vpcOutOfRangeNote) {
    y = drawSectionBanner("2. VELOCIDAD PICO DE CRECIMIENTO (VPC / PHV)", y, 22);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, contentWidth, 9, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(content.vpcOutOfRangeNote, margin + 3, y + 5.8);
    y += 13;
  }
  if (content.hasMonthly && content.monthlyTableRows.length > 0) {
    if (content.hasSilhouette && !content.hasVpc && !content.vpcOutOfRangeNote) {
      doc.addPage();
      y = topMargin;
    } else y = ensureSpace(45, y);
    y = drawSectionBanner(content.hasVpc || content.vpcOutOfRangeNote ? "3. CUADRO DE SEGUIMIENTO MENSUAL DE MEDIDAS ANTROPOMÉTRICAS" : "2. CUADRO DE SEGUIMIENTO MENSUAL DE MEDIDAS ANTROPOMÉTRICAS", y);
    autoTable(doc, {
      startY: y,
      margin: {
        left: margin,
        right: margin
      },
      tableWidth: contentWidth,
      theme: "grid",
      styles: {
        fontSize: content.isRestricted ? 6.8 : 7.4,
        cellPadding: content.isRestricted ? 1.12 : 1.7,
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: .2,
        valign: "middle",
        overflow: "linebreak"
      },
      headStyles: {
        fillColor: [15, 118, 110],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "center"
      },
      head: [["Medida Antropométrica", "Mes 1", "Mes 2", "Mes 3", "Mes 4", "Mes 5", "Mes 6"]],
      body: content.monthlyTableRows.map(r => r.isGroupHeader ? [{
        content: r.cells[0],
        colSpan: 7,
        styles: {
          fillColor: [226, 232, 240],
          textColor: [15, 23, 42],
          fontStyle: "bold",
          halign: "left"
        }
      }] : r.cells),
      columnStyles: {
        0: {
          cellWidth: 66,
          fontStyle: "bold"
        },
        1: {
          cellWidth: 19,
          halign: "center"
        },
        2: {
          cellWidth: 19,
          halign: "center"
        },
        3: {
          cellWidth: 19,
          halign: "center"
        },
        4: {
          cellWidth: 19,
          halign: "center"
        },
        5: {
          cellWidth: 19,
          halign: "center"
        },
        6: {
          cellWidth: 19,
          halign: "center"
        }
      }
    });
    y = getFinalY() + (content.isRestricted ? 3.5 : 7);
  }
  if (content.hasComp4C || content.hasComp5C) {
    y = drawSectionBanner(content.hasComp5C ? "4. COMPOSICIÓN CORPORAL: 4 COMPONENTES Y 5 COMPONENTES" : "4. COMPOSICIÓN CORPORAL (4 COMPONENTES)", y, content.isRestricted ? 24 : 32);
    if (content.hasComp4C) {
      autoTable(doc, {
        startY: y,
        margin: {
          left: margin,
          right: margin
        },
        tableWidth: contentWidth,
        theme: "grid",
        styles: {
          fontSize: content.isRestricted ? 7.5 : 7.8,
          cellPadding: content.isRestricted ? 1.55 : 2.1,
          textColor: [15, 23, 42],
          lineColor: [203, 213, 225],
          lineWidth: .2,
          overflow: "linebreak",
          valign: "middle"
        },
        headStyles: {
          fillColor: [3, 105, 161],
          textColor: [255, 255, 255],
          fontStyle: "bold"
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        head: [["Modelo 4 Componentes", "Masa (kg)", "% Corporal", "Fórmula / Método Aplicado"]],
        body: content.comp4CRows,
        columnStyles: {
          0: {
            fontStyle: "bold",
            cellWidth: 44
          },
          1: {
            halign: "right",
            cellWidth: 23
          },
          2: {
            halign: "right",
            cellWidth: 23
          },
          3: {
            cellWidth: 90
          }
        }
      });
      y = getFinalY() + 3;
      const drawPdfNote = (txt: string, isWarning: boolean) => {
        y = ensureSpace(8, y);
        doc.setFont("helvetica", isWarning ? "bold" : "italic");
        doc.setFontSize(7.6);
        doc.setTextColor(isWarning ? 180 : 51, isWarning ? 83 : 65, isWarning ? 9 : 85);
        const lines = doc.splitTextToSize(txt, contentWidth - 2);
        doc.text(lines, margin + 1, y + 3);
        y += lines.length * 3.6 + 2;
      };
      if (content.comp4CMissingNote) drawPdfNote(content.comp4CMissingNote, true);
      if (content.comp4CWarning) drawPdfNote(content.comp4CWarning, true);
      drawPdfNote(content.rochaKerrNote, false);
      y += 1.5;
    }
    if (content.leeDetailRows.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: {
          left: margin,
          right: margin
        },
        tableWidth: contentWidth,
        theme: "grid",
        styles: {
          fontSize: 7.8,
          cellPadding: 1.9,
          textColor: [15, 23, 42],
          lineColor: [203, 213, 225],
          lineWidth: .2,
          overflow: "linebreak",
          valign: "middle"
        },
        headStyles: {
          fillColor: [2, 132, 199],
          textColor: [255, 255, 255],
          fontStyle: "bold"
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        head: [["Detalle Fórmula de Lee (2000) Activada", "Resultado"]],
        body: content.leeDetailRows,
        columnStyles: {
          0: {
            fontStyle: "bold",
            cellWidth: 66
          },
          1: {
            cellWidth: 114
          }
        }
      });
      y = getFinalY() + 4.5;
    }
    if (content.hasComp5C) {
      const col5Header = content.normalizeKerr ? "Normalizado (kg)" : "Masa (kg)";
      autoTable(doc, {
        startY: y,
        margin: {
          left: margin,
          right: margin
        },
        tableWidth: contentWidth,
        theme: "grid",
        styles: {
          fontSize: 8,
          cellPadding: 2.1,
          textColor: [15, 23, 42],
          lineColor: [203, 213, 225],
          lineWidth: .2,
          overflow: "linebreak",
          valign: "middle"
        },
        headStyles: {
          fillColor: [15, 118, 110],
          textColor: [255, 255, 255],
          fontStyle: "bold"
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        head: [["Modelo 5 Componentes", col5Header, "%", "Sin ajustar (kg)", "Score Z"]],
        body: content.comp5CRows,
        columnStyles: {
          0: {
            fontStyle: "bold",
            cellWidth: 52
          },
          1: {
            halign: "right",
            cellWidth: 28
          },
          2: {
            halign: "right",
            cellWidth: 22
          },
          3: {
            halign: "right",
            cellWidth: 28
          },
          4: {
            halign: "center",
            cellWidth: 50
          }
        }
      });
      y = getFinalY() + 3.5;
      autoTable(doc, {
        startY: y,
        margin: {
          left: margin,
          right: margin
        },
        tableWidth: contentWidth,
        theme: "grid",
        styles: {
          fontSize: 8,
          cellPadding: 2,
          textColor: [15, 23, 42],
          lineColor: [203, 213, 225],
          lineWidth: .2,
          overflow: "linebreak",
          valign: "middle"
        },
        headStyles: {
          fillColor: [3, 105, 161],
          textColor: [255, 255, 255],
          fontStyle: "bold"
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        head: [["Resultados Complementarios 5C e IMO", "Resultado"]],
        body: content.comp5CIndicatorsRows,
        columnStyles: {
          0: {
            fontStyle: "bold",
            cellWidth: 72
          },
          1: {
            cellWidth: 108
          }
        }
      });
      y = getFinalY() + 3;
      const drawPdf5CNote = (txt: string, isWarning: boolean) => {
        y = ensureSpace(8, y);
        doc.setFont("helvetica", isWarning ? "bold" : "normal");
        doc.setFontSize(7.6);
        doc.setTextColor(isWarning ? 180 : 51, isWarning ? 83 : 65, isWarning ? 9 : 85);
        const lines = doc.splitTextToSize(txt, contentWidth - 2);
        doc.text(lines, margin + 1, y + 3);
        y += lines.length * 3.6 + 2;
      };
      if (content.comp5CMissingNote) drawPdf5CNote(content.comp5CMissingNote, true);
      if (content.comp5CSittingEstNote) drawPdf5CNote(content.comp5CSittingEstNote, true);
      if (content.comp5CWarning) drawPdf5CNote(content.comp5CWarning, true);
      if (content.comp5COutOfRangeNote) drawPdf5CNote(content.comp5COutOfRangeNote, true);
      if (!content.hasComp4C) drawPdf5CNote(content.rochaKerrNote, false);
      y += 4;
    } else y += 3;
  }
  if (content.hasProportionalities && content.proportionalityRows.length > 0) {
    if (y > 165) {
      doc.addPage();
      y = topMargin;
    }
    y = drawSectionBanner("5. PROPORCIONALIDADES (RESULTADOS Y DEPORTES RECOMENDADOS)", y);
    autoTable(doc, {
      startY: y,
      margin: {
        left: margin,
        right: margin
      },
      tableWidth: contentWidth,
      theme: "grid",
      styles: {
        fontSize: 7.8,
        cellPadding: 2.1,
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: .2,
        valign: "top",
        overflow: "linebreak"
      },
      headStyles: {
        fillColor: [15, 118, 110],
        textColor: [255, 255, 255],
        fontStyle: "bold"
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      head: [["Índice / Medida", "Resultado", "Clasificación", "Deportes Recomendados"]],
      body: content.proportionalityRows,
      columnStyles: {
        0: {
          fontStyle: "bold",
          cellWidth: 40
        },
        1: {
          halign: "center",
          cellWidth: 22,
          fontStyle: "bold"
        },
        2: {
          cellWidth: 34
        },
        3: {
          cellWidth: 84
        }
      }
    });
    y = getFinalY() + 6;
    if (content.hasTop10Ranking && content.top10SportRankingRows.length > 0) {
      const rankingEvalNote = "Cómo se evaluó: El ranking se ordena al 100% según los índices de proporcionalidad corporal (6 principales ×2 pts y complementarios ×1 pt). Cuando hay empate, sube primero el deporte cuyo somatotipo de referencia es más cercano al del atleta medido (menor distancia d). La composición corporal (% grasa e IMO) se evalúa aparte como indicador del estado físico actual.";
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.6);
      const noteLines = doc.splitTextToSize(rankingEvalNote, contentWidth - 4);
      const noteHeight = noteLines.length * 3.6 + 2.5;
      y = ensureSpace(45 + noteHeight, y);
      doc.setFillColor(238, 242, 255);
      doc.setDrawColor(199, 210, 254);
      doc.roundedRect(margin, y, contentWidth, 7.5, 1.2, 1.2, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(30, 27, 75);
      doc.text("Top 10 — Ranking de Deportes Compatibles (100% Índices de Proporcionalidad)", margin + 3, y + 4.8);
      y += 9;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, noteHeight, 1, 1, "FD");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.6);
      doc.setTextColor(51, 65, 85);
      doc.text(noteLines, margin + 2, y + 3.6);
      y += noteHeight + 2.2;
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        tableWidth: contentWidth,
        theme: "grid",
        styles: {
          fontSize: 8.2,
          cellPadding: 2.1,
          textColor: [15, 23, 42],
          lineColor: [203, 213, 225],
          lineWidth: 0.2,
          valign: "middle",
          overflow: "linebreak",
        },
        headStyles: {
          fillColor: [67, 56, 202],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        head: [["Puesto", "Deporte", "Proporcionalidad", "Somatotipo"]],
        body: content.top10SportRankingRows,
        columnStyles: {
          0: { halign: "center", fontStyle: "bold", cellWidth: 22 },
          1: { fontStyle: "bold", cellWidth: 56 },
          2: { cellWidth: 62 },
          3: { cellWidth: 40 },
        },
      });
      y = getFinalY() + 6;
    }
  }
  if (content.hasSomatotype && somatoImg) {
    if (content.isRestricted) {
      y = ensureSpace(135, y);
    } else {
      y = ensureSpace(58, y);
    }
    y = drawSectionBanner(content.isRestricted ? "6. SOMATOTIPO HEATH-CARTER, CLASIFICACIÓN Y SOMATOCARTA" : "6. SOMATOTIPO HEATH-CARTER, CLASIFICACIÓN Y SOMATOCARTA 2D", y);
    autoTable(doc, {
      startY: y,
      margin: {
        left: margin,
        right: margin
      },
      tableWidth: contentWidth,
      theme: "grid",
      styles: {
        fontSize: 8.5,
        cellPadding: 2.2,
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: .2,
        overflow: "linebreak"
      },
      headStyles: {
        fillColor: [3, 105, 161],
        textColor: [255, 255, 255],
        fontStyle: "bold"
      },
      head: [["Parámetro Somatotípico", "Valor"]],
      body: content.somatotypeSummaryRows,
      columnStyles: {
        0: {
          fontStyle: "bold",
          fillColor: [248, 250, 252],
          cellWidth: 65
        },
        1: {
          fontStyle: "bold",
          cellWidth: 115
        }
      }
    });
    y = getFinalY() + 4;
    if (content.somatotypeComponentRows.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: {
          left: margin,
          right: margin
        },
        tableWidth: contentWidth,
        theme: "grid",
        styles: {
          fontSize: 8,
          cellPadding: 2,
          textColor: [15, 23, 42],
          lineColor: [203, 213, 225],
          lineWidth: .2,
          overflow: "linebreak"
        },
        headStyles: {
          fillColor: [15, 118, 110],
          textColor: [255, 255, 255],
          fontStyle: "bold"
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        head: [["Componente", "Valor", "Escala", "Descripción"]],
        body: content.somatotypeComponentRows,
        columnStyles: {
          0: {
            fontStyle: "bold",
            cellWidth: 28
          },
          1: {
            halign: "center",
            cellWidth: 16,
            fontStyle: "bold"
          },
          2: {
            cellWidth: 36
          },
          3: {
            cellWidth: 100
          }
        }
      });
      y = getFinalY() + 4;
    }
    y = ensureSpace(22, y);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    const descLines = doc.splitTextToSize(content.athleteDescription, contentWidth - 8);
    const descBoxH = Math.max(14, descLines.length * 4.5 + 8);
    doc.roundedRect(margin, y, contentWidth, descBoxH, 1.2, 1.2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text("Descripción del individuo/atleta:", 19, y + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(descLines, 19, y + 9.8);
    y += descBoxH + 4;
    if (content.sportComparisonRows.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: {
          left: margin,
          right: margin
        },
        tableWidth: contentWidth,
        theme: "grid",
        styles: {
          fontSize: 8.2,
          cellPadding: 2.1,
          textColor: [15, 23, 42],
          lineColor: [203, 213, 225],
          lineWidth: .2,
          overflow: "linebreak"
        },
        headStyles: {
          fillColor: [3, 105, 161],
          textColor: [255, 255, 255],
          fontStyle: "bold"
        },
        head: [["Comparativa con Deporte Objetivo", "Referencia"]],
        body: content.sportComparisonRows,
        columnStyles: {
          0: {
            fontStyle: "bold",
            fillColor: [248, 250, 252],
            cellWidth: 72
          },
          1: {
            cellWidth: 108
          }
        }
      });
      y = getFinalY() + 4;
    }
    const somatoAspect = somatoImg.height / somatoImg.width;
    let somatoW = content.isRestricted ? 154 : 162;
    let somatoH = somatoW * somatoAspect;
    const maxChartH = pageHeight - topMargin - bottomMargin - 14;
    if (somatoH > maxChartH) {
      somatoH = maxChartH;
      somatoW = somatoH / somatoAspect;
    }
    y = ensureSpace(somatoH + 4, y);
    doc.addImage(somatoImg.dataUrl, "PNG", margin + (contentWidth - somatoW) / 2, y, somatoW, somatoH);
  }
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Evaluación Antropométrica · Página ${i} de ${totalPages}`, pageWidth / 2, pageHeight - 6, {
      align: "center"
    });
  }
  const pdfBlob = doc.output("blob");
  if (options?.action === "print" && !Capacitor.isNativePlatform()) {
    printPdfBlobInIframe(pdfBlob);
    return;
  }
  await saveOrShareBlob(pdfBlob, pdfFilename);
}
/**
* EXPORTAR REPORTE COMPLETO EN WORD (.docx) CON EL MISMO FORMATO QUE EL PDF
*/
export async function exportAnthropometryDocx(data: ReportPayload): Promise<void> {
  const content = buildCanonicalReportContent(data);
  const { filename: docxFilename, documentTitle } = buildReportFilename(
    content.effectiveProfile.athleteName,
    content.effectiveProfile.measurementDate,
    "docx",
  );
  const silhouetteImg = content.hasSilhouette ? renderSilhouetteToPng(content.effectiveLandmarks, content.effectiveDimensions, content.effectiveProfile) : null;
  const somatoImg = content.hasSomatotype && content.effectiveSomatotype ? renderSomatochartToPng(content.effectiveSomatotype, data.selectedSport) : null;
  const borderSpec = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: "CBD5E1"
  };
  const tableBorders = {
    top: borderSpec,
    bottom: borderSpec,
    left: borderSpec,
    right: borderSpec,
    insideHorizontal: borderSpec,
    insideVertical: borderSpec
  };
  const PAGE_CONTENT_DXA = 10206;
  const pctToDxa = (pcts: number[], totalDxa: number): number[] => {
    const raw = pcts.map(p => Math.floor(p / 100 * totalDxa));
    const sum = raw.reduce((a, b) => a + b, 0);
    if (raw.length > 0) raw[raw.length - 1] += totalDxa - sum;
    return raw;
  };
  const makeSectionHeader = (title: string) => new Table({
    width: {
      size: PAGE_CONTENT_DXA,
      type: WidthType.DXA
    },
    layout: TableLayoutType.FIXED,
    columnWidths: [PAGE_CONTENT_DXA],
    borders: {
      top: {
        style: BorderStyle.NONE,
        size: 0,
        color: "FFFFFF"
      },
      bottom: {
        style: BorderStyle.NONE,
        size: 0,
        color: "FFFFFF"
      },
      left: {
        style: BorderStyle.NONE,
        size: 0,
        color: "FFFFFF"
      },
      right: {
        style: BorderStyle.NONE,
        size: 0,
        color: "FFFFFF"
      }
    },
    rows: [new TableRow({
      cantSplit: true,
      children: [new TableCell({
        width: {
          size: PAGE_CONTENT_DXA,
          type: WidthType.DXA
        },
        shading: {
          type: ShadingType.CLEAR,
          fill: "0F766E"
        },
        margins: {
          top: 80,
          bottom: 80,
          left: 140,
          right: 140
        },
        children: [new Paragraph({
          keepNext: true,
          spacing: {
            before: 0,
            after: 0
          },
          children: [new TextRun({
            text: title,
            bold: true,
            color: "FFFFFF",
            size: 20,
            font: "Calibri"
          })]
        })]
      })]
    })]
  });
  interface DocxCellOpts {
    colSpan?: number;
    widthDxa?: number;
    fill?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    bold?: boolean;
    color?: string;
    size?: number;
    marginTop?: number;
    marginBottom?: number;
  }
  const makeCell = (text: string, opts?: DocxCellOpts) => new TableCell({
    columnSpan: opts?.colSpan,
    width: opts?.widthDxa ? {
      size: opts.widthDxa,
      type: WidthType.DXA
    } : void 0,
    shading: opts?.fill ? {
      type: ShadingType.CLEAR,
      fill: opts.fill
    } : void 0,
    margins: {
      top: opts?.marginTop ?? 44,
      bottom: opts?.marginBottom ?? 44,
      left: 90,
      right: 90
    },
    children: [new Paragraph({
      alignment: opts?.align ?? AlignmentType.LEFT,
      spacing: {
        before: 0,
        after: 0
      },
      children: [new TextRun({
        text,
        bold: opts?.bold ?? false,
        color: opts?.color ?? "0F172A",
        size: opts?.size ?? 17,
        font: "Calibri"
      })]
    })]
  });
  interface DocxTableOpts {
    headFill?: string;
    fontSize?: number;
    cellMarginV?: number;
    totalWidthDxa?: number;
    colWidthsPct?: number[];
    tableAlign?: (typeof AlignmentType)[keyof typeof AlignmentType];
    colAligns?: ((typeof AlignmentType)[keyof typeof AlignmentType])[];
    firstColBold?: boolean;
    zebra?: boolean;
  }
  const buildStyledTable = (headers: string[], rows: string[][], opts?: DocxTableOpts) => {
    const headFill = opts?.headFill ?? "0F766E";
    const fontSize = opts?.fontSize ?? 16;
    const totalDxa = opts?.totalWidthDxa ?? PAGE_CONTENT_DXA;
    const defaultPcts = headers.map(() => 100 / headers.length);
    const colDxa = pctToDxa(opts?.colWidthsPct ?? defaultPcts, totalDxa);
    return new Table({
      width: {
        size: totalDxa,
        type: WidthType.DXA
      },
      layout: TableLayoutType.FIXED,
      alignment: opts?.tableAlign,
      columnWidths: colDxa,
      borders: tableBorders,
      rows: [new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: headers.map((h, idx) => makeCell(h, {
          bold: true,
          fill: headFill,
          color: "FFFFFF",
          size: fontSize,
          marginTop: opts?.cellMarginV,
          marginBottom: opts?.cellMarginV,
          align: opts?.colAligns?.[idx] ?? AlignmentType.LEFT,
          widthDxa: colDxa[idx]
        }))
      }), ...rows.map((row, rIdx) => new TableRow({
        cantSplit: true,
        children: row.map((cellText, cIdx) => makeCell(cellText, {
          bold: opts?.firstColBold && cIdx === 0,
          fill: opts?.zebra && rIdx % 2 === 1 ? "F8FAFC" : void 0,
          size: fontSize,
          marginTop: opts?.cellMarginV,
          marginBottom: opts?.cellMarginV,
          align: opts?.colAligns?.[cIdx] ?? AlignmentType.LEFT,
          widthDxa: colDxa[cIdx]
        }))
      }))]
    });
  };
  const spacer = (twips = 80, keepWithNext = false) => new Paragraph({
    keepNext: keepWithNext,
    spacing: {
      before: twips,
      after: 0,
      line: 20,
      lineRule: LineRuleType.EXACT
    },
    children: [new TextRun({
      text: "",
      size: 2
    })]
  });
  const mainTitleBanner = new Table({
    width: {
      size: PAGE_CONTENT_DXA,
      type: WidthType.DXA
    },
    layout: TableLayoutType.FIXED,
    columnWidths: [PAGE_CONTENT_DXA],
    borders: {
      top: {
        style: BorderStyle.NONE,
        size: 0,
        color: "FFFFFF"
      },
      bottom: {
        style: BorderStyle.NONE,
        size: 0,
        color: "FFFFFF"
      },
      left: {
        style: BorderStyle.NONE,
        size: 0,
        color: "FFFFFF"
      },
      right: {
        style: BorderStyle.NONE,
        size: 0,
        color: "FFFFFF"
      }
    },
    rows: [new TableRow({
      children: [new TableCell({
        width: {
          size: PAGE_CONTENT_DXA,
          type: WidthType.DXA
        },
        shading: {
          type: ShadingType.CLEAR,
          fill: "0F172A"
        },
        margins: {
          top: content.isRestricted ? 105 : 140,
          bottom: content.isRestricted ? 105 : 140,
          left: 160,
          right: 160
        },
        children: [new Paragraph({
          children: [new TextRun({
            text: "REPORTE DE EVALUACIÓN ANTROPOMÉTRICA",
            bold: true,
            color: "FFFFFF",
            size: 26,
            font: "Calibri"
          })]
        }), new Paragraph({
          spacing: {
            before: 40
          },
          children: [new TextRun({
            text: content.headerSubtitle,
            color: "FFFFFF",
            size: 19,
            font: "Calibri"
          })]
        })]
      })]
    })]
  });
  const infoColDxa = pctToDxa([23, 27, 23, 27], PAGE_CONTENT_DXA);
  const infoMarginV = content.isRestricted ? 26 : 44;
  const infoSize = content.isRestricted ? 16 : 17;
  const athleteInfoTable = new Table({
    width: {
      size: PAGE_CONTENT_DXA,
      type: WidthType.DXA
    },
    layout: TableLayoutType.FIXED,
    columnWidths: infoColDxa,
    borders: tableBorders,
    rows: [new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [makeCell("Datos del Evaluado", {
        bold: true,
        fill: "F1F5F9",
        color: "0F172A",
        align: AlignmentType.CENTER,
        colSpan: 4,
        widthDxa: PAGE_CONTENT_DXA,
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      })]
    }), new TableRow({
      cantSplit: true,
      children: [makeCell("Nombre del Paciente/Atleta:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[0],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.athleteNameLabel, {
        widthDxa: infoColDxa[1],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell("Sexo:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[2],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.sexLabel, {
        widthDxa: infoColDxa[3],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      })]
    }), new TableRow({
      cantSplit: true,
      children: [makeCell("Edad:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[0],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.ageLabel, {
        widthDxa: infoColDxa[1],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell("Masa Corporal:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[2],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.massLabel, {
        widthDxa: infoColDxa[3],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      })]
    }), new TableRow({
      cantSplit: true,
      children: [makeCell("Fecha de Medición:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[0],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.evalDateLabel, {
        widthDxa: infoColDxa[1],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell("Estatura:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[2],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.statureLabel, {
        widthDxa: infoColDxa[3],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      })]
    }), new TableRow({
      cantSplit: true,
      children: [makeCell("Fecha de Nacimiento:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[0],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.birthDateLabel, {
        widthDxa: infoColDxa[1],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell("Numero de la Evaluación:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[2],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.evaluationNumberLabel, {
        widthDxa: infoColDxa[3],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      })]
    }), new TableRow({
      cantSplit: true,
      children: [makeCell("Nombre del Evaluador:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[0],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.evaluatorNameLabel, {
        widthDxa: infoColDxa[1],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell("Deporte:", {
        bold: true,
        fill: "F8FAFC",
        widthDxa: infoColDxa[2],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      }), makeCell(content.sportLabel, {
        widthDxa: infoColDxa[3],
        size: infoSize,
        marginTop: infoMarginV,
        marginBottom: infoMarginV
      })]
    })]
  });
  const silLeftColDxa = Math.round(PAGE_CONTENT_DXA * 0.42);
  const silRightColDxa = PAGE_CONTENT_DXA - silLeftColDxa;
  const silTableWidthDxa = silRightColDxa - 160;
  const silDocW = 240;
  const silDocH = silhouetteImg ? Math.round(silhouetteImg.height / silhouetteImg.width * silDocW) : 0;
  const dimensionsSubTable = content.hasSilhouette ? buildStyledTable(["Puntos", "Nombre de la Medida", "Medida"], content.silhouetteDimensionsRows, {
    headFill: "0369A1",
    colWidthsPct: [22, 58, 20],
    colAligns: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.RIGHT],
    firstColBold: true,
    zebra: true,
    fontSize: 15,
    totalWidthDxa: silTableWidthDxa,
    tableAlign: AlignmentType.RIGHT
  }) : null;
  const noneBorder = {
    style: BorderStyle.NONE,
    size: 0,
    color: "FFFFFF"
  };
  const silhouetteSideBySideTable = content.hasSilhouette && dimensionsSubTable && silhouetteImg ? new Table({
    width: {
      size: PAGE_CONTENT_DXA,
      type: WidthType.DXA
    },
    layout: TableLayoutType.FIXED,
    columnWidths: [silLeftColDxa, silRightColDxa],
    borders: {
      top: noneBorder,
      bottom: noneBorder,
      left: noneBorder,
      right: noneBorder,
      insideHorizontal: noneBorder,
      insideVertical: noneBorder
    },
    rows: [new TableRow({
      cantSplit: true,
      children: [new TableCell({
        width: {
          size: silLeftColDxa,
          type: WidthType.DXA
        },
        margins: {
          top: 0,
          bottom: 0,
          left: 0,
          right: 80
        },
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: {
            before: 0,
            after: 0
          },
          children: [new ImageRun({
            data: silhouetteImg.bytes,
            transformation: {
              width: silDocW,
              height: silDocH
            },
            type: "png"
          })]
        })]
      }), new TableCell({
        width: {
          size: silRightColDxa,
          type: WidthType.DXA
        },
        margins: {
          top: 0,
          bottom: 0,
          left: 80,
          right: 0
        },
        children: [dimensionsSubTable]
      })]
    })]
  }) : null;
  const monthlyMarginV = content.isRestricted ? 16 : 44;
  const monthlyFontSize = content.isRestricted ? 14 : 15;
  const monthlyColDxa = pctToDxa([37, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5], PAGE_CONTENT_DXA);
  const monthlyTable = content.hasMonthly ? new Table({
    width: {
      size: PAGE_CONTENT_DXA,
      type: WidthType.DXA
    },
    layout: TableLayoutType.FIXED,
    columnWidths: monthlyColDxa,
    borders: tableBorders,
    rows: [new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [makeCell("Medida Antropométrica", {
        bold: true,
        fill: "0F766E",
        color: "FFFFFF",
        widthDxa: monthlyColDxa[0],
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      }), makeCell("Mes 1", {
        bold: true,
        fill: "0F766E",
        color: "FFFFFF",
        align: AlignmentType.CENTER,
        widthDxa: monthlyColDxa[1],
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      }), makeCell("Mes 2", {
        bold: true,
        fill: "0F766E",
        color: "FFFFFF",
        align: AlignmentType.CENTER,
        widthDxa: monthlyColDxa[2],
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      }), makeCell("Mes 3", {
        bold: true,
        fill: "0F766E",
        color: "FFFFFF",
        align: AlignmentType.CENTER,
        widthDxa: monthlyColDxa[3],
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      }), makeCell("Mes 4", {
        bold: true,
        fill: "0F766E",
        color: "FFFFFF",
        align: AlignmentType.CENTER,
        widthDxa: monthlyColDxa[4],
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      }), makeCell("Mes 5", {
        bold: true,
        fill: "0F766E",
        color: "FFFFFF",
        align: AlignmentType.CENTER,
        widthDxa: monthlyColDxa[5],
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      }), makeCell("Mes 6", {
        bold: true,
        fill: "0F766E",
        color: "FFFFFF",
        align: AlignmentType.CENTER,
        widthDxa: monthlyColDxa[6],
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      })]
    }), ...content.monthlyTableRows.map(row => row.isGroupHeader ? new TableRow({
      cantSplit: true,
      children: [makeCell(row.cells[0], {
        bold: true,
        fill: "E2E8F0",
        color: "0F172A",
        colSpan: 7,
        widthDxa: PAGE_CONTENT_DXA,
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      })]
    }) : new TableRow({
      cantSplit: true,
      children: row.cells.map((cellText, idx) => makeCell(cellText, {
        bold: idx === 0,
        align: idx === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
        widthDxa: monthlyColDxa[idx],
        size: monthlyFontSize,
        marginTop: monthlyMarginV,
        marginBottom: monthlyMarginV
      }))
    }))]
  }) : null;
  const vpcTable = content.hasVpc ? buildStyledTable(["Indicador VPC", "Resultado"], content.vpcRows, {
    headFill: "0369A1",
    colWidthsPct: [31, 69],
    firstColBold: true,
    zebra: true,
    fontSize: 17
  }) : null;
  const comp4CTable = content.hasComp4C ? buildStyledTable(["Modelo 4 Componentes", "Masa (kg)", "% Corporal", "Fórmula / Método Aplicado"], content.comp4CRows, {
    headFill: "0369A1",
    colWidthsPct: [24.5, 12.8, 12.8, 49.9],
    colAligns: [AlignmentType.LEFT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.LEFT],
    firstColBold: true,
    zebra: true,
    fontSize: content.isRestricted ? 15 : 16,
    cellMarginV: content.isRestricted ? 22 : void 0
  }) : null;
  const leeDetailTable = content.leeDetailRows.length > 0 ? buildStyledTable(["Detalle Fórmula de Lee (2000) Activada", "Resultado"], content.leeDetailRows, {
    headFill: "0284C7",
    colWidthsPct: [37, 63],
    firstColBold: true,
    zebra: true,
    fontSize: 15
  }) : null;
  const comp5CTable = content.hasComp5C ? buildStyledTable(["Modelo 5 Componentes", content.normalizeKerr ? "Normalizado (kg)" : "Masa (kg)", "%", "Sin ajustar (kg)", "Score Z"], content.comp5CRows, {
    headFill: "0F766E",
    colWidthsPct: [29, 16, 12, 16, 27],
    colAligns: [AlignmentType.LEFT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.CENTER],
    firstColBold: true,
    zebra: true,
    fontSize: 16
  }) : null;
  const comp5CIndTable = content.hasComp5C ? buildStyledTable(["Resultados Complementarios 5C e IMO", "Resultado"], content.comp5CIndicatorsRows, {
    headFill: "0369A1",
    colWidthsPct: [40, 60],
    firstColBold: true,
    zebra: true,
    fontSize: 16
  }) : null;
  const propTable = content.hasProportionalities && content.proportionalityRows.length > 0 ? buildStyledTable(["Índice / Medida", "Resultado", "Clasificación", "Deportes Recomendados"], content.proportionalityRows, {
    headFill: "0F766E",
    colWidthsPct: [22, 12, 19, 47],
    colAligns: [AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT],
    firstColBold: true,
    zebra: true,
    fontSize: 15
  }) : null;
  const top10RankingTable = content.hasTop10Ranking && content.top10SportRankingRows.length > 0 ? buildStyledTable(["Puesto", "Deporte", "Proporcionalidad", "Somatotipo"], content.top10SportRankingRows, {
    headFill: "4338CA",
    colWidthsPct: [12, 32, 34, 22],
    colAligns: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT],
    firstColBold: true,
    zebra: true,
    fontSize: 15.5
  }) : null;
  const somatoSummaryTable = content.hasSomatotype ? buildStyledTable(["Parámetro Somatotípico", "Valor"], content.somatotypeSummaryRows, {
    headFill: "0369A1",
    colWidthsPct: [36, 64],
    firstColBold: true,
    zebra: true,
    fontSize: content.isRestricted ? 16 : 17,
    cellMarginV: content.isRestricted ? 30 : void 0
  }) : null;
  const somatoComponentTable = content.hasSomatotype && content.somatotypeComponentRows.length > 0 ? buildStyledTable(["Componente", "Valor", "Escala", "Descripción"], content.somatotypeComponentRows, {
    headFill: "0F766E",
    colWidthsPct: [16, 10, 20, 54],
    colAligns: [AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT],
    firstColBold: true,
    zebra: true,
    fontSize: 16,
    cellMarginV: content.isRestricted ? 28 : void 0
  }) : null;
  const descriptionBox = content.hasSomatotype ? new Table({
    width: {
      size: PAGE_CONTENT_DXA,
      type: WidthType.DXA
    },
    layout: TableLayoutType.FIXED,
    columnWidths: [PAGE_CONTENT_DXA],
    borders: tableBorders,
    rows: [new TableRow({
      children: [new TableCell({
        width: {
          size: PAGE_CONTENT_DXA,
          type: WidthType.DXA
        },
        shading: {
          type: ShadingType.CLEAR,
          fill: "F8FAFC"
        },
        margins: {
          top: content.isRestricted ? 65 : 90,
          bottom: content.isRestricted ? 65 : 90,
          left: 120,
          right: 120
        },
        children: [new Paragraph({
          children: [new TextRun({
            text: "Descripción del individuo/atleta:",
            bold: true,
            color: "0F172A",
            size: content.isRestricted ? 16 : 17,
            font: "Calibri"
          })]
        }), new Paragraph({
          spacing: {
            before: 40
          },
          children: [new TextRun({
            text: content.athleteDescription,
            color: "334155",
            size: 16,
            font: "Calibri"
          })]
        })]
      })]
    })]
  }) : null;
  const sportCompareTable = content.hasSomatotype && content.sportComparisonRows.length > 0 ? buildStyledTable(["Comparativa con Deporte Objetivo", "Referencia"], content.sportComparisonRows, {
    headFill: "0369A1",
    colWidthsPct: [40, 60],
    firstColBold: true,
    zebra: true,
    fontSize: 16,
    cellMarginV: content.isRestricted ? 28 : void 0
  }) : null;
  const somatoDocW = content.isRestricted ? 480 : 480;
  const somatoDocH = somatoImg ? Math.round(somatoImg.height / somatoImg.width * somatoDocW) : 0;
  const pageBreakParagraph = () => new Paragraph({
    pageBreakBefore: true,
    spacing: {
      before: 0,
      after: 0,
      line: 20,
      lineRule: LineRuleType.EXACT
    },
    children: [new TextRun({
      text: "",
      size: 2
    })]
  });
  const children: (Table | Paragraph)[] = [mainTitleBanner, spacer(content.isRestricted ? 45 : 70), athleteInfoTable];
  if (content.hasSilhouette && silhouetteSideBySideTable) {
    children.push(spacer(100), makeSectionHeader("1. SILUETA ANTROPOMÉTRICA 2D: MEDIDAS, PUNTOS Y NOMBRES"), spacer(60, true), silhouetteSideBySideTable);
  }
  if (vpcTable) {
    children.push(spacer(100), makeSectionHeader("2. VELOCIDAD PICO DE CRECIMIENTO (VPC / PHV)"), spacer(50, true), vpcTable);
  } else if (content.vpcOutOfRangeNote) {
    children.push(
      spacer(100),
      makeSectionHeader("2. VELOCIDAD PICO DE CRECIMIENTO (VPC / PHV)"),
      spacer(40, true),
      new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [new TextRun({
          text: content.vpcOutOfRangeNote,
          bold: true,
          size: 18,
          color: "475569",
          font: "Calibri"
        })]
      })
    );
  }
  if (monthlyTable) {
    if (content.hasSilhouette && !vpcTable && !content.vpcOutOfRangeNote) children.push(pageBreakParagraph());
    else children.push(spacer(content.isRestricted ? 60 : 100));
    children.push(makeSectionHeader(vpcTable || content.vpcOutOfRangeNote ? "3. CUADRO DE SEGUIMIENTO MENSUAL DE MEDIDAS ANTROPOMÉTRICAS" : "2. CUADRO DE SEGUIMIENTO MENSUAL DE MEDIDAS ANTROPOMÉTRICAS"), spacer(content.isRestricted ? 35 : 45, true), monthlyTable);
  }
  if (comp4CTable || comp5CTable) {
    const compTitle = comp5CTable ? "4. COMPOSICIÓN CORPORAL: 4 COMPONENTES Y 5 COMPONENTES" : "4. COMPOSICIÓN CORPORAL (4 COMPONENTES)";
    children.push(spacer(content.isRestricted ? 60 : 120), makeSectionHeader(compTitle), spacer(content.isRestricted ? 35 : 45, true));
    const makeDocxNote = (text: string, isWarning: boolean) => new Paragraph({
      spacing: { before: 40, after: 30 },
      children: [new TextRun({
        text,
        bold: isWarning,
        italics: !isWarning,
        size: 16,
        color: isWarning ? "B45309" : "475569",
        font: "Calibri"
      })]
    });
    if (comp4CTable) {
      children.push(comp4CTable);
      if (content.comp4CMissingNote) children.push(makeDocxNote(content.comp4CMissingNote, true));
      if (content.comp4CWarning) children.push(makeDocxNote(content.comp4CWarning, true));
      children.push(makeDocxNote(content.rochaKerrNote, false));
    }
    if (leeDetailTable) children.push(spacer(80), leeDetailTable);
    if (comp5CTable && comp5CIndTable) {
      children.push(spacer(comp4CTable ? 90 : 0), comp5CTable, spacer(80), comp5CIndTable);
      if (content.comp5CMissingNote) children.push(makeDocxNote(content.comp5CMissingNote, true));
      if (content.comp5CSittingEstNote) children.push(makeDocxNote(content.comp5CSittingEstNote, true));
      if (content.comp5CWarning) children.push(makeDocxNote(content.comp5CWarning, true));
      if (content.comp5COutOfRangeNote) children.push(makeDocxNote(content.comp5COutOfRangeNote, true));
      if (!comp4CTable) children.push(makeDocxNote(content.rochaKerrNote, false));
    }
  }
  if (propTable) {
    if (content.hasComp5C) {
      children.push(pageBreakParagraph());
    } else {
      children.push(spacer(120));
    }
    children.push(makeSectionHeader("5. PROPORCIONALIDADES (RESULTADOS Y DEPORTES RECOMENDADOS)"), spacer(50, true), propTable);
    if (top10RankingTable) {
      children.push(
        spacer(90),
        new Paragraph({
          spacing: { before: 40, after: 30 },
          children: [
            new TextRun({
              text: "Top 10 — Ranking de Deportes Compatibles (100% Índices de Proporcionalidad)",
              bold: true,
              size: 18,
              color: "312E81",
              font: "Calibri",
            }),
          ],
        }),
        new Paragraph({
          spacing: { before: 0, after: 55 },
          children: [
            new TextRun({
              text: "Cómo se evaluó: ",
              bold: true,
              size: 16,
              color: "1E1B4B",
              font: "Calibri",
            }),
            new TextRun({
              text: "El ranking se ordena al 100% según los índices de proporcionalidad corporal (6 principales ×2 pts y complementarios ×1 pt). Cuando hay empate, sube primero el deporte cuyo somatotipo de referencia es más cercano al del atleta medido (menor distancia d). La composición corporal (% grasa e IMO) se evalúa aparte como indicador del estado físico actual.",
              size: 16,
              color: "475569",
              font: "Calibri",
            }),
          ],
        }),
        top10RankingTable
      );
    }
  }
  if (content.hasSomatotype && somatoSummaryTable && descriptionBox && somatoImg) {
    if (content.isRestricted && (monthlyTable || comp4CTable)) {
      children.push(pageBreakParagraph());
    } else {
      children.push(spacer(120));
    }
    children.push(makeSectionHeader(content.isRestricted ? "6. SOMATOTIPO HEATH-CARTER, CLASIFICACIÓN Y SOMATOCARTA" : "6. SOMATOTIPO HEATH-CARTER, CLASIFICACIÓN Y SOMATOCARTA 2D"), spacer(content.isRestricted ? 40 : 50, true), somatoSummaryTable);
    if (somatoComponentTable) children.push(spacer(content.isRestricted ? 60 : 80), somatoComponentTable);
    children.push(spacer(content.isRestricted ? 60 : 80), descriptionBox);
    if (sportCompareTable) {
      children.push(spacer(content.isRestricted ? 60 : 80), sportCompareTable);
    }
    children.push(spacer(content.isRestricted ? 65 : 90), new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {
        before: 0,
        after: 0
      },
      children: [new ImageRun({
        data: somatoImg.bytes,
        transformation: {
          width: somatoDocW,
          height: somatoDocH
        },
        type: "png"
      })]
    }));
  }
  const doc = new Document({
    title: documentTitle,
    subject: content.headerSubtitle,
    creator: "Antropograp2D",
    sections: [{
      properties: {
        page: {
          size: {
            width: 11906,
            height: 16838
          },
          margin: {
            top: content.isRestricted ? 620 : 850,
            bottom: content.isRestricted ? 650 : 850,
            left: 850,
            right: 850,
            header: 340,
            footer: 340
          }
        }
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({
              text: "Evaluación Antropométrica · Página ",
              size: 15,
              color: "64748B",
              font: "Calibri"
            }), new TextRun({
              children: [PageNumber.CURRENT],
              size: 15,
              color: "64748B",
              font: "Calibri"
            }), new TextRun({
              text: " de ",
              size: 15,
              color: "64748B",
              font: "Calibri"
            }), new TextRun({
              children: [PageNumber.TOTAL_PAGES],
              size: 15,
              color: "64748B",
              font: "Calibri"
            })]
          })]
        })
      },
      children
    }]
  });
  const blob = await Packer.toBlob(doc);
  await saveOrShareBlob(blob, docxFilename);
}
