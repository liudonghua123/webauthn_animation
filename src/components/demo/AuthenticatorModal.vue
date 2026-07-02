<script setup lang="ts">
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
const emit = defineEmits<{ confirm: [] }>()
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
    <div class="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl">
      <div class="text-3xl text-center mb-2">🔐</div>
      <h3 class="text-center font-semibold">{{ t('flow.auth_modal_title') }}</h3>
      <p class="text-center text-sm text-gray-600 dark:text-gray-400 mt-1">{{ t('flow.auth_modal_body') }}</p>
      <button
        @click="emit('confirm')"
        class="mt-4 w-full bg-blue-600 text-white rounded py-2 text-sm hover:bg-blue-700"
      >{{ t('flow.auth_modal_confirm') }}</button>
    </div>
  </div>
</template>
