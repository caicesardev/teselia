# Date

Accessible input for a date people already know or can read from a document, such as a date of birth or the expiry date of an ID card. It is three short text fields, with no calendar.

Design decisions and the full accessibility specification are in the [design document](https://github.com/caicesardev/teselia/blob/main/design/date.md).

## Demo

<DateDemo />

Things to try:

- Change the language: the order and the names of the fields follow it, and what you typed stays.
- Paste `1990-12-25` in any field: the three fields fill, and screen readers hear the date.
- Type `31`, `2` and `2026`, then leave the date: only the day is marked, with "The day must be between 1 and 28".
- Type a two-digit year: it is an error, not a guess between 1926 and 2026.
- Leave a field empty and submit: focus goes to that field.

## When to use it

Use `<tes-date>` for a date people know by heart or copy from a document: a date of birth, the issue or expiry date of a passport, the date of an invoice.

Use a calendar when people have to choose a date and the day of the week or the days around it matter: booking a flight, an appointment or a hotel. `<input type="date">` is a good start for that.

## Installation

::: code-group

```bash [npm]
npm install @teselia/date vue
```

```bash [pnpm]
pnpm add @teselia/date vue
```

```html [CDN]
<script src="https://cdn.jsdelivr.net/npm/@teselia/date@1"></script>
```

:::

The npm build keeps Vue as a peer dependency, so apps that already use Vue don't ship it twice. The CDN build bundles Vue and needs nothing else. There are no other dependencies: names, orders and dates in each language come from the browser.

| Build | Size (gzip) |
| --- | --- |
| npm, in an app that already uses Vue | 7.3 KB |
| CDN, including Vue | 31 KB |

Importing the package registers the `<tes-date>` element. If `tes-date` is already taken on your page, register it under another name:

```js
import { define } from '@teselia/date'

define('my-date')
```

## Usage

The element is a form control. Give it a `name`, and the form submits the date as `YYYY-MM-DD`, the format of `<input type="date">`, whatever the order of the fields.

### HTML

```html
<script src="https://cdn.jsdelivr.net/npm/@teselia/date@1"></script>

<form action="/profile" method="post">
  <tes-date
    name="birth"
    label="Date of birth"
    autocomplete="bday"
    min="1900-01-01"
    required
  ></tes-date>
  <button type="submit">Save</button>
</form>
```

Add `autocomplete="bday"` only when you ask for the birthday of the person filling in the form. Leave it out for any other date.

### Language and order

The order and the names of the fields come from the closest `lang` attribute. Set it on your page, with the region if it matters: `lang="en"` alone means American English, so the month goes first.

```html
<html lang="en-GB">
```

If you cannot change the `lang` of the page, set the order yourself:

```html
<tes-date name="birth" label="Date of birth" order="dmy"></tes-date>
```

The error messages are in English until you [translate them](#text-and-translations).

### Limits that depend on today

`min` and `max` are fixed dates. To accept only past dates, set `max` from your code, with the date of the person and not the one in UTC:

```js
function localIsoDate(date) {
  const twoDigits = (part) => String(part).padStart(2, '0')
  return [date.getFullYear(), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join('-')
}

document.querySelector('tes-date').max = localIsoDate(new Date())
```

Check the limits on your server too.

### Reading the value

Keep the value as text for as long as you can. `new Date('1990-12-25')` is midnight in UTC, so in the Americas it shows December 24. When you need a `Date`, build it from the parts:

```js
const [year, month, day] = date.value.split('-').map(Number)
const birth = new Date(year, month - 1, day)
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

`v-model` works like on a native input. It holds the ISO date, or an empty string while the date is not complete:

```vue
<template>
  <tes-date v-model="birth" name="birth" label="Date of birth" autocomplete="bday" />
</template>

<script setup>
import '@teselia/date'
import { ref } from 'vue'

const birth = ref('')
</script>
```

### React

React 19 supports custom elements. Read the value from the form on submit, and use a ref for the element's own events:

```jsx
import '@teselia/date'
import { useEffect, useRef } from 'react'

export function ProfileForm() {
  const dateRef = useRef(null)

  useEffect(() => {
    const date = dateRef.current
    const logDate = (event) => console.log(event.detail.value)
    date.addEventListener('change', logDate)
    return () => date.removeEventListener('change', logDate)
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    console.log(data.get('birth'))
  }

  return (
    <form onSubmit={handleSubmit}>
      <tes-date ref={dateRef} name="birth" label="Date of birth" autocomplete="bday" required />
      <button type="submit">Save</button>
    </form>
  )
}
```

In TypeScript, declare `tes-date` in `JSX.IntrinsicElements` so the tag type-checks.

## API reference

### Attributes and properties

Attributes use kebab-case and map to camelCase properties.

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label and accessible name of the group. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| `value` | `defaultValue` | `string` | `''` | Initial date, as `YYYY-MM-DD`. `form.reset()` restores it. |
| — | `value` | `string` | `''` | Current date, as `YYYY-MM-DD`, or empty while it is not a real date. |
| `hint` | `hint` | `string` | — | Help text below the fields, for example where to find the date. |
| `min`, `max` | `min`, `max` | `string` | — | First and last accepted date, as `YYYY-MM-DD`, both included. |
| `order` | `order` | `'dmy' \| 'mdy' \| 'ymd'` | from the language | Order of the fields. |
| `autocomplete` | `autocomplete` | `'bday' \| 'off'` | `'off'` | `bday` lets browsers fill the person's own birthday. |
| `required` | `required` | `boolean` | `false` | The date must not be empty. |
| `disabled` | `disabled` | `boolean` | `false` | Also applies inside a disabled `<fieldset>`. The date is not submitted. |
| `readonly` | `readOnly` | `boolean` | `false` | The date cannot be edited but is still submitted. |

**What people can type.** Only digits: two for the day and the month, and four for the year. `7` and `07` are both fine, and the fields never rewrite them. Full-width and Arabic-Indic digits become `0`–`9`. Years go from 1000 to 9999, always in the Gregorian calendar.

**What people can paste.** A whole date fills the three fields, from any of them. `1990-12-25` always reads as year, month, day. `05/03/1990` follows the order of the fields, unless only one reading is a real date, as in `25/12/1990`. Anything else is pasted into the current field, as in any text field.

Setting `value` to something that is not a real date in that format, such as `2026-02-31`, empties the fields and logs a warning in development.

**Read-only properties**

| Property | Type | Description |
| --- | --- | --- |
| `complete` | `boolean` | Whether the fields make a real date. |
| `form` | `HTMLFormElement \| null` | The form the element belongs to. |
| `validity`, `validationMessage`, `willValidate` | | Same as on native inputs. |

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)` and `focus()`, which focuses the first field, or the first one with an error.

### Text and translations

The names of the fields, and the dates inside the messages, are already in the language of the page. The messages are in English, so translate them for pages in other languages.

| Attribute | Default | Shown when |
| --- | --- | --- |
| `text-day`, `text-month`, `text-year` | from the language | Always: they are the names of the fields. |
| `text-required` | `Enter the date` | The date is required and empty. |
| `text-missing` | `Enter the {fields}` | Some fields are empty. `{fields}` lists them, for example "month and year". |
| `text-month-range` | `The month must be between 1 and 12` | The month does not exist. |
| `text-year-digits` | `The year must have 4 digits` | The year has fewer digits, or starts with zero. |
| `text-day-range` | `The day must be between 1 and {max}` | The day does not exist. `{max}` is the last day of that month. |
| `text-min` | `The date must be {min} or later` | The date is before `min`. |
| `text-max` | `The date must be {max} or earlier` | The date is after `max`. |
| `text-invalid-character` | `Only digits are allowed` | A letter was typed. Only read by screen readers, never shown. |

```html
<tes-date
  lang="es"
  label="Fecha de nacimiento"
  text-required="Escribe la fecha"
  text-missing="Falta: {fields}"
  text-month-range="El mes debe estar entre 1 y 12"
  text-year-digits="El año debe tener 4 cifras"
  text-day-range="El día debe estar entre 1 y {max}"
  text-min="La fecha debe ser igual o posterior al {min}"
  text-max="La fecha debe ser igual o anterior al {max}"
  text-invalid-character="Solo se admiten números"
></tes-date>
```

### Events

Both events bubble and cross the shadow root.

| Event | `detail` | Fires when |
| --- | --- | --- |
| `input` | `{ value, complete }` | The user changes any field, also while the date is not complete and `value` is empty. A rejected key fires nothing. |
| `change` | `{ value, complete }` | Focus leaves the three fields with a different date, or right before the form is submitted with `Enter`. Moving between the fields fires nothing. |

Like on native inputs, setting `value` from code or resetting the form fires none of them. Inside the listeners, the form data and validity already include the new date.

### Form integration

`<tes-date>` is a form-associated custom element, so it behaves like a native input:

- The form submits the date under `name`, or an empty string when there is no real date.
- A partial or impossible date blocks submission also when the element is not `required`, so nobody loses a date without noticing.
- `setCustomValidity(message)` marks the date invalid with your message, for example after the server rejects it. The next edit, `setCustomValidity('')` or `form.reset()` clears it.
- `form.reset()` restores the `value` attribute.
- A disabled `<fieldset>` disables the element.
- `Enter` submits the form through its first submit button, as native inputs do.
- The browser restores the fields when the user navigates back to the page, also when the date was not complete.

Errors appear when the user leaves the three fields after typing, or on submit. They update as the user fixes the date.

### CSS custom properties

Set them on the element or on any ancestor. They are the same variables as [Phone](./phone#css-custom-properties), so one theme covers every Teselia component.

| Property | Purpose | Light | Dark |
| --- | --- | --- | --- |
| `--tes-font-family` | Font family | inherited | inherited |
| `--tes-font-size` | Font size | inherited | inherited |
| `--tes-color-text` | Label and digits | `#1f2328` | `#e8eaee` |
| `--tes-color-muted` | Names of the fields and hint | `#59636e` | `#a3adba` |
| `--tes-color-bg` | Field background | `#ffffff` | `#16181d` |
| `--tes-color-border` | Field border | `#7d8590` | `#7f8a99` |
| `--tes-color-focus` | Focus ring | `#0b5fcc` | `#7aa7ff` |
| `--tes-color-error` | Error border and message | `#c4232b` | `#ff8a80` |
| `--tes-radius` | Field corner radius | `0.375rem` | `0.375rem` |
| `--tes-space` | Base spacing | `0.5rem` | `0.5rem` |

The dark defaults apply when the page uses a dark `color-scheme`. Every default pair meets WCAG 2.2 AA contrast; if you change the colors, keep text at 4.5:1 and borders and the focus ring at 3:1.

### Parts

Style inner elements with `::part()`.

| Part | Element |
| --- | --- |
| `field` | The whole component. |
| `label` | The visible label of the group. |
| `group` | The three fields. |
| `segment` | One field with its name. |
| `segment-label` | The name of a field. |
| `input` | Each text field. |
| `day`, `month`, `year` | One of the three, together with `segment` or `input`. |
| `hint` | The help text. |
| `error` | The error message. |

### Custom states

Combine them with `:state()` and `::part()`.

| State | Set while |
| --- | --- |
| `:state(invalid)` | An error message is shown. Like `:user-invalid`, not on page load. |
| `:state(complete)` | The fields make a real date. |
| `:state(empty)` | The three fields are empty. |

```css
tes-date::part(input year) {
  font-weight: 600;
}

tes-date:state(complete)::part(input) {
  border-color: #1a7f37;
}

tes-date:state(invalid)::part(label) {
  color: #c4232b;
}
```

### Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## Accessibility

`<tes-date>` is built to meet [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA out of the box, and it is tested with the keyboard first. You only need to give it a `label`.

It is a named group with three native text fields. There is no grid to learn, and nothing changes the numbers by accident.

### Keyboard

| Key | Action |
| --- | --- |
| `Tab` / `Shift` + `Tab` | Moves to the next or previous field, or leaves the date. |
| `Ctrl` / `⌘` + `V` | Pastes. A whole date fills the three fields. |
| `Enter` | Submits the form. |

Everything else is the keyboard of any text field. Focus never jumps to the next field by itself: jumping surprises people who look at the keyboard, and makes it hard to fix a typo. `↑` and `↓` do not change the numbers.

### Screen readers

- Entering the group reads its label and then the field: "Date of birth, group, Day, edit".
- The hint and the error describe the group, so they are not repeated on every field.
- A rejected character is announced once typing pauses: "Only digits are allowed". Date separators such as `/` are ignored in silence.
- A pasted date is announced in full, for example "December 25, 1990", so people can check that the day and the month are right.
- Errors are read when they appear, and only the fields that fail are marked as invalid.

### WCAG 2.2 criteria

What each criterion means for the people using the field:

| Criterion | In practice |
| --- | --- |
| 1.3.1 Info and Relationships | The label names the group, each field has a visible name, and the hint and errors are tied to the group. |
| 1.3.2 / 2.4.3 Meaningful Sequence, Focus Order | `Tab` follows the order on screen in every language. |
| 1.3.5 Identify Input Purpose | `autocomplete="bday"` tells browsers and assistive technology that it is the person's birthday. |
| 1.4.1 Use of Color | Wrong fields have a thicker border, and the message names them. |
| 1.4.3 / 1.4.11 Contrast | Text has at least 4.5:1 contrast, and borders and the focus ring at least 3:1, in light and dark themes. |
| 1.4.10 Reflow | The three fields fit a 320px wide page, and wrap with large text. |
| 1.4.12 Text Spacing | Nothing is clipped with increased line, letter and word spacing. |
| 2.1.1 / 2.1.2 Keyboard, No Keyboard Trap | Everything works with the keyboard, and `Tab` always leaves the date. |
| 2.4.7 Focus Visible | The focused field shows a ring, also in Windows high contrast mode. |
| 2.5.8 Target Size | Each field is at least 44 × 44px. |
| 3.2.2 On Input | Focus never moves by itself, and nothing is submitted on input. |
| 3.3.1 / 3.3.3 Error Identification and Suggestion | Errors say what is wrong and the valid range, for example "The day must be between 1 and 28". |
| 3.3.2 Labels or Instructions | A visible label for the date and for each field, and an optional hint. |
| 4.1.2 Name, Role, Value | Native text inputs in a `role="group"`. |
| 4.1.3 Status Messages | Rejected characters and pasted dates are announced without moving focus. |

It also adapts to Windows high contrast mode (`forced-colors`), has no animations, and follows the direction of right-to-left pages.

### Known limitations

- **External labels do not reach the inner fields.** A `<label for>` or `aria-labelledby` outside the component names the element but not the group inside its shadow root. Use the `label` attribute, and `hint` instead of `aria-describedby`.
- **Desktop browsers do not store a birthday.** In our tests, neither Chromium nor Firefox had one to offer, in any form. With `autocomplete="bday"`, Firefox suggests what the person typed in other birthday fields, but it does not remember what is typed in this one.
- **Gregorian calendar only.** Languages that use another calendar, such as Thai, also get Gregorian years.
- **Only whole dates.** A partial date, such as the month and year of a payment card, is an error.

### Testing

Every change runs the automated suite in Chromium, Firefox and WebKit: typing, pasting through the real clipboard, input methods, focus, screen reader attributes and announcements, every error message, form submission and reset, contrast of the default colors in both themes, high contrast, right-to-left pages, narrow containers, text spacing, and an [axe-core](https://github.com/dequelabs/axe-core) scan.

Manual testing:

| What | Browser | Result |
| --- | --- | --- |
| Keyboard only | Chromium, Firefox (Windows) | Passed, with real key presses sent by a script. |
| 200% and 400% zoom, 320px width, text spacing | Chromium | Passed. Checked at 640px and 320px wide (the width 200% and 400% zoom leave on a 1280px screen) and with the WCAG 1.4.12 text spacing override: nothing clipped and no horizontal scroll. |
| High contrast mode | Edge (Windows) | Not tested yet. Passed in Chromium with emulated `forced-colors`. |
| NVDA | Firefox, Brave (Windows) | Not tested yet |
| Numeric keypad and birthday autofill | Safari (iOS) | Not tested yet |
| VoiceOver | Safari (iOS) | Not tested yet |

The full specification is in the [design document](https://github.com/caicesardev/teselia/blob/main/design/date.md#5-accessibility-specification).
