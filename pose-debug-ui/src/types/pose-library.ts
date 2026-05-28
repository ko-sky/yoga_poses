import type { PoseFrame } from '@/types'

export type PoseSource = 'sample' | 'json' | 'vision' | 'mediapipe'

export interface PoseEntry {
  id: string
  name: string
  source: PoseSource
  frame: PoseFrame
  createdAt: number
  landmarkCount: number
  previewImageUrl?: string
  notes?: string
}

export interface RuleCheckRow {
  joint: string
  target: number
  tolerance: number
  actual: number
  delta: number
  status: 'pass' | 'fail'
}
