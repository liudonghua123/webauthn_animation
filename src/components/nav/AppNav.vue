<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'
import { useI18n } from 'vue-i18n'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

const settings = useSettingsStore()
const { t } = useI18n()

const views = ['demo', 'knowledge', 'about'] as const
</script>

<template>
  <nav class="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-gray-200 dark:border-gray-800">
    <div class="flex items-center gap-4">
      <span class="font-semibold hidden sm:inline">{{ t('app.title') }}</span>
      <div class="flex gap-1">
        <button
          v-for="v in views"
          :key="v"
          @click="settings.activeView = v"
          :class="[
            'px-3 py-1 rounded text-sm transition-colors',
            settings.activeView === v
              ? 'bg-blue-600 text-white'
              : 'hover:bg-gray-100 dark:hover:bg-gray-800'
          ]"
        >{{ t('nav.' + v) }}</button>
      </div>
    </div>
    <div class="flex items-center gap-3">
      <ToggleSwitch
        :value="settings.locale"
        :options="['en-US', 'zh-CN']"
        :labels="['EN', '中']"
        :aria-label="t('nav.locale_switch')"
        @update:value="settings.locale = $event"
      />
      <ToggleSwitch
        :value="settings.theme"
        :options="['light', 'dark']"
        :labels="['☀', '☾']"
        :aria-label="t('nav.theme_dark')"
        @update:value="settings.theme = $event"
      />
    </div>
  </nav>
</template>
