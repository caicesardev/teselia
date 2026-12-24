# `@teselia/file` — design document

| | |
| --- | --- |
| **Status** | Approved on 2026-12-24 |
| **Date** | 2026-12-24 |
| **Target release** | `1.0.0` on 2027-01-27. **Released on 2026-12-25.** |
| **Custom element** | `<tes-file>` |

An accessible field to attach files to a form: a CV, photos of a damaged parcel, the scan of an ID card. It has a button that opens the file picker of the system, an area to drop files on, and the list of the chosen files, each with its own button to remove it. The files are submitted with any native `<form>`.

This document records the decisions taken before writing code, the options that were considered and why they were discarded. If a decision changes during implementation, update this file in the same pull request.

---

## 1. Goals and non-goals

### Goals

- **WCAG 2.2 AA by default.** Dropping is always optional, focus is never lost, and every change to the list is announced.
- **Every word can be translated.** The native control shows "Choose Files" and "No file chosen" in the language of the browser, not of the page.
- **Nobody loses a file without noticing.** Choosing again adds files instead of replacing them, and a file that will not be accepted says so before the form is sent.
- **Framework-agnostic native form citizen**, like phone, OTP and date.
- **Small.** No runtime dependency besides Vue. Bundle size is measured and published.

### Non-goals (for the whole component, not only v1)

- **Uploading.** The component sends nothing and has no progress bars, retries or upload URLs. The files travel with the form, or the page sends them.
- **Editing or converting files**: cropping, compressing, turning HEIC into JPEG.
- **Checking the content.** The component looks at the name, type and size of a file, and never reads it. Security checks belong to the server.

---

## 2. Decisions

### D1. Tag name: `<tes-file>`, package `@teselia/file`

- Short, and next to `<input type="file">` its purpose is obvious.
- Registered on import, with a `define(tagName = 'tes-file')` export for collisions (phone D1).

**Discarded:** `<tes-upload>` and `<tes-file-upload>`. The component does not upload anything.

### D2. A real button in front of a hidden native input

- A `<button type="button">` opens the picker by calling `click()` on an `<input type="file" hidden>`. The picker, the photo library and the camera of a phone are the native ones.
- The component is form-associated, with a shadow root, like phone, OTP and date. There is no autofill to protect, so nothing asks for the light DOM of password (password D2).
- **Why not the native control on screen.** Its texts cannot be changed, and [GOV.UK](https://design-system.service.gov.uk/components/file-upload/) reports that Dragon users cannot activate it by voice.
- ✅ Checked: a click on the button opens the picker in Chromium, Firefox and WebKit, and the validity anchor focuses the button in the three.
- ⚠️ The input is emptied after each selection. Otherwise, choosing a file that was just removed would not fire `change`.

**Discarded:** the native input, transparent, on top of a styled button. It keeps the native semantics, but screen readers still read "Choose Files, No file chosen" in the language of the browser.

### D3. `required` and errors are read as part of the description

- `aria-required` and `aria-invalid` do not apply to a button or to a group in ARIA 1.2, so they cannot be used here.
- Instead, the description of the button includes a visually hidden "Required", the hint and the visible error. The group is named by the label, and the button is named "Choose files, Photos of the damage": its visible text goes first, so voice control finds it (WCAG 2.5.3).

### D4. Choosing again adds, and one file replaces

- With `multiple`, every selection or drop **adds** to the list. In the native control the second selection silently deletes the first one, and files from two folders cannot be combined.
- Without `multiple`, a new file replaces the current one, as people expect from a single slot.
- The button says which of the two will happen: "Choose files" becomes "Add more files", and "Choose file" becomes "Replace file".
- **A file that is already in the list is not added twice.** Two files are the same when their name, size and modification date match. A notice says so (D8).
- Files keep the order in which they were added.

### D5. A file with a problem stays in the list, and the form is not sent

- The file is shown in the list with its error next to it, and the element is invalid until the person removes it.
- **Why.** If the component dropped it and kept only the good ones, a person who adds ten photos could send nine without noticing. It is the same rule as a partial date (date D7): what people gave is never discarded in silence.
- `accept`, `max-size` and `max-files` are checked for every file, also for chosen ones: the "All files" option of the picker goes around `accept`, and dropping goes around it too.

**Discarded:** leaving the wrong files out with a message. It is one click less for the person, but the message is easy to miss and the form can be sent without the file.

### D6. When a file matches `accept`

`accept` has the native syntax: extensions (`.pdf`), types (`application/pdf`) and groups (`image/*`).

- A file is accepted when its extension or its type matches any of the entries, ignoring case.
- A file is rejected when it matches none of them, **except when it has no type and `accept` contains types or groups**. Then the component cannot know, and accepts it.
- **Why.** The type comes from the operating system and is often empty:

  | File, on Windows | Chromium | Firefox | WebKit |
  | --- | --- | --- | --- |
  | `photo.heic` | empty | empty | empty |
  | `notes.md` | `text/markdown` | empty | empty |
  | `letter.docx` | its type | its type | empty |
  | `data.csv` | `text/csv` | `text/csv` | empty |

  Rejecting a valid iPhone photo leaves the person with no way out. Accepting a wrong file only delays the error, because the server has to check it anyway.
- The docs recommend writing both the types and the extensions, like the HTML standard does, and checking the content on the server.

### D7. Size and number of files

- `max-size` is the largest size of each file, **in bytes**. It is what servers use, and it avoids asking whether `5MB` means 5,000,000 or 5,242,880.
- Sizes are shown with `Intl.NumberFormat` in the page language: "5,2 MB" in Spanish, "5.2 م.ب" in Arabic. 1 MB is 1,000,000 bytes.
- **The size of a file is rounded up and the limit is rounded down**, to one decimal. A file that is too big by a few bytes never reads the same as the limit.
- `max-files` is the largest number of files, only with `multiple`. Without it there is no limit.
- An empty file (0 bytes) is an error. It is almost always a failed copy or a cloud file that was never downloaded.
- There is no limit for all the files together in v1 (§3).

### D8. Dropping

- The whole component is the drop area, so it is easy to hit. The button is always there, and dropping does nothing that the button cannot do.
- The dashed border and "or drop them here" are only shown when the device has a mouse or a similar pointer. On a phone they would be noise.
- While files are over the component, the border changes from dashed to solid and thicker, not only its color, and `:state(dragging)` is set. Dragging text or a link does nothing.
- When a drop cannot be used at all, nothing is added and a **visible notice** says why, until the next action:
  - Several files without `multiple`: "Only one file can be added". Keeping the first one would be a guess.
  - A folder: "Folders cannot be added". Browsers deliver a folder as a file with no type and no content, so it has to be detected through `webkitGetAsEntry()`. Files dropped together with it are added.
- A drop outside the component belongs to the page. ✅ Checked: Chromium opens the file in a new tab and the form keeps its data, but Firefox replaces the page. The component does not touch the rest of the page, so the docs list it as a limitation.

### D9. Removing

- Each file has a button with the visible text "Remove" and the accessible name "Remove cv.pdf". An icon alone would need a guess.
- **Focus is never lost.** After removing, it goes to the button of the next file, then to the previous one, and to the main button when the list is empty.
- There is no confirmation and no undo: adding the file again takes the same effort.

### D10. Value

- `files` is an array of `File`, empty when there are none. It can be set from code with an array or a `FileList`. It includes the files with errors, so the page sees what the person sees.
- There is no `value`. The native one is `C:\fakepath\cv.pdf`, which is only useful by mistake. This also means that `v-model` does not work, as with the native input: the docs show `@change`.
- The form gets one entry per file under `name`. ✅ Checked in the three engines, with `FormData` and with a native `multipart/form-data` submission.
- **With no files there is no entry.** The native control submits an empty, nameless file instead, which servers have to tell apart from a real one.
- ⚠️ A native `<form>` needs `enctype="multipart/form-data"`. Without it only the names are sent, like with the native control. The first example of the docs includes it, with a warning.
- **Going back in history.** ✅ Checked, without the page cache: only Chromium gives the files back to a custom element. Firefox restores no file field at all, and WebKit restores the native one but not ours. The docs say so.

### D11. Errors

| Case | Validity | Default text | Where |
| --- | --- | --- | --- |
| `setCustomValidity` | `customError` | The message | Component |
| No files and `required` | `valueMissing` | `Choose a file` / `Choose at least one file` | Component |
| More files than `max-files` | `tooLong` | `Choose no more than {max} files` | Component |
| Empty file | `badInput` | `This file is empty` | File |
| Not in `accept` | `typeMismatch` | `This type of file is not accepted` | File |
| Bigger than `max-size` | `rangeOverflow` | `The file must be {max} or smaller` | File |

- The component shows one message at a time, checked in this order. Each file also shows only one error, in the same order.
- When the problem is in the files and there is more than one, the component message is `Remove the files with errors`. With a single file, its error is the message of the component and is not repeated.
- **Errors of a file appear as soon as it is added.** Choosing it is a finished action, unlike typing half a date. `required` waits for the submission.
- The validity anchor and `focus()` go to the "Remove" button of the first wrong file, or to the main button.
- The accepted types cannot be put into words from `accept` in every language, so the docs ask to name them in `hint` and in `text-type`: "The file must be a PDF or a photo" (WCAG 3.3.3).
- The browser's own validation bubble is kept, and `setCustomValidity` errors are cleared by the next change, like in the rest of the suite.

### D12. Announcements

- Adding: "Added: cv.pdf, letter.pdf" for up to three files, and "Files added: 12" for more. Reading 12 names is not useful.
- Removing: "Removed: cv.pdf".
- The texts avoid plurals on purpose ("Files added: 12", not "12 files added"), because plural rules differ between languages and the texts are plain attributes.
- Errors and notices are visible and are announced politely when they appear.

---

## 3. v1 scope

### In

- Everything in D1–D12.
- `label` (required), `hint`, `multiple`, `accept`, `max-size`, `max-files`, `required`, `disabled` (also from a `<fieldset>`), `form.reset()`.
- Theming with tokens, parts and custom states, `forced-colors`, and RTL pages.
- Docs page with a demo, API tables, examples (HTML, Vue, React, sending with `fetch`), accessibility notes and sizes. npm README, and a row in the root README.
- Unit tests for the matching, sizes and limits, and browser tests in Chromium, Firefox and WebKit with axe.

### Out (explicitly)

- **Image previews.** Useful for photos, but they need memory handling and an alternative text that the component does not have. First candidate for `1.1`.
- **Pasting files** (a screenshot with `Ctrl+V`). It needs a place to paste on, and a page can listen to `paste` and set `files`. Second candidate.
- A limit for all the files together, choosing folders, reordering, and `capture`, which forces the camera and hides the photo library.
- `readonly`: the native file input does not support it either.

---

## 4. Public API

### 4.1 Attributes and properties

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label and accessible name of the group. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| — | `files` | `File[]` | `[]` | The chosen files. |
| `hint` | `hint` | `string` | — | Help text: which files are accepted, and how big. |
| `multiple` | `multiple` | `boolean` | `false` | Accepts more than one file. |
| `accept` | `accept` | `string` | — | Extensions and types, like in the native input. |
| `max-size` | `maxSize` | `number` | — | Largest size of each file, in bytes. |
| `max-files` | `maxFiles` | `number` | — | Largest number of files, with `multiple`. |
| `required` | `required` | `boolean` | `false` | At least one file. |
| `disabled` | `disabled` | `boolean` | `false` | Also inherited from a disabled `<fieldset>`. |

**Texts.** Where there are two, the second one is used with `multiple`.

| Attribute | Default |
| --- | --- |
| `text-choose` | `Choose file` / `Choose files` |
| `text-choose-more` | `Replace file` / `Add more files` |
| `text-drop` | `or drop it here` / `or drop them here` |
| `text-remove` | `Remove` |
| `text-remove-file` | `Remove {file}` (accessible name) |
| `text-is-required` | `Required` (only for screen readers) |
| `text-added`, `text-added-many` | `Added: {files}`, `Files added: {count}` |
| `text-removed` | `Removed: {file}` |
| `text-duplicate` | `Already in the list: {files}` |
| `text-one-file` | `Only one file can be added` |
| `text-folder` | `Folders cannot be added` |
| `text-required`, `text-max-files`, `text-empty`, `text-type`, `text-max-size`, `text-file-errors` | See D11 |

`{files}` is joined with `Intl.ListFormat` in the page language.

**Read-only properties:** `form`, `validity`, `validationMessage`, `willValidate`.

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`, `focus()`.

### 4.2 Events

`input` and `change`, bubbling and composed, with `detail: { files }`. Both fire after every change made by the person, one after the other, like in the native control. Closing the picker without choosing, or setting `files` from code, fires neither.

### 4.3 Theming

- The shared `--tes-*` tokens. No new ones.
- Parts: `field`, `label`, `area`, `button`, `drop-text`, `hint`, `error`, `notice`, `list`, `file`, `file-name`, `file-size`, `file-error`, `remove`.
- States: `:state(invalid)`, `:state(empty)`, `:state(dragging)`.
- The element is as wide as its container, up to `32rem`, so its width does not change when files are added.
- Long names wrap and are never cut: the end of a name is often what tells two files apart. Names are isolated (`<bdi>`), so an Arabic name does not reorder its own size.

---

## 5. Accessibility specification

### 5.1 WCAG 2.2 AA criteria that shape the design

| Criterion | How it applies |
| --- | --- |
| 1.3.1 Info and Relationships | A named group, a real list, and errors linked to the button they affect. |
| 1.4.1 Use of Color | Wrong files have a message, and the drop area changes its border style. |
| 1.4.10 Reflow | Names wrap, and everything fits in 288px. |
| 2.1.1 Keyboard | Choosing and removing are native buttons. |
| 2.4.3 Focus Order | Focus moves to a predictable place after removing (D9). |
| 2.5.3 Label in Name | The visible text of every button starts its accessible name. |
| 2.5.7 Dragging Movements | Dropping always has the button as an alternative (D8). |
| 2.5.8 Target Size | The buttons are 2.75rem tall. |
| 3.3.1 / 3.3.3 Error Identification, Suggestion | Each wrong file says what is wrong and the limit (D11). |
| 3.3.2 Labels or Instructions | Visible label, and a hint for types and size. |
| 4.1.2 Name, Role, Value | Native buttons, with "Required" and errors in the description (D3). |
| 4.1.3 Status Messages | Added, removed and ignored files are announced (D12). |

### 5.2 Keyboard

`Tab` goes through the main button and then the "Remove" button of each file. `Enter` and `Space` activate them. Unlike in the text components, `Enter` does not submit the form, because here it activates a button.

### 5.3 Screen readers

- Entering reads: "Photos of the damage, group, Choose files, Photos of the damage, button, Required, JPG or PNG, up to 5 MB each".
- Each file reads as "List with 2 items, damage.jpg, 1.2 MB, Remove damage.jpg, button", followed by its error if it has one.
- To check with NVDA: that the announcement of the added files is not cut when the picker closes and focus returns to the button. If it is, it waits longer.

### 5.4 Manual testing matrix

| What | Browser | OS |
| --- | --- | --- |
| Keyboard only | Brave, Firefox | Windows |
| Dropping files and folders from the file explorer | Brave, Firefox, Edge | Windows |
| NVDA | Brave, Firefox | Windows |
| High contrast (`forced-colors`) | Edge | Windows |
| Photo library, camera and files, with a HEIC photo | Safari | iOS |
| 200 % and 400 % zoom, 320 px viewport | Chrome | any |
| VoiceOver (with #27) | Safari | iOS |

---

## 6. Definition of done and plan

### Definition of done for `1.0.0`

- [x] Everything in §3 "In" is implemented.
- [x] Unit tests cover `accept` with empty types, size rounding, duplicates and limits.
- [x] Browser tests cover choosing, dropping, removing with focus, errors, notices, events, form lifecycle and theming in Chromium, Firefox and WebKit.
- [x] axe reports zero violations in every rendered state.
- [ ] The manual testing matrix (§5.4) is completed, and results are on the docs page. Released before finishing it, by decision of the maintainer: NVDA, high contrast in Edge and Safari on iOS are open in #195.
- [x] Bundle size measured and published in the README and docs.
- [x] `pnpm pack` succeeds, and the built IIFE was checked in a plain HTML page.
- [x] `@teselia/file@1.0.0` published to npm on 2026-12-25, after explicit approval (#196).

### Order of work

1. Package and docs scaffold.
2. File logic in `core/`: `accept`, sizes, limits, duplicates.
3. The button, the picker and the list, with adding, replacing and removing.
4. Dropping, notices and announcements.
5. Value, validation, events and form lifecycle.
6. Theming, `forced-colors`, RTL, reflow.
7. Docs page, demo, README.
8. Manual testing and release.

---

## 7. Open questions

1. **Does Safari on iOS give a type to a HEIC photo, or convert it to JPEG?** D6 accepts it either way, but the docs should say what the server receives.
2. **What does Safari do with a file dropped outside?** ✅ Answered for Chromium (new tab) and Firefox (replaces the page) (D8). Safari on macOS is not checked.
   - **How can a page prevent it in Firefox?** Canceling `dragover` and `drop` on `window`, with `dropEffect = 'none'`, works in Chromium with a real file. In Firefox it canceled simulated events, but the page was still replaced in a manual test, so the docs do not recommend it.
3. **Folders in Safari.** Automated tests can only drop a real folder in Chromium. ✅ Checked by hand from the file explorer in Brave, Firefox and Edge. Safari on macOS is not checked.
