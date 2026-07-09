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
  const axis = isVertical.value ? 'top' : 'left'
  const from = props.travel === 'forward' ? '0%' : '100%'
  const to = props.travel === 'forward' ? '100%' : '0%'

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
    :class="isVertical ? 'h-28 md:h-36 w-full' : 'w-full h-10'"
  >
    <!-- Base static dashed line -->
    <div
      class="absolute"
      :class="isVertical
        ? 'top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 base-dash-v text-gray-300 dark:text-gray-700'
        : 'left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 base-dash-h text-gray-300 dark:text-gray-700'"
    />

    <!-- Active animated dashed overlay -->
    <div
      v-if="active"
      class="absolute"
      :class="[
        isVertical
          ? 'top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 active-dash-v text-blue-500 dark:text-blue-400'
          : 'left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 active-dash-h text-blue-500 dark:text-blue-400',
        travel === 'backward' ? 'reverse' : '',
      ]"
    />

    <!-- Direction arrow badge -->
    <div
      v-if="active"
      class="absolute z-20 text-blue-500 dark:text-blue-400 text-xs font-bold pointer-events-none"
      :class="isVertical
        ? (travel === 'forward' ? 'bottom-[-4px] left-1/2 -translate-x-1/2' : 'top-[-4px] left-1/2 -translate-x-1/2')
        : (travel === 'forward' ? 'right-[-4px] top-1/2 -translate-y-1/2' : 'left-[-4px] top-1/2 -translate-y-1/2')"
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
        ? 'left-1/2 -translate-x-1/2 top-0 -translate-y-1/2'
        : 'top-1/2 -translate-y-1/2 left-0 -translate-x-1/2'"
      style="opacity:0"
    />
  </div>
</template>

<style scoped>
/* Horizontal dashed line via gradient */
.base-dash-h {
  background-image: linear-gradient(90deg, currentColor 0 6px, transparent 6px 10px);
  background-size: 10px 100%;
}
.active-dash-h {
  background-image: linear-gradient(90deg, currentColor 0 6px, transparent 6px 10px);
  background-size: 10px 100%;
  animation: march-h 0.8s linear infinite;
}
.active-dash-h.reverse {
  animation: march-h-rev 0.8s linear infinite;
}
/* Vertical dashed line via gradient */
.base-dash-v {
  background-image: linear-gradient(180deg, currentColor 0 6px, transparent 6px 10px);
  background-size: 100% 10px;
}
.active-dash-v {
  background-image: linear-gradient(180deg, currentColor 0 6px, transparent 6px 10px);
  background-size: 100% 10px;
  animation: march-v 0.8s linear infinite;
}
.active-dash-v.reverse {
  animation: march-v-rev 0.8s linear infinite;
}
@keyframes march-h {
  to { background-position-x: 10px; }
}
@keyframes march-h-rev {
  to { background-position-x: -10px; }
}
@keyframes march-v {
  to { background-position-y: 10px; }
}
@keyframes march-v-rev {
  to { background-position-y: -10px; }
}
.packet-glow {
  box-shadow: 0 0 8px 2px rgba(59, 130, 246, 0.6), 0 0 16px 4px rgba(59, 130, 246, 0.3);
}
:where(.dark) .packet-glow {
  box-shadow: 0 0 8px 2px rgba(96, 165, 250, 0.7), 0 0 16px 4px rgba(96, 165, 250, 0.35);
}
</style>
