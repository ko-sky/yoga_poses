import type { Landmark } from '../types'

export interface NormalizedLandmark {
  name: string
  x: number
  y: number
  z: number
  visibility: number
}

export type LandmarkMap = Record<string, NormalizedLandmark>

function toKey(name: string): string {
  return name.toLowerCase().replace(/\s/g, '_')
}

/**
 * Нормализация landmarks: центрирование по тазу, масштабирование по корпусу.
 */
export function normalize(landmarks: Landmark[]): {
  coords: NormalizedLandmark[]
  map: LandmarkMap
} {
  const map: Record<string, Landmark> = {}
  for (const lm of landmarks) {
    map[toKey(lm.name)] = lm
  }

  const leftHip = map['left_hip']
  const rightHip = map['right_hip']
  const leftShoulder = map['left_shoulder']
  const rightShoulder = map['right_shoulder']

  if (!leftHip || !rightHip || !leftShoulder || !rightShoulder) {
    return { coords: [], map: {} }
  }

  const centerX = (leftHip.x + rightHip.x) / 2
  const centerY = (leftHip.y + rightHip.y) / 2

  const torsoW = Math.abs(rightShoulder.x - leftShoulder.x)
  const shoulderY = (leftShoulder.y + rightShoulder.y) / 2
  const hipY = (leftHip.y + rightHip.y) / 2
  const torsoH = Math.abs(shoulderY - hipY)
  const scale = Math.max(Math.sqrt(torsoW * torsoW + torsoH * torsoH), 1e-6)

  const coords: NormalizedLandmark[] = []
  const resultMap: LandmarkMap = {}

  for (const lm of landmarks) {
    const nx = (lm.x - centerX) / scale
    const ny = (lm.y - centerY) / scale
    const nz = (lm.z ?? 0) / scale
    const vis = lm.visibility ?? 1
    const n: NormalizedLandmark = {
      name: lm.name,
      x: nx,
      y: ny,
      z: nz,
      visibility: vis,
    }
    coords.push(n)
    resultMap[toKey(lm.name)] = n
  }

  return { coords, map: resultMap }
}

/**
 * Преобразование template landmarks в нормализованный формат.
 * Template задаёт координаты в [0,1], центрируем и масштабируем аналогично.
 */
export function normalizeTemplate(
  landmarks: Record<string, [number, number] | number[]>
): LandmarkMap {
  const leftHip = landmarks['left_hip']
  const rightHip = landmarks['right_hip']
  const leftShoulder = landmarks['left_shoulder']
  const rightShoulder = landmarks['right_shoulder']

  if (!leftHip || !rightHip || !leftShoulder || !rightShoulder) {
    return {}
  }

  const centerX = (leftHip[0] + rightHip[0]) / 2
  const centerY = (leftHip[1] + rightHip[1]) / 2

  const torsoW = Math.abs(rightShoulder[0] - leftShoulder[0])
  const shoulderY = (leftShoulder[1] + rightShoulder[1]) / 2
  const hipY = (leftHip[1] + rightHip[1]) / 2
  const torsoH = Math.abs(shoulderY - hipY)
  const scale = Math.max(Math.sqrt(torsoW * torsoW + torsoH * torsoH), 1e-6)

  const resultMap: LandmarkMap = {}
  for (const [name, coord] of Object.entries(landmarks)) {
    const [x, y] = Array.isArray(coord) ? coord : [0, 0]
    const nx = (x - centerX) / scale
    const ny = (y - centerY) / scale
    resultMap[toKey(name)] = {
      name,
      x: nx,
      y: ny,
      z: 0,
      visibility: 1,
    }
  }
  return resultMap
}
