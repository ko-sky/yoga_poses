<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import type { DebugLogEntry } from '@/types/debug'

const props = defineProps<{
  logs: DebugLogEntry[]
}>()

const emit = defineEmits<{
  clear: []
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const autoScroll = ref(true)

watch(
  () => props.logs.length,
  async () => {
    await nextTick()
    if (autoScroll.value && containerRef.value) {
      containerRef.value.scrollTop = containerRef.value.scrollHeight
    }
  }
)

function onClear() {
  emit('clear')
}

function toggleAutoScroll() {
  autoScroll.value = !autoScroll.value
}
</script>

<template>
  <div class="debug-console">
    <div class="console-header">
      <span class="title">Debug Logs</span>
      <div class="actions">
        <button
          class="btn-small"
          :class="{ active: autoScroll }"
          @click="toggleAutoScroll"
          title="Auto-scroll"
        >
          Auto
        </button>
        <button class="btn-small" @click="onClear">Clear</button>
      </div>
    </div>
    <div ref="containerRef" class="console-body">
      <div v-if="logs.length === 0" class="empty">No logs yet. Run Analyze.</div>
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
</template>

<style scoped>
.debug-console {
  height: 300px;
  display: flex;
  flex-direction: column;
  background: #0d0d0d;
  border-top: 1px solid #2a2a2a;
  color: #e0e0e0;
}

.console-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #1a1a1a;
  border-bottom: 1px solid #2a2a2a;
  flex-shrink: 0;
}

.title {
  font-size: 13px;
  font-weight: 600;
  color: #a0a0a0;
}

.actions {
  display: flex;
  gap: 4px;
}

.btn-small {
  padding: 4px 8px;
  font-size: 11px;
  background: #2a2a2a;
  border: 1px solid #333;
  border-radius: 4px;
  color: #a0a0a0;
  cursor: pointer;
}

.btn-small:hover {
  background: #333;
  color: #fff;
}

.btn-small.active {
  background: #333;
  color: #22c55e;
}

.console-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.6;
}

.empty {
  color: #555;
  font-style: italic;
}

.log-line {
  padding: 2px 0;
  word-break: break-all;
}

.log-time {
  color: #666;
  margin-right: 8px;
}

.log-step {
  color: #888;
  margin-right: 8px;
}

.log-status {
  margin-right: 8px;
  font-weight: 600;
}

.log-line.info .log-status { color: #94a3b8; }
.log-line.success .log-status { color: #22c55e; }
.log-line.warn .log-status { color: #fbbf24; }
.log-line.error .log-status { color: #ef4444; }

.log-message {
  color: #e0e0e0;
}

.log-payload {
  margin-left: 8px;
  color: #64748b;
  font-size: 11px;
}
</style>
