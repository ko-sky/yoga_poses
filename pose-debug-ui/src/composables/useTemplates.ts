import { ref, watch } from 'vue'
import type { PoseTemplate, AngleConstraint } from '@/types'
import { angle } from '@/utils/math'
import { JOINT_DEFINITIONS } from '@/utils/skeleton'

const STORAGE_KEY_TEMPLATES = 'pose-mapper:templates'
const STORAGE_KEY_SELECTED = 'pose-mapper:selected-template-id'

function loadFromStorage(): PoseTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TEMPLATES)
    if (!raw) return []
    return JSON.parse(raw) as PoseTemplate[]
  } catch {
    return []
  }
}

function loadSelectedId(): string {
  try {
    return localStorage.getItem(STORAGE_KEY_SELECTED) ?? ''
  } catch {
    return ''
  }
}

function saveToStorage(templates: PoseTemplate[]) {
  try {
    localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(templates))
  } catch (e) {
    console.warn('Failed to save templates:', e)
  }
}

const DEFAULT_REQUIRED_ANGLES = {
  leftElbow: { target: 180, tolerance: 12 },
  rightElbow: { target: 180, tolerance: 12 },
  leftKnee: { target: 90, tolerance: 15 },
  rightKnee: { target: 175, tolerance: 10 },
}

const ANGLE_TOLERANCE: Record<string, number> = {
  leftElbow: 12,
  rightElbow: 12,
  leftKnee: 15,
  rightKnee: 15,
}

function computeRequiredAnglesFromLandmarks(
  landmarks: Array<{ name: string; x: number; y: number }>
): Record<string, AngleConstraint> {
  const map: Record<string, { x: number; y: number }> = {}
  for (const lm of landmarks) {
    map[lm.name.toLowerCase().replace(/\s/g, '_')] = { x: lm.x, y: lm.y }
  }
  const result: Record<string, AngleConstraint> = {}
  for (const joint of JOINT_DEFINITIONS) {
    const p = map[joint.proximal]
    const v = map[joint.vertex]
    const d = map[joint.distal]
    if (!p || !v || !d) continue
    const deg = Math.round(angle(p, v, d))
    const tolerance = ANGLE_TOLERANCE[joint.name] ?? 15
    result[joint.name] = { target: deg, tolerance }
  }
  return result
}

function mergeWithDefaults(stored: PoseTemplate[], defaults: PoseTemplate[]): PoseTemplate[] {
  if (stored.length === 0) return defaults
  const storedIds = new Set(stored.map((s) => s.poseId))
  const missing = defaults.filter((d) => !storedIds.has(d.poseId))
  return [...stored, ...missing]
}

export function useTemplates(defaultTemplates: PoseTemplate[] = []) {
  const stored = loadFromStorage()
  const templates = ref<PoseTemplate[]>(
    mergeWithDefaults(stored, defaultTemplates)
  )
  const selectedTemplateId = ref<string>(
    loadSelectedId() || (templates.value[0]?.poseId ?? '')
  )

  watch(
    templates,
    (t) => saveToStorage(t),
    { deep: true }
  )
  watch(selectedTemplateId, (id) => {
    try {
      localStorage.setItem(STORAGE_KEY_SELECTED, id)
    } catch {}
  })

  function addTemplate(template: PoseTemplate) {
    if (templates.value.some((t) => t.poseId === template.poseId)) {
      template = { ...template, poseId: `${template.poseId}_${Date.now()}` }
    }
    templates.value = [...templates.value, template]
    selectedTemplateId.value = template.poseId
    return template
  }

  function addTemplateFromLandmarks(
    landmarks: Array<{ name: string; x: number; y: number; z?: number }>,
    name?: string,
    options?: { useDetectedAngles?: boolean; worldLandmarks?: Array<{ name: string; x: number; y: number; z?: number }> }
  ): PoseTemplate {
    const lmMap: Record<string, [number, number]> = {}
    for (const lm of landmarks) {
      const key = lm.name.toLowerCase().replace(/\s/g, '_')
      lmMap[key] = [lm.x, lm.y]
    }
    let worldLmMap: Record<string, [number, number, number]> | undefined
    if (options?.worldLandmarks?.length) {
      worldLmMap = {}
      for (const lm of options.worldLandmarks) {
        const key = lm.name.toLowerCase().replace(/\s/g, '_')
        worldLmMap[key] = [lm.x, lm.y, lm.z ?? 0]
      }
    }
    const poseId = name ?? `template_${Date.now()}`
    const requiredAngles =
      options?.useDetectedAngles ?? true
        ? computeRequiredAnglesFromLandmarks(landmarks)
        : { ...DEFAULT_REQUIRED_ANGLES }
    const template: PoseTemplate = {
      poseId,
      landmarks: lmMap,
      worldLandmarks: worldLmMap,
      requiredAngles,
    }
    return addTemplate(template) as PoseTemplate
  }

  function deleteTemplate(poseId: string) {
    templates.value = templates.value.filter((t) => t.poseId !== poseId)
    if (selectedTemplateId.value === poseId) {
      selectedTemplateId.value = templates.value[0]?.poseId ?? ''
    }
  }

  function selectTemplate(poseId: string) {
    if (templates.value.some((t) => t.poseId === poseId)) {
      selectedTemplateId.value = poseId
    }
  }

  function getTemplate(poseId: string): PoseTemplate | null {
    return templates.value.find((t) => t.poseId === poseId) ?? null
  }

  function clearTemplates() {
    templates.value = []
    selectedTemplateId.value = ''
  }

  return {
    templates,
    selectedTemplateId,
    addTemplate,
    addTemplateFromLandmarks,
    deleteTemplate,
    selectTemplate,
    getTemplate,
    clearTemplates,
  }
}
