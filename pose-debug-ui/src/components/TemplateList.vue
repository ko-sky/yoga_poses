<script setup lang="ts">
import type { PoseTemplate } from '@/types'

defineProps<{
  templates: PoseTemplate[]
  selectedTemplateId: string
  addLoading?: boolean
}>()

const emit = defineEmits<{
  select: [template: PoseTemplate]
  delete: [poseId: string]
  add: []
}>()
</script>

<template>
  <div class="template-list">
    <div class="template-list-header">
      <span class="section-title">Templates</span>
      <button
        class="btn-add"
        :disabled="addLoading"
        title="Add template from image (MediaPipe)"
        @click="emit('add')"
      >
        {{ addLoading ? '...' : '+' }}
      </button>
    </div>
    <div v-if="templates.length === 0" class="empty">
      No templates. Add one via MediaPipe.
    </div>
    <div v-else class="template-items">
      <div
        v-for="t in templates"
        :key="t.poseId"
        class="template-item"
        :class="{ active: t.poseId === selectedTemplateId }"
        @click="emit('select', t)"
      >
        <span class="template-name">{{ t.poseId }}</span>
        <button
          type="button"
          class="btn-delete"
          title="Delete template"
          @click.stop.prevent="emit('delete', t.poseId)"
        >
          ×
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.template-list {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #2a2a2a;
}

.template-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.section-title {
  font-size: 13px;
  font-weight: 600;
  color: #a0a0a0;
}

.btn-add {
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 18px;
  line-height: 1;
  background: #22c55e;
  border: none;
  border-radius: 6px;
  color: #0f0f0f;
  cursor: pointer;
}

.btn-add:hover:not(:disabled) {
  background: #16a34a;
}

.btn-add:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.empty {
  font-size: 12px;
  color: #666;
  padding: 12px 0;
}

.template-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.template-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: #252525;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.template-item:hover {
  background: #2a2a2a;
}

.template-item.active {
  border-color: #22c55e;
  background: #1e2e1e;
}

.template-name {
  flex: 1;
  font-size: 12px;
  color: #e0e0e0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn-delete {
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 16px;
  line-height: 1;
  background: transparent;
  border: 1px solid #444;
  border-radius: 4px;
  color: #888;
  cursor: pointer;
}

.btn-delete:hover {
  background: #3f1f1f;
  color: #ef4444;
  border-color: #5f2f2f;
}
</style>
