<script setup lang="ts" generic="T extends string">
import { computed } from 'vue'

const props = defineProps<{
  value: T
  options: [T, T]
  labels?: [string, string]
  ariaLabel?: string
}>()
const emit = defineEmits<{ 'update:value': [T] }>()

const display = computed(() => props.labels ?? props.options)
const activeIndex = computed(() => (props.value === props.options[0] ? 0 : 1))

function select(i: number) {
  if (i !== activeIndex.value) emit('update:value', props.options[i])
}
</script>

<template>
  <div
    role="group"
    :aria-label="ariaLabel"
    class="relative inline-flex items-center bg-gray-100 dark:bg-gray-800 rounded-full p-0.5 h-7 border border-gray-200 dark:border-gray-700"
  >
    <div
      class="absolute top-0.5 left-0.5 h-6 w-1/2 bg-white dark:bg-gray-600 rounded-full shadow-sm transition-transform duration-200 ease-out"
      :style="{ transform: activeIndex === 1 ? 'translateX(100%)' : 'translateX(0)' }"
    />
    <button
      v-for="(opt, i) in options"
      :key="opt"
      @click="select(i)"
      :aria-pressed="activeIndex === i"
      :class="[
        'relative z-10 h-6 px-2 flex items-center justify-center text-[11px] font-semibold leading-none transition-colors w-7',
        activeIndex === i
          ? 'text-gray-900 dark:text-white'
          : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200',
      ]"
    >{{ display[i] }}</button>
  </div>
</template>
