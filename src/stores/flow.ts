import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Ceremony, FlowStep } from '@/types/flow'
import { useFlowSteps } from '@/composables/useFlowSteps'

export const useFlowStore = defineStore('flow', () => {
  const ceremony = ref<Ceremony>('registration')
  const currentStep = ref(0)
  const isPlaying = ref(false)

  const { registrationSteps, authenticationSteps } = useFlowSteps()
  const steps = computed<FlowStep[]>(() =>
    ceremony.value === 'registration' ? registrationSteps : authenticationSteps
  )
  const total = computed(() => steps.value.length)
  const current = computed<FlowStep>(() => steps.value[currentStep.value])

  function setCeremony(c: Ceremony) {
    ceremony.value = c
    currentStep.value = 0
    isPlaying.value = false
  }
  function next() {
    if (currentStep.value < total.value - 1) currentStep.value++
    else isPlaying.value = false
  }
  function prev() {
    if (currentStep.value > 0) currentStep.value--
  }
  function goTo(i: number) {
    if (i >= 0 && i < total.value) currentStep.value = i
  }
  function play() { isPlaying.value = true }
  function pause() { isPlaying.value = false }

  return { ceremony, currentStep, isPlaying, steps, total, current,
           setCeremony, next, prev, goTo, play, pause }
})
