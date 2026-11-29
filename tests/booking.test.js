import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const php = [process.env.PHP_BIN, 'C:/xampp/php/php.exe'].find((path) => path && existsSync(path))
const PORT = 5391
const URL_ = `http://localhost:${PORT}/api/booking.php`

const valid = {
  name: 'Persona de Prueba',
  email: 'prueba@example.com',
  date: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
  city: 'Granada',
  venue: '',
  type: 'club',
  budget: '',
  message: 'Mensaje de prueba para el formulario.',
  privacy: true,
  website: '',
}

describe('formulario de bookings', { skip: !php && 'sin PHP' }, () => {
  let server
  let folder
  let log

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), 'vx-booking-'))
    log = join(folder, 'envios.log')
    server = spawn(php, ['-S', `localhost:${PORT}`, '-t', fileURLToPath(new URL('../public', import.meta.url))], {
      env: { ...process.env, BOOKING_LOG: log, BOOKING_RATE_DIR: folder },
      stdio: 'ignore',
    })
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(URL_)
        return
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }
    throw new Error('PHP no arrancó')
  })

  after(() => {
    server?.kill()
    rmSync(folder, { recursive: true, force: true })
  })

  const post = (body, headers = {}) =>
    fetch(URL_, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  const entries = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').length : 0)

  test('solo admite POST en JSON desde la propia web', async () => {
    assert.equal((await fetch(URL_)).status, 405)
    assert.equal((await post(valid, { Origin: 'https://otra.example' })).status, 403)
    assert.equal((await post('a=1', { 'Content-Type': 'text/plain' })).status, 415)
    assert.equal((await post('{no es json')).status, 400)
    assert.equal((await post({ ...valid, message: 'x'.repeat(20000) })).status, 413)
    assert.equal(entries(), 0)
  })

  test('valida cada campo', async () => {
    const response = await post({ ...valid, email: 'no', date: '2000-01-01', type: 'x', privacy: false, message: 'corto' })
    assert.equal(response.status, 422)
    const { errors } = await response.json()
    assert.deepEqual(Object.keys(errors).sort(), ['date', 'email', 'message', 'privacy', 'type'])
  })

  test('el campo trampa no genera envío', async () => {
    assert.equal((await post({ ...valid, website: 'spam' })).status, 200)
    assert.equal(entries(), 0)
  })

  test('un envío correcto se registra sin saltos de línea en las cabeceras', async () => {
    const response = await post({ ...valid, name: 'Ana\r\nBcc: otro@example.com' }, { Origin: `http://localhost:${PORT}` })
    assert.equal(response.status, 200)
    assert.equal(entries(), 1)
    assert.doesNotMatch(JSON.parse(readFileSync(log, 'utf8').trim()).name, /[\r\n]/)
  })

  test('limita los envíos por hora', async () => {
    let last
    for (let i = 0; i < 6; i++) last = await post(valid)
    assert.equal(last.status, 429)
    assert.equal(entries(), 5)
  })
})
