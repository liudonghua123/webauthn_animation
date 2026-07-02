<script setup lang="ts">
import { watch, onUnmounted, computed } from 'vue'
import { useFlowStore } from '@/stores/flow'
import { useI18n } from 'vue-i18n'

const flow = useFlowStore()
const { t } = useI18n()

const modalShowing = computed(() => !!flow.current?.showAuthenticatorModal)

// Auto-play timer; paused while the authenticator modal is showing so the
// user must explicitly confirm to advance.
let timer: number | null = null
function startTimer() {
  stopTimer()
  if (modalShowing.value) return // don't start while the modal is up
  timer = window.setInterval(() => {
    if (flow.currentStep < flow.total - 1) flow.next()
    else flow.pause()
  }, 2200)
}
function stopTimer() {
  if (timer) { clearInterval(timer); timer = null }
}
watch(() => flow.isPlaying, (p) => p ? startTimer() : stopTimer())
watch(modalShowing, (showing) => {
  if (!flow.isPlaying) return
  if (showing) stopTimer()
  else startTimer()
})
onUnmounted(stopTimer)
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 p-3 bg-gray-100 dark:bg-gray-800 rounded">
    <div class="flex gap-1">
      <button
        @click="flow.setCeremony('registration')"
        :class="['px-3 py-1 rounded text-sm', flow.ceremony === 'registration' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700']"
      >{{ t('flow.ceremony_registration') }}</button>
      <button
        @click="flow.setCeremony('authentication')"
        :class="['px-3 py-1 rounded text-sm', flow.ceremony === 'authentication' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700']"
      >{{ t('flow.ceremony_authentication') }}</button>
    </div>

    <div class="flex-1 text-center text-sm">
      {{ t('flow.step') }} {{ flow.currentStep + 1 }} / {{ flow.total }}
    </div>

    <div class="flex gap-1">
      <button @click="flow.goTo(0)" class="px-2 py-1 rounded text-sm bg-white dark:bg-gray-700" :title="t('flow.restart')">⏮</button>
      <button @click="flow.prev()" :disabled="flow.currentStep === 0" class="px-2 py-1 rounded text-sm bg-white dark:bg-gray-700 disabled:opacity-40" :title="t('flow.prev')">◀</button>
      <button @click="flow.isPlaying ? flow.pause() : flow.play()" class="px-3 py-1 rounded text-sm bg-white dark:bg-gray-700">
        {{ flow.isPlaying ? t('flow.pause') : t('flow.play') }}
      </button>
      <button @click="flow.next()" :disabled="flow.currentStep === flow.total - 1 || modalShowing" class="px-2 py-1 rounded text-sm bg-white dark:bg-gray-700 disabled:opacity-40" :title="t('flow.next')">▶</button>
      <button @click="flow.goTo(flow.total - 1)" class="px-2 py-1 rounded text-sm bg-white dark:bg-gray-700" title="⏭">⏭</button>
    </div>
  </div>
</template>
