<script setup lang="ts">
defineProps<{ code: { lang: string; label: string; body: string } }>()
</script>

<template>
  <div class="bg-gray-900 text-gray-100 rounded-lg overflow-hidden">
    <div class="px-3 py-1.5 text-xs bg-gray-800 border-b border-gray-700 flex items-center gap-2">
      <span class="text-gray-400">📋</span>
      <span class="font-mono">{{ code.label }}</span>
    </div>
    <pre class="p-3 text-xs overflow-x-auto leading-relaxed"><code>{{ code.body }}</code></pre>
  </div>
</template>
