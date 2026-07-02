<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import KnowledgeSection from './KnowledgeSection.vue'

const { t } = useI18n()

const sectionKeys = ['what', 'actors', 'phishing', 'attestation_vs_assertion', 'passkeys', 'glossary'] as const
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-6 px-2">
    <h1 class="text-2xl font-bold">{{ t('knowledge.title') }}</h1>
    <KnowledgeSection
      v-for="k in sectionKeys"
      :key="k"
      :id="k"
      :title="t(`knowledge.sections.${k}.title`)"
      :body="t(`knowledge.sections.${k}.body`)"
    />
  </div>
</template>
