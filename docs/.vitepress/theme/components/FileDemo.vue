<template>
  <div class="demo-stack">
    <fieldset class="demo-options">
      <legend>Options</legend>
      <label><input v-model="multiple" type="checkbox" /> <code>multiple</code></label>
      <label><input v-model="limited" type="checkbox" /> Only images and PDF, up to 1 MB</label>
    </fieldset>

    <form class="demo" @submit.prevent="showSubmittedData" @reset="clearSubmittedData" @change="updateLiveState">
      <tes-file
        name="photos"
        label="Photos of the damage"
        :hint="limited ? 'JPG, PNG, HEIC or PDF, up to 1 MB each' : undefined"
        :multiple="multiple"
        :accept="limited ? 'image/*,.heic,.pdf' : undefined"
        :max-size="limited ? 1_000_000 : undefined"
        :max-files="multiple ? 5 : undefined"
        text-type="The file must be an image or a PDF"
        required
      />

      <div class="demo-actions">
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      </div>

      <dl class="demo-readout">
        <div>
          <dt>files</dt>
          <dd><code>{{ JSON.stringify(names) }}</code></dd>
        </div>
      </dl>

      <div class="demo-result" role="status">
        <template v-if="submitted">
          <span class="demo-result-label">FormData</span>
          <code>{{ submitted }}</code>
        </template>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const multiple = ref(true)
const limited = ref(true)
const names = ref<string[]>([])
const submitted = ref('')

function updateLiveState(event: Event): void {
  if (event instanceof CustomEvent) names.value = event.detail.files.map((file: File) => file.name)
}

function showSubmittedData(event: SubmitEvent): void {
  const entries = [...new FormData(event.target as HTMLFormElement)]
  submitted.value = entries.map(([name, file]) => `${name}: ${(file as File).name}`).join(', ')
}

function clearSubmittedData(): void {
  names.value = []
  submitted.value = ''
}
</script>
