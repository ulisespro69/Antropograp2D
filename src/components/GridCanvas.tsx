import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Maximize2, Move, ZoomIn, ZoomOut } from 'lucide-react';
import { IsakProfile, LandmarkId, Point2D } from '../types/anthropometry';
import { snapToStep, SYMMETRY_MAP } from '../utils/geometry';

export interface GridCanvasRef {
  fitToScreen: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setZoomPercent?: (percent: number) => void;
}

export interface GridCanvasProps {
  landmarks: Record<LandmarkId, Point2D>;
  onLandmarksChange: (landmarks: Record<LandmarkId, Point2D>) => void;
  pixelsPerCm: number;
  onZoomPercentChange?: (percent: number) => void;
  showPoints: boolean;
  onTogglePoints?: () => void;
  showGrid: boolean;
  onToggleGrid?: () => void;
  showDimensions: boolean;
  onToggleDimensions?: () => void;
  isakProfile?: IsakProfile;
}

export const LANDMARK_NAMES: Record<LandmarkId, { label: string; name: string }> = {
  N: {
    label: "N",
    name: "Cabeza (Coronilla)"
  },
  A: {
    label: "A",
    name: "Hombro Izquierdo"
  },
  B: {
    label: "B",
    name: "Hombro Derecho"
  },
  C: {
    label: "C",
    name: "Cadera Izquierda"
  },
  D: {
    label: "D",
    name: "Cadera Derecha"
  },
  E: {
    label: "E",
    name: "Codo Izquierdo"
  },
  F: {
    label: "F",
    name: "Codo Derecho"
  },
  G: {
    label: "G",
    name: "Mano Izquierda"
  },
  H: {
    label: "H",
    name: "Mano Derecha"
  },
  I: {
    label: "I",
    name: "Rodilla Izquierda"
  },
  J: {
    label: "J",
    name: "Rodilla Derecha"
  },
  M_L: {
    label: "M",
    name: "Tobillo Izquierdo"
  },
  M_R: {
    label: "M",
    name: "Tobillo Derecho"
  },
  K: {
    label: "K",
    name: "Punta Pie Izq"
  },
  L: {
    label: "L",
    name: "Punta Pie Der"
  }
};
export const GridCanvas = forwardRef<GridCanvasRef, GridCanvasProps>(({
  landmarks,
  onLandmarksChange,
  pixelsPerCm,
  onZoomPercentChange,
  showPoints,
  onTogglePoints,
  showGrid,
  onToggleGrid,
  showDimensions,
  onToggleDimensions,
  isakProfile
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({
    x: 0,
    y: 0
  });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({
    x: 0,
    y: 0
  });
  const [draggedPoint, setDraggedPoint] = useState<LandmarkId | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<LandmarkId | null>(null);
  const scale = pixelsPerCm * zoom;
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef(1);
  const [containerSize, setContainerSize] = useState({
    width: 0,
    height: 0
  });
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const {
          width,
          height
        } = entry.contentRect;
        if (width > 0 && height > 0) setContainerSize({
          width,
          height
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (onZoomPercentChange) onZoomPercentChange(Math.round(zoom * 100));
  }, [zoom, onZoomPercentChange]);
  const worldToScreen = useCallback((wx: number, wy: number, width: number, height: number) => {
    const originX = width / 2 + pan.x;
    const originY = height - 60 + pan.y;
    return {
      sx: originX + wx * scale,
      sy: originY - wy * scale
    };
  }, [pan, scale]);
  const screenToWorld = useCallback((sx: number, sy: number, width: number, height: number) => {
    const originX = width / 2 + pan.x;
    const originY = height - 60 + pan.y;
    return {
      wx: (sx - originX) / scale,
      wy: (originY - sy) / scale
    };
  }, [pan, scale]);
  const fitToModel = useCallback(() => {
    if (!containerRef.current) return;
    const {
      width,
      height
    } = containerRef.current.getBoundingClientRect();
    if (width <= 0 || height <= 0) return;
    const isCompact = width < 520;
    const modelHeightCm = Math.max(175, landmarks.N.y) + (isCompact ? 55 : 48);
    const modelWidthCm = isCompact ? 175 : 150;
    const vScale = height * (isCompact ? .72 : .7) / modelHeightCm;
    const hScale = width * (isCompact ? .84 : .76) / modelWidthCm;
    const newZoom = Math.min(vScale, hScale) / pixelsPerCm;
    const finalZoom = Math.max(.05, Math.min(newZoom, 4));
    setZoom(finalZoom);
    const currentScale = pixelsPerCm * finalZoom;
    const modelCenterY = landmarks.N.y / 2;
    const targetPanY = height / 2 + modelCenterY * currentScale - (height - 60);
    setPan({
      x: 0,
      y: targetPanY
    });
  }, [landmarks.N.y, pixelsPerCm]);
  useImperativeHandle(ref, () => ({
    zoomIn: () => setZoom(z => Math.min(z * 1.25, 5)),
    zoomOut: () => setZoom(z => Math.max(z / 1.25, .05)),
    fitToScreen: fitToModel
  }));
  useEffect(() => {
    const timer = setTimeout(() => {
      fitToModel();
    }, 50);
    return () => clearTimeout(timer);
  }, [fitToModel]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    const c = {
      bg: "#ffffff",
      gridSubtle: "rgba(14, 116, 144, 0.12)",
      grid5cm: "rgba(2, 132, 199, 0.35)",
      grid25cm: "rgba(3, 105, 161, 0.70)",
      axis: "#0284c7",
      ground: "#0f172a",
      lines: "#0f172a",
      labels: "#334155",
      nodeFill: "#0284c7",
      nodeStroke: "#0369a1",
      nodeText: "#ffffff",
      activeFill: "#0369a1",
      dimensionColor: "#0369a1"
    };
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, width, height);
    const topLeft = screenToWorld(0, 0, width, height);
    const bottomRight = screenToWorld(width, height, width, height);
    const origin = worldToScreen(0, 0, width, height);
    const minX = Math.floor(topLeft.wx) - 2;
    const maxX = Math.ceil(bottomRight.wx) + 2;
    const minY = Math.floor(bottomRight.wy) - 2;
    const maxY = Math.ceil(topLeft.wy) + 2;
    if (showGrid) {
      if (scale > 9) {
        ctx.strokeStyle = c.gridSubtle;
        ctx.lineWidth = .5;
        ctx.beginPath();
        for (let x = minX; x <= maxX; x++) if (x % 5 !== 0) {
          const sx = worldToScreen(x, 0, width, height).sx;
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, height);
        }
        for (let y = minY; y <= maxY; y++) if (y % 5 !== 0 && y !== 0) {
          const sy = worldToScreen(0, y, width, height).sy;
          ctx.moveTo(0, sy);
          ctx.lineTo(width, sy);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = c.grid5cm;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const startX = Math.floor(minX / 5) * 5;
      const startY = Math.floor(minY / 5) * 5;
      for (let x = startX; x <= maxX; x += 5) if (x % 25 !== 0) {
        const sx = worldToScreen(x, 0, width, height).sx;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
      }
      for (let y = startY; y <= maxY; y += 5) if (y % 25 !== 0 && y !== 0) {
        const sy = worldToScreen(0, y, width, height).sy;
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
      }
      ctx.stroke();
      ctx.strokeStyle = c.grid25cm;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let x = Math.floor(minX / 25) * 25; x <= maxX; x += 25) {
        const sx = worldToScreen(x, 0, width, height).sx;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
      }
      for (let y = Math.floor(minY / 25) * 25; y <= maxY; y += 25) {
        const sy = worldToScreen(0, y, width, height).sy;
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
      }
      ctx.stroke();
      const labelStep = scale < 4 ? 20 : scale < 7 ? 10 : 5;
      ctx.font = "10px \"JetBrains Mono\", monospace";
      ctx.fillStyle = c.labels;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      for (let x = Math.floor(minX / labelStep) * labelStep; x <= maxX; x += labelStep) {
        if (x === 0) continue;
        const sx = worldToScreen(x, 0, width, height).sx;
        const labelY = Math.min(Math.max(origin.sy + 16, 20), height - 10);
        ctx.fillText(`${x} cm`, sx, labelY);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let y = Math.floor(minY / labelStep) * labelStep; y <= maxY; y += labelStep) {
        if (y < 0) continue;
        const sy = worldToScreen(0, y, width, height).sy;
        const labelX = Math.min(Math.max(origin.sx - 8, 48), width - 10);
        ctx.fillText(`${y} cm`, labelX, sy);
      }
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(origin.sx, 0);
      ctx.lineTo(origin.sx, height);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = c.ground;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, origin.sy);
    ctx.lineTo(width, origin.sy);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < width; x += 14) {
      ctx.moveTo(x, origin.sy);
      ctx.lineTo(x - 8, origin.sy + 8);
    }
    ctx.stroke();
    if (!(landmarks.N.y >= 120 && landmarks.N.y <= 230)) return;
    const pts = landmarks;
    const sN = worldToScreen(pts.N.x, pts.N.y, width, height);
    const sA = worldToScreen(pts.A.x, pts.A.y, width, height);
    const sB = worldToScreen(pts.B.x, pts.B.y, width, height);
    const sC = worldToScreen(pts.C.x, pts.C.y, width, height);
    const sD = worldToScreen(pts.D.x, pts.D.y, width, height);
    const sE = worldToScreen(pts.E.x, pts.E.y, width, height);
    const sF = worldToScreen(pts.F.x, pts.F.y, width, height);
    const sG = worldToScreen(pts.G.x, pts.G.y, width, height);
    const sH = worldToScreen(pts.H.x, pts.H.y, width, height);
    const sI = worldToScreen(pts.I.x, pts.I.y, width, height);
    const sJ = worldToScreen(pts.J.x, pts.J.y, width, height);
    const sML = worldToScreen(pts.M_L.x, pts.M_L.y, width, height);
    const sMR = worldToScreen(pts.M_R.x, pts.M_R.y, width, height);
    const sK = worldToScreen(pts.K.x, pts.K.y, width, height);
    const sL = worldToScreen(pts.L.x, pts.L.y, width, height);
    ctx.strokeStyle = c.lines;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(sA.sx, sA.sy);
    ctx.lineTo(sB.sx, sB.sy);
    ctx.lineTo(sD.sx, sD.sy);
    ctx.lineTo(sC.sx, sC.sy);
    ctx.closePath();
    ctx.stroke();
    const shoulderMidY = (sA.sy + sB.sy) / 2;
    const shoulderMidX = (sA.sx + sB.sx) / 2;
    const headRadiusPx = Math.abs(shoulderMidY - sN.sy) / 2;
    const headCenterY = (sN.sy + shoulderMidY) / 2;
    ctx.beginPath();
    ctx.arc(shoulderMidX, headCenterY, headRadiusPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sA.sx, sA.sy);
    ctx.lineTo(sE.sx, sE.sy);
    ctx.lineTo(sG.sx, sG.sy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sB.sx, sB.sy);
    ctx.lineTo(sF.sx, sF.sy);
    ctx.lineTo(sH.sx, sH.sy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sC.sx, sC.sy);
    ctx.lineTo(sI.sx, sI.sy);
    ctx.lineTo(sML.sx, sML.sy);
    ctx.lineTo(sK.sx, sK.sy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sD.sx, sD.sy);
    ctx.lineTo(sJ.sx, sJ.sy);
    ctx.lineTo(sMR.sx, sMR.sy);
    ctx.lineTo(sL.sx, sL.sy);
    ctx.stroke();
    if (showDimensions) {
      const p = isakProfile;
      const valStature = p?.stature && p.stature > 0 ? p.stature : pts.N.y;
      const valBiacromial = p?.biacromial && p.biacromial > 0 ? p.biacromial : Math.abs(pts.B.x - pts.A.x);
      const valBiiliocristal = p?.biiliocristal && p.biiliocristal > 0 ? p.biiliocristal : Math.abs(pts.D.x - pts.C.x);
      const valShoulderSitting = p?.sittingShoulderHeight && p.sittingShoulderHeight > 0 ? p.sittingShoulderHeight : Math.abs(pts.A.y - pts.C.y);
      const valArm = p?.acromialeRadiale && p.acromialeRadiale > 0 ? p.acromialeRadiale : Math.hypot(pts.E.x - pts.A.x, pts.E.y - pts.A.y);
      const valForearmHand = p?.radialeStylion && p?.midstylionDactylion && p.radialeStylion + p.midstylionDactylion > 0 ? p.radialeStylion + p.midstylionDactylion : Math.hypot(pts.G.x - pts.E.x, pts.G.y - pts.E.y);
      const valThigh = p?.trochTibialeLat && p.trochTibialeLat > 0 ? p.trochTibialeLat : Math.hypot(pts.I.x - pts.C.x, pts.I.y - pts.C.y);
      const valTibiale = p?.tibialeLatHeight && p.tibialeLatHeight > 0 ? p.tibialeLatHeight : pts.I.y;
      const valFoot = p?.footLength && p.footLength > 0 ? p.footLength : Math.abs(pts.K.x - pts.M_L.x);
      const maxX = Math.max(sB.sx, sF.sx, sH.sx, sD.sx) + 42;
      drawVerticalDimension(ctx, maxX, sN.sy, origin.sy, `N-M: ${valStature.toFixed(1)} cm (Estatura)`, "#0284c7");
      drawDimensionLine(ctx, sA.sx, sA.sy - 22, sB.sx, sB.sy - 22, `A-B: ${valBiacromial.toFixed(1)} cm (Biacromial)`, "#0284c7");
      drawDimensionLine(ctx, sC.sx, sC.sy, sD.sx, sD.sy, `C-D: ${valBiiliocristal.toFixed(1)} cm (Biiliocristal)`, "#0284c7");
      const minX = Math.min(sA.sx, sC.sx) - 24;
      drawVerticalDimension(ctx, minX, sA.sy, sC.sy, `A-C: ${valShoulderSitting.toFixed(1)} cm (Hombro sentado)`, "#0284c7");
      drawDimensionBadge(ctx, (sA.sx + sE.sx) / 2 - 24, (sA.sy + sE.sy) / 2, "A-E", `${valArm.toFixed(1)} cm`);
      drawDimensionBadge(ctx, (sB.sx + sF.sx) / 2 + 24, (sB.sy + sF.sy) / 2, "B-F", `${valArm.toFixed(1)} cm`);
      drawDimensionBadge(ctx, (sE.sx + sG.sx) / 2 - 26, (sE.sy + sG.sy) / 2, "E-G", `${valForearmHand.toFixed(1)} cm`);
      drawDimensionBadge(ctx, (sF.sx + sH.sx) / 2 + 26, (sF.sy + sH.sy) / 2, "F-H", `${valForearmHand.toFixed(1)} cm`);
      drawDimensionBadge(ctx, (sC.sx + sI.sx) / 2 - 24, (sC.sy + sI.sy) / 2, "C-I", `${valThigh.toFixed(1)} cm`);
      drawDimensionBadge(ctx, (sD.sx + sJ.sx) / 2 + 24, (sD.sy + sJ.sy) / 2, "D-J", `${valThigh.toFixed(1)} cm`);
      drawDimensionBadge(ctx, (sI.sx + sK.sx) / 2 - 24, (sI.sy + sK.sy) / 2, "I-K", `${valTibiale.toFixed(1)} cm`);
      drawDimensionBadge(ctx, (sJ.sx + sL.sx) / 2 + 24, (sJ.sy + sL.sy) / 2, "J-L", `${valTibiale.toFixed(1)} cm`);
      drawDimensionBadge(ctx, (sML.sx + sK.sx) / 2, sML.sy + 18, "M", `${valFoot.toFixed(1)} cm (Pie)`);
    }
    const landmarkList: LandmarkId[] = ["N", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "M_L", "M_R", "K", "L"];
    const screenPoints: Record<LandmarkId, { sx: number; sy: number }> = {
      N: sN,
      A: sA,
      B: sB,
      C: sC,
      D: sD,
      E: sE,
      F: sF,
      G: sG,
      H: sH,
      I: sI,
      J: sJ,
      M_L: sML,
      M_R: sMR,
      K: sK,
      L: sL
    };
    if (showPoints) landmarkList.forEach(id => {
      const sp = screenPoints[id];
      const isHovered = hoveredPoint === id;
      const isDragged = draggedPoint === id;
      const nodeInfo = LANDMARK_NAMES[id];
      const radius = isDragged ? 13 : isHovered ? 12 : 10;
      if (isHovered || isDragged) {
        ctx.beginPath();
        ctx.arc(sp.sx, sp.sy, radius + 4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(2, 132, 199, 0.2)";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(sp.sx, sp.sy, radius, 0, Math.PI * 2);
      ctx.fillStyle = isDragged ? c.activeFill : c.nodeFill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isDragged ? "#ffffff" : c.nodeStroke;
      ctx.stroke();
      ctx.fillStyle = c.nodeText;
      ctx.font = "bold 10px \"Plus Jakarta Sans\", sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(nodeInfo.label, sp.sx, sp.sy);
      if (isHovered || isDragged) {
        const pt = pts[id];
        const coordText = `${nodeInfo.label} (${pt.x >= 0 ? "+" : ""}${pt.x.toFixed(1)} cm, ${pt.y.toFixed(1)} cm)`;
        ctx.font = "11px \"JetBrains Mono\", monospace";
        const textWidth = ctx.measureText(coordText).width;
        const tagX = sp.sx;
        const tagY = sp.sy - radius - 16;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(tagX - textWidth / 2 - 8, tagY - 10, textWidth + 16, 20, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(coordText, tagX, tagY);
      }
    });else if (hoveredPoint || draggedPoint) {
      const activeId = draggedPoint || hoveredPoint;
      if (activeId) {
        const sp = screenPoints[activeId];
        const nodeInfo = LANDMARK_NAMES[activeId];
        ctx.beginPath();
        ctx.arc(sp.sx, sp.sy, 7, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(2, 132, 199, 0.3)";
        ctx.fill();
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const pt = pts[activeId];
        const coordText = `${nodeInfo.label} (${pt.x >= 0 ? "+" : ""}${pt.x.toFixed(1)} cm, ${pt.y.toFixed(1)} cm)`;
        ctx.font = "11px \"JetBrains Mono\", monospace";
        const textWidth = ctx.measureText(coordText).width;
        const tagX = sp.sx;
        const tagY = sp.sy - 18;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(tagX - textWidth / 2 - 8, tagY - 10, textWidth + 16, 20, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(coordText, tagX, tagY);
      }
    }
  }, [landmarks, pan, scale, hoveredPoint, draggedPoint, screenToWorld, worldToScreen, showGrid, showPoints, showDimensions, containerSize, isakProfile]);
  const drawDimensionBadge = (ctx: CanvasRenderingContext2D, x: number, y: number, pointTag: string, valText: string, color = "#0284c7") => {
    const canvasW = ctx.canvas.getBoundingClientRect().width;
    const isCompact = canvasW < 480;
    ctx.save();
    ctx.font = isCompact ? "bold 8.5px \"JetBrains Mono\", monospace" : "bold 9px \"JetBrains Mono\", monospace";
    const label = `${pointTag}: ${valText}`;
    const bw = ctx.measureText(label).width + 10;
    const bh = 17;
    const clampedX = Math.max(bw / 2 + 6, Math.min(canvasW - bw / 2 - 6, x));
    const bx = clampedX - bw / 2;
    const by = y - bh / 2;
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, clampedX, y);
    ctx.restore();
  };
  const drawDimensionLine = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, text: string, color: string) => {
    const canvasW = ctx.canvas.getBoundingClientRect().width;
    const isCompact = canvasW < 480;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.moveTo(x1, y1 - 4);
    ctx.lineTo(x1, y1 + 4);
    ctx.moveTo(x2, y2 - 4);
    ctx.lineTo(x2, y2 + 4);
    ctx.stroke();
    ctx.font = isCompact ? "bold 8.5px \"JetBrains Mono\", monospace" : "bold 9.5px \"JetBrains Mono\", monospace";
    const textW = ctx.measureText(text).width;
    const rawMx = (x1 + x2) / 2;
    const mx = Math.max(textW / 2 + 8, Math.min(canvasW - textW / 2 - 8, rawMx));
    const my = y1 - 2;
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx - textW / 2 - 4, my - 13, textW + 8, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, mx, my - 5.5);
    ctx.restore();
  };
  const drawVerticalDimension = (ctx: CanvasRenderingContext2D, x: number, y1: number, y2: number, text: string, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y2);
    ctx.moveTo(x - 4, y1);
    ctx.lineTo(x + 4, y1);
    ctx.moveTo(x - 4, y2);
    ctx.lineTo(x + 4, y2);
    ctx.stroke();
    ctx.save();
    const midY = (y1 + y2) / 2;
    ctx.translate(x + 10, midY);
    ctx.rotate(Math.PI / 2);
    ctx.font = "bold 9.5px \"JetBrains Mono\", monospace";
    const textW = ctx.measureText(text).width;
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-textW / 2 - 4, -7.5, textW + 8, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 0);
    ctx.restore();
    ctx.restore();
  };
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (landmarks.N.y < 120 || landmarks.N.y > 230) {
      setIsPanning(true);
      setPanStart({
        x: e.clientX - pan.x,
        y: e.clientY - pan.y
      });
      return;
    }
    const hitRadius = 16;
    let clickedId: LandmarkId | null = null;
    if (showPoints) for (const id of ["N", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "M_L", "M_R", "K", "L"] as LandmarkId[]) {
      const pt = landmarks[id];
      const sp = worldToScreen(pt.x, pt.y, rect.width, rect.height);
      if (Math.hypot(sp.sx - sx, sp.sy - sy) <= hitRadius) {
        clickedId = id;
        break;
      }
    }
    if (clickedId) setDraggedPoint(clickedId);else {
      setIsPanning(true);
      setPanStart({
        x: e.clientX - pan.x,
        y: e.clientY - pan.y
      });
    }
  };
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (landmarks.N.y < 120 || landmarks.N.y > 230) {
      setHoveredPoint(null);
      if (isPanning) setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
      return;
    }
    if (draggedPoint) {
      const worldPos = screenToWorld(sx, sy, rect.width, rect.height);
      let newX = snapToStep(worldPos.wx, 1);
      let newY = Math.max(0, snapToStep(worldPos.wy, 1));
      if (draggedPoint === "N") newX = 0;
      const updated = {
        ...landmarks
      };
      updated[draggedPoint] = {
        x: Number(newX.toFixed(1)),
        y: Number(newY.toFixed(1))
      };
      if (SYMMETRY_MAP[draggedPoint]) {
        const mirrorId = SYMMETRY_MAP[draggedPoint];
        updated[mirrorId] = {
          x: Number((-newX).toFixed(1)),
          y: Number(newY.toFixed(1))
        };
      }
      onLandmarksChange(updated);
      return;
    }
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
      return;
    }
    if (!showPoints) {
      setHoveredPoint(null);
      return;
    }
    const hitRadius = 14;
    let foundHover: LandmarkId | null = null;
    for (const id of ["N", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "M_L", "M_R", "K", "L"] as LandmarkId[]) {
      const pt = landmarks[id];
      const sp = worldToScreen(pt.x, pt.y, rect.width, rect.height);
      if (Math.hypot(sp.sx - sx, sp.sy - sy) <= hitRadius) {
        foundHover = id;
        break;
      }
    }
    setHoveredPoint(foundHover);
  };
  const handleMouseUp = () => {
    setDraggedPoint(null);
    setIsPanning(false);
  };
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : .85;
    setZoom(prev => Math.max(.05, Math.min(prev * zoomFactor, 5)));
  };
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      pinchStartDistRef.current = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      pinchStartZoomRef.current = zoom;
      setDraggedPoint(null);
      setIsPanning(false);
      return;
    }
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const sx = touch.clientX - rect.left;
      const sy = touch.clientY - rect.top;
      if (landmarks.N.y < 120 || landmarks.N.y > 230) {
        setIsPanning(true);
        setPanStart({
          x: touch.clientX - pan.x,
          y: touch.clientY - pan.y
        });
        return;
      }
      const touchHitRadius = 26;
      let clickedId: LandmarkId | null = null;
      if (showPoints) for (const id of ["N", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "M_L", "M_R", "K", "L"] as LandmarkId[]) {
        const pt = landmarks[id];
        const sp = worldToScreen(pt.x, pt.y, rect.width, rect.height);
        if (Math.hypot(sp.sx - sx, sp.sy - sy) <= touchHitRadius) {
          clickedId = id;
          break;
        }
      }
      if (clickedId) setDraggedPoint(clickedId);else {
        setIsPanning(true);
        setPanStart({
          x: touch.clientX - pan.x,
          y: touch.clientY - pan.y
        });
      }
    }
  };
  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (e.touches.length === 2 && pinchStartDistRef.current !== null) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      if (pinchStartDistRef.current > 0) {
        const factor = currentDist / pinchStartDistRef.current;
        const targetZoom = pinchStartZoomRef.current * factor;
        setZoom(Math.max(.05, Math.min(targetZoom, 5)));
      }
      return;
    }
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const sx = touch.clientX - rect.left;
      const sy = touch.clientY - rect.top;
      if (draggedPoint) {
        const worldPos = screenToWorld(sx, sy, rect.width, rect.height);
        let newX = snapToStep(worldPos.wx, 1);
        let newY = Math.max(0, snapToStep(worldPos.wy, 1));
        if (draggedPoint === "N") newX = 0;
        const updated = {
          ...landmarks
        };
        updated[draggedPoint] = {
          x: Number(newX.toFixed(1)),
          y: Number(newY.toFixed(1))
        };
        if (SYMMETRY_MAP[draggedPoint]) {
          const mirrorId = SYMMETRY_MAP[draggedPoint];
          updated[mirrorId] = {
            x: Number((-newX).toFixed(1)),
            y: Number(newY.toFixed(1))
          };
        }
        onLandmarksChange(updated);
        return;
      }
      if (isPanning) {
        setPan({
          x: touch.clientX - panStart.x,
          y: touch.clientY - panStart.y
        });
        return;
      }
    }
  };
  const handleTouchEnd = () => {
    setDraggedPoint(null);
    setIsPanning(false);
    pinchStartDistRef.current = null;
  };
  return <div ref={containerRef} className="relative w-full h-full flex flex-col select-none overflow-hidden touch-none">{landmarks.N.y >= 120 && landmarks.N.y <= 230 && <div className="hidden sm:flex absolute bottom-3 left-3 z-10 pointer-events-none items-center gap-2 text-[11px] text-slate-600 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-md border border-slate-200 shadow-xs max-w-[calc(100%-175px)] lg:max-w-[calc(100%-24px)]"><Move className="w-3.5 h-3.5 text-sky-600 shrink-0" /><span className="leading-snug">{showPoints ? "Arrastra los puntos A-N para ajustar · Rueda o pellizco: Zoom · Arrastra fondo: Mover" : "Puntos ocultos · Arrastra para mover lienzo · Rueda o pellizco: Zoom"}</span></div>}<div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-sm p-1 rounded-lg border border-slate-200 shadow-sm sm:hidden"><button onClick={() => setZoom(z => Math.max(z / 1.25, .05))} className="w-9 h-9 flex items-center justify-center rounded-md bg-slate-50 active:bg-slate-200 text-slate-700" title="Alejar zoom" aria-label="Alejar zoom"><ZoomOut className="w-4 h-4 text-sky-600" /></button><span className="text-[11px] font-mono font-bold text-slate-700 px-1.5 tabular-nums">{Math.round(zoom * 100)}%</span><button onClick={() => setZoom(z => Math.min(z * 1.25, 5))} className="w-9 h-9 flex items-center justify-center rounded-md bg-slate-50 active:bg-slate-200 text-slate-700" title="Acercar zoom" aria-label="Acercar zoom"><ZoomIn className="w-4 h-4 text-sky-600" /></button><button onClick={fitToModel} className="w-9 h-9 flex items-center justify-center rounded-md bg-sky-50 active:bg-sky-100 text-sky-700 ml-0.5 border border-sky-200" title="Ajustar a pantalla" aria-label="Ajustar a pantalla"><Maximize2 className="w-3.5 h-3.5" /></button></div><canvas ref={canvasRef} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp} onWheel={handleWheel} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onTouchCancel={handleTouchEnd} className={`w-full h-full flex-1 touch-none ${isPanning ? "cursor-grabbing" : draggedPoint ? "cursor-crosshair" : "cursor-default"}`} /></div>;
});
