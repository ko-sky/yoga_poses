<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import type { PoseAnalysisResult } from '@/types'
import type { PoseMatchResult } from '@/utils/poseMatching'
import type { DebugLogEntry } from '@/types/debug'
import { ANALYSIS_STEPS } from '@/types/debug'

const props = defineProps<{
  result: PoseAnalysisResult | null
  poseMatch: PoseMatchResult | null
  logs: DebugLogEntry[]
  status: 'idle' | 'running' | 'error' | 'done'
  currentStepId: string | null
  progressPercent: number
  activePoseName: string | null
  activeTemplateId: string | null
  lastAnalysisTime: number | null
  activePoseJson?: string
  bestMatch?: { name: string; fitError: number; type: 'template' | 'pose' } | null
}>()

const emit = defineEmits<{
  clearLogs: []
}>()

const activeTab = ref<'summary' | 'rules' | 'logs' | 'json' | 'matching'>('summary')
const logContainerRef = ref<HTMLDivElement | null>(null)
const autoScroll = ref(true)

watch(
  () => props.logs.length,
  async () => {
    await nextTick()
    if (autoScroll.value && logContainerRef.value) {
      logContainerRef.value.scrollTop = logContainerRef.value.scrollHeight
    }
  }
)

function statusLabel(s: string): string {
  switch (s) {
    case 'idle': return 'Ready'
    case 'running': return 'Running'
    case 'error': return 'Error'
    case 'done': return 'Done'
    default: return 'Ready'
  }
}

function matchQuality(fitError: number): 'good' | 'medium' | 'poor' {
  if (fitError < 0.05) return 'good'
  if (fitError < 0.15) return 'medium'
  return 'poor'
}

</script>

<template>
  <div class="analysis-panel">
    <div v-if="status === 'running'" class="progress-row">
      <div class="progress-track">
        <div class="progress-fill" :style="{ width: `${progressPercent}%` }" />
      </div>
      <span class="progress-label">{{ progressPercent }}% — {{ currentStepId ? ANALYSIS_STEPS.find(s => s.id === currentStepId)?.label : 'Running' }}</span>
    </div>
    <div class="panel-header">
      <div class="tabs">
        <button
          v-for="t in ['summary', 'rules', 'logs', 'json', 'matching']"
          :key="t"
          class="tab"
          :class="{ active: activeTab === t }"
          @click="activeTab = t as typeof activeTab"
        >
          {{ t.charAt(0).toUpperCase() + t.slice(1) }}
        </button>
      </div>
      <div v-if="activeTab === 'logs'" class="tab-actions">
        <button
          class="btn-small"
          :class="{ active: autoScroll }"
          @click="autoScroll = !autoScroll"
        >
          Auto
        </button>
        <button class="btn-small" @click="emit('clearLogs')">Clear</button>
      </div>
    </div>

    <div class="panel-body">
      <!-- Summary -->
      <div v-show="activeTab === 'summary'" class="tab-content">
        <div class="summary-grid">
          <div class="summary-item">
            <span class="summary-label">Status</span>
            <span class="summary-value" :class="status">{{ statusLabel(status) }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Score</span>
            <span class="summary-value score" :class="result && result.score >= 80 ? 'ok' : 'bad'">
              {{ result?.score ?? '—' }}
            </span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Active Pose</span>
            <span class="summary-value">{{ activePoseName ?? '—' }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Template</span>
            <span class="summary-value">{{ activeTemplateId ?? '—' }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Last Analysis</span>
            <span class="summary-value">
              {{ lastAnalysisTime ? new Date(lastAnalysisTime).toLocaleTimeString() : '—' }}
            </span>
          </div>
          <div v-if="bestMatch" class="summary-item best-match">
            <span class="summary-label">Best Match</span>
            <span class="summary-value">
              {{ bestMatch.name }} <small>({{ bestMatch.type }}, err: {{ bestMatch.fitError.toFixed(3) }})</small>
            </span>
          </div>
        </div>
        <div v-if="result?.error" class="violation error">{{ result.error }}</div>
        <div v-if="result?.hint && result?.error" class="violation hint">{{ result.hint }}</div>
        <div v-else-if="result && result.score >= 80" class="violation ok">Pose OK</div>
      </div>

      <!-- Rules -->
      <div v-show="activeTab === 'rules'" class="tab-content">
        <table v-if="result?.rules?.length" class="rules-table">
          <thead>
            <tr>
              <th>Joint</th>
              <th>Target</th>
              <th>Tolerance</th>
              <th>Actual</th>
              <th>Delta</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="r in result.rules"
              :key="r.joint"
              :class="r.status"
            >
              <td>{{ r.joint }}</td>
              <td>{{ r.target }}°</td>
              <td>±{{ r.tolerance }}</td>
              <td>{{ r.actual.toFixed(1) }}°</td>
              <td>{{ r.delta >= 0 ? '+' : '' }}{{ r.delta.toFixed(1) }}</td>
              <td>
                <span class="status-badge" :class="r.status">{{ r.status }}</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-else class="empty-tab">Run analysis to see rules</div>
      </div>

      <!-- Logs -->
      <div v-show="activeTab === 'logs'" class="tab-content">
        <div ref="logContainerRef" class="logs-content">
          <div v-if="logs.length === 0" class="empty-tab">No logs yet. Run Analyze.</div>
          <div
            v-for="log in logs"
            :key="log.id"
            class="log-line"
            :class="log.status"
          >
            <span class="log-time">[{{ log.timestamp }}]</span>
            <span class="log-step">[{{ log.step }}]</span>
            <span class="log-status">[{{ log.status.toUpperCase() }}]</span>
            <span class="log-message">{{ log.message }}</span>
            <span v-if="log.payload !== undefined" class="log-payload">
              {{ typeof log.payload === 'object' ? JSON.stringify(log.payload) : String(log.payload) }}
            </span>
          </div>
        </div>
      </div>

      <!-- JSON -->
      <div v-show="activeTab === 'json'" class="tab-content">
        <pre v-if="activePoseJson" class="json-preview">{{ activePoseJson }}</pre>
        <div v-else class="empty-tab">Select a pose to view JSON</div>
      </div>

      <!-- Matching -->
      <div v-show="activeTab === 'matching'" class="tab-content">
        <div v-if="poseMatch" class="matching-info">
          <div class="match-row">
            <span class="match-label">Orientation</span>
            <span>{{ poseMatch.orientation }}</span>
          </div>
          <div class="match-row">
            <span class="match-label">Fit quality</span>
            <span :class="matchQuality(poseMatch.avgError)">{{ matchQuality(poseMatch.avgError) }}</span>
          </div>
          <div class="match-row">
            <span class="match-label">Avg error</span>
            <span>{{ poseMatch.avgError.toFixed(3) }}</span>
          </div>
          <div class="match-row">
            <span class="match-label">Total error</span>
            <span>{{ poseMatch.totalError.toFixed(3) }}</span>
          </div>
          <div class="match-row">
            <span class="match-label">Matched landmarks</span>
            <span>{{ poseMatch.matchedPointsCount }}</span>
          </div>
        </div>
        <div v-else class="empty-tab">Load pose and template to see matching</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.analysis-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 200px;
  background: #141414;
  border-top: 1px solid #2a2a2a;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: #1a1a1a;
  border-bottom: 1px solid #2a2a2a;
}

.tabs {
  display: flex;
  gap: 4px;
}

.tab {
  padding: 8px 14px;
  font-size: 12px;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: #888;
  cursor: pointer;
}

.tab:hover {
  color: #fff;
  background: #2a2a2a;
}

.tab.active {
  background: #333;
  color: #22c55e;
}

.tab-actions {
  display: flex;
  gap: 4px;
}

.btn-small {
  padding: 4px 8px;
  font-size: 11px;
  background: #2a2a2a;
  border: 1px solid #333;
  border-radius: 4px;
  color: #888;
  cursor: pointer;
}

.btn-small.active {
  color: #22c55e;
}

.panel-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.tab-content {
  font-size: 13px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-label {
  font-size: 11px;
  color: #666;
}

.summary-value {
  font-size: 14px;
  font-weight: 500;
  color: #e0e0e0;
}

.summary-value.score.ok { color: #22c55e; }
.summary-value.score.bad { color: #ef4444; }
.summary-value.idle { color: #888; }
.summary-value.running { color: #60a5fa; }
.summary-value.error { color: #ef4444; }
.summary-value.done { color: #22c55e; }

.violation {
  padding: 12px;
  border-radius: 6px;
  font-size: 13px;
  margin-top: 8px;
}

.violation.error {
  background: #3f1f1f;
  color: #ef4444;
}

.violation.hint {
  background: #3d2e1e;
  color: #fbbf24;
}

.violation.ok {
  background: #1e3d1e;
  color: #22c55e;
}

.rules-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.rules-table th,
.rules-table td {
  padding: 8px 12px;
  text-align: left;
  border-bottom: 1px solid #2a2a2a;
}

.rules-table th {
  color: #666;
  font-weight: 500;
}

.rules-table tr.fail {
  background: rgba(239, 68, 68, 0.1);
}

.status-badge {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
}

.status-badge.pass {
  background: #1e3d1e;
  color: #22c55e;
}

.status-badge.fail {
  background: #3f1f1f;
  color: #ef4444;
}

.logs-content {
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  font-size: 12px;
  padding: 8px;
}

.log-line {
  padding: 2px 0;
  word-break: break-all;
}

.log-time { color: #666; margin-right: 8px; }
.log-step { color: #888; margin-right: 8px; }
.log-status { margin-right: 8px; font-weight: 600; }
.log-line.info .log-status { color: #94a3b8; }
.log-line.success .log-status { color: #22c55e; }
.log-line.warn .log-status { color: #fbbf24; }
.log-line.error .log-status { color: #ef4444; }
.log-message { color: #e0e0e0; }
.log-payload { margin-left: 8px; color: #64748b; font-size: 11px; }

.matching-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.match-row {
  display: flex;
  gap: 12px;
  font-size: 13px;
}

.match-label {
  color: #666;
  min-width: 120px;
}

.match-row .good { color: #22c55e; }
.match-row .medium { color: #fbbf24; }
.match-row .poor { color: #ef4444; }

.empty-tab {
  color: #666;
  font-style: italic;
}

.progress-row {
  padding: 8px 16px;
  background: #1a1a1a;
  border-bottom: 1px solid #2a2a2a;
}

.progress-track {
  height: 4px;
  background: #2a2a2a;
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 4px;
}

.progress-fill {
  height: 100%;
  background: #22c55e;
  border-radius: 2px;
  transition: width 0.2s;
}

.progress-label {
  font-size: 11px;
  color: #888;
}

.json-preview {
  margin: 0;
  padding: 12px;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  font-size: 11px;
  background: #0d0d0d;
  border-radius: 6px;
  color: #e0e0e0;
  white-space: pre-wrap;
  word-break: break-all;
  overflow-x: auto;
}
</style>
