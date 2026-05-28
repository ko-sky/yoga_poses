import type { LandmarkMap } from './normalize'
import { SKELETON_CONNECTIONS } from './skeleton'

function toKey(name: string): string {
  return name.toLowerCase().replace(/\s/g, '_')
}

/**
 * Нормализованные координаты (центр 0,0) -> canvas.
 */
export function toCanvasCoords(
  x: number,
  y: number,
  canvasWidth: number,
  canvasHeight: number,
  padding = 40
): { x: number; y: number } {
  const size = Math.min(canvasWidth, canvasHeight) - padding * 2
  const scale = size / 4
  const cx = canvasWidth / 2
  const cy = canvasHeight / 2
  return {
    x: cx + x * scale,
    y: cy + y * scale,
  }
}

/**
 * Raw 0-1 координаты (изображение) -> canvas.
 * Если imageBounds задан, 0-1 маппится в эту область.
 */
export function toCanvasCoordsFromRaw(
  x: number,
  y: number,
  canvasWidth: number,
  canvasHeight: number,
  imageBounds?: { x: number; y: number; w: number; h: number }
): { x: number; y: number } {
  if (imageBounds) {
    return {
      x: imageBounds.x + x * imageBounds.w,
      y: imageBounds.y + y * imageBounds.h,
    }
  }
  return {
    x: x * canvasWidth,
    y: y * canvasHeight,
  }
}

export interface DrawSkeletonOptions {
  lineWidth?: number
  pointRadius?: number
  dashed?: boolean
  imageBounds?: { x: number; y: number; w: number; h: number }
}

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  map: LandmarkMap,
  canvasWidth: number,
  canvasHeight: number,
  color: string,
  lineWidth = 3,
  pointRadius = 5,
  options: DrawSkeletonOptions & { useRawCoords?: boolean } = {}
): void {
  const { dashed = false, useRawCoords = false, imageBounds } = options
  const toCanvas = useRawCoords
    ? (x: number, y: number) => toCanvasCoordsFromRaw(x, y, canvasWidth, canvasHeight, imageBounds)
    : (x: number, y: number) => toCanvasCoords(x, y, canvasWidth, canvasHeight)

  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = lineWidth

  if (dashed) {
    ctx.setLineDash([8, 6])
  } else {
    ctx.setLineDash([])
  }

  for (const [from, to] of SKELETON_CONNECTIONS) {
    const a = map[toKey(from)]
    const b = map[toKey(to)]
    if (!a || !b) continue

    const pa = toCanvas(a.x, a.y)
    const pb = toCanvas(b.x, b.y)

    ctx.beginPath()
    ctx.moveTo(pa.x, pa.y)
    ctx.lineTo(pb.x, pb.y)
    ctx.stroke()
  }

  ctx.setLineDash([])

  for (const lm of Object.values(map)) {
    const p = toCanvas(lm.x, lm.y)
    ctx.beginPath()
    ctx.arc(p.x, p.y, pointRadius, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function landmarksToMap(landmarks: Record<string, [number, number]>): LandmarkMap {
  const map: LandmarkMap = {}
  for (const [name, [x, y]] of Object.entries(landmarks)) {
    map[toKey(name)] = { name, x, y, z: 0, visibility: 1 }
  }
  return map
}

const JOINT_TO_VERTEX: Record<string, string> = {
  leftElbow: 'left_elbow',
  rightElbow: 'right_elbow',
  leftKnee: 'left_knee',
  rightKnee: 'right_knee',
}

export function highlightJoint(
  ctx: CanvasRenderingContext2D,
  map: LandmarkMap,
  jointName: string,
  canvasWidth: number,
  canvasHeight: number,
  color = '#ffeb3b',
  radius = 12,
  useRawCoords = false,
  imageBounds?: { x: number; y: number; w: number; h: number }
): void {
  const vertexKey = JOINT_TO_VERTEX[jointName] ?? jointName
  const lm = map[toKey(vertexKey)]
  if (!lm) return

  const p = useRawCoords
    ? toCanvasCoordsFromRaw(lm.x, lm.y, canvasWidth, canvasHeight, imageBounds)
    : toCanvasCoords(lm.x, lm.y, canvasWidth, canvasHeight)
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
  ctx.stroke()
}
