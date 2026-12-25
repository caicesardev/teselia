export interface TesMultiselectProps {
  label?: string
  hint?: string
  required?: boolean
  readonly?: boolean
  maxOptions?: number
  textChosen?: string
  textChosenMax?: string
  textRemove?: string
  textAdded?: string
  textRemoved?: string
  textAlreadyChosen?: string
  textResults?: string
  textResult?: string
  textNoResults?: string
  textRequired?: string
  textUnknown?: string
  textMaxOptions?: string
}

export const TES_MULTISELECT_DEFAULTS = {
  required: false,
  readonly: false,
  textChosen: 'Chosen: {count}',
  textChosenMax: 'Chosen: {count} of {max}',
  textRemove: 'Remove {option}',
  textAdded: 'Added: {option}',
  textRemoved: 'Removed: {option}',
  textAlreadyChosen: 'Already chosen: {option}',
  textResults: 'Options available: {count}',
  textResult: 'Option available: {option}',
  textNoResults: 'No options found',
  textRequired: 'Choose at least one option',
  textUnknown: 'Choose an option from the list',
  textMaxOptions: 'Choose no more than {max} options',
}

export type ResolvedTesMultiselectProps = Readonly<TesMultiselectProps & typeof TES_MULTISELECT_DEFAULTS>
