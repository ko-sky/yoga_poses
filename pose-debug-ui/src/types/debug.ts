export type LogStatus = 'info' | 'success' | 'warn' | 'error'

export interface DebugLogEntry {
  id: string
  timestamp: string
  step: string
  status: LogStatus
  message: string
  payload?: unknown
}

export type AnalysisStatus = 'idle' | 'running' | 'error' | 'done'

export const ANALYSIS_STEPS = [
  { id: 'input', label: 'Input loaded', percent: 10 },
  { id: 'template', label: 'Template loaded', percent: 20 },
  { id: 'validation', label: 'Validation', percent: 30 },
  { id: 'matching', label: 'Pose matching', percent: 42 },
  { id: 'normalization', label: 'Normalization', percent: 54 },
  { id: 'angles', label: 'Angle calculation', percent: 66 },
  { id: 'rules', label: 'Rule checks', percent: 80 },
  { id: 'score', label: 'Score calculation', percent: 92 },
  { id: 'result', label: 'Result ready', percent: 100 },
] as const

export type AnalysisStepId = (typeof ANALYSIS_STEPS)[number]['id']
