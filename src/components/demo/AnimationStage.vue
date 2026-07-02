<script setup lang="ts">
import { computed } from 'vue'
import { useFlowStore } from '@/stores/flow'
import { useI18n } from 'vue-i18n'
import ActorCard from './ActorCard.vue'
import PacketLane from './PacketLane.vue'

const flow = useFlowStore()
const { t } = useI18n()

const activeActor = computed(() => flow.current.actor)
const dir = computed(() => flow.current.direction)

const laneBS = computed(() => {
  const d = dir.value
  if (d === 'browser->server') return { active: true, travel: 'forward' as const }
  if (d === 'server->browser') return { active: true, travel: 'backward' as const }
  return { active: false, travel: null }
})
const laneBA = computed(() => {
  const d = dir.value
  if (d === 'browser->authenticator') return { active: true, travel: 'forward' as const }
  if (d === 'authenticator->browser') return { active: true, travel: 'backward' as const }
  return { active: false, travel: null }
})
</script>

<template>
  <div class="bg-gray-50 dark:bg-gray-900 rounded-xl p-5 md:p-8">
    <template v-if="flow.total > 0">
      <div class="grid grid-cols-[1fr_1.4fr_1fr] grid-rows-[auto_auto_auto] gap-x-2 gap-y-1 items-center">
        <div class="col-start-1 row-start-1 flex justify-center">
          <ActorCard actor="browser" label="Browser" :active="activeActor === 'browser'" />
        </div>
        <div class="col-start-2 row-start-1">
          <PacketLane lane="browser-server" orientation="horizontal" :active="laneBS.active" :travel="laneBS.travel" />
        </div>
        <div class="col-start-3 row-start-1 flex justify-center">
          <ActorCard actor="server" label="Server" :active="activeActor === 'server'" />
        </div>

        <div class="col-start-1 row-start-2 flex justify-center py-1">
          <PacketLane lane="browser-authenticator" orientation="vertical" :active="laneBA.active" :travel="laneBA.travel" />
        </div>

        <div class="col-start-1 row-start-3 flex justify-center">
          <ActorCard actor="authenticator" label="Authenticator" :active="activeActor === 'authenticator'" />
        </div>
      </div>

      <div class="mt-6 text-center">
        <p class="text-sm md:text-base font-semibold">
          {{ t('flow.' + flow.current.key + '.title') }}
        </p>
        <p class="mt-1 text-xs md:text-sm text-gray-600 dark:text-gray-400 max-w-xl mx-auto">
          {{ t('flow.' + flow.current.key + '.desc') }}
        </p>
      </div>
    </template>
    <p v-else class="py-12 text-center text-sm text-gray-500 dark:text-gray-400">Coming soon</p>
  </div>
</template>
