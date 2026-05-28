/**
 * Pose matching: единая система координат (MediaPipe image [0,1]).
 * Hips-torso нормализация, original vs mirrored.
 */

import {
  type Point2D,
  computeHipsTorsoRef,
  normalizeToHipsTorso,
  denormalizeToImageSpace,
  landmarksToMap,
  templateToMap,
} from './poseCoords'

export type { Point2D }

export type LandmarkPoints = Record<string, Point2D>

const PREFERRED_LANDMARKS = [
  'left_shoulder',
  'right_shoulder',
  'left_hip',
  'right_hip',
  'left_elbow',
  'right_elbow',
  'left_knee',
  'right_knee',
  'left_wrist',
  'right_wrist',
  'left_ankle',
  'right_ankle',
  'nose',
  'left_ear',
  'right_ear',
  'mouth_left',
  'mouth_right',
  'left_heel',
  'right_heel',
  'left_foot_index',
  'right_foot_index',
]

const LANDMARK_WEIGHTS: Record<string, number> = {
  left_shoulder: 1.5,
  right_shoulder: 1.5,
  left_hip: 1.5,
  right_hip: 1.5,
  left_elbow: 1.3,
  right_elbow: 1.3,
  left_knee: 1.3,
  right_knee: 1.3,
  left_wrist: 1.0,
  right_wrist: 1.0,
  left_ankle: 1.0,
  right_ankle: 1.0,
  nose: 0.8,
  left_ear: 0.6,
  right_ear: 0.6,
  mouth_left: 0.5,
  mouth_right: 0.5,
  left_heel: 0.7,
  right_heel: 0.7,
  left_foot_index: 0.6,
  right_foot_index: 0.6,
}

const MIRROR_PAIRS: [string, string][] = [
  ['left_shoulder', 'right_shoulder'],
  ['left_elbow', 'right_elbow'],
  ['left_wrist', 'right_wrist'],
  ['left_hip', 'right_hip'],
  ['left_knee', 'right_knee'],
  ['left_ankle', 'right_ankle'],
  ['left_ear', 'right_ear'],
  ['left_heel', 'right_heel'],
  ['left_foot_index', 'right_foot_index'],
  ['mouth_left', 'mouth_right'],
]

const MIN_COMMON_LANDMARKS = 6

function toKey(name: string): string {
  return name.toLowerCase().replace(/\s/g, '_')
}

function getMirrorKey(name: string): string {
  for (const [a, b] of MIRROR_PAIRS) {
    if (name === a) return b
    if (name === b) return a
  }
  return name
}

function getWeight(name: string): number {
  return LANDMARK_WEIGHTS[name] ?? 1.0
}

export function getCommonLandmarkNames(
  userMap: Record<string, Point2D>,
  templateMap: Record<string, [number, number] | number[]>
): string[] {
  const userKeys = new Set(Object.keys(userMap).map(toKey))
  const templateKeys = new Set(Object.keys(templateMap).map(toKey))
  const common: string[] = []
  for (const name of PREFERRED_LANDMARKS) {
    const key = toKey(name)
    if (userKeys.has(key) && templateKeys.has(key)) {
      common.push(key)
    }
  }
  for (const key of templateKeys) {
    if (userKeys.has(key) && !common.includes(key)) {
      common.push(key)
    }
  }
  return common
}

function mirrorNormalized(points: Record<string, Point2D>): Record<string, Point2D> {
  const result: Record<string, Point2D> = {}
  for (const [name, p] of Object.entries(points)) {
    result[name] = { x: -p.x, y: p.y }
  }
  return result
}

function swapLeftRight(points: Record<string, Point2D>): Record<string, Point2D> {
  const result: Record<string, Point2D> = {}
  for (const [name, p] of Object.entries(points)) {
    result[getMirrorKey(name)] = { ...p }
  }
  return result
}

function computeFitError(
  userPoints: Record<string, Point2D>,
  templatePoints: Record<string, Point2D>,
  commonNames: string[]
): { totalError: number; avgError: number } {
  let totalError = 0
  let totalWeight = 0
  for (const name of commonNames) {
    const up = userPoints[name]
    const tp = templatePoints[name]
    if (!up || !tp) continue
    const dx = up.x - tp.x
    const dy = up.y - tp.y
    const w = getWeight(name)
    totalError += Math.sqrt(dx * dx + dy * dy) * w
    totalWeight += w
  }
  return {
    totalError,
    avgError: totalWeight > 0 ? totalError / totalWeight : Infinity,
  }
}

export interface BoundingSquare {
  minX: number
  maxX: number
  minY: number
  maxY: number
  size: number
  cx: number
  cy: number
  left: number
  right: number
  top: number
  bottom: number
}

export function computeBoundingSquare(points: LandmarkPoints): BoundingSquare | null {
  const pts = Object.values(points)
  if (pts.length === 0) return null

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const p of pts) {
    minX = Math.min(minX, p.x)
    maxX = Math.max(maxX, p.x)
    minY = Math.min(minY, p.y)
    maxY = Math.max(maxY, p.y)
  }
  const w = maxX - minX
  const h = maxY - minY
  const size = Math.max(w, h, 1e-6)
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const half = size / 2
  return {
    minX,
    maxX,
    minY,
    maxY,
    size,
    cx,
    cy,
    left: cx - half,
    right: cx + half,
    top: cy - half,
    bottom: cy + half,
  }
}

export function normalizeLandmarksToSquare(
  points: LandmarkPoints,
  square: BoundingSquare
): LandmarkPoints {
  const { left, top, size } = square
  const result: LandmarkPoints = {}
  for (const [name, p] of Object.entries(points)) {
    result[name] = {
      x: (p.x - left) / size,
      y: (p.y - top) / size,
    }
  }
  return result
}

export function mirrorNormalizedLandmarks(points: LandmarkPoints): LandmarkPoints {
  return mirrorNormalized(points) as LandmarkPoints
}

export function swapLeftRightLandmarkNames(points: LandmarkPoints): LandmarkPoints {
  return swapLeftRight(points) as LandmarkPoints
}

export interface PoseMatchResult {
  orientation: 'original' | 'mirrored'
  totalError: number
  avgError: number
  errorOriginal: number
  errorMirrored: number
  matchedPointsCount: number
  userNormalized: Record<string, Point2D>
  matchedTemplate: Record<string, Point2D>
  commonLandmarks: string[]
  userBoundingSquare: BoundingSquare | null
}

/**
 * Найти лучший match: только image coords [0,1], hips-torso нормализация.
 * matchedTemplate всегда в [0,1], клампится.
 */
export function findBestPoseMatch(
  userLandmarks: Array<{ name: string; x: number; y: number }>,
  templateLandmarks: Record<string, [number, number] | number[]>
): PoseMatchResult {
  const userMap = landmarksToMap(userLandmarks)
  const templateMap = templateToMap(templateLandmarks)

  const commonLandmarks = getCommonLandmarkNames(userMap, templateLandmarks)
  if (commonLandmarks.length < MIN_COMMON_LANDMARKS) {
    return {
      orientation: 'original',
      totalError: Infinity,
      avgError: Infinity,
      errorOriginal: Infinity,
      errorMirrored: Infinity,
      matchedPointsCount: commonLandmarks.length,
      userNormalized: {},
      matchedTemplate: {},
      commonLandmarks,
      userBoundingSquare: null,
    }
  }

  const userCommon: Record<string, Point2D> = {}
  const templateCommon: Record<string, Point2D> = {}
  for (const name of commonLandmarks) {
    const up = userMap[name]
    const tp = templateMap[name]
    if (up) userCommon[name] = up
    if (tp) templateCommon[name] = tp
  }

  const userRef = computeHipsTorsoRef(userCommon)
  const templateRef = computeHipsTorsoRef(templateCommon)
  const userSquare = computeBoundingSquare(userCommon)
  const templateSquare = computeBoundingSquare(templateCommon)

  let userNormalized: Record<string, Point2D>
  let templateNormalized: Record<string, Point2D>

  if (userRef && templateRef) {
    userNormalized = normalizeToHipsTorso(userCommon, userRef)
    templateNormalized = normalizeToHipsTorso(templateCommon, templateRef)
  } else if (userSquare && templateSquare) {
    userNormalized = normalizeLandmarksToSquare(userCommon, userSquare)
    templateNormalized = normalizeLandmarksToSquare(templateCommon, templateSquare)
  } else {
    return {
      orientation: 'original',
      totalError: Infinity,
      avgError: Infinity,
      errorOriginal: Infinity,
      errorMirrored: Infinity,
      matchedPointsCount: commonLandmarks.length,
      userNormalized: {},
      matchedTemplate: {},
      commonLandmarks,
      userBoundingSquare: userSquare,
    }
  }

  const { totalError: errorOriginal, avgError: avgOriginal } = computeFitError(
    userNormalized,
    templateNormalized,
    commonLandmarks
  )

  const templateMirrored = swapLeftRight(mirrorNormalized(templateNormalized))
  const { totalError: errorMirrored, avgError: avgMirrored } = computeFitError(
    userNormalized,
    templateMirrored,
    commonLandmarks
  )

  const useMirrored = errorMirrored < errorOriginal
  const bestTemplateNormalized = useMirrored ? templateMirrored : templateNormalized

  let matchedTemplate: Record<string, Point2D>
  if (userRef) {
    matchedTemplate = denormalizeToImageSpace(bestTemplateNormalized, userRef, true)
  } else if (userSquare) {
    const { left, top, size } = userSquare
    matchedTemplate = {}
    for (const [name, p] of Object.entries(bestTemplateNormalized)) {
      const x = Math.max(0, Math.min(1, left + p.x * size))
      const y = Math.max(0, Math.min(1, top + p.y * size))
      matchedTemplate[name] = { x, y }
    }
  } else {
    matchedTemplate = {}
  }

  return {
    orientation: useMirrored ? 'mirrored' : 'original',
    totalError: useMirrored ? errorMirrored : errorOriginal,
    avgError: useMirrored ? avgMirrored : avgOriginal,
    errorOriginal: avgOriginal,
    errorMirrored: avgMirrored,
    matchedPointsCount: commonLandmarks.length,
    userNormalized,
    matchedTemplate,
    commonLandmarks,
    userBoundingSquare: userSquare,
  }
}
