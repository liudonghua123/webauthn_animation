<script setup lang="ts">
import { computed } from 'vue'
import type { Actor } from '@/types/flow'

const props = defineProps<{
  actor: Actor
  label: string
  active: boolean
}>()

const borderClass = computed(() => {
  switch (props.actor) {
    case 'browser': return 'border-actor-browser'
    case 'server': return 'border-actor-server'
    case 'authenticator': return 'border-actor-auth'
  }
})
const textClass = computed(() => {
  switch (props.actor) {
    case 'browser': return 'text-actor-browser'
    case 'server': return 'text-actor-server'
    case 'authenticator': return 'text-actor-auth'
  }
})
const glowClass = computed(() => {
  switch (props.actor) {
    case 'browser': return 'glow-browser'
    case 'server': return 'glow-server'
    case 'authenticator': return 'glow-auth'
  }
})
const icon = computed(() => {
  switch (props.actor) {
    case 'browser': return '🌐'
    case 'server': return '🖥️'
    case 'authenticator': return '🔑'
  }
})
</script>

<template>
  <div
    :class="[
      'relative rounded-xl border-2 p-4 bg-white dark:bg-gray-900 transition-all duration-300 overflow-hidden',
      borderClass,
      active ? [textClass, glowClass, 'scale-105'] : 'opacity-60 grayscale',
    ]"
  >
    <div class="text-xl md:text-2xl">{{ icon }}</div>
    <div class="mt-1 font-medium text-sm md:text-base">{{ label }}</div>
    <div
      v-if="active"
      class="absolute inset-0 pointer-events-none animate-pulse-soft"
      :class="textClass"
      style="background: currentColor; opacity: 0.06"
    />
  </div>
</template>

<style scoped>
.glow-browser { box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.25), 0 10px 25px -5px rgba(59, 130, 246, 0.4); }
.glow-server  { box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.25), 0 10px 25px -5px rgba(16, 185, 129, 0.4); }
.glow-auth     { box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25), 0 10px 25px -5px rgba(245, 158, 11, 0.4); }
.animate-pulse-soft {
  animation: pulse-soft 2s ease-in-out infinite;
}
@keyframes pulse-soft {
  0%, 100% { opacity: 0.04; }
  50% { opacity: 0.12; }
}
</style>
