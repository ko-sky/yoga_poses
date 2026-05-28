import type { Landmark } from '@/types'

export interface PoseMatchResult {
  matchedTemplateLandmarks: Record<string, { x: number; y: number }>
  orientation: 'original' | 'mirrored'
  fitError: number
  fitErrorOriginal: number
  fitErrorMirrored: number
  averageDistance: number
  scaleFactor: number
  translation: { x: number; y: number }
  rotationDeg?: number
  matchedPoints: string[]
}

const MATCH_LANDMARKS = [
  'left_shoulder', 'right_shoulder', 'left_hip', 'right_hip',
  'left_knee', 'right_knee', 'left_ankle', 'right_ankle',
  'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist',
]

const MIRROR_PAIRS: [string, string][] = [
  ['left_shoulder', 'right_shoulder'],
  ['left_elbow', 'right_elbow'],
  ['left_wrist', 'right_wrist'],
  ['left_hip', 'right_hip'],
  ['left_knee', 'right_knee'],
  ['left_ankle', 'right_ankle'],
]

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

export interface NormalizedPoint {
  name: string
  x: number
  y: number
}

/** Нормализация позы: центрирование по тазу, масштаб по корпусу. */
export function normalizePose(
  landmarks: Record<string, { x: number; y: number }> | Landmark[]
): { points: NormalizedPoint[]; center: { x: number; y: number }; scale: number } {
  const map: Record<string, { x: number; y: number }> = {}
  if (Array.isArray(landmarks)) {
    for (const lm of landmarks) {
      map[toKey(lm.name)] = { x: lm.x, y: lm.y }
    }
  } else {
    for (const [k, v] of Object.entries(landmarks)) {
      map[toKey(k)] = v
    }
  }

  const leftHip = map['left_hip']
  const rightHip = map['right_hip']
  const leftShoulder = map['left_shoulder']
  const rightShoulder = map['right_shoulder']

  if (!leftHip || !rightHip || !leftShoulder || !rightShoulder) {
    return { points: [], center: { x: 0.5, y: 0.5 }, scale: 0.2 }
  }

  const centerX = (leftHip.x + rightHip.x) / 2
  const centerY = (leftHip.y + rightHip.y) / 2
  const shoulderY = (leftShoulder.y + rightShoulder.y) / 2
  const hipY = (leftHip.y + rightHip.y) / 2
  const torsoW = Math.abs(rightShoulder.x - leftShoulder.x)
  const torsoH = Math.abs(shoulderY - hipY)
  const scale = Math.max(Math.sqrt(torsoW * torsoW + torsoH * torsoH), 1e-6)

  const points: NormalizedPoint[] = []
  for (const [name, pt] of Object.entries(map)) {
    points.push({
      name,
      x: (pt.x - centerX) / scale,
      y: (pt.y - centerY) / scale,
    })
  }
  return { points, center: { x: centerX, y: centerY }, scale }
}

/** Горизонтальное отражение template landmarks (x -> 1-x, swap left/right). */
export function mirrorPoseHorizontally(
  landmarks: Record<string, [number, number] | number[]>
): Record<string, [number, number]> {
  const result: Record<string, [number, number]> = {}
  for (const [name, coord] of Object.entries(landmarks)) {
    const key = toKey(name)
    const srcKey = getMirrorKey(key)
    const src = landmarks[srcKey] ?? coord
    const [x, y] = Array.isArray(src) ? src : [0, 0]
    result[key] = [1 - x, y]
  }
  return result
}

/** Средняя дистанция между соответствующими точками (в нормализованном пространстве). */
export function computePoseFitError(
  inputPoints: NormalizedPoint[],
  templatePoints: NormalizedPoint[]
): number {
  const inputMap = new Map(inputPoints.map((p) => [p.name, p]))
  let totalDist = 0
  let count = 0
  for (const tp of templatePoints) {
    const ip = inputMap.get(tp.name)
    if (!ip) continue
    const d = Math.hypot(tp.x - ip.x, tp.y - ip.y)
    totalDist += d
    count++
  }
  return count >= 4 ? totalDist / count : Infinity
}

/** Выравнивание template к input: scale + translate. Возвращает landmarks в 0-1. */
export function alignTemplateToInput(
  templateLandmarks: Record<string, [number, number]>,
  inputCenter: { x: number; y: number },
  inputScale: number
): Record<string, { x: number; y: number }> {
  const lh = templateLandmarks['left_hip']
  const rh = templateLandmarks['right_hip']
  const ls = templateLandmarks['left_shoulder']
  const rs = templateLandmarks['right_shoulder']
  const tplCenter = lh && rh
    ? { x: (lh[0] + rh[0]) / 2, y: (lh[1] + rh[1]) / 2 }
    : { x: 0.5, y: 0.55 }
  const tplShoulders = ls && rs
    ? { x: (ls[0] + rs[0]) / 2, y: (ls[1] + rs[1]) / 2 }
    : { x: 0.5, y: 0.28 }
  const tplTorso = Math.hypot(tplShoulders.x - tplCenter.x, tplShoulders.y - tplCenter.y) || 0.2

  const scaleFactor = inputScale / tplTorso
  const translation = {
    x: inputCenter.x - tplCenter.x * scaleFactor,
    y: inputCenter.y - tplCenter.y * scaleFactor,
  }

  const result: Record<string, { x: number; y: number }> = {}
  for (const [name, [x, y]] of Object.entries(templateLandmarks)) {
    const tx = x * scaleFactor + translation.x
    const ty = y * scaleFactor + translation.y
    result[toKey(name)] = {
      x: Math.max(0, Math.min(1, tx)),
      y: Math.max(0, Math.min(1, ty)),
    }
  }
  return result
}

/** Поиск лучшего совпадения: original vs mirrored, возвращает подогнанный template. */
export function findBestTemplateMatch(
  inputLandmarks: Landmark[],
  templateLandmarks: Record<string, [number, number] | number[]>
): PoseMatchResult {
  const inputMap: Record<string, { x: number; y: number }> = {}
  for (const lm of inputLandmarks) {
    inputMap[toKey(lm.name)] = { x: lm.x, y: lm.y }
  }

  const { points: inputNorm, center: inputCenter, scale: inputScale } = normalizePose(inputLandmarks)

  const templateClean: Record<string, [number, number]> = {}
  for (const [k, v] of Object.entries(templateLandmarks)) {
    const [x, y] = Array.isArray(v) ? v : [0, 0]
    templateClean[toKey(k)] = [x, y]
  }

  const mirrored = mirrorPoseHorizontally(templateClean)
  const { points: tplNormOrig } = normalizePose(
    Object.fromEntries(Object.entries(templateClean).map(([n, [x, y]]) => [n, { x, y }]))
  )
  const { points: tplNormMirr } = normalizePose(
    Object.fromEntries(Object.entries(mirrored).map(([n, [x, y]]) => [n, { x, y }]))
  )

  const errorOrig = computePoseFitError(inputNorm, tplNormOrig)
  const errorMirr = computePoseFitError(inputNorm, tplNormMirr)

  const useMirrored = errorMirr < errorOrig
  const templateToUse = useMirrored ? mirrored : templateClean

  const matched = alignTemplateToInput(templateToUse, inputCenter, inputScale)

  const matchedPoints: string[] = []
  let totalDist = 0
  let count = 0
  for (const name of MATCH_LANDMARKS) {
    const key = toKey(name)
    const inp = inputMap[key]
    const out = matched[key]
    if (inp && out) {
      matchedPoints.push(name)
      totalDist += Math.hypot(out.x - inp.x, out.y - inp.y)
      count++
    }
  }

  const lh = templateToUse['left_hip']
  const rh = templateToUse['right_hip']
  const ls = templateToUse['left_shoulder']
  const rs = templateToUse['right_shoulder']
  const tplCenter = lh && rh
    ? { x: (lh[0] + rh[0]) / 2, y: (lh[1] + rh[1]) / 2 }
    : { x: 0.5, y: 0.55 }
  const tplShoulders = ls && rs
    ? { x: (ls[0] + rs[0]) / 2, y: (ls[1] + rs[1]) / 2 }
    : { x: 0.5, y: 0.28 }
  const tplTorso = Math.hypot(tplShoulders.x - tplCenter.x, tplShoulders.y - tplCenter.y) || 0.2
  const scaleFactor = inputScale / tplTorso
  const translation = {
    x: inputCenter.x - tplCenter.x * scaleFactor,
    y: inputCenter.y - tplCenter.y * scaleFactor,
  }

  return {
    matchedTemplateLandmarks: matched,
    orientation: useMirrored ? 'mirrored' : 'original',
    fitError: count > 0 ? totalDist / count : Infinity,
    fitErrorOriginal: errorOrig,
    fitErrorMirrored: errorMirr,
    averageDistance: count > 0 ? totalDist / count : 0,
    scaleFactor,
    translation,
    matchedPoints,
  }
}
