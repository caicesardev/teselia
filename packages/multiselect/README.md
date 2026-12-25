# @teselia/multiselect

Accessible select with search to choose several options from a long list, such as languages, specialities or provinces, shipped as a framework-agnostic Web Component. It meets WCAG 2.2 AA by default and submits one value per chosen option to any native `<form>`.

**[Documentation and demo](https://teselia.caicesardev.com/multiselect)**

- Finds an option by any part of its name, ignoring accents, and stays open to choose the next one.
- Shows the chosen options below the field, each as a button that removes it. The focus is never lost.
- No choice is lost by accident: searching only adds, and `Backspace` removes nothing.
- Takes the native `<option>` and `<optgroup>` elements you already have, also when they arrive later.
- Screen readers hear every change with the new count: "Added: French. Chosen: 3".
- A real form control: `required`, `max-options`, validation messages, `setCustomValidity()` for server errors, reset, disabled fieldsets and `Enter` to submit.
- Themeable with CSS custom properties, `::part()` and `:state()`.

With up to about ten options, a group of checkboxes is better.

## Install

```bash
npm install @teselia/multiselect vue
```

Or load the self-contained build from a CDN, with nothing else to install:

```html
<script src="https://cdn.jsdelivr.net/npm/@teselia/multiselect@1"></script>
```

## Usage

```js
import '@teselia/multiselect'
```

```html
<form>
  <tes-multiselect name="languages" label="Languages" required>
    <option value="fr">French</option>
    <option value="de">German</option>
    <option value="es" selected>Spanish</option>
  </tes-multiselect>
  <button type="submit">Save</button>
</form>
```

The form submits `languages=es&languages=fr`: read it with `formData.getAll('languages')`. The `value` property is an array. Listen to `change` for live updates; it carries `detail: { value }`. The texts are in English by default, and all of them can be translated.

Attributes, events, styling, translations, and examples for Vue, React, PHP and options from a server are in the [documentation](https://teselia.caicesardev.com/multiselect).

## Size

| Build | gzip |
| --- | --- |
| npm (ESM), in an app that already has Vue | 10.1 KB |
| CDN (IIFE), everything including Vue | 34 KB |

No dependencies besides Vue.

## Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## License

[MIT](./LICENSE) © Caio Gomes
