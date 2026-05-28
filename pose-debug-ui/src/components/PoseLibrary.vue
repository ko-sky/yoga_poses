<script setup lang="ts">
import { ref, computed } from 'vue'
import type { PoseEntry, PoseSource } from '@/types/pose-library'

const props = defineProps<{
  poses: PoseEntry[]
  activePoseId: string | null
  searchQuery?: string
}>()

const emit = defineEmits<{
  select: [id: string]
  delete: [id: string]
  viewJson: [entry: { frame: import('@/types').PoseFrame; name: string }]
  duplicate: [id: string]
  clearAll: []
}>()

const showDeleteConfirm = ref<string | null>(null)

const filteredPoses = computed(() => {
  const q = (props.searchQuery ?? '').trim().toLowerCase()
  if (!q) return props.poses
  return props.poses.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.source.toLowerCase().includes(q)
  )
})

function sourceBadge(source: PoseSource): string {
  switch (source) {
    case 'sample': return 'sample'
    case 'json': return 'json'
    case 'vision': return 'vision'
    case 'mediapipe': return 'mediapipe'
    default: return source
  }
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  const now = new Date()
  const diff = now.getTime() - ts
  if (diff < 60000) return 'Just now'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  return d.toLocaleDateString()
}

function onSelect(id: string) {
  emit('select', id)
}

function onDeleteClick(id: string) {
  showDeleteConfirm.value = showDeleteConfirm.value === id ? null : id
}

function onDeleteConfirm(id: string) {
  emit('delete', id)
  showDeleteConfirm.value = null
}

function onViewJson(entry: PoseEntry) {
  emit('viewJson', { frame: entry.frame, name: entry.name })
}

function onDuplicate(id: string) {
  emit('duplicate', id)
}
</script>

<template>
  <div class="pose-library">
    <div class="library-header">
      <h3 class="section-title">Saved Poses</h3>
      <button
        v-if="poses.length > 0"
        class="btn-clear"
        title="Clear all poses"
        @click="emit('clearAll')"
      >
        Clear all
      </button>
    </div>
    <div v-if="filteredPoses.length === 0" class="empty-state">
      <p v-if="searchQuery?.trim()">No poses match your search.</p>
      <p v-else>
        No poses yet. Load a sample, paste JSON, or use Vision to add poses.
      </p>
    </div>
    <ul v-else class="pose-list">
      <li
        v-for="entry in filteredPoses"
        :key="entry.id"
        class="pose-item"
        :class="{ active: entry.id === activePoseId }"
      >
        <div class="pose-main" @click="onSelect(entry.id)">
          <span class="pose-name">{{ entry.name }}</span>
          <div class="pose-meta">
            <span class="badge" :class="sourceBadge(entry.source)">{{ entry.source }}</span>
            <span class="landmark-count">{{ entry.landmarkCount }} pts</span>
            <span class="created">{{ formatTime(entry.createdAt) }}</span>
          </div>
        </div>
        <div class="pose-actions">
          <button
            class="btn-icon"
            title="View JSON"
            @click.stop="onViewJson(entry)"
          >
            { }
          </button>
          <button
            class="btn-icon"
            title="Duplicate"
            @click.stop="onDuplicate(entry.id)"
          >
            ⊕
          </button>
          <button
            class="btn-icon danger"
            title="Delete"
            @click.stop="onDeleteClick(entry.id)"
          >
            ×
          </button>
        </div>
        <div v-if="showDeleteConfirm === entry.id" class="delete-confirm">
          <span>Delete "{{ entry.name }}"?</span>
          <div class="confirm-buttons">
            <button class="btn-small" @click.stop="showDeleteConfirm = null">Cancel</button>
            <button class="btn-small danger" @click.stop="onDeleteConfirm(entry.id)">Delete</button>
          </div>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.pose-library {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.library-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.section-title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #a0a0a0;
}

.btn-clear {
  padding: 4px 8px;
  font-size: 11px;
  background: transparent;
  border: 1px solid #444;
  border-radius: 4px;
  color: #888;
  cursor: pointer;
}

.btn-clear:hover {
  background: #3f1f1f;
  color: #ef4444;
}

.empty-state {
  padding: 24px 16px;
  text-align: center;
  color: #666;
  font-size: 13px;
}

.pose-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
}

.pose-item {
  position: relative;
  padding: 10px 12px;
  margin-bottom: 4px;
  background: #252525;
  border-radius: 6px;
  border: 1px solid transparent;
  transition: border-color 0.15s, background 0.15s;
}

.pose-item:hover {
  background: #2a2a2a;
}

.pose-item.active {
  border-color: #22c55e;
  background: #1e2e1e;
}

.pose-main {
  cursor: pointer;
}

.pose-name {
  font-size: 13px;
  font-weight: 500;
  color: #e0e0e0;
  display: block;
  margin-bottom: 4px;
}

.pose-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: #888;
}

.badge {
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.badge.sample {
  background: #1e3a5f;
  color: #60a5fa;
}

.badge.json {
  background: #3d2e1e;
  color: #fbbf24;
}

.badge.vision {
  background: #1e3d2e;
  color: #34d399;
}

.badge.mediapipe {
  background: #1e2e3d;
  color: #60a5fa;
}

.pose-actions {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
}

.btn-icon {
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 12px;
  background: #333;
  border: 1px solid #444;
  border-radius: 4px;
  color: #a0a0a0;
  cursor: pointer;
}

.btn-icon:hover {
  background: #444;
  color: #fff;
}

.btn-icon.danger:hover {
  background: #3f1f1f;
  color: #ef4444;
}

.delete-confirm {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #333;
  font-size: 12px;
  color: #a0a0a0;
}

.confirm-buttons {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.btn-small {
  padding: 4px 10px;
  font-size: 11px;
  background: #333;
  border: 1px solid #444;
  border-radius: 4px;
  color: #fff;
  cursor: pointer;
}

.btn-small.danger {
  background: #3f1f1f;
  border-color: #5f2f2f;
  color: #ef4444;
}
</style>
