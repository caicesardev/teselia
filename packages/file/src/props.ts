export interface TesFileProps {
  label?: string
  hint?: string
  multiple?: boolean
  accept?: string
  maxSize?: number
  maxFiles?: number
  required?: boolean
  textChoose?: string
  textChooseMore?: string
  textDrop?: string
  textRemove?: string
  textRemoveFile?: string
  textIsRequired?: string
  textAdded?: string
  textAddedMany?: string
  textRemoved?: string
  textDuplicate?: string
  textOneFile?: string
  textFolder?: string
  textRequired?: string
  textMaxFiles?: string
  textEmpty?: string
  textType?: string
  textMaxSize?: string
  textFileErrors?: string
}

export const TES_FILE_DEFAULTS = {
  multiple: false,
  required: false,
  textRemove: 'Remove',
  textRemoveFile: 'Remove {file}',
  textIsRequired: 'Required',
  textAdded: 'Added: {files}',
  textAddedMany: 'Files added: {count}',
  textRemoved: 'Removed: {file}',
  textDuplicate: 'Already in the list: {files}',
  textOneFile: 'Only one file can be added',
  textFolder: 'Folders cannot be added',
  textMaxFiles: 'Choose no more than {max} files',
  textEmpty: 'This file is empty',
  textType: 'This type of file is not accepted',
  textMaxSize: 'The file must be {max} or smaller',
  textFileErrors: 'Remove the files with errors',
}

export const TEXT_DEFAULTS_FOR_ONE_FILE = {
  textChoose: 'Choose file',
  textChooseMore: 'Replace file',
  textDrop: 'or drop it here',
  textRequired: 'Choose a file',
}

export const TEXT_DEFAULTS_FOR_MULTIPLE = {
  textChoose: 'Choose files',
  textChooseMore: 'Add more files',
  textDrop: 'or drop them here',
  textRequired: 'Choose at least one file',
}

export type ResolvedTesFileProps = Readonly<TesFileProps & typeof TES_FILE_DEFAULTS>
