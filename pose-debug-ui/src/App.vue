<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import WorkspaceHeader from '@/components/WorkspaceHeader.vue'
import CanvasView from '@/components/CanvasView.vue'
import PosePreview from '@/components/PosePreview.vue'
import TemplateList from '@/components/TemplateList.vue'
import AnalysisResultModal from '@/components/AnalysisResultModal.vue'
import DebugConsole from '@/components/DebugConsole.vue'
import JsonPoseModal from '@/components/JsonPoseModal.vue'
import { usePoseLibrary } from '@/composables/usePoseLibrary'
import { useTemplates } from '@/composables/useTemplates'
import { usePoseAnalysis } from '@/composables/usePoseAnalysis'
import { useDebugLogs } from '@/composables/useDebugLogs'
import type { PoseFrame, PoseTemplate, PoseAnalysisResult } from '@/types'
import type { LandmarkMap } from '@/utils/normalize'
import type { AnalysisStepId } from '@/types/debug'
import warrior2TemplateData from '@/data/templates/warrior_2.json'
import warrior2VisionTemplateData from '@/data/templates/warrior_2_vision.json'
import { checkServerHealth } from '@/api/vision'
import { detectPoseFromImage } from '@/api/mediapipe'

const warrior2Template = warrior2TemplateData as unknown as PoseTemplate
const warrior2VisionTemplate = warrior2VisionTemplateData as unknown as PoseTemplate

const {
  templates,
  selectedTemplateId,
  addTemplateFromLandmarks,
  deleteTemplate,
  selectTemplate,
  getTemplate,
} = useTemplates([warrior2Template, warrior2VisionTemplate])

const {
  activePose,
  activeFrame,
  addPoseAndSelect,
  clearLibrary,
} = usePoseLibrary()

const currentTemplate = computed(() => {
  return getTemplate(selectedTemplateId.value) ?? templates.value[0] ?? warrior2Template
})

watch(
  selectedTemplateId,
  (id) => {
    const t = templates.value.find((x) => x.poseId === id)
    if (!t && templates.value.length > 0) selectTemplate(templates.value[0].poseId)
  },
  { immediate: true }
)

const templateAddLoading = ref(false)

const backgroundImage = ref<string | null>(null)
const visionLandmarksFromImage = ref<Array<{ name: string; x: number; y: number; z?: number; visibility?: number }>>([])
const visionWorldLandmarksFromImage = ref<Array<{ name: string; x: number; y: number; z?: number }>>([])
const result = ref<PoseAnalysisResult | null>(null)
const userNormMap = ref<LandmarkMap>({})
const templateNormMap = ref<LandmarkMap>({})
const imageProcessing = ref(false)
const visionLoading = ref(false)
const canvasRedrawTrigger = ref(0)
const lastAnalysisTime = ref<number | null>(null)
const serverConnected = ref<boolean | null>(null)

const jsonModalOpen = ref(false)
const resultModalOpen = ref(false)

const templateRawMap = computed<LandmarkMap>(() => {
  const tpl = currentTemplate.value
  if (!tpl?.landmarks) return {}
  const map: LandmarkMap = {}
  for (const [key, coord] of Object.entries(tpl.landmarks)) {
    const [x, y] = Array.isArray(coord) ? coord : [0, 0]
    const k = key.toLowerCase().replace(/\s/g, '_')
    map[k] = { name: k, x, y, z: 0, visibility: 1 }
  }
  return map
})

const alignedTemplateMap = computed<LandmarkMap>(() => {
  if (!backgroundImage.value) return templateNormMap.value
  return templateRawMap.value
})

const userRawMap = computed<LandmarkMap>(() => {
  if (!backgroundImage.value) return {}
  const landmarks = visionLandmarksFromImage.value
  if (landmarks.length === 0) return {}
  const map: LandmarkMap = {}
  for (const lm of landmarks) {
    const key = lm.name.toLowerCase().replace(/\s/g, '_')
    map[key] = { name: lm.name, x: lm.x, y: lm.y, z: lm.z ?? 0, visibility: lm.visibility ?? 1 }
  }
  return map
})

const canAnalyze = computed(() => {
  const hasPose = backgroundImage.value
    ? visionLandmarksFromImage.value.length > 0
    : !!activeFrame.value
  return hasPose && !!currentTemplate.value
})

const matchedTemplateName = computed(() => currentTemplate.value?.poseId ?? null)

const currentTemplateJson = computed(() => {
  const t = currentTemplate.value
  if (!t) return ''
  return JSON.stringify(
    { poseId: t.poseId, landmarks: t.landmarks, requiredAngles: t.requiredAngles },
    null,
    2
  )
})

const { analyzeWithDebug } = usePoseAnalysis()
const { status, logs, addLog, clearLogs, setStep, setStatus, startRun } = useDebugLogs()

const debugLogger = {
  addLog,
  setStep: (stepId: string) => setStep(stepId as AnalysisStepId),
  setStatus,
}

function clearScreen() {
  backgroundImage.value = null
  visionLandmarksFromImage.value = []
  visionWorldLandmarksFromImage.value = []
  result.value = null
  userNormMap.value = {}
  templateNormMap.value = {}
  resultModalOpen.value = false
  clearLibrary()
  setStatus('idle')
  canvasRedrawTrigger.value++
}

async function runAnalysis(opts?: { showModal?: boolean }) {
  const template = currentTemplate.value
  const frame: PoseFrame | null = backgroundImage.value && visionLandmarksFromImage.value.length > 0
    ? { landmarks: visionLandmarksFromImage.value }
    : activeFrame.value
  if (!frame || !template) {
    addLog('input', 'warn', 'Select a pose and template first')
    return
  }

  startRun()
  try {
    const { result: r, userNormMap: u, templateNormMap: t } = await analyzeWithDebug(
      frame,
      template,
      debugLogger,
      { imagePresent: !!backgroundImage.value, sampleName: activePose.value?.name }
    )
    result.value = r
    userNormMap.value = u
    templateNormMap.value = t
    lastAnalysisTime.value = Date.now()
    await nextTick()
    canvasRedrawTrigger.value++
    if (opts?.showModal !== false) resultModalOpen.value = true
  } catch (err) {
    setStatus('error')
    const msg = err instanceof Error ? err.message : String(err)
    addLog('result', 'error', `Analysis failed: ${msg}`)
    console.error('[Pose Analysis]', err)
  }
}

function onTemplateSelect(t: PoseTemplate) {
  selectTemplate(t.poseId)
  if (activeFrame.value) runAnalysis({ showModal: false })
}

function onTemplateAdd() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/jpeg,image/png'
  input.onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    clearScreen()
    templateAddLoading.value = true
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader()
        r.onload = () => resolve(r.result as string)
        r.onerror = reject
        r.readAsDataURL(file)
      })
      const res = await detectPoseFromImage(dataUrl)
      visionLandmarksFromImage.value = res.landmarks.map((lm) => ({
        name: lm.name,
        x: lm.x,
        y: lm.y,
        z: lm.z ?? 0,
        visibility: lm.visibility ?? 1,
      }))
      visionWorldLandmarksFromImage.value = res.worldLandmarks.map((lm) => ({
        name: lm.name,
        x: lm.x,
        y: lm.y,
        z: lm.z ?? 0,
      }))
      const landmarks = res.landmarks.map((lm) => ({ name: lm.name, x: lm.x, y: lm.y }))
      const templateId = `mediapipe_${Date.now()}`
      addTemplateFromLandmarks(landmarks, templateId, {
        useDetectedAngles: true,
        worldLandmarks: visionWorldLandmarksFromImage.value.length ? visionWorldLandmarksFromImage.value : undefined,
      })
      backgroundImage.value = dataUrl
      const frame: PoseFrame = {
        landmarks: visionLandmarksFromImage.value,
        worldLandmarks: visionWorldLandmarksFromImage.value.length ? visionWorldLandmarksFromImage.value : undefined,
      }
      addPoseAndSelect(frame, templateId, 'mediapipe')
      selectTemplate(templateId)
      await nextTick()
      runAnalysis({ showModal: false })
      await nextTick()
      canvasRedrawTrigger.value++
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      addLog('input', 'error', `MediaPipe: ${msg}`)
    } finally {
      templateAddLoading.value = false
    }
  }
  input.click()
}

function onTemplateDelete(poseId: string) {
  deleteTemplate(poseId)
}

function onJsonSave(frame: PoseFrame, name: string) {
  addPoseAndSelect(frame, name || 'JSON Pose', 'json')
  jsonModalOpen.value = false
  runAnalysis({ showModal: false })
}

async function onImageLoad(dataUrl: string) {
  clearScreen()
  backgroundImage.value = dataUrl
  imageProcessing.value = true
  visionLoading.value = true
  try {
    const res = await detectPoseFromImage(dataUrl)
    visionLandmarksFromImage.value = res.landmarks.map((lm) => ({
      name: lm.name,
      x: lm.x,
      y: lm.y,
      z: lm.z ?? 0,
      visibility: lm.visibility ?? 1,
    }))
    visionWorldLandmarksFromImage.value = res.worldLandmarks.map((lm) => ({
      name: lm.name,
      x: lm.x,
      y: lm.y,
      z: lm.z ?? 0,
    }))
    const frame: PoseFrame = {
      landmarks: visionLandmarksFromImage.value,
      worldLandmarks: visionWorldLandmarksFromImage.value.length ? visionWorldLandmarksFromImage.value : undefined,
    }
    addPoseAndSelect(frame, `MediaPipe ${new Date().toLocaleTimeString()}`, 'mediapipe')
    runAnalysis({ showModal: false })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    addLog('input', 'error', `MediaPipe: ${msg}`)
  } finally {
    imageProcessing.value = false
    visionLoading.value = false
  }
}

function onLoadImageClick() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/jpeg,image/png'
  input.onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    visionLoading.value = true
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader()
        r.onload = () => resolve(r.result as string)
        r.onerror = reject
        r.readAsDataURL(file)
      })
      await onImageLoad(dataUrl)
    } finally {
      visionLoading.value = false
    }
  }
  input.click()
}

function onLoadVisionClick() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/jpeg,image/png'
  input.onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    visionLoading.value = true
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader()
        r.onload = () => resolve(r.result as string)
        r.onerror = reject
        r.readAsDataURL(file)
      })
      await onImageLoad(dataUrl)
    } finally {
      visionLoading.value = false
    }
  }
  input.click()
}

function setupGlobalErrorHandlers() {
  window.addEventListener('error', (e) => {
    addLog('system', 'error', `${e.message} at ${e.filename ?? '?'}:${e.lineno}`)
  })
  window.addEventListener('unhandledrejection', (e) => {
    addLog('system', 'error', `Unhandled: ${e.reason instanceof Error ? e.reason.message : String(e.reason)}`)
  })
}

onMounted(async () => {
  setupGlobalErrorHandlers()
  serverConnected.value = await checkServerHealth()
  const interval = setInterval(async () => {
    serverConnected.value = await checkServerHealth()
  }, 15000)
  onUnmounted(() => clearInterval(interval))
})
</script>

<template>
  <div class="app">
    <WorkspaceHeader
      :active-pose-name="activePose?.name ?? null"
      :selected-template="currentTemplate"
      :templates="templates"
      :status="status"
      :can-analyze="!!canAnalyze"
      :image-processing="imageProcessing"
      :vision-loading="visionLoading"
      :server-connected="serverConnected"
      @template-select="onTemplateSelect"
      @paste-json="jsonModalOpen = true"
      @load-image="onLoadImageClick"
      @load-vision="onLoadVisionClick"
      @clear-screen="clearScreen"
      @analyze="() => runAnalysis({ showModal: true })"
    />

    <main class="workspace">
      <div class="workspace-left">
        <div class="preview-section">
          <div class="legend">
            <span class="dot green"></span> User
            <span class="dot red"></span> Template (сравнение)
            <span class="dot yellow"></span> Problem joint
          </div>
          <CanvasView
            :background-image="backgroundImage"
            :template-map="backgroundImage ? alignedTemplateMap : templateNormMap"
            :user-map="backgroundImage ? userRawMap : userNormMap"
            :error-joint="result?.errorJoint ?? null"
            :use-raw-coords="!!backgroundImage"
            :redraw-trigger="canvasRedrawTrigger"
          />
        </div>
      </div>

      <aside class="workspace-right">
        <TemplateList
          :templates="templates"
          :selected-template-id="selectedTemplateId"
          :add-loading="templateAddLoading"
          @select="onTemplateSelect"
          @delete="onTemplateDelete"
          @add="onTemplateAdd"
        />
        <div class="template-preview">
          <div class="preview-label">Шаблон: {{ matchedTemplateName ?? '—' }}</div>
          <PosePreview :template="currentTemplate" />
        </div>
        <div class="template-json">
          <div class="json-label">JSON шаблона</div>
          <pre class="json-content">{{ currentTemplateJson }}</pre>
        </div>
      </aside>
    </main>

    <DebugConsole :logs="logs" @clear="clearLogs" />
  </div>

  <AnalysisResultModal
    :open="resultModalOpen"
    :result="result"
    :matched-template-name="matchedTemplateName"
    @close="resultModalOpen = false"
  />

  <JsonPoseModal
    :open="jsonModalOpen"
    @save="onJsonSave"
    @close="jsonModalOpen = false"
  />

</template>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  background: #0f0f0f;
  color: #e0e0e0;
}

#app {
  min-height: 100vh;
}
</style>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.workspace {
  flex: 1;
  display: flex;
  gap: 0;
  min-height: 0;
}

.workspace-left {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 20px;
}

.preview-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.legend {
  font-size: 11px;
  color: #666;
  margin-bottom: 8px;
  display: flex;
  gap: 16px;
}

.legend .dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  vertical-align: middle;
}

.legend .green { background: #22c55e; }
.legend .red { background: #ef4444; }
.legend .yellow { background: #ffeb3b; }

.workspace-right {
  width: 300px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  padding: 20px;
  background: #141414;
  border-left: 1px solid #2a2a2a;
}

.template-preview {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #2a2a2a;
}

.preview-label {
  font-size: 11px;
  color: #888;
  margin-bottom: 8px;
}

.template-json {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #2a2a2a;
}

.json-label {
  font-size: 11px;
  color: #888;
  margin-bottom: 8px;
}

.json-content {
  margin: 0;
  padding: 10px;
  font-size: 10px;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  background: #0d0d0d;
  border: 1px solid #2a2a2a;
  border-radius: 6px;
  color: #a0a0a0;
  max-height: 180px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
