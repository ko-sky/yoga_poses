<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { validatePoseJson } from '@/composables/useJsonPoseInput'
import type { PoseFrame } from '@/types'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  save: [frame: PoseFrame, name: string]
  close: []
}>()

const textarea = ref('')
const validationResult = ref(validatePoseJson(''))
const poseName = ref('')
const defaultNameCounter = ref(0)

watch(
  () => props.open,
  (open) => {
    if (open) {
      textarea.value = ''
      validationResult.value = validatePoseJson('')
      defaultNameCounter.value++
      poseName.value = `JSON Pose ${defaultNameCounter.value}`
    }
  }
)

function onValidate() {
  validationResult.value = validatePoseJson(textarea.value)
}

watch(textarea, () => {
  if (textarea.value.trim()) {
    validationResult.value = validatePoseJson(textarea.value)
  } else {
    validationResult.value = validatePoseJson('')
  }
})

function onSave() {
  const vr = validatePoseJson(textarea.value)
  if (!vr.valid || !vr.frame) return
  emit('save', vr.frame, poseName.value.trim() || `JSON Pose ${defaultNameCounter.value}`)
  emit('close')
}

function onCancel() {
  emit('close')
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') onCancel()
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      document.addEventListener('keydown', onKeydown)
    } else {
      document.removeEventListener('keydown', onKeydown)
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="modal-overlay"
      tabindex="-1"
      @click.self="onCancel"
    >
      <div class="modal" role="dialog" aria-labelledby="json-modal-title">
        <div class="modal-header">
          <h2 id="json-modal-title">Paste JSON</h2>
          <button class="btn-close" @click="onCancel" aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">
          <label class="field-label">Pose JSON</label>
          <textarea
            ref="textareaRef"
            v-model="textarea"
            class="json-textarea"
            placeholder='{"landmarks": [{"name": "left_shoulder", "x": 0.38, "y": 0.28, ...}]}'
            spellcheck="false"
            rows="12"
          />
          <div v-if="validationResult.errors.length > 0" class="validation-errors">
            <div
              v-for="(err, i) in validationResult.errors"
              :key="i"
              class="validation-item"
              :class="err.type"
            >
              {{ err.message }}
            </div>
          </div>
          <div v-else-if="validationResult.valid && validationResult.frame" class="validation-ok">
            Valid pose: {{ validationResult.frame.landmarks.length }} landmarks
          </div>
          <label class="field-label">Pose name (optional)</label>
          <input
            v-model="poseName"
            type="text"
            class="name-input"
            placeholder="JSON Pose 1"
          />
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" @click="onValidate">Validate</button>
          <button class="btn-secondary" @click="onCancel">Cancel</button>
          <button
            class="btn-primary"
            :disabled="!validationResult.valid || !validationResult.frame"
            @click="onSave"
          >
            Save Pose
          </button>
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
  max-width: 560px;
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

.field-label {
  display: block;
  font-size: 12px;
  color: #a0a0a0;
  margin-bottom: 6px;
}

.json-textarea {
  width: 100%;
  min-height: 180px;
  padding: 12px;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  font-size: 12px;
  background: #0d0d0d;
  border: 1px solid #333;
  border-radius: 6px;
  color: #e0e0e0;
  resize: vertical;
  margin-bottom: 12px;
}

.json-textarea:focus {
  outline: none;
  border-color: #3b82f6;
}

.validation-errors {
  margin-bottom: 12px;
  font-size: 12px;
}

.validation-item {
  padding: 4px 0;
}

.validation-item.error {
  color: #ef4444;
}

.validation-item.warning {
  color: #fbbf24;
}

.validation-ok {
  color: #22c55e;
  font-size: 12px;
  margin-bottom: 12px;
}

.name-input {
  width: 100%;
  padding: 8px 12px;
  font-size: 13px;
  background: #2a2a2a;
  border: 1px solid #333;
  border-radius: 6px;
  color: #fff;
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

.btn-primary:hover:not(:disabled) {
  background: #16a34a;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
