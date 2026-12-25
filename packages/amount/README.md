# @teselia/amount

Accessible input for an amount of money in one known currency, such as a rent, an invoice or a donation, shipped as a framework-agnostic Web Component. It meets WCAG 2.2 AA by default and submits a plain value, such as `1234.50`, to any native `<form>`.

**[Documentation and demo](https://teselia.caicesardev.com/amount)**

- Reads amounts the way people write them: `1.234,50`, `1,234.50`, `1 234,50 €` or `12,5`.
- Never guesses. When a text has two reasonable readings, such as `1,234` in a Spanish page, it says so.
- Never removes what people type, and never rounds: `-50` is an error, not 50.
- Writes the amount in the format of the page language on leaving the field, and never moves the caret while typing.
- The same value in every browser, with the decimals that ISO 4217 gives to each currency.
- Screen readers hear the name of the currency, not a symbol.
- A real form control: `required`, `min`, `max`, validation messages, `setCustomValidity()` for server errors, reset, disabled fieldsets and `Enter` to submit.
- Themeable with CSS custom properties, `::part()` and `:state()`.

## Install

```bash
npm install @teselia/amount vue
```

Or load the self-contained build from a CDN, with nothing else to install:

```html
<script src="https://cdn.jsdelivr.net/npm/@teselia/amount@1"></script>
```

## Usage

```js
import '@teselia/amount'
```

```html
<form>
  <tes-amount name="rent" label="Monthly rent" currency="EUR" min="1" required></tes-amount>
  <button type="submit">Save</button>
</form>
```

The form submits `rent=1234.50`. Listen to `input` or `change` for live updates; both carry `detail: { value }`. The error messages are in English by default, and every text can be translated.

Attributes, events, styling, translations, and examples for Vue and React are in the [documentation](https://teselia.caicesardev.com/amount).

## Size

| Build | gzip |
| --- | --- |
| npm (ESM), in an app that already has Vue | 8.1 KB |
| CDN (IIFE), everything including Vue | 32 KB |

No dependencies besides Vue.

## Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## License

[MIT](./LICENSE) © Caio Gomes
