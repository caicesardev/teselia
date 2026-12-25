# @teselia/select

Accessible select with search, for lists that are too long to scroll, such as countries, provinces or clients, shipped as a framework-agnostic Web Component. It meets WCAG 2.2 AA by default and submits the value of the chosen option to any native `<form>`.

**[Documentation and demo](https://teselia.caicesardev.com/select)**

- Finds an option by any part of its name, ignoring accents: `korea`, `cote` or `aland` work.
- Takes the native `<option>` and `<optgroup>` elements you already have, also when they arrive later.
- Starts empty, instead of submitting the first option by accident.
- Never changes a choice in silence. A text that is not an option stays visible, with an error.
- Screen readers hear how many results there are, and the name of the only one.
- A real form control: `required`, validation messages, `setCustomValidity()` for server errors, reset, disabled fieldsets and `Enter` to submit.
- Themeable with CSS custom properties, `::part()` and `:state()`.

## Install

```bash
npm install @teselia/select vue
```

Or load the self-contained build from a CDN, with nothing else to install:

```html
<script src="https://cdn.jsdelivr.net/npm/@teselia/select@1"></script>
```

## Usage

```js
import '@teselia/select'
```

```html
<form>
  <tes-select name="country" label="Country" required>
    <option value="ES">Spain</option>
    <option value="KR">South Korea</option>
    <option value="NL" data-keywords="Holland">Netherlands</option>
  </tes-select>
  <button type="submit">Save</button>
</form>
```

The form submits `country=KR`. Listen to `change` for live updates; it carries `detail: { value }`. The texts are in English by default, and all of them can be translated.

Attributes, events, styling, translations, and examples for Vue, React and options from a server are in the [documentation](https://teselia.caicesardev.com/select).

## Size

| Build | gzip |
| --- | --- |
| npm (ESM), in an app that already has Vue | 8.8 KB |
| CDN (IIFE), everything including Vue | 32 KB |

No dependencies besides Vue.

## Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## License

[MIT](./LICENSE) © Caio Gomes
