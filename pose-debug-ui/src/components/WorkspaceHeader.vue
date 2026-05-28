<script setup lang="ts">
import type { PoseTemplate } from '@/types'

const props = defineProps<{
  activePoseName: string | null
  selectedTemplate: PoseTemplate | null
  templates: PoseTemplate[]
  status: 'idle' | 'running' | 'error' | 'done'
  canAnalyze: boolean
  imageProcessing?: boolean
  visionLoading?: boolean
  serverConnected?: boolean | null
}>()

const emit = defineEmits<{
  templateSelect: [template: PoseTemplate]
  pasteJson: []
  loadImage: []
  loadVision: []
  clearScreen: []
  analyze: []
}>()

function onTemplateChange(e: Event) {
  const id = (e.target as HTMLSelectElement).value
  const t = props.templates.find((x) => x.poseId === id)
  if (t) emit('templateSelect', t)
}
</script>

<template>
  <header class="workspace-header">
    <div class="header-left">
      <h1 class="title">Pose Analysis Debug</h1>
      <span class="status-chip" :class="status">
        {{ status === 'idle' ? 'Ready' : status === 'running' ? 'Running' : status === 'error' ? 'Error' : 'Done' }}
      </span>
      <span
        v-if="serverConnected !== undefined"
        class="server-chip"
        :class="serverConnected === true ? 'ok' : serverConnected === false ? 'off' : 'checking'"
        :title="serverConnected === true ? 'Server connected' : serverConnected === false ? 'Server offline (analyze/sequence need server)' : 'Checking...'"
      >
        {{ serverConnected === true ? 'API' : serverConnected === false ? 'No API' : '…' }}
      </span>
    </div>
    <div class="header-center">
      <div class="field-group">
        <label>Template</label>
        <select
          :value="selectedTemplate?.poseId ?? ''"
          @change="onTemplateChange"
        >
          <option value="">—</option>
          <option v-for="t in templates" :key="t.poseId" :value="t.poseId">
            {{ t.poseId }}
          </option>
        </select>
      </div>
      <div class="field-group">
        <label>Active Pose</label>
        <span class="active-pose-name">{{ activePoseName ?? '—' }}</span>
      </div>
    </div>
    <div class="header-right">
      <button class="btn" @click="emit('pasteJson')" title="Paste JSON and save as pose">Paste JSON</button>
      <button
        class="btn"
        :disabled="imageProcessing"
        @click="emit('loadImage')"
        title="Load image as background"
      >
        {{ imageProcessing ? '...' : 'Load Image' }}
      </button>
      <button
        class="btn"
        :disabled="visionLoading"
        @click="emit('loadVision')"
        title="Detect pose from image via MediaPipe"
      >
        {{ visionLoading ? '...' : 'MediaPipe' }}
      </button>
      <button
        class="btn btn-clear"
        @click="emit('clearScreen')"
        title="Clear screen and start over"
      >
        Clear
      </button>
      <button
        class="btn primary"
        :disabled="!canAnalyze"
        @click="emit('analyze')"
        title="Run analysis"
      >
        Analyze
      </button>
    </div>
  </header>
</template>

<style scoped>
.workspace-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 12px 20px;
  background: #141414;
  border-bottom: 1px solid #2a2a2a;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.status-chip {
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 500;
  border-radius: 4px;
}

.status-chip.idle {
  background: #2a2a2a;
  color: #888;
}

.status-chip.running {
  background: #1e3a5f;
  color: #60a5fa;
}

.status-chip.error {
  background: #3f1f1f;
  color: #ef4444;
}

.status-chip.done {
  background: #1e3d1e;
  color: #22c55e;
}

.server-chip {
  padding: 4px 8px;
  font-size: 10px;
  font-weight: 500;
  border-radius: 4px;
}

.server-chip.ok {
  background: #1e3d1e;
  color: #22c55e;
}

.server-chip.off {
  background: #3f1f1f;
  color: #ef4444;
}

.server-chip.checking {
  background: #2a2a2a;
  color: #666;
}

.header-center {
  display: flex;
  align-items: center;
  gap: 20px;
}

.field-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.field-group label {
  font-size: 12px;
  color: #666;
}

.field-group select {
  padding: 6px 10px;
  font-size: 13px;
  background: #2a2a2a;
  border: 1px solid #333;
  border-radius: 6px;
  color: #fff;
  min-width: 140px;
}

.active-pose-name {
  font-size: 13px;
  color: #e0e0e0;
  min-width: 120px;
}

.header-right {
  display: flex;
  gap: 8px;
}

.btn {
  padding: 8px 14px;
  font-size: 13px;
  background: #333;
  border: 1px solid #444;
  border-radius: 6px;
  color: #fff;
  cursor: pointer;
}

.btn:hover:not(:disabled) {
  background: #444;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn.primary {
  background: #22c55e;
  border-color: #22c55e;
  color: #0f0f0f;
}

.btn.primary:hover:not(:disabled) {
  background: #16a34a;
}

.btn.btn-clear {
  background: #3f1f1f;
  border-color: #5f2f2f;
  color: #f87171;
}

.btn.btn-clear:hover {
  background: #5f2f2f;
}
</style>
