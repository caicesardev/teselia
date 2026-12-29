# `@teselia/multiselect` — design document

| | |
| --- | --- |
| **Status** | Approved on 2026-12-25 |
| **Date** | 2026-12-25 |
| **Target release** | `1.0.0` on 2027-03-24. **Released on 2026-12-25.** |
| **Custom element** | `<tes-multiselect>` |

An accessible field to choose several options from a long list by typing part of their names: languages, specialities, provinces, categories. It is the search field of `<tes-select>`, with the chosen options below it, each with its own button to remove it. The form submits one value per chosen option, like a native `<select multiple>`.

This document records the decisions taken before writing code, the options that were considered and why they were discarded. If a decision changes during implementation, update this file in the same pull request.

---

## 1. Goals and non-goals

### Goals

- **No choice is lost or added by accident.** Choosing one option never changes the others, and what is chosen is always visible on the page.
- **Find an option without knowing how it starts**, with the same search as `<tes-select>`.
- **WCAG 2.2 AA by default**, and usable without knowing any special key.
- **Written like a native `<select multiple>`**: `<option>` and `<optgroup>` inside the element.
- **Framework-agnostic native form citizen**, like the other components.
- **Small.** No runtime dependency besides Vue. Bundle size is measured and published.

### Non-goals (for the whole component, not only v1)

- Free tags. Here every value is one of the options.
- Filters that act on the page as soon as something is chosen, menus and actions.
- Options with images, buttons or other content. They are text.

---

## 2. Decisions

### D1. Tag name: `<tes-multiselect>`, package `@teselia/multiselect`

- Registered on import, with a `define(tagName = 'tes-multiselect')` export for collisions (phone D1).

**Discarded:** a `multiple` attribute in `<tes-select>`. The value would be a string or a list depending on an attribute, the field would show different things, and every page with a simple select would download code it does not use. **Also discarded:** `<tes-tags>`, which suggests that people can write their own.

### D2. Why not the native control

For short lists, up to about ten options, **a group of checkboxes is better than this component**, and the docs say so first. For long ones, the native `<select multiple>` loses choices. Tested with French and Spanish chosen:

| Action | Chromium 161 | Firefox 162 | WebKit 27.2 |
| --- | --- | --- | --- |
| Type `ar` | Only Arabic is left | Only Arabic is left | Only Arabic is left |
| Click on Arabic | Only Arabic is left | Only Arabic is left | Only Arabic is left |

- Nothing warns that the other two are gone. Keeping them requires holding `Ctrl` or `Cmd`, which the control does not say.
- [Sarah Higley tested four ways to choose several options](https://www.24a11y.com/2019/select-your-poison-part-2/) with 12 people, 8 of them blind or with very low vision. It is a small study, from 2019, and its author says it is not statistically significant, but the differences are large:

| Variant | Success | Usability score |
| --- | --- | --- |
| Native `<select multiple>` | 25.3 % | 22.7 |
| Names separated by commas in the field | 91.8 % | 66.9 |
| Buttons inside the field, before the text | 75.1 % | 46.6 |
| **Buttons outside the field, which is emptied after each choice** | **98 %** | **79.4** |

This component is the last row.

### D3. The search field is the one of `<tes-select>`

- The same combobox pattern, search, groups, keywords and disabled options (select D3, D4 and D5), with `aria-multiselectable` on the list and `aria-selected` on every option.
- **Each option has a checkbox drawn before its name.** It tells people that they can choose more than one, which is not evident from a list. It is only a drawing: the state is in `aria-selected`.
- The field never shows what is chosen, only what is being searched.

### D4. The chosen options are a list of buttons below the field

```
Languages
[                      v ]
The ones you can work in
Chosen: 3
[ Arabic × ] [ French × ] [ Spanish × ]
```

- A real list, and each option in it is **one button that removes it**, named "Remove Arabic". The whole button is the target, not only the cross: it is easier to hit, and at least 2.75rem tall.
- "Chosen: 3" is visible. It is also the name of the list and part of the description of the field, so entering the field says how many there are.
- After removing one, focus goes to the next button, or to the previous one, or to the field when none is left (file D9). Focusing the field does not open its list.
- Long names wrap and are never cut.
- With nothing chosen there is no list and no count.

**Below, and not above as in the study.** Measured in a mockup 20rem wide: with the buttons above, the field and its open list move down 44px with the first choice and 92px with five, so a second click lands on another option. Below, they do not move. The study did not compare both places, so this is our decision and not its result (§7). The cost is that the open list covers the buttons, but the checkboxes of the list show the same.

**Discarded:** buttons inside the field (third row of D2). The space to type shrinks with every choice.

### D5. Choosing and removing

| Action | Result |
| --- | --- |
| Click on an option | Chosen. If it already was, removed. |
| `Enter` with an option highlighted | The same. |
| `Enter` with no highlight and only one result, or the full name of an option | Chosen. If it already was, nothing changes and it says so. |
| `Tab` | Leaves the field. **Never chooses.** |
| Leaving with the full name of only one option | Chosen, ignoring upper case and accents. |
| Leaving with any other text | The text stays, with an error (select D6). The chosen options do not change. |
| `Escape` | Closes the list and discards the search. What was chosen stays. |
| `Backspace` in the empty field | **Nothing is removed.** |

- **Searching only adds.** Typing `french` and pressing `Enter` never removes French. To remove it, the person has to go to the option, or use its button.
- **`Tab` differs from `<tes-select>` on purpose.** There, one option replaces another, and moving to it is choosing it. Here people walk through the list to look at it, and `Tab` would add the last one they passed. In the study some people did leave without pressing `Enter`, so this has to be watched (§7).
- **`Backspace` differs from many tag fields on purpose.** Holding it to delete a search would go on deleting choices.

### D6. After choosing, the list stays open and does not move

- People who choose one option usually want another, so the list stays open. `Escape`, `Tab`, the arrow button or a click outside close it.
- **The typed text is deleted**, as in the study, so the next search starts by typing. For keyboard and screen reader users, deleting the previous search by hand after each choice would be the slowest part.
- **The results stay until the next key.** After searching `s`, both Spanish and Swedish can be clicked. If the whole list came back at once, the second click would land on another option.
- An option reached with the arrows keeps the highlight, so `Enter` again undoes it. After choosing by searching nothing is highlighted, so `Enter` again does nothing.
- The chosen options keep their place in the list. Moving them to the top would change the list under the pointer.

### D7. Value

- `value` is an array of strings, in the order of choice: `['fr', 'es']`. It is a new array each time, so changing it does not change the field.
- The form submits one entry per option with the same name, like a native control: `languages=fr&languages=es`. With none, there is no entry.
- **The order is the one on the screen**, with the last chosen at the end, so a button never moves when another one is added. The native control uses the order of the page.
- The initial options are the `<option selected>` ones, and `form.reset()` goes back to them. There is no `value` attribute: a list inside an attribute would need a separator, and any separator can be part of a value.
- Values set before their options exist are kept waiting, and are neither shown nor submitted until then (select D7). Repeated values count once.
- An option that is chosen and disabled is shown and submitted, as in `<tes-select>`, and can be removed but not chosen again. The native control does not submit it (tested in the three engines), but here what is submitted is always what is shown.
- `selectedOptions` gives the array of `<option>` elements.
- ✅ Tested with Vue 3.5.48: `v-model` works with an array, as long as the array is replaced. `languages.value.push('fr')` does not reach the element. The docs say so.

### D8. Errors

One message at a time. Errors wait until focus leaves the component.

| Case | Validity | Default text |
| --- | --- | --- |
| `setCustomValidity` | `customError` | The message |
| Text that is not an option | `badInput` | `Choose an option from the list` |
| More than `max-options` | `tooLong` | `Choose no more than {max} options` |
| None and `required` | `valueMissing` | `Choose at least one option` |

- **Going over the maximum is allowed, with an error**, like in file. Refusing the choice would force people to remove one before trying another. With a maximum, the count says "Chosen: 3 of 5".
- `Tab` from the field to the buttons does not leave the component, so no error appears on the way to fix it.
- `setCustomValidity` errors are cleared by the next change.

**Discarded:** a minimum. It is rare, and `setCustomValidity` covers it.

### D9. Announcements

- While searching: the number of results, or the name of the only one (select D9).
- After each change: "Added: French. Chosen: 3" or "Removed: French. Chosen: 2". They are needed because the buttons are far from the focus, and because not every screen reader reads `aria-selected` when it changes: [a WebKit bug about it](https://bugs.webkit.org/show_bug.cgi?id=209076) was still open in 2024.
- `Enter` with the name of an option that was already chosen: "Already chosen: French".

### D10. Shared code

This is the second component that needs them, so these move from select to `packages/shared`:

- Reading and watching the `<option>` elements.
- The search over groups, names and keywords, and finding an option by its full name.

**They move first, in their own pull request, with the tests of select unchanged.** `useCombobox` did not have to change: each component already decides what happens after choosing. The rules for choosing and leaving stay in each component.

The list of file is not shared: its rows have sizes and errors of their own, and the only common part is where the focus goes after removing.

---

## 3. v1 scope

### In

- Everything in D1–D10.
- `label` (required), `hint`, `required`, `max-options`, `disabled` (also from a `<fieldset>`), `readonly`, `form.reset()`, form state restore, `Enter` to submit with the list closed.
- Theming with tokens, parts and custom states, `forced-colors`, and RTL pages.
- Docs page with a demo, API tables, examples (HTML, Vue, React, options loaded from a server, reading the values on the server), when to use checkboxes instead, accessibility notes and sizes. npm README, and a row in the root README.
- Unit tests for the rules of D5 to D8, and browser tests in Chromium, Firefox and WebKit with axe.

### Out (explicitly)

- **Creating options from the typed text.** It needs its own rules for repeated and wrong names.
- **Searching on the server while typing** (select §3).
- Buttons to choose or remove all of them. Removing all is easy to press by accident and needs a way back. It could come in `1.x`.
- Changing the order of the chosen options.
- `autocomplete`. The browser has no way to fill several values, so the field turns it off.

---

## 4. Public API

### 4.1 Attributes and properties

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | — | Visible label. **Required.** |
| `name` | `name` | `string` | — | Form field name. |
| — | `value` | `string[]` | `[]` | Values of the chosen options. |
| `hint` | `hint` | `string` | — | Help text. |
| `max-options` | `maxOptions` | `number` | — | Largest number of options (D8). |
| `required` | `required` | `boolean` | `false` | At least one option. |
| `disabled` | `disabled` | `boolean` | `false` | Also inherited from a disabled `<fieldset>`. |
| `readonly` | `readOnly` | `boolean` | `false` | Not editable, still submitted. The chosen options are plain text, with no buttons. |

**Children:** the same as `<tes-select>`: `<option>` with `value`, `label`, `disabled`, `selected` and `data-keywords`, and `<optgroup>` with `label` and `disabled`.

| Text | Default |
| --- | --- |
| `text-chosen` | `Chosen: {count}` |
| `text-chosen-max` | `Chosen: {count} of {max}` |
| `text-remove` | `Remove {option}` (accessible name) |
| `text-added` | `Added: {option}` |
| `text-removed` | `Removed: {option}` |
| `text-already-chosen` | `Already chosen: {option}` |
| `text-results`, `text-result`, `text-no-results` | As in `<tes-select>` |
| `text-required`, `text-unknown`, `text-max-options` | See D8 |

**Read-only properties:** `selectedOptions`, `form`, `validity`, `validationMessage`, `willValidate`.

**Methods:** `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`, `focus()`.

### 4.2 Events

`input` and `change`, bubbling and composed, with `detail: { value }`. Both fire together, once, after the person adds or removes an option. Searching, setting `value` from code or changing the options fires neither.

### 4.3 Theming

- The shared `--tes-*` tokens, with `--tes-popup-max-height`. No new ones.
- Parts of the field, as in `<tes-select>`: `field`, `label`, `input`, `popup`, `listbox`, `group-label`, `option`, `option-selected`, `no-results`, `hint`, `error`. New ones: `checkbox`, `chosen-count`, `chosen-list`, `chosen-option`.
- States: `:state(open)`, `:state(invalid)`, `:state(empty)` (nothing chosen).
- The field takes the width of its container, up to `20rem`, and the buttons wrap inside it.

---

## 5. Accessibility specification

### 5.1 WCAG 2.2 AA criteria that shape the design

| Criterion | How it applies |
| --- | --- |
| 1.3.1 Info and Relationships | Label, hint, error, count and list are linked to the field, and the chosen options are a real list. |
| 1.4.1 Use of Color | A chosen option has a tick, and the highlighted one a border. |
| 1.4.10 Reflow | Everything fits in 288px, also with large text. |
| 2.1.1 / 2.1.2 Keyboard, No Keyboard Trap | Everything works with the keyboard, and `Tab` always leaves the field. |
| 2.4.3 Focus Order | The field, then the buttons, in the order they are seen. Focus never disappears after removing (D4). |
| 2.4.11 Focus Not Obscured | The list closes when focus leaves the field, so it never covers a focused button. |
| 2.5.3 Label in Name | The name of each button contains its visible text. |
| 2.5.8 Target Size | The field, the options and the buttons are at least 2.75rem tall. |
| 3.2.1 / 3.2.2 On Focus, On Input | Focusing opens nothing, and typing chooses nothing. |
| 3.3.1 / 3.3.3 Error Identification, Suggestion | The unmatched text stays visible, and the message says what to do. |
| 4.1.2 Name, Role, Value | A native input and native buttons, with the roles and states of the combobox pattern. |
| 4.1.3 Status Messages | Results, added and removed options, and errors are announced politely. |

### 5.2 Keyboard

| Key | List closed | List open |
| --- | --- | --- |
| Letters | Start a search | Continue the search, or start another after choosing |
| `↓` / `↑` | Opens the list | Next or previous option, going around at the ends |
| `Enter` | Submits the form | Adds or removes (D5) |
| `Escape` | Deletes a text that is not an option | Closes the list and discards the search |
| `Tab` | To the first button, or out | The same, and closes the list |

In the buttons, `Enter` and `Space` remove the option.

### 5.3 Screen readers

- Entering reads: "Languages, combobox, collapsed, edit, required, Chosen: 3", then the hint.
- The list reads: "Languages, Chosen: 3, list with 3 items, Remove Arabic, button".
- To check with NVDA: that "Added: French" is not cut by the screen reader's own message about the option, nor said twice in a way that is tiring.

### 5.4 Manual testing matrix

As in the last components, it does not block the release: what is not finished is marked as in progress.

| What | Browser | OS |
| --- | --- | --- |
| Keyboard only | Brave, Firefox | Windows |
| NVDA | Brave, Firefox | Windows |
| High contrast (`forced-colors`) | Edge | Windows |
| Choosing several with the on-screen keyboard open | Safari | iOS |
| 200 % and 400 % zoom, 320 px viewport | Chrome | any |
| VoiceOver (with #27) | Safari | iOS |

---

## 6. Definition of done and plan

### Definition of done for `1.0.0`

- [x] Everything in §3 "In" is implemented.
- [x] The shared code is used by select, with its tests unchanged.
- [x] Unit tests cover the value and every rule of D5 and D8.
- [x] Browser tests cover choosing several with keyboard and pointer, removing and focus, options that arrive late, change or disappear, errors, events, form lifecycle and theming in Chromium, Firefox and WebKit.
- [x] A test checks that neither the field nor its open list move when an option is chosen (D4, D6).
- [x] axe reports zero violations in every rendered state.
- [x] The manual testing matrix (§5.4) is on the docs page, with its results or as in progress.
- [x] Bundle size measured and published in the README and docs.
- [x] `pnpm pack` succeeds, and the built IIFE was checked in a plain HTML page and in a clean `nodenext` project.
- [x] `@teselia/multiselect@1.0.0` published to npm on 2026-12-25, after explicit approval (#254).

### Order of work

1. Move the options and the search from select to `packages/shared`.
2. Package and docs scaffold.
3. The value: several choices, defaults, waiting values.
4. The field and its list: choosing, staying open, leaving.
5. The chosen options: buttons, focus, count.
6. Validation, events, form lifecycle, announcements.
7. Theming, `forced-colors`, RTL, reflow.
8. Docs page, demo, README.
9. Manual testing and release.

---

## 7. Open questions

1. **Are the buttons noticed below the field?** The study had them above (D4). To watch in the manual tests, mainly with a screen reader and with zoom, where the buttons can be outside the view.
2. **Do people leave with `Tab` thinking that the highlighted option is chosen?** See D5. If it happens, `Tab` could add it when nothing else was chosen since the list opened.
3. **Is the emptied field with the old results still open confusing?** See D6. The alternative is to keep the text, selected, so that the next key replaces it.
