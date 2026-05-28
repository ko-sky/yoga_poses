<script setup lang="ts">
import { watch, onUnmounted } from 'vue'
import type { PoseAnalysisResult } from '@/types'

const props = defineProps<{
  open: boolean
  result: PoseAnalysisResult | null
  matchedTemplateName: string | null
}>()

const emit = defineEmits<{
  close: []
}>()

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

watch(
  () => props.open,
  (open) => {
    if (open) document.addEventListener('keydown', onKeydown)
    else document.removeEventListener('keydown', onKeydown)
  },
  { immediate: true }
)

onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="modal-overlay"
      @click.self="emit('close')"
    >
      <div class="modal-content result-modal">
        <div class="modal-header">
          <h2>Результат анализа</h2>
          <button type="button" class="btn-close" @click="emit('close')">×</button>
        </div>
        <div v-if="result" class="modal-body">
          <div class="score-row" :class="result.score >= 80 ? 'ok' : 'bad'">
            <span class="score-label">Оценка</span>
            <span class="score-value">{{ result.score }}</span>
          </div>
          <div v-if="matchedTemplateName" class="match-row">
            <span class="match-label">Шаблон</span>
            <span class="match-value">{{ matchedTemplateName }}</span>
          </div>
          <div v-if="result.error" class="violation error">{{ result.error }}</div>
          <div v-if="result.hint && result.error" class="violation hint">{{ result.hint }}</div>
          <div v-else-if="result.score >= 80" class="violation ok">Поза OK</div>
          <table v-if="result.rules?.length" class="rules-table">
            <thead>
              <tr>
                <th>Сустав</th>
                <th>Цель</th>
                <th>±</th>
                <th>Факт</th>
                <th>Δ</th>
                <th></th>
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
                <td>{{ r.tolerance }}</td>
                <td>{{ r.actual.toFixed(1) }}°</td>
                <td>{{ r.delta >= 0 ? '+' : '' }}{{ r.delta.toFixed(1) }}</td>
                <td><span class="badge" :class="r.status">{{ r.status }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="modal-body empty">Нет результата</div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 12px;
  max-width: 480px;
  width: 90%;
  max-height: 85vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #2a2a2a;
}

.modal-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.btn-close {
  width: 32px;
  height: 32px;
  padding: 0;
  font-size: 24px;
  line-height: 1;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: #888;
  cursor: pointer;
}

.btn-close:hover {
  background: #333;
  color: #fff;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
}

.modal-body.empty {
  color: #666;
}

.score-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 16px;
}

.score-row.ok {
  background: #1e3d1e;
  border: 1px solid #22c55e;
}

.score-row.bad {
  background: #3f1f1f;
  border: 1px solid #ef4444;
}

.score-label {
  font-size: 13px;
  color: #a0a0a0;
}

.score-value {
  font-size: 24px;
  font-weight: 700;
}

.score-row.ok .score-value { color: #22c55e; }
.score-row.bad .score-value { color: #ef4444; }

.match-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  margin-bottom: 12px;
}

.match-label {
  font-size: 12px;
  color: #888;
}

.match-value {
  font-size: 13px;
  color: #22c55e;
}

.violation {
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
}

.violation.error {
  background: #3f1f1f;
  color: #ef4444;
}

.violation.hint {
  background: #2a2a1f;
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
  padding: 8px 10px;
  text-align: left;
  border-bottom: 1px solid #2a2a2a;
}

.rules-table th {
  color: #888;
  font-weight: 500;
}

.rules-table tr.pass td { color: #22c55e; }
.rules-table tr.fail td { color: #ef4444; }

.badge {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
}

.badge.pass {
  background: #1e3d1e;
  color: #22c55e;
}

.badge.fail {
  background: #3f1f1f;
  color: #ef4444;
}
</style>
