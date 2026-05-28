import { ref, computed } from 'vue'
import type { DebugLogEntry, AnalysisStatus, AnalysisStepId } from '@/types/debug'
import { ANALYSIS_STEPS } from '@/types/debug'

let logId = 0

function nextId(): string {
  return `log-${++logId}-${Date.now()}`
}

function timestamp(): string {
  const d = new Date()
  return d.toTimeString().slice(0, 12)
}

export function useDebugLogs() {
  const logs = ref<DebugLogEntry[]>([])
  const status = ref<AnalysisStatus>('idle')
  const currentStepId = ref<AnalysisStepId | null>(null)
  const progressPercent = ref(0)

  const lastCompletedStep = computed(() => {
    const idx = ANALYSIS_STEPS.findIndex((s) => s.id === currentStepId.value)
    if (idx <= 0) return null
    return ANALYSIS_STEPS[idx - 1]?.label ?? null
  })

  function addLog(
    step: string,
    status: DebugLogEntry['status'],
    message: string,
    payload?: unknown
  ) {
    const entry: DebugLogEntry = {
      id: nextId(),
      timestamp: timestamp(),
      step,
      status,
      message,
      payload,
    }
    logs.value.push(entry)
    if (typeof console !== 'undefined') {
      const fn = status === 'error' ? 'error' : status === 'warn' ? 'warn' : 'log'
      console[fn](`[${entry.timestamp}] [${step}] [${status.toUpperCase()}] ${message}`, payload ?? '')
    }
  }

  function clearLogs() {
    logs.value = []
    status.value = 'idle'
    currentStepId.value = null
    progressPercent.value = 0
  }

  function setStep(stepId: AnalysisStepId) {
    currentStepId.value = stepId
    const step = ANALYSIS_STEPS.find((s) => s.id === stepId)
    progressPercent.value = step?.percent ?? 0
  }

  function setStatus(s: AnalysisStatus) {
    status.value = s
  }

  function startRun() {
    clearLogs()
    status.value = 'running'
    progressPercent.value = 0
    currentStepId.value = null
  }

  return {
    logs,
    status,
    currentStepId,
    progressPercent,
    lastCompletedStep,
    addLog,
    clearLogs,
    setStep,
    setStatus,
    startRun,
  }
}
