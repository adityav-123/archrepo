import { spawn } from 'node:child_process'
import { resolve } from 'node:path'

const server = spawn(process.execPath, [resolve('server/index.mjs')], { stdio: 'inherit' })
const vite = spawn(process.execPath, [resolve('node_modules/vite/bin/vite.js')], { stdio: 'inherit' })

let closing = false
function stop(code = 0) {
  if (closing) return
  closing = true
  server.kill()
  vite.kill()
  process.exitCode = code
}

process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
server.on('exit', (code) => stop(code || 0))
vite.on('exit', (code) => stop(code || 0))
