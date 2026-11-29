import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const php = [process.env.PHP_BIN, 'C:/xampp/php/php.exe'].find((path) => path && existsSync(path))
const web = fileURLToPath(new URL('../public', import.meta.url))

const valid = {
  name: 'Persona de Prueba',
  email: 'prueba@example.com',
  company: '',
  reason: 'job',
  message: 'Mensaje de prueba para el formulario.',
  privacy: true,
  website: '',
}

describe('contacto profesional', { skip: !php && 'sin PHP' }, () => {
  const servers = []
  let folder
  let log

  async function start(port, env) {
    // Sin heredar un destinatario del entorno.
    const base = { ...process.env, BOOKING_TO: '', CONTACT_TO: '', BOOKING_FROM: '', BOOKING_LOG: '', SCRIPT_URL: '', SCRIPT_SECRET: '' }
    // Nunca se usa la configuración real: apunta a un archivo que no existe.
    base.BOOKING_CONFIG = join(folder, 'sin-configuracion.php')
    servers.push(spawn(php, ['-S', `localhost:${port}`, '-t', web], { env: { ...base, ...env }, stdio: 'ignore' }))
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(`http://localhost:${port}/api/contact.php`)
        return
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }
    throw new Error('PHP no arrancó')
  }

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), 'vx-contacto-'))
    log = join(folder, 'envios.log')
    await start(5398, { BOOKING_LOG: log, BOOKING_RATE_DIR: folder })
  })

  after(() => {
    for (const server of servers) server.kill()
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  })

  const post = (body, { port = 5398, file = 'contact', ...headers } = {}) =>
    fetch(`http://localhost:${port}/api/${file}.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  const records = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map(JSON.parse) : [])

  test('rechaza lo que no es un envío de la propia web', async () => {
    assert.equal((await fetch('http://localhost:5398/api/contact.php')).status, 405)
    assert.equal((await post(valid, { Origin: 'https://otra-web.example' })).status, 403)
    assert.equal((await post(valid, { 'Sec-Fetch-Site': 'cross-site' })).status, 403)
    assert.equal((await post(valid, { 'Content-Type': 'text/plain' })).status, 415)
    assert.equal((await post('no es json')).status, 400)
    assert.equal((await post({ ...valid, message: 'x'.repeat(20000) })).status, 413)
    assert.equal((await fetch('http://localhost:5398/api/_formulario.php')).status, 404)
    assert.equal(records().length, 0)
  })

  test('valida cada campo', async () => {
    const response = await post({ name: 'a', email: 'mal', company: 'x'.repeat(200), reason: 'nada', message: 'corto', privacy: 'sí' })
    assert.equal(response.status, 422)
    const { errors } = await response.json()
    assert.deepEqual(Object.keys(errors).sort(), ['company', 'email', 'message', 'name', 'privacy', 'reason'])
  })

  test('el campo trampa se responde sin enviar', async () => {
    assert.equal((await post({ ...valid, website: 'http://spam.example' })).status, 200)
    assert.equal(records().length, 0)
  })

  test('envía, sin saltos de línea en las cabeceras, y limita los envíos', async () => {
    assert.equal((await post({ ...valid, company: 'ACME\r\nBcc: otro@example.com' })).status, 200)
    const [record] = records()
    assert.equal(record.form, 'contact')
    assert.doesNotMatch(record.company, /[\r\n]/)
    for (let i = 0; i < 4; i++) assert.equal((await post(valid)).status, 200)
    assert.equal((await post(valid)).status, 429)
    assert.equal(records().length, 5)
  })

  test('si no puede contar, no envía', async () => {
    await start(5399, { BOOKING_LOG: log, BOOKING_RATE_DIR: join(folder, 'no-existe') })
    assert.equal((await post(valid, { port: 5399 })).status, 503)
  })

  test('con Google Apps Script envía desde el servidor y comprueba la respuesta', async () => {
    const received = []
    // Como Google: ejecuta con el POST y redirige a donde está la respuesta.
    const google = createServer((request, response) => {
      if (request.url === '/resultado') {
        const ok = received.at(-1)?.secret === 'frase-de-prueba'
        return response.end(JSON.stringify({ ok }))
      }
      let body = ''
      request.on('data', (part) => (body += part))
      request.on('end', () => {
        received.push({ method: request.method, ...JSON.parse(body) })
        response.writeHead(302, { Location: `http://127.0.0.1:${google.address().port}/resultado` }).end()
      })
    })
    await new Promise((resolve) => google.listen(0, '127.0.0.1', resolve))
    const url = `http://127.0.0.1:${google.address().port}/exec`
    const rates = () => mkdtempSync(join(folder, 'limite-'))
    try {
      await start(5404, { SCRIPT_URL: url, SCRIPT_SECRET: 'frase-de-prueba', BOOKING_RATE_DIR: rates() })
      const response = await post(valid, { port: 5404 })
      assert.deepEqual([response.status, await response.json()], [200, { ok: true }])
      assert.equal(received[0].method, 'POST')
      assert.equal(received[0].replyTo, valid.email)
      assert.match(received[0].subject, /Contacto profesional/)
      assert.match(received[0].body, /Persona de Prueba/)
      assert.equal((await post(valid, { port: 5404, file: 'booking' })).status, 422) // faltan fecha y ciudad

      await start(5405, { SCRIPT_URL: url, SCRIPT_SECRET: 'otra', BOOKING_RATE_DIR: rates() })
      assert.equal((await post(valid, { port: 5405 })).status, 500)

      await start(5406, { SCRIPT_URL: url, BOOKING_RATE_DIR: rates() })
      assert.equal((await post(valid, { port: 5406 })).status, 503) // falta la frase
    } finally {
      google.close()
    }
    await start(5407, { SCRIPT_URL: url, SCRIPT_SECRET: 'frase-de-prueba', BOOKING_RATE_DIR: rates() })
    assert.equal((await post(valid, { port: 5407 })).status, 500) // Google no responde
  })

  test('sin destinatario avisa de que falta configurarlo', async () => {
    await start(5403, { BOOKING_RATE_DIR: folder })
    const response = await post(valid, { port: 5403 })
    assert.equal(response.status, 503)
    assert.equal((await response.json()).error, 'not_configured')
  })
})
