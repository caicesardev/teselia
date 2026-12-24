<template>
  <div class="demo-stack">
    <fieldset class="demo-options">
      <legend>Language</legend>
      <label v-for="language in LANGUAGES" :key="language.lang">
        <input v-model="selected" type="radio" :value="language" /> {{ language.name }}
      </label>
    </fieldset>

    <div class="demo" :lang="selected.lang" :dir="selected.dir">
      <tes-date :label="selected.label" name="birth" autocomplete="bday" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'

const LANGUAGES = [
  { lang: 'en-US', name: 'English (US)', label: 'Date of birth', dir: 'ltr' },
  { lang: 'en-GB', name: 'English (UK)', label: 'Date of birth', dir: 'ltr' },
  { lang: 'es', name: 'Spanish', label: 'Fecha de nacimiento', dir: 'ltr' },
  { lang: 'ja', name: 'Japanese', label: '生年月日', dir: 'ltr' },
  { lang: 'ar', name: 'Arabic', label: 'تاريخ الميلاد', dir: 'rtl' },
]

const selected = shallowRef(LANGUAGES[0])
</script>
