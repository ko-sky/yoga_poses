import type { PoseFrame, Landmark } from '@/types'

export type ValidationStatus = 'success' | 'warning' | 'error'

export interface ValidationError {
  type: 'error' | 'warning'
  message: string
}

export interface JsonValidationResult {
  valid: boolean
  status: ValidationStatus
  errors: ValidationError[]
  frame: PoseFrame | null
}

const REQUIRED_KEYS = ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip']
const MIN_LANDMARKS = 10

function toKey(name: string): string {
  return name.toLowerCase().replace(/\s/g, '_')
}

export function validatePoseJson(raw: string): JsonValidationResult {
  const errors: ValidationError[] = []
  let frame: PoseFrame | null = null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (e) {
    return {
      valid: false,
      status: 'error',
      errors: [{ type: 'error', message: `Invalid JSON: ${e instanceof Error ? e.message : String(e)}` }],
      frame: null,
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      valid: false,
      status: 'error',
      errors: [{ type: 'error', message: 'Root must be an object' }],
      frame: null,
    }
  }

  const obj = parsed as Record<string, unknown>

  if (!('landmarks' in obj)) {
    return {
      valid: false,
      status: 'error',
      errors: [{ type: 'error', message: 'Missing required field: landmarks' }],
      frame: null,
    }
  }

  const landmarksRaw = obj.landmarks
  if (!Array.isArray(landmarksRaw)) {
    return {
      valid: false,
      status: 'error',
      errors: [{ type: 'error', message: 'landmarks must be an array' }],
      frame: null,
    }
  }

  const landmarks: Landmark[] = []
  const seenNames = new Set<string>()

  for (let i = 0; i < landmarksRaw.length; i++) {
    const item = landmarksRaw[i]
    if (!item || typeof item !== 'object') {
      errors.push({ type: 'error', message: `landmarks[${i}]: must be an object` })
      continue
    }

    const lm = item as Record<string, unknown>

    if (!('name' in lm) || typeof lm.name !== 'string') {
      errors.push({ type: 'error', message: `landmarks[${i}]: missing or invalid name (must be string)` })
      continue
    }

    const key = toKey(lm.name)
    if (seenNames.has(key)) {
      errors.push({ type: 'warning', message: `Duplicate landmark: ${lm.name}` })
    }
    seenNames.add(key)

    if (!('x' in lm) || typeof lm.x !== 'number') {
      errors.push({ type: 'error', message: `landmarks[${i}] (${lm.name}): x must be a number` })
      continue
    }
    if (!('y' in lm) || typeof lm.y !== 'number') {
      errors.push({ type: 'error', message: `landmarks[${i}] (${lm.name}): y must be a number` })
      continue
    }

    const x = lm.x as number
    const y = lm.y as number
    if (x < -0.5 || x > 1.5 || y < -0.5 || y > 1.5) {
      errors.push({
        type: 'warning',
        message: `landmarks[${i}] (${lm.name}): coordinates (${x.toFixed(2)}, ${y.toFixed(2)}) outside typical [0,1] range`,
      })
    }

    const z = ('z' in lm && typeof lm.z === 'number') ? lm.z : 0
    const visibility = ('visibility' in lm && typeof lm.visibility === 'number') ? lm.visibility : 1

    landmarks.push({
      name: lm.name as string,
      x,
      y,
      z,
      visibility,
    })
  }

  const frameId = ('frameId' in obj && typeof obj.frameId === 'number') ? obj.frameId : undefined
  const timestampMs = ('timestampMs' in obj && typeof obj.timestampMs === 'number') ? obj.timestampMs : undefined

  frame = { frameId, timestampMs, landmarks }

  if (landmarks.length < MIN_LANDMARKS) {
    errors.push({
      type: 'error',
      message: `Need at least ${MIN_LANDMARKS} landmarks, got ${landmarks.length}`,
    })
  }

  const missingRequired = REQUIRED_KEYS.filter((k) => !seenNames.has(k))
  if (missingRequired.length > 0) {
    errors.push({
      type: 'error',
      message: `Missing required landmarks for normalization: ${missingRequired.join(', ')}`,
    })
  }

  const hasErrors = errors.some((e) => e.type === 'error')
  const hasWarnings = errors.some((e) => e.type === 'warning')

  return {
    valid: !hasErrors,
    status: hasErrors ? 'error' : hasWarnings ? 'warning' : 'success',
    errors,
    frame: hasErrors ? null : frame,
  }
}
