import { BodyDepths, BodyDimensions, LandmarkId, Point2D } from '../types/anthropometry';

export function distance2D(p1: Point2D, p2: Point2D): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}
export function snapToStep(value: number, step = 1): number {
  return Math.round(value / step) * step;
}
export const SYMMETRY_MAP: Partial<Record<LandmarkId, LandmarkId>> = {
  A: "B",
  B: "A",
  C: "D",
  D: "C",
  E: "F",
  F: "E",
  G: "H",
  H: "G",
  I: "J",
  J: "I",
  M_L: "M_R",
  M_R: "M_L",
  K: "L",
  L: "K"
};
export function computeBodyDimensions(
  landmarks: Record<LandmarkId, Point2D>,
  depths: BodyDepths
): BodyDimensions {
  const headTop = landmarks.N.y;
  const neckY = (landmarks.A.y + landmarks.B.y) / 2;
  const headHeight = Math.max(10, headTop - neckY);
  const headDiameter = headHeight;
  const shoulderWidth = distance2D(landmarks.A, landmarks.B);
  const pelvisWidth = distance2D(landmarks.C, landmarks.D);
  const torsoHeight = Math.abs((landmarks.A.y + landmarks.B.y) / 2 - (landmarks.C.y + landmarks.D.y) / 2);
  const upperArmLength = (distance2D(landmarks.A, landmarks.E) + distance2D(landmarks.B, landmarks.F)) / 2;
  const forearmLength = (distance2D(landmarks.E, landmarks.G) + distance2D(landmarks.F, landmarks.H)) / 2;
  const thighLength = (distance2D(landmarks.C, landmarks.I) + distance2D(landmarks.D, landmarks.J)) / 2;
  const shinLength = (distance2D(landmarks.I, landmarks.M_L) + distance2D(landmarks.J, landmarks.M_R)) / 2;
  const footLength = (distance2D(landmarks.M_L, landmarks.K) + distance2D(landmarks.M_R, landmarks.L)) / 2;
  return {
    totalHeight: Number(headTop.toFixed(1)),
    headDiameter: Number(headDiameter.toFixed(1)),
    headHeight: Number(headHeight.toFixed(1)),
    shoulderWidth: Number(shoulderWidth.toFixed(1)),
    torsoHeight: Number(torsoHeight.toFixed(1)),
    pelvisWidth: Number(pelvisWidth.toFixed(1)),
    upperArmLength: Number(upperArmLength.toFixed(1)),
    forearmLength: Number(forearmLength.toFixed(1)),
    thighLength: Number(thighLength.toFixed(1)),
    shinLength: Number(shinLength.toFixed(1)),
    footLength: Number(footLength.toFixed(1)),
    torsoDepth: depths.torsoDepth,
    headDepth: depths.headDepth,
    limbThickness: depths.limbThickness
  };
}
