# Multiselect

Accessible select with search to choose several options from a long list: languages, specialities, provinces or categories. People find each option by typing any part of its name, see what they have chosen below the field, and the form submits one value per option, like a native `<select multiple>`.

::: warning In development
`@teselia/multiselect` is not published yet. Version `1.0.0` is planned for **March 24, 2027**, and the installation steps below will work from then on. The demo is the current build.
:::

Design decisions and the full accessibility specification are in the [design document](https://github.com/caicesardev/teselia/blob/main/design/multiselect.md).

## Demo

<MultiselectDemo />

Things to try:

- Type `fren` and press `Enter`, then `span` and `Enter` again: the text is deleted for you, so one search follows another.
- Type the name of a language that you have already chosen and press `Enter`: it stays. Searching only adds.
- Press `Backspace` in the empty field: nothing is removed.
- Remove one with its button, only with the keyboard: the focus goes to the next one.
- Choose four provinces: the fourth is accepted, and an error asks you to remove one when you leave.

## When to use it

**With up to about ten options, use a group of checkboxes.** Everything is in view, everybody knows them and nothing has to be opened. Use `<tes-multiselect>` when the list is too long for that, and people know the names of what they want.

To choose only one option, use [Select](./select).

The native `<select multiple>` is not a good answer for either case. With two options chosen, a click or a letter on the keyboard replaces both with another one, without any warning. Keeping them needs the `Ctrl` or `Cmd` key, and nothing says so.

## Installation

::: code-group

```bash [npm]
npm install @teselia/multiselect vue
```

```bash [pnpm]
pnpm add @teselia/multiselect vue
```

```html [CDN]
<script src="https://cdn.jsdelivr.net/npm/@teselia/multiselect@1"></script>
```

:::

The npm build keeps Vue as a peer dependency, so apps that already use Vue don't ship it twice. The CDN build bundles Vue and needs nothing else. There are no other dependencies.

| Build | Size (gzip) |
| --- | --- |
| npm, in an app that already uses Vue | 10.1 KB |
| CDN, including Vue | 34 KB |

Importing the package registers the `<tes-multiselect>` element. If `tes-multiselect` is already taken on your page, register it under another name:

```js
import { define } from '@teselia/multiselect'

define('my-multiselect')
```

## Usage

The options are the same `<option>` and `<optgroup>` elements of a native select, so your server or framework already knows how to write them.

### HTML

```html
<style>
  tes-multiselect:not(:defined) > * {
    display: none;
  }
</style>

<script src="https://cdn.jsdelivr.net/npm/@teselia/multiselect@1"></script>

<form action="/profile" method="post">
  <tes-multiselect name="languages" label="Languages" hint="The ones you can work in" required>
    <option value="fr">French</option>
    <option value="de">German</option>
    <option value="es" selected>Spanish</option>
  </tes-multiselect>
  <button type="submit">Save</button>
</form>
```

The style hides the options as plain text until the script runs. The options with `selected` are chosen at first.

### Reading the values

The form sends one entry per chosen option, all with the same name: `languages=es&languages=fr`. With nothing chosen, it sends no entry.

::: code-group

```js [JavaScript]
const data = new FormData(form)
data.getAll('languages') // ['es', 'fr']
```

```php [PHP]
// PHP only keeps the last entry unless the name ends in []:
// <tes-multiselect name="languages[]" …>
$languages = $_POST['languages'] ?? [];
```

```python [Django]
languages = request.POST.getlist("languages")
```

:::

`data.get('languages')` gives only the first one, as with any native control.

### A maximum

```html
<tes-multiselect name="topics" label="Topics" hint="Up to 3" max-options="3">
  <option>Accessibility</option>
  <option>Design</option>
  <option>Performance</option>
  <option>Security</option>
</tes-multiselect>
```

The count says "Chosen: 2 of 3". Going over the maximum is allowed, with an error that blocks the form, so people can choose the new one before removing another. Say the maximum in the `hint` too.

### Groups and other names

```html
<tes-multiselect name="provinces" label="Provinces">
  <optgroup label="Andalusia">
    <option value="CO">Córdoba</option>
    <option value="SE">Sevilla</option>
  </optgroup>
  <optgroup label="Castile and León">
    <option value="SO">Soria</option>
    <option value="VA" data-keywords="Pucela">Valladolid</option>
  </optgroup>
</tes-multiselect>
```

- The search looks at the name of each option and at its `data-keywords`. It does not look at the values or at the titles of the groups.
- The chosen options are shown without their group, so make equal names different: "Córdoba (Argentina)".

### Options from a server

Add the options when they arrive. The values that were set before wait for their options:

```html
<tes-multiselect name="cities" label="Cities"></tes-multiselect>

<script type="module">
  const multiselect = document.querySelector('tes-multiselect')
  multiselect.value = ['41091', '28079']

  const cities = await fetch('/api/cities').then((response) => response.json())
  multiselect.replaceChildren(...cities.map((city) => new Option(city.name, city.id)))
</script>
```

All the options have to be in the page: it does not ask a server while people type. It works well with up to about 3,000.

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

`v-model` holds an array with the values of the chosen options:

```vue
<template>
  <tes-multiselect v-model="languages" name="languages" label="Languages">
    <option v-for="{ code, name } in options" :key="code" :value="code">{{ name }}</option>
  </tes-multiselect>
</template>

<script setup>
import '@teselia/multiselect'
import { ref } from 'vue'

defineProps({ options: { type: Array, required: true } })

const languages = ref([])
</script>
```

To change it from your code, replace the array: `languages.value = [...languages.value, 'fr']`. The field does not see a `push()`.

### React

React 19 supports custom elements. Read the values from the form on submit, and use a ref for the element's own events:

```jsx
import '@teselia/multiselect'
import { useEffect, useRef } from 'react'

export function LanguagesForm({ languages }) {
  const multiselectRef = useRef(null)

  useEffect(() => {
    const multiselect = multiselectRef.current
    const logLanguages = (event) => console.log(event.detail.value)
    multiselect.addEventListener('change', logLanguages)
    return () => multiselect.removeEventListener('change', logLanguages)
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    console.log(data.getAll('languages'))
  }

  return (
    <form onSubmit={handleSubmit}>
      <tes-multiselect ref={multiselectRef} name="languages" label="Languages" required>
        {languages.map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </tes-multiselect>
      <button type="submit">Save</button>
    </form>
  )
}
```

In TypeScript, declare `tes-multiselect` in `JSX.IntrinsicElements` so the tag type-checks.

## API reference

### Attributes and properties

Attributes use kebab-case and map to camelCase properties.

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| — | `value` | `string[]` | `[]` | Values of the chosen options, in the order they were chosen. It is a new array each time: assign another one to change it. |
| — | `selectedOptions` | `HTMLOptionElement[]` | `[]` | The chosen `<option>` elements, to read their text or their `data-*` attributes. Read-only. |
| `hint` | `hint` | `string` | — | Help text below the field. |
| `max-options` | `maxOptions` | `number` | — | Largest number of options. |
| `required` | `required` | `boolean` | `false` | At least one option must be chosen. |
| `disabled` | `disabled` | `boolean` | `false` | Also applies inside a disabled `<fieldset>`. The values are not submitted. |
| `readonly` | `readOnly` | `boolean` | `false` | The choice cannot be changed but is still submitted. |

There is no `value` attribute: use `<option selected>` for the initial options.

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
| | `selected` | Chosen at first. Several can have it. |
| | `disabled` | Shown, but cannot be chosen. If it was already chosen, it can be removed. |
| | `data-keywords` | Other names that find it, separated by spaces. |
| `<optgroup>` | `label` | Title of the group. |
| | `disabled` | Disables all its options. |

- They can be added, changed or removed at any moment.
- An option with an empty value, such as `<option value="">Choose…</option>`, is not listed.
- If a chosen option is removed from the page, its value goes with it, and comes back if the option does.

### Text and translations

The texts are in English, so translate them for pages in other languages.

| Attribute | Default | Shown when |
| --- | --- | --- |
| `text-chosen` | `Chosen: {count}` | At least one option is chosen. |
| `text-chosen-max` | `Chosen: {count} of {max}` | The same, with `max-options`. |
| `text-remove` | `Remove {option}` | Never shown: the name of each button for screen readers and voice control. Keep `{option}` in it. |
| `text-required` | `Choose at least one option` | The field is required and nothing is chosen. |
| `text-unknown` | `Choose an option from the list` | The text is not one of the options. |
| `text-max-options` | `Choose no more than {max} options` | There are more than `max-options`. |
| `text-no-results` | `No options found` | Nothing matches the search. Also announced. |
| `text-results` | `Options available: {count}` | Never shown: announced when typing pauses. |
| `text-result` | `Option available: {option}` | Never shown: announced when there is only one result. |
| `text-added` | `Added: {option}` | Never shown: announced after adding one, followed by the count. |
| `text-removed` | `Removed: {option}` | Never shown: announced after removing one, followed by the count. |
| `text-already-chosen` | `Already chosen: {option}` | Never shown: announced when `Enter` finds one that was already chosen. |

```html
<tes-multiselect
  lang="es"
  label="Idiomas"
  text-chosen="Elegidos: {count}"
  text-chosen-max="Elegidos: {count} de {max}"
  text-remove="Quitar {option}"
  text-required="Elige al menos uno"
  text-unknown="Elige uno de la lista"
  text-max-options="Elige {max} como máximo"
  text-no-results="No hay opciones con ese texto"
  text-results="Opciones disponibles: {count}"
  text-result="Opción disponible: {option}"
  text-added="Añadido: {option}"
  text-removed="Quitado: {option}"
  text-already-chosen="Ya estaba elegido: {option}"
></tes-multiselect>
```

### Events

Both events bubble and cross the shadow root.

| Event | `detail` | Fires when |
| --- | --- | --- |
| `input`, `change` | `{ value }` | The user adds or removes an option. `value` is the whole array. |

Like in a native select, both fire together, once per change. Searching fires nothing. Setting `value` from code, changing the options or resetting the form fires nothing either.

### Form integration

`<tes-multiselect>` is a form-associated custom element, so it behaves like a native control:

- The form submits one entry per chosen option under `name`, in the order they were chosen, and no entry when there are none.
- A text that is not an option blocks submission also when the element is not `required`, so nobody thinks that it was added.
- `setCustomValidity(message)` marks the choice invalid with your message, for example after the server rejects it. The next edit or change, `setCustomValidity('')` or `form.reset()` clears it.
- `form.reset()` restores the initial options.
- A disabled `<fieldset>` disables the element.
- `Enter` submits the form when the list is closed, and never while it is open.
- The browser restores the field when the user navigates back to the page.

Errors appear when the user leaves the component after editing, or on submit. Going from the field to the buttons does not count as leaving.

### CSS custom properties

Set them on the element or on any ancestor. They are the same variables as [Phone](./phone#css-custom-properties), so one theme covers every Teselia component.

| Property | Purpose | Light | Dark |
| --- | --- | --- | --- |
| `--tes-font-family` | Font family | inherited | inherited |
| `--tes-font-size` | Font size | inherited | inherited |
| `--tes-color-text` | Label, field, options and chosen options | `#1f2328` | `#e8eaee` |
| `--tes-color-muted` | Hint, count, titles of groups and disabled options | `#59636e` | `#a3adba` |
| `--tes-color-bg` | Background of the field, the list and the chosen options | `#ffffff` | `#16181d` |
| `--tes-color-border` | Borders | `#7d8590` | `#7f8a99` |
| `--tes-color-accent` | Background of a ticked checkbox | `#0b5fcc` | `#7aa7ff` |
| `--tes-color-on-accent` | Its tick | `#ffffff` | `#0d1117` |
| `--tes-color-hover` | Background of the highlighted option and of the buttons on hover | `#eef3fb` | `#232a36` |
| `--tes-color-focus` | Focus ring | `#0b5fcc` | `#7aa7ff` |
| `--tes-color-error` | Error border and message | `#c4232b` | `#ff8a80` |
| `--tes-radius` | Corner radius | `0.375rem` | `0.375rem` |
| `--tes-space` | Base spacing | `0.5rem` | `0.5rem` |
| `--tes-popup-max-height` | Maximum height of the list | `18rem` | `18rem` |

The dark defaults apply when the page uses a dark `color-scheme`. Every default pair meets WCAG 2.2 AA contrast; if you change the colors, keep text at 4.5:1 and borders and the focus ring at 3:1.

The element is `20rem` wide, or as wide as its container if there is less room, and the chosen options wrap inside it. Change it with `inline-size`, for example `tes-multiselect { inline-size: 100%; }`.

### Parts

Style inner elements with `::part()`.

| Part | Element |
| --- | --- |
| `field` | The whole component, except the list of options. |
| `label` | The visible label. |
| `input` | The text field. |
| `popup` | The box of the list. |
| `listbox` | The list, which scrolls. |
| `group-label` | The title of a group. |
| `option` | Each option of the list. |
| `option-selected` | Each chosen option of the list. |
| `checkbox` | The drawing before the name of each option. |
| `no-results` | The message when nothing matches. |
| `chosen-count` | The text with how many are chosen. |
| `chosen-list` | The list of chosen options. |
| `chosen-option` | Each chosen option: a button, or plain text when `readonly`. |
| `hint` | The help text. |
| `error` | The error message. |

### Custom states

Combine them with `:state()` and `::part()`.

| State | Set while |
| --- | --- |
| `:state(open)` | The list is open. |
| `:state(invalid)` | An error message is shown. Like `:user-invalid`, not on page load. |
| `:state(empty)` | Nothing is chosen. |

```css
tes-multiselect::part(chosen-option) {
  border-radius: 999px;
}

tes-multiselect:state(invalid)::part(label) {
  color: #c4232b;
}
```

### Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## Accessibility

`<tes-multiselect>` is built to meet [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA out of the box, and it is tested with the keyboard first. You only need to give it a `label`.

It joins two known pieces: the [editable combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) of the ARIA Authoring Practices Guide, and a plain list of buttons outside the field. In [a study by Sarah Higley](https://www.24a11y.com/2019/select-your-poison-part-2/) with 12 people, most of them blind or with low vision, showing the choices as buttons outside the field worked best of the four ways she tested, and the native `<select multiple>` worst. The study had the buttons above the field. Here they are below, so the field and its list do not move while people choose.

### Keyboard

| Key | List closed | List open |
| --- | --- | --- |
| Letters | Search. | Search. |
| `↓` / `↑` | Opens the list. | Moves to the next or previous option. |
| `Alt` + `↓` | Opens the list without moving. | — |
| `Enter` | Submits the form. | Adds or removes the highlighted option, or adds the only result. |
| `Tab` | Goes to the first button, or leaves. | The same. It never chooses. |
| `Escape` | Deletes a text that is not an option. | Closes the list and deletes the search. |

- In the buttons, `Enter` and `Space` remove the option, and the focus goes to the next one, to the previous one or to the field.
- Receiving focus never opens the list, and `Backspace` never removes a choice.
- After choosing, the list stays open with the same results. `Backspace` shows all the options again.

### Screen readers

- The field is announced as a combobox with its label, how many options are chosen and its hint. The highlighted option is read with its state, its position and its group.
- The number of results is announced when typing pauses. When there is only one, its name is read.
- Each change is announced with the new count: "Added: French. Chosen: 3".
- The chosen options are a list with a name, and each button says what it does: "Remove French".
- Errors are read when they appear.

### WCAG 2.2 criteria

What each criterion means for the people using the field:

| Criterion | In practice |
| --- | --- |
| 1.3.1 Info and Relationships | The label, the hint, the errors, the count and the list of options are tied to the field, and the chosen ones are a real list. |
| 1.4.1 Use of Color | A chosen option has a tick, the highlighted one a ring, and an error has a message and a thicker border. |
| 1.4.3 / 1.4.11 Contrast | Text has at least 4.5:1 contrast, and borders and the focus ring at least 3:1, in light and dark themes. |
| 1.4.10 Reflow | Everything fits a 320px wide page, also with large text. Long names wrap. |
| 1.4.12 Text Spacing | Nothing is clipped with increased line, letter and word spacing. |
| 2.1.1 / 2.1.2 Keyboard, No Keyboard Trap | Everything works with the keyboard, and `Tab` always leaves the field. |
| 2.4.3 Focus Order | The field, then the buttons, in the order they are seen. The focus is never lost after removing one. |
| 2.4.7 Focus Visible | The field and the buttons show a ring while they have focus, also in Windows high contrast mode. |
| 2.4.11 Focus Not Obscured | The list closes when the focus leaves the field, so it never covers a focused button. |
| 2.5.3 Label in Name | The name of each button includes the text you see, so voice control finds it. |
| 2.5.8 Target Size | The field, each option and each button are at least 44px tall. |
| 3.2.1 / 3.2.2 On Focus, On Input | Focusing opens nothing, and typing chooses nothing. |
| 3.3.1 / 3.3.3 Error Identification and Suggestion | A text that is not an option stays visible, and the message says what to do. |
| 3.3.2 Labels or Instructions | A visible label and an optional hint. |
| 4.1.2 Name, Role, Value | A native text input with the roles and states of a combobox, and native buttons. |
| 4.1.3 Status Messages | Results, added and removed options are announced without moving focus. |

It also adapts to Windows high contrast mode (`forced-colors`), has no animations, and follows the direction of right-to-left pages.

### Known limitations

- **External labels do not reach the inner field.** A `<label for>` or `aria-labelledby` outside the component names the element but not the field inside its shadow root. Use the `label` attribute, and `hint` instead of `aria-describedby`.
- **The open list covers the chosen options.** The ticks of the list show the same, and `Escape` or a click outside closes it.
- **Phones show their keyboard**, not the picker of a native select.
- **It needs JavaScript.** Without it there is no field.

### Testing

Every change runs the automated suite in Chromium, Firefox and WebKit: every way of choosing, removing and leaving, that nothing moves while choosing, where the focus goes, options that arrive late or disappear, screen reader attributes and announcements, every error message, form submission, reset and restore, contrast of the default colors in both themes, high contrast, right-to-left pages, narrow containers, text spacing, and an [axe-core](https://github.com/dequelabs/axe-core) scan.

Manual testing:

| What | Browser | Result |
| --- | --- | --- |
| High contrast mode | Edge (Windows) | In progress. Passed in Chromium with emulated `forced-colors`. |
| NVDA | Firefox, Brave (Windows) | In progress |
| Choosing several with the on-screen keyboard | Safari (iOS) | In progress |
| VoiceOver | Safari (iOS) | Not tested yet |

The full specification is in the [design document](https://github.com/caicesardev/teselia/blob/main/design/multiselect.md#5-accessibility-specification).
