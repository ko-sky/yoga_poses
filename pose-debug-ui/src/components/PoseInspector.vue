<script setup lang="ts">
import { computed } from 'vue'
import type { PoseEntry } from '@/types/pose-library'
import { JOINT_DEFINITIONS } from '@/utils/skeleton'

const props = defineProps<{
  entry: PoseEntry | null
}>()

const REQUIRED_LANDMARKS = new Set([
  'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
  'left_knee', 'right_knee', 'left_ankle', 'right_ankle',
])

function toKey(name: string): string {
  return name.toLowerCase().replace(/\s/g, '_')
}

const landmarkNames = computed(() => {
  if (!props.entry) return new Set<string>()
  return new Set(props.entry.frame.landmarks.map((l) => toKey(l.name)))
})

const availableJoints = computed(() => {
  return JOINT_DEFINITIONS.filter((j) => {
    const p = landmarkNames.value.has(j.proximal)
    const v = landmarkNames.value.has(j.vertex)
    const d = landmarkNames.value.has(j.distal)
    return p && v && d
  })
})

const missingJoints = computed(() => {
  return JOINT_DEFINITIONS.filter((j) => {
    const p = landmarkNames.value.has(j.proximal)
    const v = landmarkNames.value.has(j.vertex)
    const d = landmarkNames.value.has(j.distal)
    return !p || !v || !d
  })
})

const missingLandmarks = computed(() => {
  if (!props.entry) return []
  const names = landmarkNames.value
  return [...REQUIRED_LANDMARKS].filter((n) => !names.has(n))
})

const visibilitySummary = computed(() => {
  if (!props.entry) return null
  const lands = props.entry.frame.landmarks
  const withVis = lands.filter((l) => l.visibility !== undefined && l.visibility < 1)
  if (withVis.length === 0) return null
  const avg = lands.reduce((s, l) => s + (l.visibility ?? 1), 0) / lands.length
  return { lowCount: withVis.length, avg: avg.toFixed(2) }
})

const canNormalize = computed(() => {
  if (!props.entry) return false
  const names = landmarkNames.value
  return (
    names.has('left_hip') &&
    names.has('right_hip') &&
    names.has('left_shoulder') &&
    names.has('right_shoulder')
  )
})

function formatTime(ts: number): string {
  return new Date(ts).toLocaleString()
}
</script>

<template>
  <div class="pose-inspector">
    <h3 class="section-title">Pose Inspector</h3>
    <div v-if="!entry" class="empty">
      Select a pose to inspect
    </div>
    <div v-else class="inspector-content">
      <div class="meta-row">
        <span class="label">Source</span>
        <span class="value">{{ entry.source }}</span>
      </div>
      <div class="meta-row">
        <span class="label">Landmarks</span>
        <span class="value">{{ entry.landmarkCount }}</span>
      </div>
      <div class="meta-row">
        <span class="label">Created</span>
        <span class="value">{{ formatTime(entry.createdAt) }}</span>
      </div>
      <div class="meta-row">
        <span class="label">Normalizable</span>
        <span class="value" :class="canNormalize ? 'ok' : 'warn'">
          {{ canNormalize ? 'Yes' : 'No' }}
        </span>
      </div>
      <div v-if="visibilitySummary" class="meta-row">
        <span class="label">Visibility</span>
        <span class="value">avg {{ visibilitySummary.avg }}, {{ visibilitySummary.lowCount }} low</span>
      </div>
      <div v-if="availableJoints.length > 0" class="subsection">
        <span class="subtitle">Available joints ({{ availableJoints.length }})</span>
        <div class="chip-list">
          <span v-for="j in availableJoints" :key="j.name" class="chip">{{ j.name }}</span>
        </div>
      </div>
      <div v-if="missingJoints.length > 0" class="subsection">
        <span class="subtitle">Missing joints ({{ missingJoints.length }})</span>
        <div class="chip-list">
          <span v-for="j in missingJoints" :key="j.name" class="chip warn">{{ j.name }}</span>
        </div>
      </div>
      <div v-if="missingLandmarks.length > 0" class="subsection">
        <span class="subtitle">Missing for normalization</span>
        <div class="chip-list">
          <span v-for="n in missingLandmarks" :key="n" class="chip warn">{{ n }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pose-inspector {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #2a2a2a;
}

.section-title {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: #a0a0a0;
}

.empty {
  font-size: 12px;
  color: #666;
}

.inspector-content {
  font-size: 12px;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
}

.meta-row .label {
  color: #888;
}

.meta-row .value {
  color: #e0e0e0;
}

.meta-row .value.ok {
  color: #22c55e;
}

.meta-row .value.warn {
  color: #fbbf24;
}

.subsection {
  margin-top: 12px;
}

.subtitle {
  display: block;
  font-size: 11px;
  color: #666;
  margin-bottom: 6px;
}

.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.chip {
  padding: 2px 8px;
  font-size: 11px;
  background: #333;
  border-radius: 4px;
  color: #a0a0a0;
}

.chip.warn {
  background: #3d2e1e;
  color: #fbbf24;
}
</style>
