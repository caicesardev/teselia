<template>
  <div class="demo-stack">
    <fieldset class="demo-options">
      <legend>Language</legend>
      <label v-for="language in LANGUAGES" :key="language.lang">
        <input v-model="selected" type="radio" :value="language" /> {{ language.name }}
      </label>
    </fieldset>

    <form class="demo" @submit.prevent="showSubmittedData" @reset="clearSubmittedData" @input="updateLiveState">
      <div :lang="selected.lang" :dir="selected.dir">
        <tes-date
          ref="date"
          name="birth"
          autocomplete="bday"
          min="1900-01-01"
          :max="today"
          required
          v-bind="selected.texts"
        />
      </div>

      <div class="demo-actions">
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      </div>

      <dl class="demo-readout">
        <div>
          <dt>value</dt>
          <dd><code>{{ JSON.stringify(live.value) }}</code></dd>
        </div>
        <div>
          <dt>complete</dt>
          <dd><code>{{ live.complete }}</code></dd>
        </div>
      </dl>

      <div class="demo-result" role="status">
        <template v-if="submitted">
          <span class="demo-result-label">FormData</span>
          <code>{{ JSON.stringify(submitted) }}</code>
        </template>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import type { TesDateElement } from '@teselia/date'
import { onMounted, reactive, ref, shallowRef, useTemplateRef } from 'vue'

interface DateDetail {
  value: string
  complete: boolean
}

const ENGLISH = { label: 'Date of birth' }

const SPANISH = {
  label: 'Fecha de nacimiento',
  'text-invalid-character': 'Solo se admiten números',
  'text-required': 'Escribe la fecha',
  'text-missing': 'Falta: {fields}',
  'text-month-range': 'El mes debe estar entre 1 y 12',
  'text-year-digits': 'El año debe tener 4 cifras',
  'text-day-range': 'El día debe estar entre 1 y {max}',
  'text-min': 'La fecha debe ser igual o posterior al {min}',
  'text-max': 'La fecha debe ser igual o anterior al {max}',
}

const JAPANESE = {
  label: '生年月日',
  'text-invalid-character': '数字のみ入力できます',
  'text-required': '日付を入力してください',
  'text-missing': '未入力：{fields}',
  'text-month-range': '月は1から12で入力してください',
  'text-year-digits': '年は4桁で入力してください',
  'text-day-range': '日は1から{max}で入力してください',
  'text-min': '{min}以降の日付を入力してください',
  'text-max': '{max}以前の日付を入力してください',
}

const ARABIC = {
  label: 'تاريخ الميلاد',
  'text-invalid-character': 'يُسمح بالأرقام فقط',
  'text-required': 'أدخل التاريخ',
  'text-missing': 'حقول ناقصة: {fields}',
  'text-month-range': 'يجب أن يكون الشهر بين 1 و12',
  'text-year-digits': 'يجب أن تتكون السنة من 4 أرقام',
  'text-day-range': 'يجب أن يكون اليوم بين 1 و{max}',
  'text-min': 'يجب ألا يكون التاريخ قبل {min}',
  'text-max': 'يجب ألا يكون التاريخ بعد {max}',
}

const LANGUAGES = [
  { lang: 'en-US', name: 'English (US)', dir: 'ltr', texts: ENGLISH },
  { lang: 'en-GB', name: 'English (UK)', dir: 'ltr', texts: ENGLISH },
  { lang: 'es', name: 'Spanish', dir: 'ltr', texts: SPANISH },
  { lang: 'ja', name: 'Japanese', dir: 'ltr', texts: JAPANESE },
  { lang: 'ar', name: 'Arabic', dir: 'rtl', texts: ARABIC },
]

const date = useTemplateRef<TesDateElement>('date')
const selected = shallowRef(LANGUAGES[0])
const today = ref<string>()
const live = reactive<DateDetail>({ value: '', complete: false })
const submitted = ref<Record<string, FormDataEntryValue> | null>(null)

function localIsoDate(moment: Date): string {
  const twoDigits = (part: number) => String(part).padStart(2, '0')
  return [moment.getFullYear(), twoDigits(moment.getMonth() + 1), twoDigits(moment.getDate())].join('-')
}

function readLiveState(): void {
  if (date.value) Object.assign(live, { value: date.value.value, complete: date.value.complete })
}

function updateLiveState(event: Event): void {
  if (event instanceof CustomEvent) Object.assign(live, event.detail as DateDetail)
}

function showSubmittedData(event: SubmitEvent): void {
  submitted.value = Object.fromEntries(new FormData(event.target as HTMLFormElement))
}

function clearSubmittedData(): void {
  submitted.value = null
  setTimeout(readLiveState)
}

onMounted(() => (today.value = localIsoDate(new Date())))
</script>
