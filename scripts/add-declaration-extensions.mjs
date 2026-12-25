import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const relativeSpecifiers = /(from\s+|import\s*\(\s*|import\s+)(['"])(\.[^'"]+)\2/g

for (const file of globSync('dist/**/*.d.ts')) {
  const isDeclared = (specifier) => existsSync(`${resolve(dirname(file), specifier)}.d.ts`)
  const declarations = readFileSync(file, 'utf8')
  const withExtensions = declarations.replace(relativeSpecifiers, (statement, keyword, quote, specifier) =>
    isDeclared(specifier) ? `${keyword}${quote}${specifier}.js${quote}` : statement,
  )
  if (withExtensions !== declarations) writeFileSync(file, withExtensions)
}
