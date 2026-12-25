# `@teselia/select` — design document

| | |
| --- | --- |
| **Status** | Approved on 2026-12-25 |
| **Date** | 2026-12-25 |
| **Target release** | `1.0.0` on 2027-03-03. **Released on 2026-12-25.** |
| **Custom element** | `<tes-select>` |

An accessible field to choose one option from a long list by typing part of its name: a country, a province, a department, a customer. It is a text field with a list below it. The form submits the value of the chosen option, like a native `<select>`.

This document records the decisions taken before writing code, the options that were considered and why they were discarded. If a decision changes during implementation, update this file in the same pull request.

---

## 1. Goals and non-goals

### Goals

- **Find an option without knowing how it starts.** `korea` finds South Korea, `alava` finds Álava, and `lodz` finds Łódź.
- **Never a choice nobody made.** What the form submits is always what the field shows, and there is no option chosen by default.
- **WCAG 2.2 AA by default**, with the keyboard and screen reader behavior already tested by hand in the country list of `<tes-phone>`.
- **Written like a native `<select>`**: `<option>` and `<optgroup>` inside the element.
- **Framework-agnostic native form citizen**, like the other components.
- **Small.** No runtime dependency besides Vue. Bundle size is measured and published.

### Non-goals (for the whole component, not only v1)

- Free text with suggestions, such as a search box. Here the value is always one of the options.
- Menus, navigation and actions.
- Options with images, buttons or other content. They are text.

---

## 2. Decisions

### D1. Tag name: `<tes-select>`, package `@teselia/select`

- Registered on import, with a `define(tagName = 'tes-select')` export for collisions (phone D1).

**Discarded:** `<tes-combobox>`. It is the technical name, and people who need this component look for a select with search.

### D2. Why not the native `<select>`

It is the right choice for short lists, and the docs say so. For long ones, it was tested by typing on a focused, closed select with these options: Afghanistan, Åland Islands, Finland, Netherlands, South Korea, United Kingdom.

| Typed | Chromium 161 | Firefox 162 | WebKit 27.2 |
| --- | --- | --- | --- |
| `finl` | Finland | Finland | Finland |
| `korea` | Nothing | Nothing | Nothing |
| `kingdom` | Nothing | Nothing | Nothing |
| `aland` | Åland Islands | ⚠️ Afghanistan | ⚠️ Afghanistan |

- It only searches from the start of each name, and shows neither what was typed nor whether it was found.
- **The last row is the reason for this component**: a different country is chosen, with no warning.
- [GOV.UK](https://design-system.service.gov.uk/components/select/) calls the select a last resort for public services, because its research shows that some people find it very difficult to use. [The UK Parliament design system](https://designsystem.parliament.uk/forms/select/) lists trying to type into it among the problems.
- The new customizable select (`appearance: base-select`) changes how it looks, not how it searches. In our test browsers, Firefox does not support it.

**Discarded:** an `<input>` with a `<datalist>`. It accepts any text, and the page cannot tell which option was chosen.

### D3. A text field with a list: the ARIA combobox pattern

The [editable combobox with list autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/) of the ARIA Authoring Practices, like the country list of phone (phone D5), which passed manual testing with NVDA.

- The field shows the chosen option. On focus its text is selected, and the first key replaces it with a new search.
- Focus stays in the field. The highlighted option is exposed with `aria-activedescendant`, and the chosen one with `aria-selected`.
- The list is a popover placed with CSS anchor positioning (phone §7), so no container can cut it.
- There is always a search. A field that behaves in two ways depending on the number of options is harder to learn.

### D4. The options are `<option>` and `<optgroup>` elements

```html
<tes-select name="province" label="Province">
  <optgroup label="Andalusia">
    <option value="CO">Córdoba</option>
    <option value="SE">Sevilla</option>
  </optgroup>
</tes-select>
```

- Everyone knows how to write them, servers and frameworks already generate them, and they need no JSON inside an attribute.
- ✅ Tested in the three engines: the HTML parser keeps both elements outside a `<select>`, and `value`, `label`, `disabled` and `defaultSelected` work as usual.
- ✅ Also tested: when the script runs before the page is parsed, the element starts with no children. So it watches them with a `MutationObserver`. This also covers options that arrive later or change.
- From code: `select.replaceChildren(...cities.map((city) => new Option(city.name, city.id)))`. There is no `options` property, so there is only one source of truth.
- A disabled option is shown but cannot be chosen, and the arrow keys skip it.
- An option with an empty value, such as `<option value="">Choose…</option>`, is not listed: the field is simply empty until something is chosen.
- Until the script runs, the options would appear as plain text. The docs give the CSS rule that hides them (`tes-select:not(:defined) > *`).

**Discarded:** wrapping a complete native `<select>`. It would work without JavaScript, but there would be two form controls with the same name, and a hidden `required` select blocks the form with no visible message.

### D5. How the search works

- Upper case, accents and punctuation are ignored. A few letters that Unicode does not separate into a letter and an accent are mapped by hand: `ł`, `ø`, `đ`, `ß`, `æ`, `œ` and the Turkish `ı`. This lives in the shared code, so phone finds them too.
- **Every typed word has to appear in the option**, in any order: `korea south` works too.
- An exact name or keyword goes first, then the options that start with the text, then those with a word that starts with it, then the rest. Within each step, the order of the page is kept.
- With groups, each group keeps its place and its title, and groups with no results disappear.
- `data-keywords` adds other names people use: `<option value="NL" data-keywords="Holland">Netherlands</option>`. Values are not searched, because they are often internal codes.

### D6. When an option is chosen

| Action | Result |
| --- | --- |
| Click on an option | Chosen. |
| `Enter` with an option highlighted | Chosen. |
| `Enter` with no highlight and only one result | That result is chosen. |
| `Tab` after moving to an option with the arrows | Chosen, like in a native select. |
| Leaving with the full name of only one option | Chosen, ignoring upper case and accents. |
| Leaving with the field emptied | No option. This is how a choice is removed. |
| Leaving with any other text | **The text stays, with an error, and there is no value.** |
| `Escape` | The search is discarded and the previous choice comes back. |

- **Nothing is chosen while searching.** Opening the list highlights the current option, or the first one, but the highlight alone does not count: `Tab` only chooses it if the person moved it.
- **The seventh row is the important one.** With Madrid chosen, someone types `Barc` and leaves. Restoring Madrid in silence would submit Madrid to someone who thinks they changed it. Clearing the text would lose what they wrote. An error is the only honest answer.
- **The text that stays can be corrected.** It is selected when the field gets focus, so typing replaces it, but the arrows and `End` keep it. Opening the list shows its results. `Escape` during a new search goes back to it, and `Escape` with the list closed deletes it.
- `Enter` with the full name of an option chooses it even when there are more results: `Niger` and `Nigeria`.
- `Enter` with the list closed submits the form, as in any text field. While the list is open, it never does.

### D7. Value

- The `value` of the chosen option, or `''`. If the option has no `value`, its text, as in HTML.
- **No option is chosen by default.** A native select submits its first option when nobody touches it. Here the field starts empty, unless there is a `value` attribute or an `<option selected>`. The attribute wins.
- While someone searches, the value is still the previous one, so `Escape` changes nothing.
- A value set before its option exists is kept waiting, because options often arrive later. Until then, `value` is `''`. If the chosen option is removed, the field empties, and it comes back if the option does.
- `selectedOption` gives the `<option>` element, to read its text or its `data-*` attributes.
- The unmatched text is part of the restore state, so going back in history brings it back.

### D8. Errors

One message at a time. Errors wait until focus leaves the field.

| Case | Validity | Default text |
| --- | --- | --- |
| `setCustomValidity` | `customError` | The message |
| Empty and `required` | `valueMissing` | `Choose an option` |
| Text that is not an option (D6) | `badInput` | `Choose an option from the list` |

- Unmatched text is invalid even when the field is not `required`, like in date and amount.
- `setCustomValidity` errors are cleared by the next choice or edit, and the browser's own validation bubble is kept, like in the other components.

### D9. Announcements

- When typing pauses: "Options available: 12". With a single result, its name: "Option available: South Korea", so `Enter` is safe without exploring the list.
- With no results: "No options found", also visible in the list.
- The highlighted option is read by the screen reader itself.

### D10. Autofill and purpose

- `autocomplete` is passed to the field, and is `off` by default. WCAG 1.3.5 needs it when the field asks for the person's own data: `country-name`, `address-level1` or `language`.
- If the browser fills the text while the field is not focused, the rule for leaving the field applies at once, and it also accepts an exact option value, such as `ES`.
- ⚠️ Not verified yet: whether each browser fills a combobox inside a shadow root. It needs a real browser with a saved address (§7).

### D11. How many options

✅ Measured with Vue on the development computer, with every option in the list. Milliseconds to open the list, and to show all the options again after a search:

| Options | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| 250 | 17 / 19 | 8 / 49 | 29 / 37 |
| 1,000 | 19 / 20 | 27 / 80 | 106 / 37 |
| 3,000 | 35 / 25 | 106 / 47 | 127 / 174 |
| 10,000 | 121 / 164 | 287 / 315 | 521 / 298 |

- **No virtual list.** It would break the positions that screen readers read ("3 of 250") unless they are maintained by hand, for sizes few forms need. `content-visibility` was also measured, and did not help consistently.
- The options are only rendered while the list is open, so a page with many fields stays light.
- The docs recommend it for up to about 3,000 options. A phone is slower than this computer, and longer lists need a search on the server.

### D12. Shared code

This is the second component with this pattern, so the common part moves from phone to `packages/shared`:

- Opening, closing, highlighting, keyboard, pointer and popover (`useCombobox`).
- Ignoring accents, and ordering the results.
- The styles of the list.

**It moves first, in its own pull request, with the tests of phone unchanged.** Phone keeps its own behavior: its list always has a country chosen, so leaving restores it. What happens on leaving is a decision of each component, not of the shared code.

---

## 3. v1 scope

### In

- Everything in D1–D12.
- `label` (required), `hint`, `required`, `disabled` (also from a `<fieldset>`), `readonly`, `form.reset()`, form state restore, `Enter` to submit.
- Theming with tokens, parts and custom states, `forced-colors`, and RTL pages.
- Docs page with a demo, API tables, examples (HTML, Vue, React, options loaded from a server, a list that depends on another), accessibility notes and sizes. npm README, and a row in the root README.
- Unit tests for the search and the rules of D6, and browser tests in Chromium, Firefox and WebKit with axe.

### Out (explicitly)

- **Choosing several options.** It is a different pattern, with its own way to show and remove them, and would deserve its own component.
- **Searching on the server while typing.** It adds loading, errors and network delays to the announcements. It could come in `1.x`.
- Creating a new option from the typed text.
- Searching by the name of a group. Two options with the same name in different groups should say so: "Córdoba (Argentina)".
- A button to clear the field. Emptying the text does it.

---

## 4. Public API

### 4.1 Attributes and properties

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| `value` | `defaultValue` | `string` | `''` | Value of the initial option. `form.reset()` restores it. |
| — | `value` | `string` | `''` | Value of the chosen option, or `''`. |
| `hint` | `hint` | `string` | — | Help text. |
| `autocomplete` | `autocomplete` | `string` | `'off'` | See D10. |
| `required` | `required` | `boolean` | `false` | An option must be chosen. |
| `disabled` | `disabled` | `boolean` | `false` | Also inherited from a disabled `<fieldset>`. |
| `readonly` | `readOnly` | `boolean` | `false` | Not editable, still submitted. |

**Children:** `<option>` with `value`, `label`, `disabled`, `selected` and `data-keywords`, and `<optgroup>` with `label` and `disabled`.

**Texts:** `text-required`, `text-unknown`, `text-results` (`{count}`), `text-result` (`{option}`), `text-no-results`.

**Read-only properties:** `selectedOption`, `form`, `validity`, `validationMessage`, `willValidate`.

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`, `focus()`.

### 4.2 Events

`input` and `change`, bubbling and composed, with `detail: { value }`.

- Both fire together, once, when the user chooses another option, removes the choice, or leaves a text that is not an option.
- Typing in the search fires neither, because the value does not change.
- Setting `value` from code, or changing the options, fires neither.

### 4.3 Theming

- The shared `--tes-*` tokens, with `--tes-popup-max-height` from phone. No new ones.
- Parts, with the same names as phone: `field`, `label`, `input`, `popup`, `listbox`, `group-label`, `option`, `option-selected`, `no-results`, `hint`, `error`.
- States: `:state(open)`, `:state(invalid)`, `:state(empty)`.
- The field takes the width of its container, up to `20rem`. The list is at least as wide as the field, and long names wrap.

---

## 5. Accessibility specification

### 5.1 WCAG 2.2 AA criteria that shape the design

| Criterion | How it applies |
| --- | --- |
| 1.3.1 Info and Relationships | Label, hint, error, list and groups are linked to the field. |
| 1.3.5 Identify Input Purpose | `autocomplete` reaches the field (D10). |
| 1.4.1 Use of Color | The highlighted and the chosen option differ in more than color, and an error has a message and a thicker border. |
| 1.4.10 Reflow | The field and its list fit in 288px, also with large text. |
| 1.4.13 Content on Hover or Focus | `Escape` closes the list, and it never opens only because of focus. |
| 2.1.1 / 2.1.2 Keyboard, No Keyboard Trap | Everything works with the keyboard, and `Tab` always leaves the field. |
| 2.4.11 Focus Not Obscured | The list opens below or above the field, never over it. |
| 2.5.8 Target Size | The field and each option are at least 2.75rem tall. |
| 3.2.1 / 3.2.2 On Focus, On Input | Focusing opens nothing, and typing chooses nothing. |
| 3.3.1 / 3.3.3 Error Identification, Suggestion | The unmatched text stays visible, and the message says what to do. |
| 4.1.2 Name, Role, Value | A native input with the roles and states of the combobox pattern. |
| 4.1.3 Status Messages | The number of results and the errors are announced politely. |

### 5.2 Keyboard

| Key | List closed | List open |
| --- | --- | --- |
| Letters | Start a new search | Continue the search |
| `↓` / `↑` | Opens the list, on the chosen option | Next or previous option, going around at the ends |
| `Alt` + `↓` | Opens the list | — |
| `Enter` | Submits the form | Chooses (D6) |
| `Escape` | Discards a text that is not an option | Closes the list and discards the search |
| `Tab` | Leaves the field | Leaves the field, and chooses if the highlight was moved |

`Home` and `End` move the caret, as in any text field.

### 5.3 Screen readers

- Entering reads: "Province, combobox, collapsed, edit, required, Sevilla", then the hint.
- To check with NVDA: the title of the group when the highlight enters another group, and the error after `Tab` with an unmatched text.

### 5.4 Manual testing matrix

As in the last three components, it does not block the release: what is not finished is marked as in progress.

| What | Browser | OS |
| --- | --- | --- |
| Keyboard only | Brave, Firefox | Windows |
| Autofill of a country and a province with a saved address | Brave, Firefox | Windows |
| NVDA | Brave, Firefox | Windows |
| High contrast (`forced-colors`) | Edge | Windows |
| List and on-screen keyboard together | Safari | iOS |
| 200 % and 400 % zoom, 320 px viewport | Chrome | any |
| VoiceOver (with #27) | Safari | iOS |

---

## 6. Definition of done and plan

### Definition of done for `1.0.0`

- [x] Everything in §3 "In" is implemented.
- [x] The shared combobox code is used by phone, with its tests unchanged.
- [x] Unit tests cover the search (accents, several words, order, groups, keywords) and every row of D6.
- [x] Browser tests cover options that arrive late, change or disappear, keyboard, pointer, errors, events, form lifecycle and theming in Chromium, Firefox and WebKit.
- [x] axe reports zero violations in every rendered state.
- [x] The manual testing matrix (§5.4) is on the docs page, with its results or as in progress.
- [x] Bundle size measured and published in the README and docs.
- [x] `pnpm pack` succeeds, and the built IIFE was checked in a plain HTML page and in a clean `nodenext` project.
- [x] `@teselia/select@1.0.0` published to npm on 2026-12-25, after explicit approval (#236).

### Order of work

1. Move the common combobox code from phone to `packages/shared`.
2. Package and docs scaffold.
3. Reading and watching the options, in `core/` and a composable.
4. The search, in `core/`.
5. The field and its list: choosing, leaving, value.
6. Validation, events, form lifecycle, announcements, autofill.
7. Theming, `forced-colors`, RTL, reflow.
8. Docs page, demo, README.
9. Manual testing and release.

---

## 7. Open questions

1. **Do browsers fill this field with a saved address?** See D10. If one does not, it is a known limitation in the docs: the field still declares its purpose and works by hand.
2. **Does the list stay visible above the iPhone keyboard?** It opens below or above the field depending on the page, which may not count the keyboard. Phone has the same question. If it is covered, the solution goes in the shared code.
3. **Should phone also choose the highlighted country with `Tab`?** Today it does not (D6). It is a change in a published component, so it is not part of this work.
