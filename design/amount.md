# `@teselia/amount` — design document

| | |
| --- | --- |
| **Status** | Approved on 2026-12-25 |
| **Date** | 2026-12-25 |
| **Target release** | `1.0.0` on 2027-02-10. **Released on 2026-12-25.** |
| **Custom element** | `<tes-amount>` |

An accessible input for an amount of money in one known currency: a rent, an invoice, a donation, a bid. It is one text field with the currency next to it. People type the amount the way they are used to, and the form always submits the same plain format, such as `1234.50`.

This document records the decisions taken before writing code, the options that were considered and why they were discarded. If a decision changes during implementation, update this file in the same pull request.

---

## 1. Goals and non-goals

### Goals

- **Never a wrong amount.** `1.234` and `1,234` mean different things in different countries. When a text has two reasonable readings, the component says so instead of choosing one.
- **WCAG 2.2 AA by default.** The currency is part of the accessible name, not only a symbol on the screen.
- **Right for the reader's language.** Separators, grouping and the place of the symbol follow the page language, with no locale data to ship.
- **The same value in every browser**, exact, and easy to send to a server.
- **Framework-agnostic native form citizen**, like the other components.
- **Small.** No runtime dependency besides Vue. Bundle size is measured and published.

### Non-goals (for the whole component, not only v1)

- Choosing the currency, or converting between currencies.
- Quantities, percentages and measurements. They look similar but have other rules (steps, units, negative values).
- Calculations inside the field (`12+5`).

---

## 2. Decisions

### D1. Tag name: `<tes-amount>`, package `@teselia/amount`

- Registered on import, with a `define(tagName = 'tes-amount')` export for collisions (phone D1).

**Discarded:** `<tes-money>` (the field asks for an amount, and that is the word forms use) and `<tes-currency>` (it sounds like a currency selector).

### D2. One text field, not `type="number"`

`<input type="text" inputmode="decimal">`. The native number field was tested with an English browser, typing in an empty field:

| Typed | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| `12,50` | ⚠️ `1250` | Error, empty value | `12.50` |
| `1.234,50` | ⚠️ `1.23450` | Error, empty value | ⚠️ `1.23450` |
| `1e5` | `1e5` | `1e5` | `1e5` |

- **The first row is the reason for this component**: an amount one hundred times bigger, with no warning.
- In Chromium the mouse wheel also changes the value of a focused field (100 became 99), and no engine groups the thousands.
- The [GOV.UK Design System](https://design-system.service.gov.uk/components/text-input/#avoid-using-inputs-with-a-type-of-number) advises against it for the same reasons.
- `↑`, `↓` and the wheel do nothing: nobody wants to change a rent by accident.

**Discarded:** two fields, one for the whole part and one for the decimals. It breaks pasting, and people do not think of an amount as two numbers.

### D3. Nothing typed is filtered

- Letters, signs and symbols are not blocked. If the text cannot be read as an amount, it stays as it is, with an error that explains it.
- **Why, when date and OTP do filter.** Removing a character from an amount makes another valid amount: `-50` would become `50`, and `1e5` would become `15`. A visible error is always better than a wrong number.
- There is no `maxlength`, for the same reason: it cuts a pasted amount.

### D4. How a text is read

The text is read as a whole, never character by character. Two reasons make this necessary:

- People paste amounts written in other countries.
- ✅ Checked: with the Spanish keyboard layout of Windows, **the decimal key of the numeric keypad types a point**, although Spanish uses a comma. `12.50` has to work there.

First, the symbol or code of the field's own currency is removed. `EUR 1 234,50` is fine; another currency is an error. Arabic digits and separators are understood, and spaces and apostrophes can only separate thousands: `12 50` is an error, not 1250. Then:

| Points and commas | Reading | Example, in Spanish with EUR |
| --- | --- | --- |
| None | Whole amount | `1234` → 1234 |
| Both | The last one is the decimal separator | `1,234.50` → 1234.50 |
| The same one, several times | Thousands | `1,234,567` → 1234567 |
| One, with 1 or 2 digits after it | Decimals | `12.50` → 12.50 |
| One, with exactly 3 digits after it | Thousands **only if it is the thousands separator of the page** | `1.234` → 1234 |
| | Otherwise, an error | `1,234` → "Use up to 2 decimals" |
| One, with more digits | An error | `1.2345` |

- Groups have to be well formed. `1.23.4` is an error, and the Indian `12,34,567` is valid.
- If the page's language uses neither mark that way, as with `1.234` in French, the text is ambiguous and the error asks for the amount without thousands separators.
- **Currencies with three decimals** (Kuwait, Tunisia…) have one more ambiguous case: `1.234` could be one dinar and a bit, or a thousand. The page's decimal separator is read as decimals, and anything else is an error.
- **Decimals are never rounded.** `12.345` euros is an error, not `12.35`.

**Discarded:** following only the page's language. `12.50` would be 1250 in a Spanish page, and that is a mistake people make every day with the numeric keypad.

### D5. The amount is formatted when leaving the field

- When focus leaves and the text can be read, it is rewritten in the format of the page: `1234567.5` becomes `1.234.567,50`. This is also how people see what was understood, before sending the form.
- **While typing, nothing is added or moved.** Grouping on every key makes the caret jump, makes screen readers repeat the field, and would turn a hand-written `1.234` into `1,234` halfway.
- **The thousands separators go away with the first edit.** If they stayed, deleting the end of `1.234,50` would leave `1.23`, which is a different amount. The caret stays between the same digits, and `Backspace` next to a separator deletes the digit before it.
  - ✅ Tested in the three engines. Removing them on focus moves the caret by one digit on a click, in Chromium and WebKit. Removing them on `beforeinput` loses the first key in WebKit. So it is done on `input`, with a pure function that compares the text before and after, like phone does with its own formatting.
- A text with an error is never rewritten.
- The grouping comes from `Intl.NumberFormat`, with its own rules: Spanish writes `1234,50` without a separator and groups from `12.345,00`, and India groups by two. Digits are always `0`–`9`, so what is shown matches what the keyboard types.

### D6. The currency

- `currency` is an ISO 4217 code and is **required**. Without a valid one there is a console warning in development, and the field works with two decimals and no symbol.
- The symbol is shown inside the box, before or after the amount, as `Intl` says for the page's language: `$1,234.50`, `1234,50 €`, `€ 1.234,50` in Dutch. It is the full symbol (`US$` in Spanish), not the short one, because `$` alone is also Mexico, Chile and others.
- **The name of the currency is part of the accessible name**: "Monthly rent, euro". Screen readers skip or misread symbols, so the symbol is hidden from them. The name comes from `Intl.DisplayNames`, and `text-currency` overrides it.
- ⚠️ **The number of decimals does not come from `Intl`.** ✅ Checked with every currency each engine knows: Chromium disagrees with Firefox and WebKit in 18 of them. The Hungarian forint, the Colombian peso and the Indonesian rupiah have 0 decimals in Chromium and 2 in the others, and the Iraqi dinar 0 and 3. The same form would send different values.
- So the component ships its own list, from ISO 4217: about 25 currencies that do not have 2 decimals. `decimals` overrides it, for example `decimals="0"` when a form only wants whole euros or forints.

### D7. Value

- A string with a point and always the decimals of the currency: `1234.50`, `1234` for yen, `1234.500` for Kuwaiti dinars. It is empty when the text cannot be read.
- **It is a string, not a number**, so it never has rounding errors. Because the decimals are always there, payment services that want cents get them by removing the point: `Number(value.replace('.', ''))`. The docs show it.
- Up to 15 digits, decimals included. Beyond that, JavaScript numbers stop being exact. A longer amount gets the error of `max`.
- `value` accepts the same format, with fewer decimals or a number too: `12.5` becomes `12.50`. An amount with more decimals than the currency has stays visible, with its error. Anything else becomes `''`, with a console warning in development.
- If `currency`, `decimals` or the page's language changes, the amount is written again from its value, never read again from the text. If it does not fit any more (`12.50` in yen), the text stays, with its error.
- The raw text is the restore state, so going back in history also brings an unfinished amount back.

### D8. Errors

One message at a time, checked in this order. Errors wait until focus leaves the field.

| Case | Validity | Default text |
| --- | --- | --- |
| Empty and `required` | `valueMissing` | `Enter the amount` |
| Negative | `badInput` | `The amount cannot be negative` |
| Ambiguous (D4) | `badInput` | `Enter the amount without thousands separators` |
| Too many decimals | `badInput` | `Use up to {decimals} decimals` / `Enter the amount without decimals` |
| Anything else that cannot be read | `badInput` | `Enter an amount, such as {example}` |
| Below `min` | `rangeUnderflow` | `The amount must be {min} or more` |
| Above `max` | `rangeOverflow` | `The amount must be {max} or less` |
| `setCustomValidity` | `customError` | The message |

- `{example}`, `{min}` and `{max}` are written in the page's format, and the limits include the currency.
- **Zero is a valid amount.** Forms that need something more use `min="0.01"`.
- An unreadable text is invalid even when the field is not `required`, like in date (D7).
- `setCustomValidity` errors are cleared by the next edit, and the browser's own validation bubble is kept, like in the other components.

### D9. Announcements

- When a separator was interpreted (a pasted amount, or one with thousands), the result is announced politely once: "1234.50 euros", written by `Intl` with the name of the currency. Someone who cannot see the field being formatted needs to know what was understood.
- Plain typing announces nothing.

### D10. Autofill

- `autocomplete` accepts `transaction-amount` or `off`, and is `off` by default: an amount used in one form is rarely right in another.
- `transaction-amount` is in the list of purposes of WCAG 1.3.5, so the docs mention it for payments the person decides, such as a donation or a bid.

### D11. Shared code

`useLocale`, `useAnnouncer`, `useCustomStates`, `useImplicitSubmission` and `toAsciiDigits` already are in `packages/shared`. Nothing else has to move: reading and formatting amounts is only needed here.

---

## 3. v1 scope

### In

- Everything in D1–D11.
- `label` (required), `hint`, `required`, `disabled` (also from a `<fieldset>`), `readonly`, `min`, `max`, `form.reset()`, form state restore, `Enter` to submit.
- Theming with tokens, parts and custom states, `forced-colors`, and RTL pages.
- Docs page with a demo, API tables, examples (HTML, Vue, React, cents for a payment service), accessibility notes and sizes. npm README, and a row in the root README.
- Unit tests for reading, formatting and decimals, and browser tests in Chromium, Firefox and WebKit with axe.

### Out (explicitly)

- **Negative amounts.** Few forms ask for them, and `inputmode="decimal"` shows no minus sign on some phones. It could be an option in `1.x`.
- A currency selector. A page can change `currency` from its own `<select>`, and the docs show how.
- Increment buttons, ranges and sliders.
- Cryptocurrencies, with many more decimals than ISO 4217.

---

## 4. Public API

### 4.1 Attributes and properties

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label. **Required.** |
| `currency` | `currency` | `string` | — | ISO 4217 code, such as `EUR`. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| `value` | `defaultValue` | `string` | `''` | Initial amount. `form.reset()` restores it. |
| — | `value` | `string` | `''` | Current amount, such as `1234.50`, or `''`. |
| `hint` | `hint` | `string` | — | Help text. |
| `min` / `max` | `min` / `max` | `string` | — | Limits, both included. |
| `decimals` | `decimals` | `number` | from the currency | Number of decimals, from 0 to 4. |
| `autocomplete` | `autocomplete` | `'transaction-amount' \| 'off'` | `'off'` | See D10. |
| `required` | `required` | `boolean` | `false` | The value must not be empty. |
| `disabled` | `disabled` | `boolean` | `false` | Also inherited from a disabled `<fieldset>`. |
| `readonly` | `readOnly` | `boolean` | `false` | Not editable, still submitted. |

**Texts:** `text-currency` (D6), and one per error in D8: `text-required`, `text-negative`, `text-ambiguous`, `text-decimals`, `text-no-decimals`, `text-unreadable`, `text-min`, `text-max`.

**Read-only properties:** `form`, `validity`, `validationMessage`, `willValidate`.

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`, `focus()`.

### 4.2 Events

`input` and `change`, bubbling and composed, with `detail: { value }`.

- `input` fires on every edit. While typing, the value is what the text means at that moment, so `1.234` goes through `1.23` before being 1234 in Spanish. Totals that must not flicker should use `change`.
- `change` fires when focus leaves with a different text than it had on entering. Formatting alone does not fire it.
- Setting `value` from code fires neither.

### 4.3 Theming

- The shared `--tes-*` tokens. No new ones.
- Parts: `field`, `label`, `control` (the box), `currency`, `input`, `hint`, `error`.
- States: `:state(invalid)`, `:state(empty)`.
- The box is `14rem` wide by default, enough for `999.999.999,99 US$`. `::part(input)` can align the amount to the end, for example in a table.

---

## 5. Accessibility specification

### 5.1 WCAG 2.2 AA criteria that shape the design

| Criterion | How it applies |
| --- | --- |
| 1.3.1 Info and Relationships | Label, currency, hint and error are linked to the field. |
| 1.3.5 Identify Input Purpose | `autocomplete="transaction-amount"` (D10). |
| 1.4.1 Use of Color | An error has a message and a thicker border. |
| 1.4.10 Reflow | The field fits in 288px, also with large text. |
| 2.5.3 Label in Name | The accessible name starts with the visible label. |
| 2.5.8 Target Size | The box is 2.75rem tall, and clicking the symbol focuses the field. |
| 3.2.2 On Input | Typing never changes the text or moves focus. |
| 3.3.1 / 3.3.3 Error Identification, Suggestion | Each message says what is wrong, with an example or the limit (D8). |
| 3.3.2 Labels or Instructions | Visible label and currency. |
| 3.3.4 Error Prevention (Financial) | The formatted amount can be checked before sending the form. |
| 4.1.2 Name, Role, Value | A native input. |
| 4.1.3 Status Messages | Interpreted amounts and errors are announced politely. |

### 5.2 Keyboard

A native text field. `Enter` submits the form, and everything else is the platform's own behavior.

### 5.3 Screen readers

- Entering reads: "Monthly rent euro, edit, required, blank", then the hint.
- To check with NVDA: that the announcement of D9 is heard when focus moves to the next field. If it is cut, the interpreted amount becomes part of the description instead.

### 5.4 Manual testing matrix

| What | Browser | OS |
| --- | --- | --- |
| Keyboard only, with the decimal key of the numeric keypad | Brave, Firefox | Windows |
| Pasting amounts from a spreadsheet and a bank page | Brave, Firefox | Windows |
| NVDA | Brave, Firefox | Windows |
| High contrast (`forced-colors`) | Edge | Windows |
| Decimal keypad | Safari | iOS |
| 200 % and 400 % zoom, 320 px viewport | Chrome | any |
| VoiceOver (with #27) | Safari | iOS |

---

## 6. Definition of done and plan

### Definition of done for `1.0.0`

- [x] Everything in §3 "In" is implemented.
- [x] Unit tests cover every row of D4 with several languages, currencies with 0, 2, 3 and 4 decimals, and removing the separators while editing.
- [x] The list of decimals is checked against the published ISO 4217 table.
- [x] Browser tests cover typing, pasting, formatting, focus, errors, events, form lifecycle and theming in Chromium, Firefox and WebKit.
- [x] axe reports zero violations in every rendered state.
- [ ] The manual testing matrix (§5.4) is completed, and results are on the docs page. It does not block the release: what is not finished is marked as in progress.
- [x] Bundle size measured and published in the README and docs.
- [x] `pnpm pack` succeeds, and the built IIFE was checked in a plain HTML page.
- [x] `@teselia/amount@1.0.0` published to npm on 2026-12-25, after explicit approval (#217).

### Order of work

1. Package and docs scaffold.
2. Reading amounts and decimals per currency, in `core/`.
3. Formatting, and removing the separators while editing, in `core/`.
4. The field: symbol, name of the currency, typing, pasting, value.
5. Validation, events, form lifecycle, announcements.
6. Theming, `forced-colors`, RTL, reflow.
7. Docs page, demo, README.
8. Manual testing and release.

---

## 7. Open questions

1. **Which decimal key does the iPhone keypad show?** Probably the one of the phone's region, whatever the page's language is. D4 accepts both, so it should not matter, but it has to be checked.
2. **Does NVDA read the announcement of D9 when leaving the field?** See §5.3.
