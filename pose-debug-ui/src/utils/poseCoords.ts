/**
 * Универсальная система координат для pose matching и отрисовки.
 * Все координаты в формате MediaPipe: x,y ∈ [0, 1], origin top-left.
 */

export type Point2D = { x: number; y: number }

const CLAMP_MIN = 0
const CLAMP_MAX = 1

function toKey(name: string): string {
  return name.toLowerCase().replace(/\s/g, '_')
}

/**
 * Привести точку к допустимому диапазону [0, 1].
 */
export function clampToImageBounds(p: Point2D): Point2D {
  return {
    x: Math.max(CLAMP_MIN, Math.min(CLAMP_MAX, p.x)),
    y: Math.max(CLAMP_MIN, Math.min(CLAMP_MAX, p.y)),
  }
}

/**
 * Привести все точки к [0, 1].
 */
export function clampPointsToImageBounds<T extends Record<string, Point2D>>(
  points: T
): T {
  const result = {} as T
  for (const [name, p] of Object.entries(points)) {
    result[name as keyof T] = clampToImageBounds(p) as T[keyof T]
  }
  return result
}

/**
 * Референс для нормализации: центр таза + масштаб торса.
 */
export interface HipsTorsoRef {
  centerX: number
  centerY: number
  scale: number
}

/**
 * Вычислить референс из точек (нужны left_hip, right_hip, left_shoulder, right_shoulder).
 */
export function computeHipsTorsoRef(
  points: Record<string, Point2D>
): HipsTorsoRef | null {
  const leftHip = points['left_hip']
  const rightHip = points['right_hip']
  const leftShoulder = points['left_shoulder']
  const rightShoulder = points['right_shoulder']

  if (!leftHip || !rightHip || !leftShoulder || !rightShoulder) {
    return null
  }

  const centerX = (leftHip.x + rightHip.x) / 2
  const centerY = (leftHip.y + rightHip.y) / 2

  const torsoW = Math.abs(rightShoulder.x - leftShoulder.x)
  const shoulderY = (leftShoulder.y + rightShoulder.y) / 2
  const hipY = (leftHip.y + rightHip.y) / 2
  const torsoH = Math.abs(shoulderY - hipY)
  const scale = Math.max(Math.sqrt(torsoW * torsoW + torsoH * torsoH), 1e-6)

  return { centerX, centerY, scale }
}

/**
 * Нормализация: центр в тазу, масштаб по торсу.
 * Результат в "torso units" — для сравнения поз.
 */
export function normalizeToHipsTorso(
  points: Record<string, Point2D>,
  ref: HipsTorsoRef
): Record<string, Point2D> {
  const { centerX, centerY, scale } = ref
  const result: Record<string, Point2D> = {}
  for (const [name, p] of Object.entries(points)) {
    result[name] = {
      x: (p.x - centerX) / scale,
      y: (p.y - centerY) / scale,
    }
  }
  return result
}

/**
 * Денормализация: из torso units в image space [0,1].
 * Результат клампится в [0, 1].
 */
export function denormalizeToImageSpace(
  points: Record<string, Point2D>,
  ref: HipsTorsoRef,
  clamp = true
): Record<string, Point2D> {
  const { centerX, centerY, scale } = ref
  const result: Record<string, Point2D> = {}
  for (const [name, p] of Object.entries(points)) {
    let pt: Point2D = {
      x: centerX + p.x * scale,
      y: centerY + p.y * scale,
    }
    if (clamp) pt = clampToImageBounds(pt)
    result[name] = pt
  }
  return result
}

/**
 * Преобразовать landmarks в Record<key, Point2D>.
 */
export function landmarksToMap(
  landmarks: Array<{ name: string; x: number; y: number }>
): Record<string, Point2D> {
  const map: Record<string, Point2D> = {}
  for (const lm of landmarks) {
    map[toKey(lm.name)] = { x: lm.x, y: lm.y }
  }
  return map
}

/**
 * Преобразовать template (Record<string, [x,y]>) в Record<key, Point2D>.
 */
export function templateToMap(
  template: Record<string, [number, number] | number[]>
): Record<string, Point2D> {
  const map: Record<string, Point2D> = {}
  for (const [name, coord] of Object.entries(template)) {
    const key = toKey(name)
    const arr = Array.isArray(coord) ? coord : [0, 0]
    map[key] = { x: arr[0] ?? 0, y: arr[1] ?? 0 }
  }
  return map
}
