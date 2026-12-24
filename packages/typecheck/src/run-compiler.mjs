import { spawnSync } from 'node:child_process'
import { globSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const compiler = fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url))
const generatedConfigs = fileURLToPath(new URL('../node_modules/.cache/tes-tsc/', import.meta.url))

const vueMapper = { package: '@vue/content-mapper', extensions: ['.vue'], options: { target: 3.5 } }
const listedFile = /^(?:[a-z]:)?\/.+\.(?:[cm]?tsx?|[cm]?jsx?|json|vue)$/i

export function runCompiler(configPath) {
  const config = resolve(configPath)
  const { status, stdout, stderr, error } = spawnSync(
    process.execPath,
    [compiler, '--project', configWithVueMapper(config), '--runExternalCode', '--listFiles'],
    { cwd: dirname(config), encoding: 'utf8', maxBuffer: Infinity },
  )
  if (error) throw error

  const lines = `${stdout}${stderr}`.split(/\r?\n/)
  const output = lines.filter((line) => !listedFile.test(line)).join('\n').trim()
  const uncheckedFiles = vueFilesMissingFrom(lines, dirname(config))
  if (uncheckedFiles.length === 0) return { exitCode: status ?? 1, output }

  return {
    exitCode: 1,
    output: [output, 'These Vue files were not checked:', ...uncheckedFiles].join('\n').trim(),
  }
}

function configWithVueMapper(config) {
  const folder = join(generatedConfigs, basename(dirname(config)))
  const path = join(folder, basename(config))
  mkdirSync(folder, { recursive: true })
  writeFileSync(path, `${JSON.stringify({ extends: config, contentMappers: [vueMapper] }, null, 2)}\n`)
  return path
}

function vueFilesMissingFrom(lines, projectDir) {
  const comparable = (path) => path.replaceAll('\\', '/').toLowerCase()
  const checked = new Set(lines.map(comparable))
  return globSync(['*.vue', 'src/**/*.vue'], { cwd: projectDir })
    .map((file) => join(projectDir, file))
    .filter((file) => !checked.has(comparable(file)))
}
