<script setup lang="ts">
import { ref } from 'vue'
import type { PoseTemplate, PoseFrame } from '@/types'
import PosePreview from './PosePreview.vue'

const props = defineProps<{
  templates: PoseTemplate[]
  samples: { name: string; url: string }[]
  selectedTemplateId?: string
  selectedTemplate: PoseTemplate | null
  imageProcessing?: boolean
}>()

const emit = defineEmits<{
  templateSelect: [template: PoseTemplate]
  sampleLoad: [frame: PoseFrame, name?: string]
  jsonLoad: [frame: PoseFrame]
  imageLoad: [dataUrl: string]
  poseFromVision: [template: PoseTemplate | null]
  analyze: []
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const imageInputRef = ref<HTMLInputElement | null>(null)
const visionInputRef = ref<HTMLInputElement | null>(null)
const visionLoading = ref(false)

function onTemplateChange(e: Event) {
  const id = (e.target as HTMLSelectElement).value
  const t = props.templates.find((x) => x.poseId === id)
  if (t) emit('templateSelect', t)
}

function onSampleSelect(e: Event) {
  const target = e.target as HTMLSelectElement
  const url = target.value
  if (!url) return
  const sample = props.samples.find((s) => s.url === url)
  fetch(url)
    .then((r) => r.json())
    .then((frame: PoseFrame) => emit('sampleLoad', frame, sample?.name))
    .catch(console.error)
}

function onLoadJson() {
  fileInputRef.value?.click()
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const frame = JSON.parse(reader.result as string) as PoseFrame
      emit('jsonLoad', frame)
    } catch (err) {
      console.error(err)
    }
  }
  reader.readAsText(file)
  input.value = ''
}

function onLoadImage() {
  imageInputRef.value?.click()
}

function onLoadPoseFromImage() {
  visionInputRef.value?.click()
}

async function onVisionImageChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  visionLoading.value = true
  try {
    const { detectPoseFromImage } = await import('@/api/mediapipe')
    const reader = new FileReader()
    const dataUrl = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
    const res = await detectPoseFromImage(dataUrl)
    const landmarks: Record<string, [number, number]> = {}
    for (const lm of res.landmarks) {
      landmarks[lm.name] = [lm.x, lm.y]
    }
    const template: PoseTemplate = {
      poseId: `mediapipe_${Date.now()}`,
      landmarks,
      requiredAngles: {
        leftElbow: { target: 180, tolerance: 12 },
        rightElbow: { target: 180, tolerance: 12 },
        leftKnee: { target: 90, tolerance: 15 },
        rightKnee: { target: 175, tolerance: 10 },
      },
    }
    emit('poseFromVision', template)
  } catch (err) {
    console.error(err)
    emit('poseFromVision', null)
  } finally {
    visionLoading.value = false
    input.value = ''
  }
}

function onImageChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    emit('imageLoad', reader.result as string)
  }
  reader.readAsDataURL(file)
  input.value = ''
}

function onAnalyze() {
  emit('analyze')
}
</script>

<template>
  <div class="controls">
    <div class="control-row">
      <label>Template</label>
      <select
        :value="props.selectedTemplateId ?? ''"
        @change="onTemplateChange"
      >
        <option value="">—</option>
        <option
          v-for="t in templates"
          :key="t.poseId"
          :value="t.poseId"
        >
          {{ t.poseId }}
        </option>
      </select>
    </div>
    <div class="pose-preview-wrap">
      <PosePreview :template="selectedTemplate" />
    </div>

    <div class="control-row">
      <label>Sample</label>
      <select @change="onSampleSelect">
        <option value="">—</option>
        <option
          v-for="s in samples"
          :key="s.url"
          :value="s.url"
        >
          {{ s.name }}
        </option>
      </select>
    </div>

    <div class="control-row buttons">
      <button @click="onLoadJson">Load JSON</button>
      <button :disabled="imageProcessing" @click="onLoadImage">
        {{ imageProcessing ? '...' : 'Load Image' }}
      </button>
      <button
        :disabled="visionLoading"
        @click="onLoadPoseFromImage"
        title="Run through MediaPipe, save as template"
      >
        {{ visionLoading ? '...' : 'Load pose (MediaPipe)' }}
      </button>
      <button class="primary" @click="onAnalyze">Analyze</button>
    </div>

    <input
      ref="visionInputRef"
      type="file"
      accept="image/jpeg,image/png"
      class="hidden"
      @change="onVisionImageChange"
    />
    <input
      ref="fileInputRef"
      type="file"
      accept=".json"
      class="hidden"
      @change="onFileChange"
    />
    <input
      ref="imageInputRef"
      type="file"
      accept="image/jpeg,image/png"
      class="hidden"
      @change="onImageChange"
    />
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-start;
  padding: 12px 16px;
  background: #1e1e1e;
  border-radius: 8px;
}

.control-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.control-row label {
  font-size: 13px;
  color: #a0a0a0;
}

select {
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #333;
  background: #2a2a2a;
  color: #fff;
  font-size: 13px;
}

.pose-preview-wrap {
  width: 100%;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #333;
}

.buttons {
  margin-left: auto;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

button {
  padding: 8px 14px;
  border-radius: 6px;
  border: 1px solid #444;
  background: #333;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}

button:hover {
  background: #444;
}

button.primary {
  background: #22c55e;
  border-color: #22c55e;
  color: #0f0f0f;
}

button.primary:hover {
  background: #16a34a;
}

.hidden {
  display: none;
}
</style>
