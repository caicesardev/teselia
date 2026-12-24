# File

Accessible field to attach files to a form, such as a CV or the photos of a damaged parcel. It has a translatable button, an optional drop area and a list where files can be removed one by one.

Design decisions and the full accessibility specification are in the [design document](https://github.com/caicesardev/teselia/blob/main/design/file.md).

## Demo

<FileDemo />

The files never leave your browser: this page does not upload them.

Things to try:

- Choose files twice: the second time adds to the list instead of replacing it.
- Add a file that is not an image or a PDF: it stays in the list with its error, and the form is not sent.
- Drop a folder, or a file that is already in the list: a notice says why it was not added.
- Remove files with the keyboard: focus goes to the next file, and to the main button after the last one.
- Turn off `multiple`: the button says "Replace file" once there is one.

## When to use it

Use `<tes-file>` when files are part of a form: a CV, the scan of a document, some photos.

It does not upload anything by itself: there are no progress bars, retries or image previews. For large files that have to be sent in the background, use an upload library.

## Installation

::: code-group

```bash [npm]
npm install @teselia/file vue
```

```bash [pnpm]
pnpm add @teselia/file vue
```

```html [CDN]
<script src="https://cdn.jsdelivr.net/npm/@teselia/file@1"></script>
```

:::

The npm build keeps Vue as a peer dependency, so apps that already use Vue don't ship it twice. The CDN build bundles Vue and needs nothing else. There are no other dependencies.

| Build | Size (gzip) |
| --- | --- |
| npm, in an app that already uses Vue | 7.1 KB |
| CDN, including Vue | 31 KB |

Importing the package registers the `<tes-file>` element. If `tes-file` is already taken on your page, register it under another name:

```js
import { define } from '@teselia/file'

define('my-file')
```

## Usage

The element is a form control. Give it a `name`, and the form submits one entry per file, like `<input type="file">`.

### HTML

```html
<script src="https://cdn.jsdelivr.net/npm/@teselia/file@1"></script>

<form action="/claims" method="post" enctype="multipart/form-data">
  <tes-file
    name="photos"
    label="Photos of the damage"
    hint="JPG, PNG or HEIC, up to 5 MB each"
    accept="image/*,.jpg,.jpeg,.png,.heic"
    max-size="5000000"
    text-type="The file must be a photo"
    multiple
    required
  ></tes-file>
  <button type="submit">Send</button>
</form>
```

::: warning Do not forget `enctype`
Without `enctype="multipart/form-data"`, a native form sends only the names of the files. It is the same with `<input type="file">`.
:::

### Accepted files

`accept` has the syntax of the native input: extensions (`.pdf`), types (`application/pdf`) and groups (`image/*`), separated by commas.

- **Write both the types and the extensions.** Browsers get the type from the operating system, and some files have none. The photos of an iPhone (`.heic`) have no type on Windows.
- **Name the accepted files in `hint` and in `text-type`.** The component cannot turn `accept` into words, and "This type of file is not accepted" does not say which ones are.
- **Check the files on your server too.** The component looks at the name, the type and the size, never at the content. A file without a type is accepted when `accept` contains a type or a group, because the browser cannot tell.

`max-size` is in bytes, and applies to each file. The size is shown in the language of the page, with 1 MB as 1,000,000 bytes.

### Sending the files with `fetch`

`FormData` takes the files from the form. Do not set the `Content-Type` header: the browser adds it with the boundary between files.

```js
form.addEventListener('submit', async (event) => {
  event.preventDefault()
  const response = await fetch('/claims', { method: 'POST', body: new FormData(form) })
  if (response.status === 413) {
    const photos = form.querySelector('tes-file')
    photos.setCustomValidity('The photos are too big to send together. Remove some of them.')
    photos.reportValidity()
  }
})
```

### Files dropped outside the field

If somebody misses the field, the file goes to the page, and what happens next depends on the browser: Chromium opens it in a new tab, but **Firefox replaces the page with the file**, and what was typed in the form can be lost. The component does not change how the rest of your page behaves, so add this once to pages with a drop area:

```js
function ignoreStrayFile(event) {
  const carriesFiles = event.dataTransfer?.types.includes('Files')
  const overFileInput = event.target.closest?.('input[type="file"]')
  if (event.defaultPrevented || overFileInput || !carriesFiles) return

  event.preventDefault()
  event.dataTransfer.dropEffect = 'none'
}

window.addEventListener('dragover', ignoreStrayFile)
window.addEventListener('drop', ignoreStrayFile)
```

`<tes-file>` and native file inputs keep accepting files. The demo on this page uses the same code.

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

There is no `v-model`, because the files have no `value`, as in the native input. Read them from the `change` event:

```vue
<template>
  <tes-file name="photos" label="Photos of the damage" multiple @change="photos = $event.detail.files" />
</template>

<script setup>
import '@teselia/file'
import { shallowRef } from 'vue'

const photos = shallowRef([])
</script>
```

### React

React 19 supports custom elements. Read the files from the form on submit, and use a ref for the element's own events:

```jsx
import '@teselia/file'
import { useEffect, useRef } from 'react'

export function ClaimForm() {
  const fileRef = useRef(null)

  useEffect(() => {
    const field = fileRef.current
    const logFiles = (event) => console.log(event.detail.files)
    field.addEventListener('change', logFiles)
    return () => field.removeEventListener('change', logFiles)
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    console.log(data.getAll('photos'))
  }

  return (
    <form onSubmit={handleSubmit}>
      <tes-file ref={fileRef} name="photos" label="Photos of the damage" multiple required />
      <button type="submit">Send</button>
    </form>
  )
}
```

In TypeScript, declare `tes-file` in `JSX.IntrinsicElements` so the tag type-checks.

## API reference

### Attributes and properties

Attributes use kebab-case and map to camelCase properties.

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label and accessible name of the group. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| — | `files` | `File[]` | `[]` | The files in the list, also the ones with an error. Set it with an array or a `FileList`. |
| `hint` | `hint` | `string` | — | Help text: which files are accepted, and how big. |
| `multiple` | `multiple` | `boolean` | `false` | Accepts more than one file. |
| `accept` | `accept` | `string` | — | [Accepted files](#accepted-files), like in the native input. |
| `max-size` | `maxSize` | `number` | — | Largest size of each file, in bytes. |
| `max-files` | `maxFiles` | `number` | — | Largest number of files, only with `multiple`. |
| `required` | `required` | `boolean` | `false` | There must be at least one file. |
| `disabled` | `disabled` | `boolean` | `false` | Also applies inside a disabled `<fieldset>`. The files are not submitted. |

**Adding and replacing.** With `multiple`, choosing or dropping files adds them to the list. Without it, the new file replaces the current one.

**Duplicates.** A file with the same name, size and modification date as another in the list is not added again.

**Read-only properties**

| Property | Type | Description |
| --- | --- | --- |
| `form` | `HTMLFormElement \| null` | The form the element belongs to. |
| `validity`, `validationMessage`, `willValidate` | | Same as on native inputs. |

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)` and `focus()`, which focuses the main button, or the "Remove" button of the first file with an error.

### Text and translations

Sizes and lists of names are already in the language of the closest `lang` attribute. The rest is in English, so translate it for pages in other languages. Where there are two defaults, the second one is used with `multiple`.

| Attribute | Default | Shown when |
| --- | --- | --- |
| `text-choose` | `Choose file` / `Choose files` | The list is empty. |
| `text-choose-more` | `Replace file` / `Add more files` | There are files in the list. |
| `text-drop` | `or drop it here` / `or drop them here` | The device has a mouse or a similar pointer. |
| `text-remove` | `Remove` | Next to each file. |
| `text-remove-file` | `Remove {file}` | Never: it is the accessible name of that button. Start it with the same word as `text-remove`. |
| `text-required` | `Choose a file` / `Choose at least one file` | The field is required and empty, on submit. |
| `text-max-files` | `Choose no more than {max} files` | There are more files than `max-files`. |
| `text-empty` | `This file is empty` | The file has 0 bytes. |
| `text-type` | `This type of file is not accepted` | The file does not match `accept`. |
| `text-max-size` | `The file must be {max} or smaller` | The file is bigger than `max-size`. `{max}` is that size with its unit. |
| `text-file-errors` | `Remove the files with errors` | A file has an error and there are more files. |
| `text-duplicate` | `Already in the list: {files}` | Some files were not added because they are already there. |
| `text-one-file` | `Only one file can be added` | Several files were dropped without `multiple`. |
| `text-folder` | `Folders cannot be added` | A folder was dropped. |
| `text-is-required` | `Required` | Never: screen readers read it with the button. |
| `text-added` | `Added: {files}` | Never: it is announced after adding up to 3 files. |
| `text-added-many` | `Files added: {count}` | Never: it is announced after adding more. |
| `text-removed` | `Removed: {file}` | Never: it is announced after removing a file. |

```html
<tes-file
  lang="es"
  label="Fotos de los daños"
  multiple
  text-choose="Elegir archivos"
  text-choose-more="Añadir más archivos"
  text-drop="o suéltalos aquí"
  text-remove="Quitar"
  text-remove-file="Quitar {file}"
  text-required="Elige al menos un archivo"
  text-max-files="Elige un máximo de {max} archivos"
  text-empty="Este archivo está vacío"
  text-type="Este tipo de archivo no se admite"
  text-max-size="El archivo debe ocupar {max} o menos"
  text-file-errors="Quita los archivos con errores"
  text-duplicate="Ya está en la lista: {files}"
  text-one-file="Solo se puede añadir un archivo"
  text-folder="No se pueden añadir carpetas"
  text-is-required="Obligatorio"
  text-added="Añadido: {files}"
  text-added-many="Archivos añadidos: {count}"
  text-removed="Quitado: {file}"
></tes-file>
```

### Events

Both events bubble and cross the shadow root.

| Event | `detail` | Fires when |
| --- | --- | --- |
| `input` | `{ files }` | The user adds, replaces or removes files. |
| `change` | `{ files }` | Right after `input`, like in the native file input. |

Closing the picker without choosing, setting `files` from code or resetting the form fires none of them. Inside the listeners, the form data and validity already include the new files.

### Form integration

`<tes-file>` is a form-associated custom element, so it behaves like a native input:

- The form submits one entry per file under `name`. Without files there is **no entry**, while the native input sends an empty file without a name.
- A file with an error blocks the submission until it is removed, so nobody sends nine photos believing they sent ten.
- `setCustomValidity(message)` shows your message at once, for example after the server rejects a file. Adding or removing a file, `setCustomValidity('')` or `form.reset()` clears it.
- `form.reset()` empties the list.
- A disabled `<fieldset>` disables the element.

Errors of a file appear as soon as it is added. `required` waits until the form is submitted.

### CSS custom properties

Set them on the element or on any ancestor. They are the same variables as [Phone](./phone#css-custom-properties), so one theme covers every Teselia component.

| Property | Purpose | Light | Dark |
| --- | --- | --- | --- |
| `--tes-font-family` | Font family | inherited | inherited |
| `--tes-font-size` | Font size | inherited | inherited |
| `--tes-color-text` | Label, main button and names | `#1f2328` | `#e8eaee` |
| `--tes-color-muted` | Hint, drop text and sizes | `#59636e` | `#a3adba` |
| `--tes-color-bg` | Background of the area and the files | `#ffffff` | `#16181d` |
| `--tes-color-border` | Borders | `#7d8590` | `#7f8a99` |
| `--tes-color-accent` | "Remove" buttons | `#0b5fcc` | `#7aa7ff` |
| `--tes-color-focus` | Focus ring, and border while dragging | `#0b5fcc` | `#7aa7ff` |
| `--tes-color-error` | Error border and messages | `#c4232b` | `#ff8a80` |
| `--tes-radius` | Corner radius | `0.375rem` | `0.375rem` |
| `--tes-space` | Base spacing | `0.5rem` | `0.5rem` |

The dark defaults apply when the page uses a dark `color-scheme`. Every default pair meets WCAG 2.2 AA contrast; if you change the colors, keep text at 4.5:1 and borders and the focus ring at 3:1.

The element is as wide as its container, up to `32rem`. Change it with `max-inline-size` on `tes-file`.

### Parts

Style inner elements with `::part()`.

| Part | Element |
| --- | --- |
| `field` | The whole component. |
| `label` | The visible label. |
| `area` | The box with the main button, where files are dropped. |
| `button` | The main button. |
| `drop-text` | "or drop them here". |
| `hint` | The help text. |
| `error` | The error message of the component. |
| `notice` | Why some files were not added. |
| `list` | The list of files. |
| `file` | Each file. |
| `file-name`, `file-size` | Its name and size. |
| `file-error` | Its error message. |
| `remove` | Its "Remove" button. |

### Custom states

Combine them with `:state()` and `::part()`.

| State | Set while |
| --- | --- |
| `:state(invalid)` | An error message is shown. Like `:user-invalid`, not on page load. |
| `:state(empty)` | There are no files. |
| `:state(dragging)` | Files are being dragged over the component. |

```css
tes-file::part(file) {
  border-style: none;
}

tes-file:state(dragging)::part(area) {
  background: #eef4ff;
}
```

### Browser support

Current and previous major versions of Chrome, Edge, Firefox and Safari.

## Accessibility

`<tes-file>` is built to meet [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA out of the box, and it is tested with the keyboard first. You only need to give it a `label`, and a `hint` with the accepted files.

It is a named group with a native button and a list. Dropping files is always optional: the button does the same.

### Keyboard

| Key | Action |
| --- | --- |
| `Tab` / `Shift` + `Tab` | Moves between the main button and the "Remove" button of each file. |
| `Enter`, `Space` | Opens the file picker, or removes the file. |

After removing a file, focus goes to the "Remove" button of the next one, then to the previous one, and to the main button when the list is empty.

### Screen readers

- The main button reads what it does, the label, whether it is required, the hint and the error: "Choose files, Photos of the damage, button, Required, JPG or PNG, up to 5 MB each".
- Added files are announced by name, up to three: "Added: front.jpg and side.jpg". For more, only the number: "Files added: 12".
- Each "Remove" button includes the name of the file and its error.
- Errors and notices are read when they appear.

### WCAG 2.2 criteria

What each criterion means for the people using the field:

| Criterion | In practice |
| --- | --- |
| 1.3.1 Info and Relationships | The label names the group, the files are a real list, and each error is tied to the button it affects. |
| 1.4.1 Use of Color | Wrong files have a thicker border and a message. While dragging, the border changes from dashed to solid. |
| 1.4.3 / 1.4.11 Contrast | Text has at least 4.5:1 contrast, and borders and the focus ring at least 3:1, in light and dark themes. |
| 1.4.10 Reflow | Everything fits a 320px wide page. Long names wrap and are never cut. |
| 1.4.12 Text Spacing | Nothing is clipped with increased line, letter and word spacing. |
| 2.1.1 / 2.1.2 Keyboard, No Keyboard Trap | Choosing and removing are native buttons. |
| 2.4.3 Focus Order | Removing a file never loses focus. |
| 2.4.7 Focus Visible | The focused button shows a ring, also in Windows high contrast mode. |
| 2.5.3 Label in Name | The name of every button starts with its visible text, so voice control finds it. |
| 2.5.7 Dragging Movements | The button does everything that dropping does. |
| 2.5.8 Target Size | Each button is at least 44 × 44px. |
| 3.3.1 / 3.3.3 Error Identification and Suggestion | Each wrong file says what is wrong and the limit. Name the accepted types in `text-type`. |
| 3.3.2 Labels or Instructions | A visible label, and a hint for the types and the size. |
| 4.1.2 Name, Role, Value | Native buttons in a `role="group"`. |
| 4.1.3 Status Messages | Added, removed and ignored files are announced without moving focus. |

It also adapts to Windows high contrast mode (`forced-colors`), has no animations, and follows the direction of right-to-left pages.

### Known limitations

- **External labels do not reach the inner button.** A `<label for>` or `aria-labelledby` outside the component names the element but not the group inside its shadow root. Use the `label` attribute, and `hint` instead of `aria-describedby`.
- **Going back in history can empty the list.** Only Chromium gives the files back when the page has to load again. Firefox does not restore any file field, and Safari only restores the native one.
- **Files dropped outside the component** belong to the page. Chromium opens them in a new tab, but Firefox replaces the page. See [how to prevent it](#files-dropped-outside-the-field). Safari is not checked.
- **"Required" is part of the description.** The ARIA attributes for required and invalid fields do not apply to buttons, so screen readers read a text instead.

### Testing

Every change runs the automated suite in Chromium, Firefox and WebKit: choosing, dropping, removing, focus, screen reader attributes and announcements, every error message and notice, form submission and reset, contrast of the default colors in both themes, high contrast, right-to-left pages, narrow containers, text spacing, and an [axe-core](https://github.com/dequelabs/axe-core) scan.

Manual testing:

| What | Browser | Result |
| --- | --- | --- |
| Choosing with the native picker | Chromium, Firefox, WebKit (Windows) | Passed, with a script on the demo of this page. |
| Dropping files and folders | Brave, Firefox, Edge (Windows) | Passed, by hand from the file explorer. |
| Keyboard only | Chromium, Firefox (Windows) | Passed, with real key presses sent by a script. |
| 200% and 400% zoom, 320px width, text spacing | Chromium | Passed. Checked at 640px and 320px wide (the width 200% and 400% zoom leave on a 1280px screen) and with the WCAG 1.4.12 text spacing override: nothing in the component is clipped or goes out of the page. |
| High contrast mode | Edge (Windows) | Not tested yet. Passed in Chromium with emulated `forced-colors`. |
| NVDA | Firefox, Brave (Windows) | Not tested yet |
| Photo library, camera and files | Safari (iOS) | Not tested yet |
| VoiceOver | Safari (iOS) | Not tested yet |

The full specification is in the [design document](https://github.com/caicesardev/teselia/blob/main/design/file.md#5-accessibility-specification).
