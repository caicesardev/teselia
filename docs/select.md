# Select

Accessible select with search, for lists that are too long to scroll: countries, provinces, universities or clients. People find an option by typing any part of its name, and the form submits its value, like a native `<select>`.

::: warning In development
`@teselia/select` is not published yet. Version `1.0.0` is planned for **March 3, 2027**, and the installation steps below will work from then on. The demo is the current build.
:::

Design decisions and the full accessibility specification are in the [design document](https://github.com/caicesardev/teselia/blob/main/design/select.md).

## Demo

<SelectDemo />

Things to try:

- Type `korea`, `cote` or `aland`: accents do not matter, nor the place of the word. In a native select, typing `korea` finds nothing.
- Type `south ko` and press `Enter`: the only result is chosen.
- Type `holland`: other names can find an option too.
- Choose a province, type `barc` over it and press `Tab`: the text stays with an error, instead of submitting the province you had before.
- Delete the province and leave the field: that is how a choice is removed.

## When to use it

Use `<tes-select>` when there are more than about 15 options, or when people know the name of what they want.

With fewer options, use a native `<select>` or radio buttons: everybody knows them, and phones show their own picker. To choose several options, use checkboxes.

## Installation

::: code-group

```bash [npm]
npm install @teselia/select vue
```

```bash [pnpm]
pnpm add @teselia/select vue
```

```html [CDN]
<script src="https://cdn.jsdelivr.net/npm/@teselia/select@1"></script>
```

:::

The npm build keeps Vue as a peer dependency, so apps that already use Vue don't ship it twice. The CDN build bundles Vue and needs nothing else. There are no other dependencies.

| Build | Size (gzip) |
| --- | --- |
| npm, in an app that already uses Vue | 8.8 KB |
| CDN, including Vue | 32 KB |

Importing the package registers the `<tes-select>` element. If `tes-select` is already taken on your page, register it under another name:

```js
import { define } from '@teselia/select'

define('my-select')
```

## Usage

The options are the same `<option>` and `<optgroup>` elements of a native select, so your server or framework already knows how to write them.

### HTML

```html
<style>
  tes-select:not(:defined) > * {
    display: none;
  }
</style>

<script src="https://cdn.jsdelivr.net/npm/@teselia/select@1"></script>

<form action="/orders" method="post">
  <tes-select name="country" label="Country" required>
    <option value="ES">Spain</option>
    <option value="KR">South Korea</option>
    <option value="NL" data-keywords="Holland">Netherlands</option>
  </tes-select>
  <button type="submit">Save</button>
</form>
```

The style hides the options as plain text until the script runs.

**Nothing is chosen at first**, not even the first option, so nobody submits by accident something they did not choose. Use `value="ES"` or `<option selected>` to start with one.

### Groups and other names

```html
<tes-select name="province" label="Province">
  <optgroup label="Andalusia">
    <option value="CO">Córdoba</option>
    <option value="SE">Sevilla</option>
  </optgroup>
  <optgroup label="Castile and León">
    <option value="SO">Soria</option>
    <option value="VA" data-keywords="Pucela">Valladolid</option>
  </optgroup>
</tes-select>
```

- The search looks at the name of each option and at its `data-keywords`. It does not look at the values or at the titles of the groups.
- If two options have the same name in different groups, make them different: "Córdoba (Argentina)". Screen readers and the closed field only have the name.
- A disabled option is shown, but cannot be chosen.

### Options from a server

Add the options when they arrive. A `value` that was set before waits for its option:

```html
<tes-select name="city" label="City" value="41091"></tes-select>

<script type="module">
  const select = document.querySelector('tes-select')
  const cities = await fetch('/api/cities').then((response) => response.json())
  select.replaceChildren(...cities.map((city) => new Option(city.name, city.id)))
</script>
```

All the options have to be in the page: it does not ask a server while people type. It works well with up to about 3,000.

### A list that depends on another

```html
<tes-select id="country" name="country" label="Country">
  <option value="ES">Spain</option>
  <option value="PT">Portugal</option>
</tes-select>

<tes-select id="region" name="region" label="Region" disabled></tes-select>

<script type="module">
  const country = document.querySelector('#country')
  const region = document.querySelector('#region')

  country.addEventListener('change', async () => {
    region.value = ''
    region.disabled = true
    region.replaceChildren()
    if (!country.value) return

    const regions = await fetch(`/api/regions/${country.value}`).then((response) => response.json())
    region.replaceChildren(...regions.map(({ id, name }) => new Option(name, id)))
    region.disabled = false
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

`v-model` holds the value of the chosen option:

```vue
<template>
  <tes-select v-model="country" name="country" label="Country">
    <option v-for="{ code, name } in countries" :key="code" :value="code">{{ name }}</option>
  </tes-select>
</template>

<script setup>
import '@teselia/select'
import { ref } from 'vue'

defineProps({ countries: { type: Array, required: true } })

const country = ref('')
</script>
```

### React

React 19 supports custom elements. Read the value from the form on submit, and use a ref for the element's own events:

```jsx
import '@teselia/select'
import { useEffect, useRef } from 'react'

export function CountryForm({ countries }) {
  const selectRef = useRef(null)

  useEffect(() => {
    const select = selectRef.current
    const logCountry = (event) => console.log(event.detail.value)
    select.addEventListener('change', logCountry)
    return () => select.removeEventListener('change', logCountry)
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    console.log(data.get('country'))
  }

  return (
    <form onSubmit={handleSubmit}>
      <tes-select ref={selectRef} name="country" label="Country" required>
        {countries.map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </tes-select>
      <button type="submit">Save</button>
    </form>
  )
}
```

In TypeScript, declare `tes-select` in `JSX.IntrinsicElements` so the tag type-checks.

## API reference

### Attributes and properties

Attributes use kebab-case and map to camelCase properties.

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| `value` | `defaultValue` | `string` | `''` | Value of the initial option. It wins over `<option selected>`, and `form.reset()` restores it. |
| — | `value` | `string` | `''` | Value of the chosen option, or empty. |
| — | `selectedOption` | `HTMLOptionElement \| null` | `null` | The chosen `<option>`, to read its text or its `data-*` attributes. Read-only. |
| `hint` | `hint` | `string` | — | Help text below the field. |
| `autocomplete` | `autocomplete` | `string` | `'off'` | Set it when you ask for the person's own data: `country-name`, `address-level1` or `language`. |
| `required` | `required` | `boolean` | `false` | An option must be chosen. |
| `disabled` | `disabled` | `boolean` | `false` | Also applies inside a disabled `<fieldset>`. The value is not submitted. |
| `readonly` | `readOnly` | `boolean` | `false` | The choice cannot be changed but is still submitted. |

**Read-only properties**

| Property | Type | Description |
| --- | --- | --- |
| `form` | `HTMLFormElement \| null` | The form the element belongs to. |
| `validity`, `validationMessage`, `willValidate` | | Same as on native inputs. |

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)` and `focus()`.

### Options

| Element | Attribute | Description |
| --- | --- | --- |
| `<option>` | `value` | What the form submits. Without it, the text of the option. |
| | `label` | The name to show, instead of the text of the option. |
| | `selected` | Chosen at first. |
| | `disabled` | Shown, but cannot be chosen. |
| | `data-keywords` | Other names that find it, separated by spaces. |
| `<optgroup>` | `label` | Title of the group. |
| | `disabled` | Disables all its options. |

- They can be added, changed or removed at any moment.
- An option with an empty value, such as `<option value="">Choose…</option>`, is not listed: the field is simply empty until something is chosen.
- If the chosen option is removed, the value is empty. If the option comes back, so does the value.

### Text and translations

The texts are in English, so translate them for pages in other languages.

| Attribute | Default | Shown when |
| --- | --- | --- |
| `text-required` | `Choose an option` | The field is required and empty. |
| `text-unknown` | `Choose an option from the list` | The text is not one of the options. |
| `text-no-results` | `No options found` | Nothing matches the search. Also announced. |
| `text-results` | `Options available: {count}` | Never shown: announced when typing pauses. |
| `text-result` | `Option available: {option}` | Never shown: announced when there is only one result. |

```html
<tes-select
  lang="es"
  label="País"
  text-required="Elige una opción"
  text-unknown="Elige una opción de la lista"
  text-no-results="No hay opciones con ese texto"
  text-results="Opciones disponibles: {count}"
  text-result="Opción disponible: {option}"
></tes-select>
```

### Events

Both events bubble and cross the shadow root.

| Event | `detail` | Fires when |
| --- | --- | --- |
| `input`, `change` | `{ value }` | The user chooses another option, removes the choice, or leaves a text that is not an option. In the last two cases, `value` is empty. |

Like in a native select, both fire together, once per choice. Typing in the search fires nothing, because the value does not change until something is chosen. Setting `value` from code, changing the options or resetting the form fires nothing either.

### Form integration

`<tes-select>` is a form-associated custom element, so it behaves like a native control:

- The form submits the value under `name`, or an empty string when nothing is chosen.
- A text that is not an option blocks submission also when the element is not `required`, so nobody submits something different from what they see.
- `setCustomValidity(message)` marks the choice invalid with your message, for example after the server rejects it. The next edit or choice, `setCustomValidity('')` or `form.reset()` clears it.
- `form.reset()` restores the initial option.
- A disabled `<fieldset>` disables the element.
- `Enter` submits the form when the list is closed, and never while it is open.
- The browser restores the field when the user navigates back to the page.

Errors appear when the user leaves the field after typing, or on submit.

### CSS custom properties

Set them on the element or on any ancestor. They are the same variables as [Phone](./phone#css-custom-properties), so one theme covers every Teselia component.

| Property | Purpose | Light | Dark |
| --- | --- | --- | --- |
| `--tes-font-family` | Font family | inherited | inherited |
| `--tes-font-size` | Font size | inherited | inherited |
| `--tes-color-text` | Label, field and options | `#1f2328` | `#e8eaee` |
| `--tes-color-muted` | Hint, titles of groups and disabled options | `#59636e` | `#a3adba` |
| `--tes-color-bg` | Background of the field and the list | `#ffffff` | `#16181d` |
| `--tes-color-border` | Borders | `#7d8590` | `#7f8a99` |
| `--tes-color-accent` | Background of the chosen option | `#0b5fcc` | `#7aa7ff` |
| `--tes-color-on-accent` | Text of the chosen option | `#ffffff` | `#0d1117` |
| `--tes-color-hover` | Background of the highlighted option | `#eef3fb` | `#232a36` |
| `--tes-color-focus` | Focus ring | `#0b5fcc` | `#7aa7ff` |
| `--tes-color-error` | Error border and message | `#c4232b` | `#ff8a80` |
| `--tes-radius` | Corner radius | `0.375rem` | `0.375rem` |
| `--tes-space` | Base spacing | `0.5rem` | `0.5rem` |
| `--tes-popup-max-height` | Maximum height of the list | `18rem` | `18rem` |

The dark defaults apply when the page uses a dark `color-scheme`. Every default pair meets WCAG 2.2 AA contrast; if you change the colors, keep text at 4.5:1 and borders and the focus ring at 3:1.

The element is `20rem` wide, or as wide as its container if there is less room. Change it with `inline-size`, for example `tes-select { inline-size: 100%; }`.

### Parts

Style inner elements with `::part()`.

| Part | Element |
| --- | --- |
| `field` | The whole component, except the list. |
| `label` | The visible label. |
| `input` | The text field. |
| `popup` | The box of the list. |
| `listbox` | The list, which scrolls. |
| `group-label` | The title of a group. |
| `option` | Each option. |
| `option-selected` | The chosen option. |
| `no-results` | The message when nothing matches. |
| `hint` | The help text. |
| `error` | The error message. |

### Custom states

Combine them with `:state()` and `::part()`.

| State | Set while |
| --- | --- |
| `:state(open)` | The list is open. |
| `:state(invalid)` | An error message is shown. Like `:user-invalid`, not on page load. |
| `:state(empty)` | The field is empty. |

```css
tes-select:state(open)::part(input) {
  border-color: #0b5fcc;
}

tes-select:state(invalid)::part(label) {
  color: #c4232b;
}
```

### Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## Accessibility

`<tes-select>` is built to meet [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA out of the box, and it is tested with the keyboard first. You only need to give it a `label`.

It follows the [editable combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) of the ARIA Authoring Practices Guide: one native text field, with a list that never takes the focus.

### Keyboard

| Key | List closed | List open |
| --- | --- | --- |
| Letters | Replace the text and search. | Search. |
| `↓` / `↑` | Opens the list on the current option. | Moves to the next or previous option. |
| `Alt` + `↓` | Opens the list without moving. | — |
| `Enter` | Submits the form. | Chooses the highlighted option, or the only result. |
| `Tab` | Leaves the field. | Leaves, and chooses the option if you moved to it with the arrows. |
| `Escape` | Deletes a text that is not an option. | Closes the list and goes back to the previous choice. |

Receiving focus never opens the list. The rest of the keys, such as `Home` and `End`, move the caret of the text field.

### Screen readers

- The field is announced as a combobox with its label, its choice and its hint. The highlighted option is read with its position and its group.
- The number of results is announced when typing pauses. When there is only one, its name is read, so pressing `Enter` is safe without exploring the list.
- Errors are read when they appear.

### WCAG 2.2 criteria

What each criterion means for the people using the field:

| Criterion | In practice |
| --- | --- |
| 1.3.1 Info and Relationships | The label, the hint, the errors, the list and its groups are tied to the field. |
| 1.3.5 Identify Input Purpose | `autocomplete` reaches the field when you set it. |
| 1.4.1 Use of Color | The chosen option has a check mark, the highlighted one a ring, and an error has a message and a thicker border. |
| 1.4.3 / 1.4.11 Contrast | Text has at least 4.5:1 contrast, and borders and the focus ring at least 3:1, in light and dark themes. |
| 1.4.10 Reflow | The field and its list fit a 320px wide page, also with large text. Long names wrap. |
| 1.4.12 Text Spacing | Nothing is clipped with increased line, letter and word spacing. |
| 2.1.1 / 2.1.2 Keyboard, No Keyboard Trap | Everything works with the keyboard, and `Tab` always leaves the field. |
| 2.4.7 Focus Visible | The field shows a ring while it has focus, also in Windows high contrast mode. |
| 2.4.11 Focus Not Obscured | The list opens below or above the field, never over it. |
| 2.5.8 Target Size | The field and each option are at least 44px tall. |
| 3.2.1 / 3.2.2 On Focus, On Input | Focusing opens nothing, and typing chooses nothing. |
| 3.3.1 / 3.3.3 Error Identification and Suggestion | A text that is not an option stays visible, and the message says what to do. |
| 3.3.2 Labels or Instructions | A visible label and an optional hint. |
| 4.1.2 Name, Role, Value | A native text input with the roles and states of a combobox. |
| 4.1.3 Status Messages | The number of results is announced without moving focus. |

It also adapts to Windows high contrast mode (`forced-colors`), has no animations, and follows the direction of right-to-left pages.

### Known limitations

- **External labels do not reach the inner field.** A `<label for>` or `aria-labelledby` outside the component names the element but not the field inside its shadow root. Use the `label` attribute, and `hint` instead of `aria-describedby`.
- **Phones show their keyboard**, not the picker of a native select.
- **Autofill is not confirmed in every browser.** The field accepts the name or the value of an option when the browser fills it, but whether each browser fills a field inside a shadow root has not been tested with a real saved address.
- **It needs JavaScript.** Without it there is no field.

### Testing

Every change runs the automated suite in Chromium, Firefox and WebKit: the search, every way of choosing and leaving, options that arrive late or disappear, screen reader attributes and announcements, every error message, form submission, reset and restore, contrast of the default colors in both themes, high contrast, right-to-left pages, narrow containers, text spacing, and an [axe-core](https://github.com/dequelabs/axe-core) scan.

Manual testing:

| What | Browser | Result |
| --- | --- | --- |
| High contrast mode | Edge (Windows) | In progress. Passed in Chromium with emulated `forced-colors`. |
| NVDA | Firefox, Brave (Windows) | In progress |
| On-screen keyboard and list | Safari (iOS) | In progress |
| VoiceOver | Safari (iOS) | Not tested yet |

The full specification is in the [design document](https://github.com/caicesardev/teselia/blob/main/design/select.md#5-accessibility-specification).
