<script setup lang="ts">
import { useFlowStore } from '@/stores/flow'
import FlowControls from './FlowControls.vue'
import AnimationStage from './AnimationStage.vue'
import CodePanel from './CodePanel.vue'
import PayloadPanel from './PayloadPanel.vue'
import AuthenticatorModal from './AuthenticatorModal.vue'

const flow = useFlowStore()
</script>

<template>
  <div class="max-w-7xl mx-auto space-y-4 px-2">
    <FlowControls />
    <div class="grid md:grid-cols-2 gap-4">
      <AnimationStage />
      <div class="space-y-3">
        <CodePanel :code="flow.current.code" />
        <PayloadPanel
          :input="flow.current.input"
          :output="flow.current.output"
          :decoded="flow.current.decoded"
        />
      </div>
    </div>
    <AuthenticatorModal
      v-if="flow.current.showAuthenticatorModal"
      @confirm="flow.next()"
    />
  </div>
</template>
