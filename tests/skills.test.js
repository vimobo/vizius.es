import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const skills = JSON.parse(readFileSync(new URL('../src/data/skills.json', import.meta.url), 'utf8'))

test('cada tecnología tiene nombre, color y lo que dibuja su apartado', () => {
  for (const tool of skills.tools) assert.ok(tool.name && tool.symbol.length <= 2, tool.name)
  for (const database of skills.databases) assert.ok(database.name && database.model, database.name)
  for (const item of [...skills.tools, ...skills.databases]) assert.match(item.color, /^#[0-9a-f]{6}$/, item.name)
})

test('los dibujos de los sistemas son rectangulares y sus colores existen', () => {
  for (const system of skills.systems) {
    const width = system.pixels[0].length
    for (const row of system.pixels) {
      assert.equal(row.length, width, system.name)
      for (const key of row) assert.ok(key === '.' || system.colors[key], `${system.name}: «${key}»`)
    }
  }
})
