import { ref, computed, watch } from 'vue'
import type { PoseFrame } from '@/types'
import type { PoseEntry, PoseSource } from '@/types/pose-library'

const STORAGE_KEY_LIBRARY = 'pose-mapper:pose-library'
const STORAGE_KEY_ACTIVE = 'pose-mapper:active-pose-id'

function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return defaultValue
    return JSON.parse(raw) as T
  } catch {
    return defaultValue
  }
}

function saveToStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.warn('Failed to save to localStorage:', e)
  }
}

function generateId(): string {
  return `pose-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function frameToPoseEntry(
  frame: PoseFrame,
  name: string,
  source: PoseSource
): PoseEntry {
  return {
    id: generateId(),
    name,
    source,
    frame: { ...frame, landmarks: [...frame.landmarks] },
    createdAt: Date.now(),
    landmarkCount: frame.landmarks.length,
  }
}

export function usePoseLibrary() {
  const poseLibrary = ref<PoseEntry[]>(
    loadFromStorage<PoseEntry[]>(STORAGE_KEY_LIBRARY, [])
  )
  const activePoseId = ref<string | null>(
    loadFromStorage<string | null>(STORAGE_KEY_ACTIVE, null)
  )

  const activePose = computed(() => {
    const id = activePoseId.value
    if (!id) return null
    return poseLibrary.value.find((p) => p.id === id) ?? null
  })

  const activeFrame = computed<PoseFrame | null>(() => {
    const p = activePose.value
    return p ? p.frame : null
  })

  watch(
    poseLibrary,
    (lib) => saveToStorage(STORAGE_KEY_LIBRARY, lib),
    { deep: true }
  )
  watch(activePoseId, (id) => saveToStorage(STORAGE_KEY_ACTIVE, id))

  function addPose(frame: PoseFrame, name: string, source: PoseSource): PoseEntry {
    const entry = frameToPoseEntry(frame, name, source)
    poseLibrary.value = [...poseLibrary.value, entry]
    return entry
  }

  function addPoseAndSelect(frame: PoseFrame, name: string, source: PoseSource): PoseEntry {
    const entry = addPose(frame, name, source)
    activePoseId.value = entry.id
    return entry
  }

  function selectPose(id: string) {
    if (poseLibrary.value.some((p) => p.id === id)) {
      activePoseId.value = id
    }
  }

  function deletePose(id: string): boolean {
    const idx = poseLibrary.value.findIndex((p) => p.id === id)
    if (idx < 0) return false

    poseLibrary.value = poseLibrary.value.filter((p) => p.id !== id)

    if (activePoseId.value === id) {
      activePoseId.value = poseLibrary.value.length > 0 ? poseLibrary.value[0].id : null
    }
    return true
  }

  function renamePose(id: string, newName: string): boolean {
    const idx = poseLibrary.value.findIndex((p) => p.id === id)
    if (idx < 0) return false
    const entry = poseLibrary.value[idx]
    poseLibrary.value = poseLibrary.value.map((p, i) =>
      i === idx ? { ...entry, name: newName } : p
    )
    return true
  }

  function duplicatePose(id: string): PoseEntry | null {
    const entry = poseLibrary.value.find((p) => p.id === id)
    if (!entry) return null
    const copy = frameToPoseEntry(entry.frame, `${entry.name} (copy)`, entry.source)
    copy.id = generateId()
    copy.createdAt = Date.now()
    poseLibrary.value = [...poseLibrary.value, copy]
    return copy
  }

  function getPoseById(id: string): PoseEntry | null {
    return poseLibrary.value.find((p) => p.id === id) ?? null
  }

  function clearLibrary() {
    poseLibrary.value = []
    activePoseId.value = null
  }

  return {
    poseLibrary,
    activePoseId,
    activePose,
    activeFrame,
    addPose,
    addPoseAndSelect,
    selectPose,
    deletePose,
    renamePose,
    duplicatePose,
    getPoseById,
    clearLibrary,
  }
}
