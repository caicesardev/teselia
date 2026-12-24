# @teselia/file

Accessible field to attach files to a form, such as a CV or the photos of a damaged parcel, shipped as a framework-agnostic Web Component. It has a translatable button, an optional drop area and a list where files can be removed one by one. It meets WCAG 2.2 AA by default and works in any native `<form>`.

**[Documentation and demo](https://teselia.caicesardev.com/file)**

- Every word can be translated, unlike in the native file input.
- With `multiple`, choosing again adds files instead of replacing them.
- A file that is empty, too big or of another type stays in the list with its error and blocks the submission, so nobody loses a file without noticing.
- Removing a file never loses focus, and screen readers hear what was added and removed.
- A real form control: `required`, `accept`, `max-size`, `max-files`, `setCustomValidity()` for server errors, reset and disabled fieldsets.
- Themeable with CSS custom properties, `::part()` and `:state()`.

It does not upload anything by itself: the files travel with your form, or you send them with `fetch`.

## Install

```bash
npm install @teselia/file vue
```

Or load the self-contained build from a CDN, with nothing else to install:

```html
<script src="https://cdn.jsdelivr.net/npm/@teselia/file@1"></script>
```

## Usage

```js
import '@teselia/file'
```

```html
<form action="/claims" method="post" enctype="multipart/form-data">
  <tes-file
    name="photos"
    label="Photos of the damage"
    hint="JPG, PNG or HEIC, up to 5 MB each"
    accept="image/*,.jpg,.jpeg,.png,.heic"
    max-size="5000000"
    multiple
    required
  ></tes-file>
  <button type="submit">Send</button>
</form>
```

The form submits one `photos` entry per file. Listen to `input` or `change` for live updates; both carry `detail: { files }`. Check the files on your server too: the component never reads their content.

Attributes, events, styling, translations, and examples for `fetch`, Vue and React are in the [documentation](https://teselia.caicesardev.com/file).

## Size

| Build | gzip |
| --- | --- |
| npm (ESM), in an app that already has Vue | 7.1 KB |
| CDN (IIFE), everything including Vue | 31 KB |

No dependencies besides Vue.

## Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## License

[MIT](./LICENSE) © Caio Gomes
