<script setup lang="ts">
defineProps<{ id: string; title: string; body: string }>()
</script>

<template>
  <section :id="id" class="border-l-2 border-blue-500 pl-4 py-2">
    <h2 class="text-lg font-semibold">{{ title }}</h2>
    <p class="mt-1 text-sm leading-relaxed text-gray-700 dark:text-gray-300">{{ body }}</p>
  </section>
</template>
