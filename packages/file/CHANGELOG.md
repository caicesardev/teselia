# @teselia/file

## 1.0.2

### Patch Changes

- ddb2950: `max-files="3"` and `max-size="5000000"` work in Vue templates. Vue gives them to the element as texts, and the limits were ignored.

## 1.0.1

### Patch Changes

- 46a8fef: Fix the types in TypeScript projects that use `moduleResolution: nodenext` or `node16`, where the element was typed as `any`.

## 1.0.0

### Major Changes

- First release of `<tes-file>`, an accessible field to attach files to a form: a translatable button, an optional drop area and a list where files are removed one by one. Choosing again adds to the list, files with a problem stay in it with their error, and the files are submitted natively with the form.
