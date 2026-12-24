<template>
  <span>{{ text }}</span>
</template>

<script setup lang="ts">
defineProps<{ text: string }>()
</script>
