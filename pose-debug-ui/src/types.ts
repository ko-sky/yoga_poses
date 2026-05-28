export interface Landmark {
  name: string
  x: number
  y: number
  z?: number
  visibility?: number
}

export interface PoseFrame {
  frameId?: number
  timestampMs?: number
  landmarks: Landmark[]
  worldLandmarks?: Landmark[]
}

export interface AngleConstraint {
  target: number
  tolerance: number
}

export interface PoseTemplate {
  poseId: string
  landmarks?: Record<string, [number, number] | number[]>
  worldLandmarks?: Record<string, [number, number, number] | number[]>
  requiredAngles?: Record<string, AngleConstraint>
}

export interface PoseAnalysisResult {
  score: number
  error: string | null
  hint: string | null
  errorJoint: string | null
  rules?: Array<{
    joint: string
    target: number
    tolerance: number
    actual: number
    delta: number
    status: 'pass' | 'fail'
  }>
}
