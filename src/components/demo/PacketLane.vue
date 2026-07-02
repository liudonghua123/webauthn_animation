<script setup lang="ts">
import { ref, watch, onUnmounted, computed } from 'vue'
import gsap from 'gsap'

const props = withDefaults(defineProps<{
  active: boolean
  lane: 'browser-server' | 'browser-authenticator'
  travel: 'forward' | 'backward' | null
  orientation?: 'horizontal' | 'vertical'
}>(), {
  orientation: 'horizontal',
})

const isVertical = computed(() => props.orientation === 'vertical')
const dots = ref<(HTMLDivElement | null)[]>([null, null, null])
const tweens: gsap.core.Tween[] = []

function run() {
  tweens.forEach(t => t.kill())
  tweens.length = 0
  const axis = isVertical.value ? 'yPercent' : 'xPercent'
  const from = props.travel === 'forward' ? 0 : 100
  const to = props.travel === 'forward' ? 100 : 0

  dots.value.forEach((d) => {
    if (!d) return
    gsap.set(d, { [axis]: from, opacity: 0 })
  })
  if (!props.active || !props.travel) return

  dots.value.forEach((d, i) => {
    if (!d) return
    const tween = gsap.to(d, {
      [axis]: to,
      duration: 1.1,
      ease: 'power2.inOut',
      delay: i * 0.28,
      onStart: () => gsap.to(d, { opacity: 1, duration: 0.15 }),
      onComplete: () => gsap.to(d, { opacity: 0, duration: 0.25 }),
    })
    tweens.push(tween)
  })
}

watch(() => [props.active, props.travel, props.orientation], run, { immediate: true })
onUnmounted(() => tweens.forEach(t => t.kill()))
</script>

<template>
  <div
    class="relative"
    :class="isVertical ? 'h-28 md:h-36 w-full flex justify-center' : 'w-full h-10'"
  >
    <!-- Base dashed line -->
    <div
      v-if="!isVertical"
      class="absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-gray-300 dark:border-gray-700"
    />
    <div
      v-else
      class="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-gray-300 dark:border-gray-700"
    />

    <!-- Active glowing line overlay -->
    <div
      v-if="active && !isVertical"
      class="absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-blue-500 dark:border-blue-400 marching-ants"
      :class="travel === 'backward' ? 'reverse' : ''"
    />
    <div
      v-else-if="active && isVertical"
      class="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-blue-500 dark:border-blue-400 marching-ants-v"
      :class="travel === 'backward' ? 'reverse' : ''"
    />

    <!-- Direction arrow badge -->
    <div
      v-if="active"
      class="absolute z-20 text-blue-500 dark:text-blue-400 text-xs font-bold"
      :class="isVertical
        ? (travel === 'forward' ? 'bottom-0 left-1/2 -translate-x-1/2' : 'top-0 left-1/2 -translate-x-1/2')
        : (travel === 'forward' ? 'right-0 top-1/2 -translate-y-1/2' : 'left-0 top-1/2 -translate-y-1/2')"
    >
      {{ isVertical
        ? (travel === 'forward' ? '▼' : '▲')
        : (travel === 'forward' ? '▶' : '◀') }}
    </div>

    <!-- Three staggered packet dots -->
    <div
      v-for="(_, i) in 3"
      :key="i"
      :ref="(el) => { if (el) dots[i] = el as HTMLDivElement }"
      class="absolute z-10 w-3 h-3 rounded-full bg-blue-500 dark:bg-blue-400 packet-glow"
      :class="isVertical
        ? 'left-1/2 -translate-x-1/2 top-0'
        : 'top-1/2 -translate-y-1/2 left-0'"
      style="opacity:0"
    />
  </div>
</template>

<style scoped>
.packet-glow {
  box-shadow: 0 0 8px 2px rgba(59, 130, 246, 0.6), 0 0 16px 4px rgba(59, 130, 246, 0.3);
}
:where(.dark) .packet-glow {
  box-shadow: 0 0 8px 2px rgba(96, 165, 250, 0.7), 0 0 16px 4px rgba(96, 165, 250, 0.35);
}
.marching-ants {
  animation: march 0.8s linear infinite;
}
.marching-ants.reverse {
  animation: march-rev 0.8s linear infinite;
}
.marching-ants-v {
  animation: march 0.8s linear infinite;
}
.marching-ants-v.reverse {
  animation: march-rev 0.8s linear infinite;
}
@keyframes march {
  to { background-position: 20px 0; }
}
@keyframes march-rev {
  to { background-position: -20px 0; }
}
</style>
