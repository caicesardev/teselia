<template>
  <FixtureLabel :text="count" />
  <input :unknownattribute="count" />
  <MissingComponent />
  <p>{{ missingValue }}</p>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import FixtureLabel from './FixtureLabel.vue'

const count = ref(1)
const text: string = count.value
</script>
