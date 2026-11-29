// Ataques contra las descargas: se levanta download.php con límites pequeños y archivos de prueba.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { reasonFor } from '../src/music/download.js'

const php = [process.env.PHP_BIN, 'C:/xampp/php/php.exe'].find((path) => path && existsSync(path))
const web = fileURLToPath(new URL('../public', import.meta.url))
const SECRET = 'esto no debe salir nunca'

/** Una petición con control total de las cabeceras. */
function ask(port, path, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const sent = request({ host: 'localhost', port, path, method, headers }, (response) => {
      const parts = []
      response.on('data', (part) => parts.push(part))
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(parts) }))
    })
    sent.on('error', reject)
    sent.end()
  })
}

const get = (port, track, options) => ask(port, `/api/download.php?track=${track}`, options)

describe('descargas protegidas', { skip: !php && 'sin PHP' }, () => {
  const servers = []
  let root
  let folder
  const song = randomBytes(200_000)

  /** Un PHP con sus propios límites. Con el mismo `state`, dos servidores comparten contadores. */
  async function start(port, limits, state = join(root, `limites-${port}`)) {
    const config = join(root, `config-${port}.php`)
    const entries = Object.entries(limits).map(([key, value]) => `'${key}' => ${value}`)
    writeFileSync(config, `<?php return [${entries.join(', ')}];`)
    servers.push(
      spawn(php, ['-S', `localhost:${port}`, '-t', web], {
        env: { ...process.env, DOWNLOAD_CONFIG: config, DOWNLOAD_DIR: folder, DOWNLOAD_LIMITS_DIR: state },
        stdio: 'ignore',
      }),
    )
    for (let i = 0; i < 50; i++) {
      try {
        await ask(port, '/api/download.php', { method: 'OPTIONS' })
        return state
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }
    throw new Error('PHP no arrancó')
  }

  before(() => {
    root = mkdtempSync(join(tmpdir(), 'vx-descargas-'))
    folder = join(root, 'descargas')
    mkdirSync(folder)
    writeFileSync(join(root, 'secreto.txt'), SECRET)
    writeFileSync(join(folder, 'tema.mp3'), song)
    writeFileSync(join(folder, 'enorme.mp3'), Buffer.alloc(64 * 1024 * 1024))
    writeFileSync(
      join(folder, 'catalogo.json'),
      JSON.stringify({
        tema: { file: 'tema.mp3', name: 'VIZIUS_X - Canción "A"\r\nX-Colado: 1.mp3' },
        enorme: { file: 'enorme.mp3', name: 'enorme.mp3' },
        trampa: { file: '../secreto.txt', name: 'trampa.mp3' },
        ausente: { file: 'no-existe.mp3', name: 'ausente.mp3' },
      }),
    )
  })

  after(async () => {
    for (const server of servers) server.kill()
    await new Promise((resolve) => setTimeout(resolve, 300))
    rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  })

  test('entrega la canción entera con cabeceras seguras', async () => {
    await start(5392, { per_hour: 50 })
    const result = await get(5392, 'tema')
    assert.equal(result.status, 200)
    assert.ok(result.body.equals(song))
    assert.equal(result.headers['content-type'], 'audio/mpeg')
    assert.equal(result.headers['content-length'], String(song.length))
    assert.equal(result.headers['x-content-type-options'], 'nosniff')
    assert.equal(result.headers['cross-origin-resource-policy'], 'same-origin')
    assert.equal(result.headers['x-powered-by'], undefined)
    assert.match(result.headers['content-disposition'], /^attachment; filename="[^"\r\n]+"; filename\*=UTF-8''\S+$/)
    assert.equal(result.headers['x-colado'], undefined)
  })

  test('no deja salir de la carpeta ni pedir lo que no está en el catálogo', async () => {
    const attacks = [
      '../secreto.txt',
      '..%2F..%2Fsecreto',
      '..%5Csecreto',
      '%2Fetc%2Fpasswd',
      'C%3A%5CWindows%5Cwin.ini',
      'php%3A%2F%2Ffilter',
      'tema%00',
      'tema.mp3',
      'TEMA',
      'tema%0A',
      'a'.repeat(200),
      '',
    ]
    for (const attack of attacks) {
      const result = await get(5392, attack)
      assert.equal(result.status, 400, attack)
      assert.ok(!result.body.includes(SECRET), attack)
    }
    assert.equal((await ask(5392, '/api/download.php?track[]=tema')).status, 400)
    assert.equal((await ask(5392, '/api/download.php?file=../secreto.txt')).status, 400)
    for (const track of ['desconocido', 'trampa', 'ausente', 'catalogo']) {
      const result = await get(5392, track)
      assert.equal(result.status, 404, track)
      assert.ok(!result.body.includes(SECRET), track)
      assert.ok(!result.body.includes(root), 'no revela rutas')
    }
  })

  test('solo GET y HEAD', async () => {
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
      const result = await get(5392, 'tema', { method })
      assert.equal(result.status, 405, method)
      assert.equal(result.headers.allow, 'GET, HEAD')
    }
  })

  test('admite un tramo para reanudar y rechaza el resto', async () => {
    for (const [range, from, to] of [['bytes=0-99', 0, 99], ['bytes=199000-', 199000, 199999], ['bytes=-10', 199990, 199999], ['bytes=100-999999999', 100, 199999]]) {
      const result = await get(5392, 'tema', { headers: { Range: range } })
      assert.equal(result.status, 206, range)
      assert.equal(result.headers['content-range'], `bytes ${from}-${to}/${song.length}`)
      assert.ok(result.body.equals(song.subarray(from, to + 1)), range)
    }
    const many = `bytes=${Array.from({ length: 300 }, (_, i) => `${i}-${i + 1}`).join(',')}`
    for (const range of [many, 'bytes=0-1,5-9', 'bytes=-', 'bytes=-0', 'bytes=200000-', 'bytes=9-1', 'items=0-1', 'bytes=99999999999999999999-']) {
      const result = await get(5392, 'tema', { headers: { Range: range } })
      assert.equal(result.status, 416, range.slice(0, 40))
      assert.equal(result.headers['content-range'], `bytes */${song.length}`)
    }
  })

  test('otras webs no pueden enlazarla', async () => {
    const blocked = [
      { 'Sec-Fetch-Site': 'cross-site' },
      { Referer: 'https://otra-web.example/pagina' },
      { Referer: 'https://localhost.otra-web.example/' },
      { Referer: 'http://localhost:9999/' },
      { Referer: 'basura' },
    ]
    for (const headers of blocked) assert.equal((await get(5392, 'tema', { headers })).status, 403, JSON.stringify(headers))
    const own = { Referer: 'http://localhost:5392/music', 'Sec-Fetch-Site': 'same-origin' }
    assert.equal((await get(5392, 'tema', { headers: own })).status, 200)
  })

  test('corta a quien descarga sin parar; consultar no cuenta', async () => {
    const state = await start(5393, { per_hour: 3 })
    for (let i = 0; i < 6; i++) assert.equal((await get(5393, 'tema', { method: 'HEAD' })).status, 200)
    for (let i = 0; i < 3; i++) assert.equal((await get(5393, 'tema')).status, 200)
    const result = await get(5393, 'tema')
    assert.equal(result.status, 429)
    assert.ok(Number(result.headers['retry-after']) > 3500)
    assert.equal((await get(5393, 'tema', { method: 'HEAD' })).status, 429)
    // Cambiar cabeceras no cambia de visitante.
    const spoof = { 'X-Forwarded-For': '203.0.113.9', 'X-Real-IP': '203.0.113.9', 'Client-IP': '203.0.113.9' }
    assert.equal((await get(5393, 'tema', { headers: spoof })).status, 429)
    // No se guarda la dirección IP.
    for (const name of readdirSync(state)) {
      assert.doesNotMatch(name, /127\.0\.0\.1|::1/)
      assert.doesNotMatch(readFileSync(join(state, name), 'utf8'), /127\.0\.0\.1|::1/, name)
    }
  })

  test('límite diario por visitante', async () => {
    await start(5394, { per_hour: 50, per_day: 2 })
    for (let i = 0; i < 2; i++) assert.equal((await get(5394, 'tema')).status, 200)
    const result = await get(5394, 'tema')
    assert.equal(result.status, 429)
    assert.ok(Number(result.headers['retry-after']) > 80_000)
  })

  test('tope diario entre todos los visitantes', async () => {
    await start(5395, { daily_total: 2 })
    for (let i = 0; i < 2; i++) assert.equal((await get(5395, 'tema')).status, 200)
    const result = await get(5395, 'tema')
    assert.equal(result.status, 503)
    assert.ok(Number(result.headers['retry-after']) > 0)
  })

  /** Empieza una descarga y no la lee, como haría quien quiere dejar el servidor ocupado. */
  const hold = (port) =>
    new Promise((resolve, reject) => {
      const sent = request({ host: 'localhost', port, path: '/api/download.php?track=enorme' }, (response) => {
        response.pause()
        resolve({ status: response.statusCode, release: () => sent.destroy() })
      })
      sent.on('error', reject)
      sent.end()
    })

  async function simultaneous(first, second, limits, expected) {
    const state = await start(first, limits)
    await start(second, limits, state)
    const busy = await hold(first)
    try {
      assert.equal(busy.status, 200)
      const result = await get(second, 'tema')
      assert.equal(result.status, expected)
      assert.equal(result.headers['retry-after'], '30')
    } finally {
      busy.release()
    }
    // Al cortarse la primera, el hueco queda libre.
    let status = 0
    for (let i = 0; i < 50 && status !== 200; i++) {
      await new Promise((resolve) => setTimeout(resolve, 100))
      status = (await get(second, 'tema')).status
    }
    assert.equal(status, 200)
  }

  test('limita las descargas simultáneas de un visitante', () =>
    simultaneous(5396, 5397, { per_visitor_at_once: 1, at_once: 5 }, 429))

  test('limita las descargas simultáneas en total', () =>
    simultaneous(5400, 5401, { per_visitor_at_once: 5, at_once: 1 }, 503))

  test('si no puede contar, no entrega', async () => {
    await start(5402, {}, join(root, 'secreto.txt'))
    const result = await get(5402, 'tema')
    assert.equal(result.status, 503)
    assert.ok(result.body.length < 100)
  })
})

test('el aviso distingue un límite de una espera corta', () => {
  assert.equal(reasonFor(429, '3600'), 'limit')
  assert.equal(reasonFor(429, '30'), 'busy')
  assert.equal(reasonFor(503, null), 'busy')
  assert.equal(reasonFor(404, null), 'failed')
  assert.equal(reasonFor(200, null), 'failed') // una página en lugar del audio
})
