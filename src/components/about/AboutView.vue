<script setup lang="ts">
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-3 px-2">
    <h1 class="text-2xl font-bold">{{ t('about.title') }}</h1>
    <p class="text-sm leading-relaxed text-gray-700 dark:text-gray-300">{{ t('about.body') }}</p>
    <a
      :href="t('about.spec_url')"
      target="_blank"
      rel="noopener"
      class="text-blue-600 dark:text-blue-400 underline text-sm"
    >{{ t('about.spec_link') }} ↗</a>
  </div>
</template>
