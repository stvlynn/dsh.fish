import { readFileSync } from 'node:fs'
import { runCli } from './run.js'

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
const controller = new AbortController()
const abort = () => controller.abort()
process.once('SIGINT', abort)
process.once('SIGTERM', abort)

const tty = Boolean(process.stdout.isTTY)
process.exitCode = await runCli(
  process.argv.slice(2),
  {
    stdout: (text) => console.log(text),
    stderr: (text) => console.error(text),
    color: tty && process.env['TERM'] !== 'dumb' && !process.env['NO_COLOR'],
    columns: tty ? process.stdout.columns : undefined,
  },
  controller.signal,
  version,
)
