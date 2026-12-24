# @teselia/date

Accessible input for a date people already know, such as a date of birth or the expiry date of an ID card, shipped as a framework-agnostic Web Component. It is three short text fields with no calendar. It meets WCAG 2.2 AA by default and submits `YYYY-MM-DD` to any native `<form>`.

**[Documentation and demo](https://teselia.caicesardev.com/date)**

- The order and the names of the fields follow the language of the page: day, month, year in Spanish, and month, day, year in American English.
- Pasting a whole date, such as `1990-12-25` or `25/12/1990`, fills the three fields.
- Errors say what is wrong and mark only the field that fails: "The day must be between 1 and 28".
- Focus never moves by itself, and the fields never rewrite what people type.
- A real form control: `required`, `min`, `max`, validation messages, `setCustomValidity()` for server errors, reset, disabled fieldsets and `Enter` to submit.
- Themeable with CSS custom properties, `::part()` and `:state()`.

## Install

```bash
npm install @teselia/date vue
```

Or load the self-contained build from a CDN, with nothing else to install:

```html
<script src="https://cdn.jsdelivr.net/npm/@teselia/date@1"></script>
```

## Usage

```js
import '@teselia/date'
```

```html
<form>
  <tes-date name="birth" label="Date of birth" autocomplete="bday" required></tes-date>
  <button type="submit">Save</button>
</form>
```

The form submits `birth=1990-12-25`. Listen to `input` or `change` for live updates; both carry `detail: { value, complete }`. The error messages are in English by default, and every text can be translated.

Attributes, events, styling, translations, and examples for Vue and React are in the [documentation](https://teselia.caicesardev.com/date).

## Size

| Build | gzip |
| --- | --- |
| npm (ESM), in an app that already has Vue | 7.3 KB |
| CDN (IIFE), everything including Vue | 31 KB |

No dependencies besides Vue.

## Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## License

[MIT](./LICENSE) © Caio Gomes
