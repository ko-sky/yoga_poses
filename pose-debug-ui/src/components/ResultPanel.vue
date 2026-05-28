<script setup lang="ts">
import type { PoseAnalysisResult } from '@/types'
import type { AnalysisStatus, AnalysisStepId } from '@/types/debug'
import { ANALYSIS_STEPS } from '@/types/debug'
import type { PoseMatchResult } from '@/utils/poseMatching'

defineProps<{
  result: PoseAnalysisResult | null
  status: AnalysisStatus
  currentStep: AnalysisStepId | null
  lastCompletedStep: string | null
  poseMatch?: PoseMatchResult | null
}>()

function matchQuality(fitError: number): 'good' | 'medium' | 'poor' {
  if (fitError < 0.05) return 'good'
  if (fitError < 0.15) return 'medium'
  return 'poor'
}

function statusLabel(s: AnalysisStatus): string {
  switch (s) {
    case 'idle': return 'READY'
    case 'running': return 'RUNNING'
    case 'error': return 'ERROR'
    case 'done': return 'DONE'
    default: return 'READY'
  }
}
</script>

<template>
  <div class="result-panel">
    <h3>Result</h3>
    <div class="status-badge" :class="status">
      {{ statusLabel(status) }}
    </div>
    <div v-if="status === 'running' && currentStep" class="current-step">
      {{ ANALYSIS_STEPS.find(s => s.id === currentStep)?.label ?? currentStep }}
    </div>
    <div v-else-if="lastCompletedStep" class="last-step">
      Last: {{ lastCompletedStep }}
    </div>
    <div v-if="poseMatch" class="match-info">
      <div class="match-row">
        <span class="match-label">Orientation:</span>
        <span>{{ poseMatch.orientation }}</span>
      </div>
      <div class="match-row">
        <span class="match-label">Match quality:</span>
        <span :class="matchQuality(poseMatch.avgError)">{{ matchQuality(poseMatch.avgError) }}</span>
      </div>
      <div class="match-row">
        <span class="match-label">Fit error:</span>
        <span>{{ poseMatch.avgError.toFixed(3) }}</span>
      </div>
    </div>
    <template v-if="result">
      <div class="score" :class="result.score >= 80 ? 'ok' : 'bad'">
        {{ result.score }}
      </div>
      <div class="label">Score</div>
      <div v-if="result.error" class="error">{{ result.error }}</div>
      <div v-else class="status-ok">Pose OK</div>
      <div v-if="result.hint && result.error" class="hint">{{ result.hint }}</div>
    </template>
    <template v-else>
      <p class="placeholder">Load data and run Analyze</p>
    </template>
  </div>
</template>

<style scoped>
.result-panel {
  width: 100%;
  padding: 20px;
  background: #1e1e1e;
  border-radius: 8px;
  flex-shrink: 0;
}

h3 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
  color: #a0a0a0;
}

.status-badge {
  display: inline-block;
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 600;
  border-radius: 4px;
  margin-bottom: 12px;
}

.status-badge.idle {
  background: #333;
  color: #888;
}

.status-badge.running {
  background: #1e3a5f;
  color: #60a5fa;
}

.status-badge.error {
  background: #3f1f1f;
  color: #ef4444;
}

.status-badge.done {
  background: #1e3d1e;
  color: #22c55e;
}

.current-step,
.last-step {
  font-size: 12px;
  color: #888;
  margin-bottom: 12px;
}

.score {
  font-size: 48px;
  font-weight: 700;
  line-height: 1;
}

.score.ok {
  color: #22c55e;
}

.score.bad {
  color: #ef4444;
}

.label {
  font-size: 12px;
  color: #666;
  margin-bottom: 16px;
}

.error {
  font-size: 14px;
  color: #ef4444;
  margin-bottom: 8px;
}

.status-ok {
  font-size: 14px;
  color: #22c55e;
  margin-bottom: 8px;
}

.hint {
  font-size: 13px;
  color: #fbbf24;
}

.match-info {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #333;
}

.match-row {
  font-size: 12px;
  margin-bottom: 4px;
  display: flex;
  gap: 8px;
}

.match-label {
  color: #666;
  min-width: 90px;
}

.match-row .good { color: #22c55e; }
.match-row .medium { color: #fbbf24; }
.match-row .poor { color: #ef4444; }

.placeholder {
  font-size: 13px;
  color: #666;
  margin: 0;
}
</style>
