<script setup lang="ts">
import { ANALYSIS_STEPS } from '@/types/debug'
import type { AnalysisStepId } from '@/types/debug'

defineProps<{
  currentStepId: AnalysisStepId | null
  progressPercent: number
  status: 'idle' | 'running' | 'error' | 'done'
}>()
</script>

<template>
  <div class="progress-bar">
    <div class="progress-bar-track">
      <div
        class="progress-bar-fill"
        :class="status"
        :style="{ width: `${progressPercent}%` }"
      />
    </div>
    <div class="progress-info">
      <span class="percent">{{ progressPercent }}%</span>
      <span class="step-label">
        {{ currentStepId ? ANALYSIS_STEPS.find(s => s.id === currentStepId)?.label : 'Ready' }}
      </span>
    </div>
    <div class="step-dots">
      <span
        v-for="s in ANALYSIS_STEPS"
        :key="s.id"
        class="dot"
        :class="{
          completed: progressPercent >= s.percent,
          current: currentStepId === s.id,
          error: status === 'error' && currentStepId === s.id,
        }"
        :title="s.label"
      />
    </div>
  </div>
</template>

<style scoped>
.progress-bar {
  padding: 8px 0;
}

.progress-bar-track {
  height: 6px;
  background: #2a2a2a;
  border-radius: 3px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: #22c55e;
  border-radius: 3px;
  transition: width 0.2s ease;
}

.progress-bar-fill.error {
  background: #ef4444;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 12px;
  color: #888;
}

.step-label {
  color: #a0a0a0;
}

.step-dots {
  display: flex;
  gap: 4px;
  margin-top: 6px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #333;
  transition: background 0.2s;
}

.dot.completed {
  background: #22c55e;
}

.dot.current {
  background: #3b82f6;
  box-shadow: 0 0 4px #3b82f6;
}

.dot.error {
  background: #ef4444;
}
</style>
