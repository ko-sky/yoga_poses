<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { PoseFrame } from '@/types'

const props = defineProps<{
  open: boolean
  frame: PoseFrame | null
  poseName?: string
}>()

const emit = defineEmits<{
  close: []
  edit: [frame: PoseFrame]
}>()

const copied = ref(false)

const formattedJson = computed(() => {
  if (!props.frame) return ''
  return JSON.stringify(
    {
      frameId: props.frame.frameId,
      timestampMs: props.frame.timestampMs,
      landmarks: props.frame.landmarks,
    },
    null,
    2
  )
})

watch(
  () => props.open,
  (open) => {
    if (!open) copied.value = false
  }
)

async function onCopy() {
  try {
    await navigator.clipboard.writeText(formattedJson.value)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch (e) {
    console.error('Copy failed:', e)
  }
}

function onEdit() {
  if (props.frame) {
    emit('edit', props.frame)
    emit('close')
  }
}

function onClose() {
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="modal-overlay"
      @click.self="onClose"
    >
      <div class="modal" role="dialog" aria-labelledby="viewer-modal-title">
        <div class="modal-header">
          <h2 id="viewer-modal-title">View JSON — {{ poseName ?? 'Pose' }}</h2>
          <button class="btn-close" @click="onClose" aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">
          <pre class="json-preview">{{ formattedJson }}</pre>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" @click="onCopy">
            {{ copied ? 'Copied!' : 'Copy' }}
          </button>
          <button v-if="props.frame" class="btn-secondary" @click="onEdit">Edit</button>
          <button class="btn-primary" @click="onClose">Close</button>
        </div>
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

.modal {
  background: #1e1e1e;
  border-radius: 8px;
  border: 1px solid #333;
  width: 90%;
  max-width: 640px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #2a2a2a;
}

.modal-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.btn-close {
  background: none;
  border: none;
  color: #888;
  font-size: 24px;
  cursor: pointer;
  padding: 0 4px;
  line-height: 1;
}

.btn-close:hover {
  color: #fff;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}

.json-preview {
  margin: 0;
  padding: 16px;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  font-size: 12px;
  background: #0d0d0d;
  border-radius: 6px;
  color: #e0e0e0;
  white-space: pre-wrap;
  word-break: break-all;
}

.modal-footer {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  padding: 16px 20px;
  border-top: 1px solid #2a2a2a;
}

.btn-secondary {
  padding: 8px 16px;
  font-size: 13px;
  background: #333;
  border: 1px solid #444;
  border-radius: 6px;
  color: #fff;
  cursor: pointer;
}

.btn-secondary:hover {
  background: #444;
}

.btn-primary {
  padding: 8px 16px;
  font-size: 13px;
  background: #22c55e;
  border: 1px solid #22c55e;
  border-radius: 6px;
  color: #0f0f0f;
  cursor: pointer;
  font-weight: 600;
}

.btn-primary:hover {
  background: #16a34a;
}
</style>
