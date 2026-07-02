<script setup lang="ts">
import { watch } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useI18n } from 'vue-i18n'
import AppNav from '@/components/nav/AppNav.vue'
import DemoView from '@/components/demo/DemoView.vue'
import KnowledgeView from '@/components/knowledge/KnowledgeView.vue'
import AboutView from '@/components/about/AboutView.vue'

const settings = useSettingsStore()
const { locale } = useI18n()
watch(() => settings.locale, (l) => { locale.value = l })
</script>

<template>
  <div class="min-h-screen">
    <AppNav />
    <main class="p-3 sm:p-5">
      <DemoView v-if="settings.activeView === 'demo'" />
      <KnowledgeView v-else-if="settings.activeView === 'knowledge'" />
      <AboutView v-else />
    </main>
  </div>
</template>
