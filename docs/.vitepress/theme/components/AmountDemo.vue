<template>
  <div class="demo-stack">
    <fieldset class="demo-options">
      <legend>Language</legend>
      <label v-for="language in LANGUAGES" :key="language.lang">
        <input v-model="selected" type="radio" :value="language" /> {{ language.name }}
      </label>
    </fieldset>

    <fieldset class="demo-options">
      <legend>Currency</legend>
      <label v-for="code in CURRENCIES" :key="code">
        <input v-model="currency" type="radio" :value="code" /> <code>{{ code }}</code>
      </label>
    </fieldset>

    <form class="demo" @submit.prevent="showSubmittedData" @reset="clearSubmittedData" @input="updateLiveState">
      <div :lang="selected.lang" :dir="selected.dir">
        <tes-amount
          ref="amount"
          name="rent"
          :currency="currency"
          min="1"
          max="1000000"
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
          <dd><code>{{ JSON.stringify(value) }}</code></dd>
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
import type { TesAmountElement } from '@teselia/amount'
import { ref, shallowRef, useTemplateRef, watch } from 'vue'

const ENGLISH = { label: 'Monthly rent' }

const SPANISH = {
  label: 'Alquiler mensual',
  'text-required': 'Escribe el importe',
  'text-negative': 'El importe no puede ser negativo',
  'text-ambiguous': 'Escribe el importe sin separadores de miles',
  'text-decimals': 'Usa como máximo {decimals} decimales',
  'text-no-decimals': 'Escribe el importe sin decimales',
  'text-unreadable': 'Escribe un importe, por ejemplo {example}',
  'text-min': 'El importe mínimo es {min}',
  'text-max': 'El importe máximo es {max}',
}

const FRENCH = {
  label: 'Loyer mensuel',
  'text-required': 'Saisissez le montant',
  'text-negative': 'Le montant ne peut pas être négatif',
  'text-ambiguous': 'Saisissez le montant sans séparateurs de milliers',
  'text-decimals': 'Utilisez au maximum {decimals} décimales',
  'text-no-decimals': 'Saisissez le montant sans décimales',
  'text-unreadable': 'Saisissez un montant, par exemple {example}',
  'text-min': 'Le montant minimum est {min}',
  'text-max': 'Le montant maximum est {max}',
}

const ARABIC = {
  label: 'الإيجار الشهري',
  'text-required': 'أدخل المبلغ',
  'text-negative': 'لا يمكن أن يكون المبلغ سالبًا',
  'text-ambiguous': 'أدخل المبلغ دون فواصل الآلاف',
  'text-decimals': 'أقصى عدد للخانات العشرية هو {decimals}',
  'text-no-decimals': 'أدخل المبلغ دون كسور عشرية',
  'text-unreadable': 'أدخل مبلغًا، مثل {example}',
  'text-min': 'الحد الأدنى للمبلغ هو {min}',
  'text-max': 'الحد الأقصى للمبلغ هو {max}',
}

const LANGUAGES = [
  { lang: 'en', name: 'English', dir: 'ltr', texts: ENGLISH },
  { lang: 'es', name: 'Spanish', dir: 'ltr', texts: SPANISH },
  { lang: 'fr', name: 'French', dir: 'ltr', texts: FRENCH },
  { lang: 'ar', name: 'Arabic', dir: 'rtl', texts: ARABIC },
]

const CURRENCIES = ['EUR', 'USD', 'JPY', 'KWD']

const amount = useTemplateRef<TesAmountElement>('amount')
const selected = shallowRef(LANGUAGES[0])
const currency = ref('EUR')
const value = ref('')
const submitted = ref<Record<string, FormDataEntryValue> | null>(null)

function readValue(): void {
  value.value = amount.value?.value ?? ''
}

function updateLiveState(event: Event): void {
  if (event instanceof CustomEvent) value.value = event.detail.value
}

function showSubmittedData(event: SubmitEvent): void {
  submitted.value = Object.fromEntries(new FormData(event.target as HTMLFormElement))
}

function clearSubmittedData(): void {
  submitted.value = null
  setTimeout(readValue)
}

watch(currency, () => setTimeout(readValue))
</script>
