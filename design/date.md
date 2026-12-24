# `@teselia/date` — design document

| | |
| --- | --- |
| **Status** | Approved on 2026-12-24 |
| **Date** | 2026-12-24 |
| **Target release** | `1.0.0` on 2027-01-20. **Released on 2026-12-24.** |
| **Custom element** | `<tes-date>` |

An accessible input for a date people already know or can read from a document: a date of birth, the expiry date of an ID card, the date of an invoice. It is a group of three short text fields (day, month and year) that submits one ISO date to any native `<form>`.

This document records the decisions taken before writing code, the options that were considered and why they were discarded. If a decision changes during implementation, update this file in the same pull request.

---

## 1. Goals and non-goals

### Goals

- **WCAG 2.2 AA by default**, including **1.3.5 Identify Input Purpose**: a date of birth exposes the `bday-*` autofill tokens.
- **Keyboard-first.** People type the date. Focus only moves when they move it.
- **Right for the reader's language.** The order of the fields and their names follow the page language, with no locale data to ship.
- **Errors that help.** Each message says what is wrong and leads to the field to fix.
- **Framework-agnostic native form citizen**, like phone and OTP.
- **Small.** No runtime dependency besides Vue. Bundle size is measured and published.

### Non-goals (for the whole component, not only v1)

- **Choosing a date** (an appointment, a flight). People need to see weekdays and availability, which is a calendar: a different component.
- Date ranges, times and time zones.
- Calendars other than the Gregorian one.

---

## 2. Decisions

### D1. Tag name: `<tes-date>`, package `@teselia/date`

- Short, and next to `<input type="date">` its purpose is obvious.
- Registered on import, with a `define(tagName = 'tes-date')` export for collisions (phone D1).

**Discarded:** `<tes-birthdate>` (too narrow: it also covers expiry and issue dates) and `<tes-date-input>` (every component in the suite is an input).

### D2. Three text fields, no calendar

- Three `<input type="text" inputmode="numeric">` inside a `role="group"` named by the visible label. Each field has its own visible label.
- **Why.** For a known date, typing eight digits is faster than moving through months and years. This is also the pattern the [GOV.UK Design System](https://design-system.service.gov.uk/components/date-input/) recommends for dates people already know.
- The fields look like the other Teselia controls. Their width hints at the expected digits: two, two and four.
- No placeholders: they disappear while typing and are easily mistaken for a value. An example goes in `hint`.

**Discarded:**

- **`<input type="date">`.** The picker, the keyboard model and the validation messages belong to the browser and cannot be styled or worded. Pages that want it do not need a component.
- **One field with a mask** (`dd/mm/yyyy`). The caret jumps over separators, correcting the middle is awkward, and screen readers read the mask characters.
- **`type="number"`.** It has spin buttons, changes with the wheel, and drops the text it cannot parse, so the component could not explain the error.
- **Three `<select>`.** A list of 100 years is slow to use.

### D3. Order and names of the fields come from the page language

- The order comes from `Intl.DateTimeFormat().formatToParts()`: day, month, year in Spanish; month, day, year in `en`; year, month, day in Japanese, Swedish or Hungarian. The DOM order always matches the visual order.
- The names come from `Intl.DisplayNames` with `type: 'dateTimeField'` ("Día", "Mes", "Año"), with the first letter in upper case (except in Georgian, whose capitals are not used that way). `text-day`, `text-month` and `text-year` override them.
- The language is resolved like in phone: the closest `lang`, then the document, then the browser. `use-locale` and `resolveLocale` move to `packages/shared`, since this is their second user.
- ⚠️ **`lang="en"` means US order.** A British page that says `en` instead of `en-GB` would show the month first. The visible field names keep it understandable, but the page needs a way out: `order="dmy"`, `"mdy"` or `"ymd"`.
- ⚠️ **The calendar is always Gregorian**, passed explicitly to `Intl`. Otherwise `fa-IR` formats years as 1405 and `th-TH` as 2569, while the value is an ISO date.
- ✅ Checked before writing this: Chromium, Firefox and WebKit return the same order and names for `es`, `en`, `en-GB`, `de`, `ja`, `sv`, `ar`, `fa-IR`, `th-TH`, `fr-CA` and `hu`.

### D4. Focus never moves by itself

- Completing the day does not jump to the month, and `Backspace` in an empty field does not jump back.
- **Why.** People who look at the keyboard press `Tab` out of habit and end up skipping a field. With a screen reader, the jump interrupts the reading of what was typed. GOV.UK says it plainly: never do it.
- `←` and `→` move the caret inside the field, as in any text field.

### D5. What can be typed

- Only digits, up to two for the day and the month and four for the year. Full-width and Arabic-Indic digits become ASCII, with the function OTP already has (it moves to `packages/shared`).
- **No `maxlength`** (OTP D4): it cuts pasted text before the component sees it. Normalization cuts instead.
- A rejected key is announced once typing pauses, `text-invalid-character`, like in OTP.
- `3` and `03` are both valid. The fields never rewrite what was typed; only the value is padded.
- **Pasting a whole date fills the three fields**, from any of them. ISO dates (`1990-12-25`) are always year, month, day. Dates with separators (`25/12/1990`, `25.12.1990`) follow the order of the fields. If only one reading is a real date, as in `12/25/1990`, that one wins. Anything ambiguous or incomplete is treated as a paste into the current field. The date it filled in is announced in full, so people can check the day and the month.

**Month names are out of v1.** GOV.UK recommends accepting "january" or "jan", because in its research people typed names and then got an error. Here a letter is rejected and explained while typing, not after submitting, and phones show a numeric keypad. Accepting them needs names and abbreviations per language, so it can come in `1.x` if people ask.

### D6. The year has four digits, and the component never guesses

- `90` is an error ("The year must have 4 digits"), not 1990. For an expiry date `30` is the future and for a birth date it is the past, and a wrong guess is a wrong date that nobody notices.
- Years from `1000` to `9999` are accepted. `0090` counts as incomplete.

### D7. Value

- The form value is `YYYY-MM-DD` when the three fields make a real date, and empty otherwise. It is the format of `<input type="date">`, so a server needs no change.
- **A partial or impossible date is invalid even when the field is not `required`**, with `badInput`, like the native control. An empty, optional field is valid.
- `value` accepts an ISO date or `''`. Anything else (`2026-02-31`) becomes `''`, with a console warning in development.
- The three raw texts are the restore state, so going back in history also brings a partial date back.
- No `valueAsDate`: it returns UTC midnight, which is the previous day in America when formatted in local time. The docs show how to parse the string safely.

### D8. Errors

One message at a time, checked in this order:

| Case | Validity | Default text | Marked fields |
| --- | --- | --- | --- |
| Empty and `required` | `valueMissing` | `Enter the date` | All |
| Some fields empty | `badInput` | `Enter the {fields}` ("Enter the month and year") | The empty ones |
| Month out of 1–12 | `badInput` | `The month must be between 1 and 12` | Month |
| Year without 4 digits | `badInput` | `The year must have 4 digits` | Year |
| Day that does not exist | `badInput` | `The day must be between 1 and {max}` (28 to 31, for that month) | Day |
| Before `min` | `rangeUnderflow` | `The date must be {min} or later` | All |
| After `max` | `rangeOverflow` | `The date must be {max} or earlier` | All |
| `setCustomValidity` | `customError` | The message | All |

- `{fields}` is joined with `Intl.ListFormat`, and `{min}` and `{max}` are formatted with `Intl.DateTimeFormat`, both in the page language.
- **Errors wait until focus leaves the group.** Moving from day to month must not say that the month is missing.
- `focus()` and the validity anchor go to the first marked field. The anchor is enough for submit and `reportValidity()`: the three browser engines focus it, also inside the shadow root.
- The browser's own validation bubble is kept, like in phone and OTP: it is part of what moves focus to the field.
- `setCustomValidity` errors are cleared by the next edit, like in OTP (D6).

### D9. Autofill

- `autocomplete="bday"` on the element sets `bday-day`, `bday-month` and `bday-year` on its fields. Without it, the fields get `off`, because an expiry date must not be filled with a birthday.
- WCAG 1.3.5 (AA) requires the purpose to be exposed when the date is the user's own birthday. The component cannot know that, so the docs say so in the first example.
- **The fields stay in the shadow DOM**, like phone and OTP. The spike (#157) tested Chromium and Firefox on Windows:
  - Neither stores a birthday. They remember the day, the month and the year as separate form history entries, so page fields would not get the whole date filled either.
  - Firefox does not remember what is typed inside a shadow root. That is the only loss found, and it is small next to losing style isolation.
- With `bday`, the inner fields are also named `bday-day`, `bday-month` and `bday-year`. Form history goes by name, so Firefox then suggests inside the component what was typed in other forms. These names are never submitted.
- Not verified: Safari on iOS, which could fill the birthday from the contact card. If manual testing (#170) finds that it fills page fields but not `<tes-date>`, this decision is reviewed.

### D10. Shared code

Moves to `packages/shared`, because a second component needs it: `use-locale` and `resolveLocale` (from phone), and the ASCII digit conversion (from OTP). Both components must pass their tests unchanged. Date arithmetic stays in `packages/date/src/core/`.

---

## 3. v1 scope

### In

- Everything in D1–D10.
- `label` (required), `hint`, `required`, `disabled` (also from a `<fieldset>`), `readonly`, `min`, `max`, `form.reset()`, form state restore, `Enter` to submit.
- Theming with tokens, parts and custom states, `forced-colors`, and RTL pages.
- Docs page with a demo, API tables, examples (HTML, Vue, React), accessibility notes and sizes. npm README, and a row in the root README.
- Unit tests for the date logic, and browser tests in Chromium, Firefox and WebKit with axe.

### Out (explicitly)

- A calendar popup. Month names (D5). Relative limits such as `max="today"`: the page sets the date, and the docs show how.
- Partial dates as a value (only month and year, for a payment card).

---

## 4. Public API

### 4.1 Attributes and properties

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label and accessible name of the group. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| `value` | `defaultValue` | `string` | `''` | Initial ISO date. `form.reset()` restores it. |
| — | `value` | `string` | `''` | Current ISO date, or `''`. |
| `hint` | `hint` | `string` | — | Help text, for example where to find the date. |
| `min` / `max` | `min` / `max` | ISO date | — | Limits, both included. |
| `order` | `order` | `'dmy' \| 'mdy' \| 'ymd'` | from the language | Order of the fields. |
| `autocomplete` | `autocomplete` | `'bday' \| 'off'` | `'off'` | See D9. |
| `required` | `required` | `boolean` | `false` | The value must not be empty. |
| `disabled` | `disabled` | `boolean` | `false` | Also inherited from a disabled `<fieldset>`. |
| `readonly` | `readOnly` | `boolean` | `false` | Not editable, still submitted. |

**Texts:** `text-day`, `text-month`, `text-year` (D3), `text-invalid-character`, and one per error in D8: `text-required`, `text-missing`, `text-month-range`, `text-year-digits`, `text-day-range`, `text-min`, `text-max`.

**Read-only properties:** `complete` (the fields make a real date), `form`, `validity`, `validationMessage`, `willValidate`.

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`, `focus()`.

### 4.2 Events

`input` and `change`, bubbling and composed, with `detail: { value, complete }`.

- `input` fires on every user edit, also while the date is partial and the value is still `''`.
- `change` fires when focus leaves the group with a different date, not when moving between its fields.
- Setting `value` from code fires neither.

### 4.3 Theming

- The shared `--tes-*` tokens. No new ones.
- Parts: `field`, `label`, `group`, `segment` (one field with its name), `segment-label`, `input`, `hint`, `error`. `day`, `month` and `year` are added next to `segment` and `input`.
- States: `:state(invalid)`, `:state(complete)`, `:state(empty)`.

---

## 5. Accessibility specification

### 5.1 WCAG 2.2 AA criteria that shape the design

| Criterion | How it applies |
| --- | --- |
| 1.3.1 Info and Relationships | A named group with three labelled fields. Hint and error are linked to the group. |
| 1.3.2 Meaningful Sequence / 2.4.3 Focus Order | The DOM order is the visual order in every language. |
| 1.3.5 Identify Input Purpose | `autocomplete="bday"` (D9). |
| 1.4.1 Use of Color | Wrong fields get a thicker border, and the message names them. |
| 1.4.10 Reflow | The three fields fit in 288px, and wrap with large text. |
| 2.5.8 Target Size | Each field is 2.75rem tall. |
| 3.2.2 On Input | Focus never moves by itself (D4). |
| 3.3.1 / 3.3.3 Error Identification, Suggestion | Messages say what is wrong and the valid range (D8). |
| 3.3.2 Labels or Instructions | Visible group label and field names. |
| 4.1.2 Name, Role, Value | Native inputs in a `role="group"`. |
| 4.1.3 Status Messages | Rejected keys and errors are announced politely. |

### 5.2 Keyboard

Three native text fields. `Tab` and `Shift+Tab` move between them, `Enter` submits the form, and everything else is the platform's own behavior. `↑` and `↓` do nothing: they are not spin buttons.

### 5.3 Screen readers

- Entering the group reads its label, then the field: "Date of birth, group, Day, edit".
- The hint and the error describe the group, so they are not repeated on every field. To check with NVDA: that the description of the group is read when entering it. If it is not, the first field gets it too.
- Only the marked fields have `aria-invalid`.

### 5.4 Manual testing matrix

| What | Browser | OS |
| --- | --- | --- |
| Birthday autofill (spike, §7.1) | Chrome, Firefox, Safari | Windows, iOS |
| Keyboard only | Brave, Firefox | Windows |
| NVDA | Brave, Firefox | Windows |
| High contrast (`forced-colors`) | Edge | Windows |
| Numeric keypad | Safari | iOS |
| 200 % and 400 % zoom, 320 px viewport | Chrome | any |
| VoiceOver (with #27) | Safari | iOS |

---

## 6. Definition of done and plan

### Definition of done for `1.0.0`

- [x] Everything in §3 "In" is implemented.
- [x] The autofill spike is done and D9 is decided.
- [x] Phone and OTP still pass all their tests after the shared code extraction.
- [x] Unit tests cover leap years, days per month, limits, paste formats, orders and digit normalization.
- [x] Browser tests cover typing, paste, focus, errors, events, form lifecycle and theming in Chromium, Firefox and WebKit.
- [x] axe reports zero violations in every rendered state.
- [ ] The manual testing matrix (§5.4) is completed, and results are on the docs page. Released before finishing it, by decision of the maintainer: NVDA, high contrast in Edge and Safari on iOS are open in #170.
- [x] Bundle size measured and published in the README and docs.
- [x] `pnpm pack` succeeds, and the built IIFE was checked in a plain HTML page.
- [x] `@teselia/date@1.0.0` published to npm on 2026-12-24, after explicit approval (#171).

### Order of work

1. Shared code extraction (D10), package and docs scaffold.
2. **Autofill spike** on real devices (§7.1). It decides shadow or light DOM, so it goes before the field.
3. Date logic in `core/`: parsing, days per month, limits, paste formats.
4. Fields: order and names, typing, paste, value.
5. Validation, events, form lifecycle, announcements.
6. Theming, `forced-colors`, RTL, reflow.
7. Docs page, demo, README.
8. Manual testing and release.

---

## 7. Open questions

1. **Does Safari on iOS fill the birthday from the contact card, and does it work inside a shadow root?** Chromium and Firefox are answered in D9.
2. **Does NVDA read the description of a group?** See §5.3.
3. **Arabic field names.** `Intl` returns them with mixed articles ("يوم", "الشهر", "السنة"). A native speaker should confirm they read well as labels; `text-*` overrides them meanwhile.
