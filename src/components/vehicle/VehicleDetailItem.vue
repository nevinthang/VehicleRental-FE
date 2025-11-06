<script setup lang="ts">
defineProps<{label: string;}>();
</script>

<template>
  <div>
    <label class="block text-sm font-medium text-gray-500">{{ label }}</label>
    <p class="text-lg text-gray-900">
      <slot>
        <span class="text-gray-400">N/A</span>
      </slot>
    </p>
  </div>
</template>