// Arranca las demos de ejemplo en local, cada una en su puerto.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

const root = join(import.meta.dirname, '..', 'demos-ejemplo')
const PORTFOLIO = ['http://localhost:5173', 'http://localhost:4173']
const HOST = 'localhost'

// 1) Sitio estático en JavaScript.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
const site = resolve(root, 'js')

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://x').pathname
  const file = resolve(site, '.' + (path === '/' ? '/index.html' : path))
  // Nunca se sirve nada de fuera de la carpeta de la demo.
  if (!file.startsWith(site + sep) || !TYPES[extname(file)]) {
    response.writeHead(404).end('No encontrado')
    return
  }
  try {
    const body = await readFile(file)
    response.writeHead(200, {
      'Content-Type': `${TYPES[extname(file)]}; charset=utf-8`,
      'Content-Security-Policy': `frame-ancestors ${PORTFOLIO.join(' ')}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    })
    response.end(body)
  } catch {
    response.writeHead(404).end('No encontrado')
  }
}).listen(5181, HOST, () => console.log('JavaScript  http://localhost:5181'))

// 2) API de ejemplo.
const SONGS = [
  { id: 1, title: 'Tema de ejemplo A', type: 'single' },
  { id: 2, title: 'Tema de ejemplo B', type: 'album' },
]
const MAX_BODY = 10_000

createServer((request, response) => {
  const { origin } = request.headers
  const cors = PORTFOLIO.includes(origin)
    ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST',
        Vary: 'Origin',
      }
    : {}
  const send = (status, data) => {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...cors })
    response.end(data === undefined ? undefined : JSON.stringify(data))
  }
  const path = new URL(request.url, 'http://x').pathname

  if (request.method === 'OPTIONS') return send(204)
  if (request.method === 'GET' && path === '/health') return send(200, { ok: true })
  if (request.method === 'GET' && path === '/api/songs') return send(200, SONGS)
  const song = /^\/api\/songs\/(\d+)$/.exec(path)
  if (request.method === 'GET' && song) {
    const found = SONGS.find((item) => item.id === Number(song[1]))
    return found ? send(200, found) : send(404, { error: 'No existe esa canción' })
  }
  if (request.method === 'POST' && path === '/api/echo') {
    let body = ''
    request.on('data', (chunk) => {
      body += chunk
      if (body.length > MAX_BODY) request.destroy()
    })
    request.on('end', () => {
      try {
        send(201, { received: JSON.parse(body) })
      } catch {
        send(400, { error: 'El cuerpo no es JSON válido' })
      }
    })
    return
  }
  send(404, { error: 'Ruta desconocida' })
}).listen(5183, HOST, () => console.log('API         http://localhost:5183'))

// 3) PHP con su servidor integrado.
const php = [process.env.PHP_BIN, 'C:/xampp/php/php.exe'].find((path) => path && existsSync(path)) ?? 'php'
const server = spawn(php, ['-S', `${HOST}:5182`, '-t', join(root, 'php')], {
  stdio: ['ignore', 'inherit', 'ignore'],
})
server.on('spawn', () => console.log('PHP         http://localhost:5182'))
server.on('error', () => console.warn('No se encontró PHP: define PHP_BIN para arrancar su demo.'))

const stop = () => {
  server.kill()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
process.on('exit', () => server.kill())
