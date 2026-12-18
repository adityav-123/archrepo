import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { loadEnvFile } from 'node:process'
import { createAuthHandler } from './app.mjs'

if (existsSync('.env.local')) loadEnvFile('.env.local')

const appOrigin = process.env.APP_ORIGIN || 'http://localhost:5173'
const port = Number(process.env.PORT || process.env.AUTH_PORT || 3001)
const dist = resolve('dist')
const mimeTypes = {
  '.css': 'text/css', '.html': 'text/html', '.ico': 'image/x-icon', '.js': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm',
}

const handler = createAuthHandler({
  clientId: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  appOrigin,
  onUnhandled(_request, response, url) {
    let file
    try { file = resolve(dist, `.${decodeURIComponent(url.pathname)}`) } catch { response.writeHead(400); return response.end() }
    if (file !== dist && !file.startsWith(dist + sep)) { response.writeHead(403); return response.end() }
    if (!existsSync(file) || !statSync(file).isFile()) file = resolve(dist, 'index.html')
    if (!existsSync(file)) { response.writeHead(404); return response.end('Build the frontend with npm run build.') }
    response.writeHead(200, { 'Content-Type': mimeTypes[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
    createReadStream(file).pipe(response)
  },
})

const server = createServer((request, response) => {
  Promise.resolve(handler(request, response)).catch(() => {
    if (!response.headersSent) response.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    response.end(JSON.stringify({ error: 'Internal server error' }))
  })
})

server.listen(port, '127.0.0.1', () => console.log(`ArchRepo auth server listening on http://127.0.0.1:${port}`))
