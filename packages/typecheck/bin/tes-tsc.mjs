#!/usr/bin/env node
import { runCompiler } from '../src/run-compiler.mjs'

const { exitCode, output } = runCompiler(process.argv[2] ?? 'tsconfig.json')
if (output) console.log(output)
process.exitCode = exitCode
