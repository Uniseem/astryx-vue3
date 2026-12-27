import fs from 'node:fs'
import http from 'node:http'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../.tools/dist/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.gif': 'image/gif',
}
http
  .createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const file = resolve(root, '.' + path)
    if (!file.startsWith(root) && file !== root.slice(0, -1)) return res.writeHead(403).end()
    const base = path.endsWith('/')
      ? [file + '/index.html', file + '.html']
      : [file + '.html', file, file + '/index.html']
    if (process.env.FALLBACK || /^\/(sandbox|storybook|theme-preview)\b/.test(path))
      base.push(root + 'app.html', root + 'index.html')
    const hit = base.find((x) => fs.statSync(x, { throwIfNoEntry: false })?.isFile())
    if (!hit) return res.writeHead(404).end()
    res.writeHead(200, {
      'Content-Type': types[extname(hit)] || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': /\/assets\//.test(path) ? 'max-age=3600' : 'no-store',
    })
    fs.createReadStream(hit).pipe(res)
  })
  .listen(Number(process.env.PORT || 4286), '127.0.0.1')
