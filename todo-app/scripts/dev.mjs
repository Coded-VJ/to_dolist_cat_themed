import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const children = [
  spawn(process.execPath, [path.join(root, 'server/index.mjs')], {
    cwd: root,
    stdio: 'inherit',
  }),
  spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js')], {
    cwd: root,
    stdio: 'inherit',
  }),
]

let shuttingDown = false
function shutdown(exitCode = 0) {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of children) {
    if (!child.killed) child.kill()
  }
  process.exit(exitCode)
}

process.on('SIGINT', () => shutdown())
process.on('SIGTERM', () => shutdown())

for (const child of children) {
  child.on('exit', (code) => {
    if (code && code !== 0) shutdown(code)
  })
}
