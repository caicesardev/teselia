<template>
  <div class="field" part="field">
    <label id="label" class="label" part="label" for="amount">{{ label }}</label>

    <div class="control" part="control" :class="{ invalid: visibleMessage, disabled: state.disabledByForm }">
      <span
        v-if="symbol"
        class="currency"
        part="currency"
        :class="symbol.position"
        aria-hidden="true"
        >{{ symbol.text }}</span
      >
      <span v-if="currencyName" id="currency-name" class="visually-hidden">{{ currencyName }}</span>
      <input
        id="amount"
        ref="input"
        part="input"
        type="text"
        inputmode="decimal"
        dir="ltr"
        :value="text"
        :autocomplete="autocomplete ?? 'off'"
        autocorrect="off"
        spellcheck="false"
        :disabled="state.disabledByForm"
        :readonly="readonly"
        :required="required"
        :aria-labelledby="currencyName ? 'label currency-name' : 'label'"
        :aria-describedby="describedBy"
        :aria-invalid="visibleMessage ? 'true' : undefined"
        @beforeinput="rememberSelection"
        @input.stop="updateFromUserInput"
        @change.stop
        @compositionend="finishComposition"
        @focus="rememberContent"
        @blur="leaveField"
        @keydown.enter="submitOnEnter"
      />
    </div>

    <p v-if="hint" id="hint" class="hint" part="hint">{{ hint }}</p>
    <p id="error" class="error" part="error" aria-live="polite">{{ visibleMessage }}</p>

    <div role="status" class="visually-hidden">{{ announcement }}</div>
  </div>
</template>

<script setup lang="ts">
import { useAnnouncer, useCustomStates, useImplicitSubmission, useLocale } from '@teselia/shared'
import { computed, useHost, useTemplateRef, watchEffect } from 'vue'
import { useAmountInput } from './composables/use-amount-input'
import { useCurrency } from './composables/use-currency'
import { usePublicEvents } from './composables/use-public-events'
import { useValidation } from './composables/use-validation'
import { serializeEntry } from './core/amount-entry'
import type { TesAmountElement } from './element'
import { TES_AMOUNT_DEFAULTS, type TesAmountProps } from './props'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TesAmountProps>(), TES_AMOUNT_DEFAULTS)

const host = useHost() as TesAmountElement
const { state, internals } = host
const input = useTemplateRef<HTMLInputElement>('input')

if (import.meta.env.DEV && !props.label) {
  console.warn('[tes-amount] The `label` attribute is required for an accessible name.')
}

const locale = useLocale(host)
const announcer = useAnnouncer()
const { announcement } = announcer

const { symbol, currencyName } = useCurrency(props, state, locale)
const { announceUserEdit, rememberContent, commitChange } = usePublicEvents(host)
const { text, rememberSelection, updateFromUserInput, finishComposition, settleText } = useAmountInput({
  props,
  state,
  announcer,
  announceUserEdit,
})
const { visibleMessage, revealErrorsIfEdited } = useValidation({ props, host, input })
const submitOwnerForm = useImplicitSubmission(internals)

const describedBy = computed(
  () => [props.hint && 'hint', visibleMessage.value && 'error'].filter(Boolean).join(' ') || undefined,
)

function leaveField(): void {
  revealErrorsIfEdited()
  commitChange()
  settleText()
}

function submitOnEnter(event: KeyboardEvent): void {
  if (event.isComposing) return
  commitChange()
  submitOwnerForm()
}

watchEffect(() => internals.setFormValue(host.value, serializeEntry(state.entry)), { flush: 'sync' })

useCustomStates(internals, () => ({
  invalid: visibleMessage.value !== '',
  empty: text.value === '',
}))
</script>

<style src="@teselia/shared/base.css"></style>
<style src="./tes-amount.css"></style>
