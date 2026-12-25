# Amount

Accessible input for an amount of money in one known currency, such as a rent, an invoice or a donation. People write the amount the way they are used to, and the form always submits the same plain value, such as `1234.50`.

::: warning In development
`@teselia/amount` is not published yet. Version `1.0.0` is planned for **February 10, 2027**, and the installation steps below will work from then on. The demo is the current build.
:::

Design decisions and the full accessibility specification are in the [design document](https://github.com/caicesardev/teselia/blob/main/design/amount.md).

## Demo

<AmountDemo />

Things to try:

- Type `1234567,5` and leave the field: it is written the way the language does. Now change the language.
- Type `12.50` in Spanish: it works, because the numeric keypad of a Spanish keyboard types a point.
- Type `1.234`: it is 1234 in Spanish, an error in English, and ambiguous in French.
- Go back to a long amount and delete from the end: the thousands separators go away, so they are never mistaken for decimals.
- Type `-50` or `12 dollars`: nothing is removed, and the error says what is wrong.
- Write `12.50` and change the currency to `JPY`: it is not rounded, it is an error.

## When to use it

Use `<tes-amount>` when people write an amount of money and the currency is already known.

For quantities, percentages or measurements, use a native text input with `inputmode="decimal"`: they have other rules, such as units and negative values.

## Installation

::: code-group

```bash [npm]
npm install @teselia/amount vue
```

```bash [pnpm]
pnpm add @teselia/amount vue
```

```html [CDN]
<script src="https://cdn.jsdelivr.net/npm/@teselia/amount@1"></script>
```

:::

The npm build keeps Vue as a peer dependency, so apps that already use Vue don't ship it twice. The CDN build bundles Vue and needs nothing else. There are no other dependencies: separators, symbols and names of currencies come from the browser.

| Build | Size (gzip) |
| --- | --- |
| npm, in an app that already uses Vue | 8.1 KB |
| CDN, including Vue | 32 KB |

Importing the package registers the `<tes-amount>` element. If `tes-amount` is already taken on your page, register it under another name:

```js
import { define } from '@teselia/amount'

define('my-amount')
```

## Usage

The element is a form control. Give it a `name`, and the form submits the amount with a point and the decimals of the currency, whatever the language of the page is.

### HTML

```html
<script src="https://cdn.jsdelivr.net/npm/@teselia/amount@1"></script>

<form action="/contracts" method="post">
  <tes-amount
    name="rent"
    label="Monthly rent"
    currency="EUR"
    min="1"
    required
  ></tes-amount>
  <button type="submit">Save</button>
</form>
```

The separators, and the place of the symbol, come from the closest `lang` attribute, so set it on your page: `<html lang="es">`. The error messages are in English until you [translate them](#text-and-translations).

### How an amount is read

The whole text is read when it changes. Points and commas are understood in the style of any country, as long as there is only one reasonable reading:

| Text | English page | Spanish page | French page |
| --- | --- | --- | --- |
| `12.50` or `12,50` | 12.50 | 12.50 | 12.50 |
| `1.234,50` or `1,234.50` | 1234.50 | 1234.50 | 1234.50 |
| `1 234,50 €` | 1234.50 | 1234.50 | 1234.50 |
| `1,234` | 1234 | Error | Error |
| `1.234` | Error | 1234 | Error |
| `12.345,678` | Error | Error | Error |

- One point or comma followed by three digits is read as thousands only if the page's language writes thousands that way.
- Amounts are never rounded. Too many decimals are an error.
- The symbol or the code of the field's own currency can be part of the text. Another currency is an error.
- Nothing typed is blocked or removed: without its sign, `-50` would be another valid amount.

### Cents, for payment services

Many payment services want whole cents. The value always has all the decimals of the currency, so removing the point is enough, and exact:

```js
const cents = Number(amount.value.replace('.', ''))
```

This also works for currencies without decimals, or with three. Check that your service counts the decimals of the currency like ISO 4217 does: a few services treat some currencies differently.

### Letting people choose the currency

Change `currency` from your own `<select>`. The amount is kept, and written again for the new currency:

```html
<label for="currency">Currency</label>
<select id="currency" name="currency">
  <option>EUR</option>
  <option>USD</option>
  <option>JPY</option>
</select>

<tes-amount name="price" label="Price" currency="EUR"></tes-amount>

<script>
  const amount = document.querySelector('tes-amount')
  document.querySelector('#currency').addEventListener('change', (event) => {
    amount.currency = event.target.value
  })
</script>
```

### Vue

Tell the Vue compiler that `tes-` tags are custom elements:

```js
// vite.config.js
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: { isCustomElement: (tag) => tag.startsWith('tes-') },
      },
    }),
  ],
})
```

`v-model.lazy` holds the amount as a string, and updates it when the person leaves the field:

```vue
<template>
  <tes-amount v-model.lazy="rent" name="rent" label="Monthly rent" currency="EUR" />
</template>

<script setup>
import '@teselia/amount'
import { ref } from 'vue'

const rent = ref('')
</script>
```

### React

React 19 supports custom elements. Read the value from the form on submit, and use a ref for the element's own events:

```jsx
import '@teselia/amount'
import { useEffect, useRef } from 'react'

export function ContractForm() {
  const amountRef = useRef(null)

  useEffect(() => {
    const amount = amountRef.current
    const logAmount = (event) => console.log(event.detail.value)
    amount.addEventListener('change', logAmount)
    return () => amount.removeEventListener('change', logAmount)
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    console.log(data.get('rent'))
  }

  return (
    <form onSubmit={handleSubmit}>
      <tes-amount ref={amountRef} name="rent" label="Monthly rent" currency="EUR" required />
      <button type="submit">Save</button>
    </form>
  )
}
```

In TypeScript, declare `tes-amount` in `JSX.IntrinsicElements` so the tag type-checks.

## API reference

### Attributes and properties

Attributes use kebab-case and map to camelCase properties.

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label. **Required.** |
| `currency` | `currency` | `string` | — | ISO 4217 code, such as `EUR`. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| `value` | `defaultValue` | `string` | `''` | Initial amount, such as `1234.50`. `form.reset()` restores it. |
| — | `value` | `string` | `''` | Current amount, or empty while the text cannot be read. |
| `hint` | `hint` | `string` | — | Help text below the field. |
| `min`, `max` | `min`, `max` | `string` | — | Smallest and largest accepted amount, both included. |
| `decimals` | `decimals` | `number` | from the currency | Number of decimals, from 0 to 4. For example `0` when you only want whole euros. |
| `autocomplete` | `autocomplete` | `'transaction-amount' \| 'off'` | `'off'` | Use `transaction-amount` when the person decides how much to pay, as in a donation or a bid. |
| `required` | `required` | `boolean` | `false` | The amount must not be empty. |
| `disabled` | `disabled` | `boolean` | `false` | Also applies inside a disabled `<fieldset>`. The amount is not submitted. |
| `readonly` | `readOnly` | `boolean` | `false` | The amount cannot be edited but is still submitted. |

**Value.** A string with a point and always the decimals of the currency: `1234.50` in euros, `1234` in yen, `1234.500` in Kuwaiti dinars. It has up to 15 digits, so `Number(amount.value)` is exact. When you set it, fewer decimals or a number are fine too. More decimals than the currency has stay visible, with an error. Anything else empties the field and logs a warning in development.

**Zero is a valid amount.** Use `min="0.01"` if you need something more. Negative amounts are always an error.

**Read-only properties**

| Property | Type | Description |
| --- | --- | --- |
| `form` | `HTMLFormElement \| null` | The form the element belongs to. |
| `validity`, `validationMessage`, `willValidate` | | Same as on native inputs. |

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)` and `focus()`.

### Text and translations

The amounts inside the messages, and the name of the currency, are already in the language of the page. The messages are in English, so translate them for pages in other languages.

| Attribute | Default | Shown when |
| --- | --- | --- |
| `text-currency` | from the language | Never shown: screen readers read it after the label. |
| `text-required` | `Enter the amount` | The amount is required and empty. |
| `text-negative` | `The amount cannot be negative` | There is a minus sign before the amount. |
| `text-ambiguous` | `Enter the amount without thousands separators` | The text has two reasonable readings. |
| `text-decimals` | `Use up to {decimals} decimals` | There are more decimals than the currency has. |
| `text-no-decimals` | `Enter the amount without decimals` | The same, when no decimals are accepted. |
| `text-unreadable` | `Enter an amount, such as {example}` | The text is not an amount. |
| `text-min` | `The amount must be {min} or more` | The amount is below `min`. |
| `text-max` | `The amount must be {max} or less` | The amount is above `max`, or has more than 15 digits. |

```html
<tes-amount
  lang="es"
  label="Alquiler mensual"
  currency="EUR"
  text-required="Escribe el importe"
  text-negative="El importe no puede ser negativo"
  text-ambiguous="Escribe el importe sin separadores de miles"
  text-decimals="Usa como máximo {decimals} decimales"
  text-no-decimals="Escribe el importe sin decimales"
  text-unreadable="Escribe un importe, por ejemplo {example}"
  text-min="El importe mínimo es {min}"
  text-max="El importe máximo es {max}"
></tes-amount>
```

### Events

Both events bubble and cross the shadow root.

| Event | `detail` | Fires when |
| --- | --- | --- |
| `input` | `{ value }` | The user changes the text. `value` is empty while it cannot be read. |
| `change` | `{ value }` | Focus leaves the field with a different amount or text, or right before the form is submitted with `Enter`. Formatting the amount fires nothing. |

Prefer `change` for totals. While someone types `1.234` in Spanish, `input` goes through 1.20 and 1.23 before reaching 1234.

Like on native inputs, setting `value` from code or resetting the form fires none of them. Inside the listeners, the form data and validity already include the new amount.

### Form integration

`<tes-amount>` is a form-associated custom element, so it behaves like a native input:

- The form submits the amount under `name`, or an empty string when there is none.
- A text that cannot be read blocks submission also when the element is not `required`, so nobody loses an amount without noticing.
- `setCustomValidity(message)` marks the amount invalid with your message, for example after the server rejects it. The next edit, `setCustomValidity('')` or `form.reset()` clears it.
- `form.reset()` restores the `value` attribute.
- A disabled `<fieldset>` disables the element.
- `Enter` submits the form through its first submit button, as native inputs do.
- The browser restores the field when the user navigates back to the page, also when the text could not be read.

Errors appear when the user leaves the field after typing, or on submit. They update as the user fixes the amount.

### CSS custom properties

Set them on the element or on any ancestor. They are the same variables as [Phone](./phone#css-custom-properties), so one theme covers every Teselia component.

| Property | Purpose | Light | Dark |
| --- | --- | --- | --- |
| `--tes-font-family` | Font family | inherited | inherited |
| `--tes-font-size` | Font size | inherited | inherited |
| `--tes-color-text` | Label and amount | `#1f2328` | `#e8eaee` |
| `--tes-color-muted` | Symbol and hint | `#59636e` | `#a3adba` |
| `--tes-color-bg` | Field background | `#ffffff` | `#16181d` |
| `--tes-color-border` | Field border | `#7d8590` | `#7f8a99` |
| `--tes-color-focus` | Focus ring | `#0b5fcc` | `#7aa7ff` |
| `--tes-color-error` | Error border and message | `#c4232b` | `#ff8a80` |
| `--tes-radius` | Field corner radius | `0.375rem` | `0.375rem` |
| `--tes-space` | Base spacing | `0.5rem` | `0.5rem` |

The dark defaults apply when the page uses a dark `color-scheme`. Every default pair meets WCAG 2.2 AA contrast; if you change the colors, keep text at 4.5:1 and borders and the focus ring at 3:1.

The element is `14rem` wide. Change it with `inline-size`, for example `tes-amount { inline-size: 100%; }`.

### Parts

Style inner elements with `::part()`.

| Part | Element |
| --- | --- |
| `field` | The whole component. |
| `label` | The visible label. |
| `control` | The box with the symbol and the amount. |
| `currency` | The symbol. |
| `input` | The text field, without a border of its own. |
| `hint` | The help text. |
| `error` | The error message. |

### Custom states

Combine them with `:state()` and `::part()`.

| State | Set while |
| --- | --- |
| `:state(invalid)` | An error message is shown. Like `:user-invalid`, not on page load. |
| `:state(empty)` | The field is empty. |

```css
tes-amount::part(input) {
  text-align: end;
}

tes-amount:state(invalid)::part(label) {
  color: #c4232b;
}
```

### Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## Accessibility

`<tes-amount>` is built to meet [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA out of the box, and it is tested with the keyboard first. You only need to give it a `label` and a `currency`.

It is a native text field, not `<input type="number">`. In an English browser, typing `12,50` in a native number field gives 1250 in Chromium, with no warning.

### Keyboard

| Key | Action |
| --- | --- |
| `Tab` / `Shift` + `Tab` | Enters or leaves the field. The amount is formatted on leaving. |
| `Enter` | Submits the form. |

Everything else is the keyboard of any text field. `↑`, `↓` and the mouse wheel do not change the amount.

### Screen readers

- The name of the currency is part of the name of the field: "Monthly rent Euro, edit". The symbol is hidden from them, because many read it wrong or skip it.
- Typing announces nothing extra, and the text never changes while typing.
- When points, commas or spaces had to be interpreted, the amount is announced once as it was understood, for example "1,234.50 euros". Pasted amounts are announced right away, and typed ones on leaving the field.
- Errors are read when they appear.

### WCAG 2.2 criteria

What each criterion means for the people using the field:

| Criterion | In practice |
| --- | --- |
| 1.3.1 Info and Relationships | The label, the currency, the hint and the errors are tied to the field. |
| 1.3.5 Identify Input Purpose | `autocomplete="transaction-amount"` tells browsers and assistive technology that the person decides how much to pay. |
| 1.4.1 Use of Color | An error has a message and a thicker border. |
| 1.4.3 / 1.4.11 Contrast | Text has at least 4.5:1 contrast, and borders and the focus ring at least 3:1, in light and dark themes. |
| 1.4.10 Reflow | The field fits a 320px wide page, also with large text. |
| 1.4.12 Text Spacing | Nothing is clipped with increased line, letter and word spacing. |
| 2.1.1 / 2.1.2 Keyboard, No Keyboard Trap | Everything works with the keyboard, and `Tab` always leaves the field. |
| 2.4.7 Focus Visible | The box shows a ring while the field has focus, also in Windows high contrast mode. |
| 2.5.3 Label in Name | The accessible name starts with the visible label. |
| 2.5.8 Target Size | The box is 44px tall, and clicking the symbol focuses the field. |
| 3.2.2 On Input | Typing never moves focus or submits anything. |
| 3.3.1 / 3.3.3 Error Identification and Suggestion | Errors say what is wrong, with an example or the limit. |
| 3.3.2 Labels or Instructions | A visible label and currency, and an optional hint. |
| 3.3.4 Error Prevention | The amount is written as it was understood, so it can be checked before sending. For payments, let people review the whole operation too. |
| 4.1.2 Name, Role, Value | A native text input. |
| 4.1.3 Status Messages | Interpreted amounts are announced without moving focus. |

It also adapts to Windows high contrast mode (`forced-colors`), has no animations, and follows the direction of right-to-left pages.

### Known limitations

- **External labels do not reach the inner field.** A `<label for>` or `aria-labelledby` outside the component names the element but not the field inside its shadow root. Use the `label` attribute, and `hint` instead of `aria-describedby`.
- **Undo after formatting.** The amount is rewritten on leaving the field, and browsers may forget the earlier steps of `Ctrl` + `Z`.
- **No negative amounts**, and no currencies outside ISO 4217 with more than four decimals, such as cryptocurrencies.

### Testing

Every change runs the automated suite in Chromium, Firefox and WebKit: typing, pasting, editing a formatted amount, input methods, focus, screen reader attributes and announcements, every error message, form submission and reset, contrast of the default colors in both themes, high contrast, right-to-left pages, narrow containers, text spacing, and an [axe-core](https://github.com/dequelabs/axe-core) scan.

Manual testing:

| What | Browser | Result |
| --- | --- | --- |
| High contrast mode | Edge (Windows) | In progress. Passed in Chromium with emulated `forced-colors`. |
| NVDA | Firefox, Brave (Windows) | In progress |
| Decimal keypad | Safari (iOS) | In progress |
| VoiceOver | Safari (iOS) | Not tested yet |

The full specification is in the [design document](https://github.com/caicesardev/teselia/blob/main/design/amount.md#5-accessibility-specification).
