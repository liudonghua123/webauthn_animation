<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = defineProps<{
  input: unknown | null
  output: unknown | null
  decoded?: Record<string, unknown>
}>()

const tab = ref<'input' | 'output'>('output')
const showDecoded = ref(true)

const value = computed(() => tab.value === 'input' ? props.input : props.output)

function format(v: unknown): string {
  if (v == null) return '—'
  return JSON.stringify(v, null, 2)
}

// Special rendering: show decoded sub-trees as separate blocks below the main JSON
const decodedEntries = computed(() => {
  if (!props.decoded) return []
  return Object.entries(props.decoded)
})
</script>

<template>
  <div class="bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden">
    <div class="flex items-center justify-between px-3 py-1.5 text-xs border-b border-gray-200 dark:border-gray-700">
      <div class="flex gap-2">
        <button
          @click="tab = 'input'"
          :class="['px-2 py-0.5 rounded', tab === 'input' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700']"
        >{{ t('flow.input') }}</button>
        <button
          @click="tab = 'output'"
          :class="['px-2 py-0.5 rounded', tab === 'output' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700']"
        >{{ t('flow.output') }}</button>
      </div>
      <label v-if="decodedEntries.length" class="flex items-center gap-1">
        <input type="checkbox" v-model="showDecoded" class="accent-blue-600" />
        <span>{{ t('flow.decoded') }}</span>
      </label>
    </div>
    <pre class="p-3 text-xs overflow-x-auto"><code>{{ format(value) }}</code></pre>
    <div v-if="showDecoded && decodedEntries.length" class="border-t border-gray-200 dark:border-gray-700">
      <div v-for="[k, v] in decodedEntries" :key="k" class="px-3 py-2 border-b last:border-b-0 border-gray-200 dark:border-gray-700">
        <div class="text-xs font-mono text-blue-600 dark:text-blue-400 mb-1">{{ k }}</div>
        <pre class="text-xs overflow-x-auto"><code>{{ format(v) }}</code></pre>
      </div>
    </div>
  </div>
</template>
