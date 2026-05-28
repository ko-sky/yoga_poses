import type { Landmark } from '@/types'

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

/**
 * Align template to user: scale, translate, optionally mirror.
 * Returns template landmarks in user's 0-1 coordinate space.
 */
export function alignTemplateToUser(
  templateLandmarks: Record<string, [number, number] | number[]>,
  userLandmarks: Landmark[]
): Record<string, [number, number]> {
  const userMap: Record<string, { x: number; y: number }> = {}
  for (const lm of userLandmarks) {
    userMap[toKey(lm.name)] = { x: lm.x, y: lm.y }
  }

  const leftUser = userMap['left_shoulder']?.x ?? 0
  const rightUser = userMap['right_shoulder']?.x ?? 0
  const leftTpl = templateLandmarks['left_shoulder']?.[0] ?? 0.4
  const rightTpl = templateLandmarks['right_shoulder']?.[0] ?? 0.6
  const needsMirror = leftUser > rightUser && leftTpl < rightTpl

  const userHips = userMap['left_hip'] && userMap['right_hip']
    ? { x: (userMap['left_hip'].x + userMap['right_hip'].x) / 2, y: (userMap['left_hip'].y + userMap['right_hip'].y) / 2 }
    : { x: 0.5, y: 0.55 }
  const userShoulders = userMap['left_shoulder'] && userMap['right_shoulder']
    ? { x: (userMap['left_shoulder'].x + userMap['right_shoulder'].x) / 2, y: (userMap['left_shoulder'].y + userMap['right_shoulder'].y) / 2 }
    : { x: 0.5, y: 0.28 }
  const userTorso = Math.hypot(userShoulders.x - userHips.x, userShoulders.y - userHips.y) || 0.2

  const lh = templateLandmarks['left_hip']
  const rh = templateLandmarks['right_hip']
  const ls = templateLandmarks['left_shoulder']
  const rs = templateLandmarks['right_shoulder']
  const tplHips = lh && rh
    ? { x: (lh[0] + rh[0]) / 2, y: (lh[1] + rh[1]) / 2 }
    : { x: 0.5, y: 0.55 }
  const tplShoulders = ls && rs
    ? { x: (ls[0] + rs[0]) / 2, y: (ls[1] + rs[1]) / 2 }
    : { x: 0.5, y: 0.28 }
  const tplTorso = Math.hypot(tplShoulders.x - tplHips.x, tplShoulders.y - tplHips.y) || 0.2

  const scale = userTorso / tplTorso

  const result: Record<string, [number, number]> = {}
  for (const [name, coord] of Object.entries(templateLandmarks)) {
    const key = toKey(name)
    const srcKey = needsMirror ? getMirrorKey(key) : key
    const srcCoord = templateLandmarks[srcKey] ?? coord
    const [sx, sy] = Array.isArray(srcCoord) ? srcCoord : [0, 0]
    const mx = needsMirror ? 1 - sx : sx
    const tx = (mx - tplHips.x) * scale + userHips.x
    const ty = (sy - tplHips.y) * scale + userHips.y
    result[key] = [Math.max(0, Math.min(1, tx)), Math.max(0, Math.min(1, ty))]
  }
  return result
}
