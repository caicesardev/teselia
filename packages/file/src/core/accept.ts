export interface NamedFile {
  readonly name: string
  readonly type: string
}

const EXTENSION = /^\.[^\s/]+$/
const TYPE_OR_GROUP = /^[^\s/]+\/[^\s/]+$/

const isExtension = (token: string): boolean => EXTENSION.test(token)
const isTypeOrGroup = (token: string): boolean => TYPE_OR_GROUP.test(token)

export function splitAccept(accept: string | undefined): string[] {
  return (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
}

export function isValidToken(token: string): boolean {
  return isExtension(token) || isTypeOrGroup(token)
}

export function isAccepted(file: NamedFile, accept: string | undefined): boolean {
  const tokens = splitAccept(accept).filter(isValidToken)
  if (tokens.length === 0) return true

  const typeIsUnknown = file.type === ''
  if (typeIsUnknown && tokens.some(isTypeOrGroup)) return true

  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return tokens.some((token) => (isExtension(token) ? name.endsWith(token) : matchesType(type, token)))
}

function matchesType(type: string, token: string): boolean {
  if (token === '*/*') return true
  return token.endsWith('/*') ? type.startsWith(token.slice(0, -1)) : type === token
}
