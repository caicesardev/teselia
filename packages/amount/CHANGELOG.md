# @teselia/amount

## 1.0.1

### Patch Changes

- ddb2950: `decimals="0"` works in Vue templates. Vue gives it to the element as a text, and it was ignored.

## 1.0.0

### Major Changes

- First stable release of `<tes-amount>`, an accessible input for an amount of money: it reads amounts in the style of any country without guessing, formats them in the language of the page, never filters or rounds what people type, and submits a plain value such as `1234.50` with the decimals of the currency.
