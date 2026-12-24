import { fileURLToPath } from 'node:url'
import { runCompiler } from './run-compiler.mjs'

const fixtureConfig = fileURLToPath(new URL('../fixture/tsconfig.json', import.meta.url))

const knownErrors = [
  { mistake: 'a prop of the wrong type', reportedAt: 'KnownErrors.vue(2,18): error TS2322' },
  { mistake: 'an attribute that does not exist', reportedAt: 'KnownErrors.vue(3,11): error TS2353' },
  { mistake: 'a component that does not exist', reportedAt: 'KnownErrors.vue(4,4): error TS2339' },
  { mistake: 'a value that does not exist', reportedAt: 'KnownErrors.vue(5,9): error TS2339' },
  { mistake: 'a wrong type in the script', reportedAt: 'KnownErrors.vue(13,7): error TS2322' },
]

const { output } = runCompiler(fixtureConfig)
const missed = knownErrors.filter(({ reportedAt }) => !output.includes(reportedAt))

if (missed.length > 0) {
  console.error(
    [
      'The Vue mapper missed known errors, so Vue files are not checked properly:',
      ...missed.map(({ mistake, reportedAt }) => `  ${mistake}, expected at ${reportedAt}`),
      'What the compiler said:',
      output,
    ].join('\n'),
  )
  process.exit(1)
}
console.log(`The Vue mapper reports all ${knownErrors.length} known errors.`)
