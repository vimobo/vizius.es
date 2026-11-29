import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Las reglas son scripts clásicos: al cargarlos dejan su objeto en `globalThis`.
const GAMES = ['supervivencia', 'piedra-papel-spock', 'tres-en-raya', 'adivina-color', 'reflejos', 'simon', 'ahorcado', 'parejas']
await import('../public/juegos/comun/arcade.js')
for (const game of GAMES) await import(`../public/juegos/${game}/rules.js`)
const { arcade, survival, spock, ticTacToe, colorGuess, reflex, simon, hangman, pairs } = globalThis

/** Devuelve en orden los valores dados, para que el azar sea predecible. */
const sequence = (...values) => {
  let i = 0
  return () => values[i++ % values.length]
}

test('cada juego carga sus archivos y no pide nada de fuera', () => {
  for (const game of GAMES) {
    const html = readFileSync(new URL(`../public/juegos/${game}/index.html`, import.meta.url), 'utf8')
    for (const file of ['../comun/arcade.css', 'style.css', '../comun/arcade.js', 'rules.js', 'game.js']) {
      assert.ok(html.includes(`"${file}"`), `${game}: ${file}`)
    }
    assert.doesNotMatch(html, /https?:\/\/|type="module"/, game)
  }
})

test('cada juego tiene los mismos textos en los dos idiomas', () => {
  for (const game of GAMES) {
    const code = readFileSync(new URL(`../public/juegos/${game}/game.js`, import.meta.url), 'utf8')
    let texts
    const stop = new Error('textos leídos')
    const fake = {
      arcade: { setup: (value) => { texts = value; throw stop } },
      survival, spock, ticTacToe, colorGuess, reflex, simon, hangman, pairs,
    }
    assert.throws(() => new Function('globalThis', code)(fake), stop)
    assert.deepEqual(Object.keys(texts.es).sort(), Object.keys(texts.en).sort(), game)
    const html = readFileSync(new URL(`../public/juegos/${game}/index.html`, import.meta.url), 'utf8')
    for (const [, key] of html.matchAll(/data-text="(\w+)"/g)) {
      assert.ok(texts.es[key] || ['start', 'restart'].includes(key), `${game}: falta el texto ${key}`)
    }
  }
})

test('Pixel Paint carga sus archivos y está en los dos idiomas', () => {
  const folder = new URL('../public/apps/pixel-paint/', import.meta.url)
  const html = readFileSync(new URL('index.html', folder), 'utf8')
  for (const [, file] of html.matchAll(/(?:href|src)="([^"]+)"/g)) readFileSync(new URL(file, folder))
  let texts
  const stop = new Error('textos leídos')
  const fake = { arcade: { setup: (value) => { texts = value; throw stop } } }
  const code = readFileSync(new URL('app.js', folder), 'utf8')
  assert.throws(() => new Function('globalThis', code)(fake), stop)
  assert.deepEqual(Object.keys(texts.es).sort(), Object.keys(texts.en).sort())
})

test('el idioma sale de la dirección o del navegador', () => {
  assert.equal(arcade.language('?lang=en', 'es-ES'), 'en')
  assert.equal(arcade.language('', 'es-ES'), 'es')
  assert.equal(arcade.language('?lang=fr', 'de'), 'en')
})

test('barajar conserva las cartas y no toca el original', () => {
  const cards = [1, 2, 3, 4, 5]
  const mixed = arcade.shuffle(cards, sequence(0))
  assert.deepEqual(cards, [1, 2, 3, 4, 5])
  assert.deepEqual([...mixed].sort(), cards)
  assert.notDeepEqual(mixed, cards)
})

test('supervivencia: daño, recursos y final', () => {
  const state = survival.create()
  assert.deepEqual([60, 41, 40, 21, 20, 1].map(survival.enemyDamage), [10, 10, 15, 15, 20, 20])
  assert.equal(survival.explore(state, 'enemy').life, 90)
  assert.equal(survival.explore(state, 'coins').points, 1000)
  assert.equal(survival.eat(state), state, 'sin comida no se come')
  assert.equal(survival.eat({ ...state, meals: 1, food: 95 }).food, 100)
  assert.equal(survival.heal({ ...state, potions: 2, life: 50 }).potions, 1)
  assert.equal(survival.tick(state).food, 47)
  assert.equal(survival.outcome({ ...state, life: 0 }), 'lost')
  assert.equal(survival.outcome({ ...state, time: 0 }), 'won')
  assert.equal(survival.outcome({ ...state, time: 0, food: 0 }), 'lost')
  const over = { ...state, life: 0 }
  assert.equal(survival.explore(over, 'coins'), over, 'terminado, nada cambia')
  assert.equal(survival.tick(over), over)
})

test('piedra, papel, tijera, lagarto, Spock: cada jugada gana a dos y pierde con dos', () => {
  for (const mine of spock.MOVES) {
    const results = spock.MOVES.map((theirs) => spock.duel(mine, theirs))
    assert.equal(results.filter((r) => r === 'win').length, 2, mine)
    assert.equal(results.filter((r) => r === 'lose').length, 2, mine)
    assert.equal(spock.duel(mine, mine), 'draw')
  }
  assert.equal(spock.duel('spock', 'rock'), 'win')
})

test('tres en raya: líneas y empate', () => {
  assert.deepEqual(ticTacToe.winningLine(['O', 'O', 'O', '', '', '', '', '', '']), [0, 1, 2])
  assert.deepEqual(ticTacToe.winningLine(['', '', 'X', '', 'X', '', 'X', '', '']), [2, 4, 6])
  assert.equal(ticTacToe.winningLine(Array(9).fill('')), null)
  assert.equal(ticTacToe.isDraw([...'OXOOXXXOO']), true)
  assert.equal(ticTacToe.isDraw([...'OOOXXOXOX']), false)
})

test('adivina el color: seis colores que se distinguen', () => {
  for (let i = 0; i < 50; i++) {
    const { colors, answer } = colorGuess.round()
    assert.equal(new Set(colors).size, 6)
    assert.ok(answer >= 0 && answer < 6)
  }
})

test('reflejos: solo cuenta mientras está encendido', () => {
  assert.equal(reflex.delay(() => 0), 2000)
  assert.equal(reflex.delay(() => 0.999), 6000)
  assert.equal(reflex.judge(null, 100).result, 'early')
  assert.deepEqual(reflex.judge(1000, 1250), { result: 'hit', ms: 250 })
  assert.equal(reflex.judge(1000, 1000 + reflex.WINDOW + 1).result, 'late')
})

test('simón: la secuencia crece y se repite en orden', () => {
  const steps = simon.extend(simon.extend([], () => 0), () => 0.99)
  assert.deepEqual(steps, ['red', 'blue'])
  assert.equal(simon.press(steps, 0, 'red'), 'next')
  assert.equal(simon.press(steps, 1, 'blue'), 'complete')
  assert.equal(simon.press(steps, 1, 'red'), 'wrong')
})

test('ahorcado: los espacios no hay que adivinarlos y la Ñ existe', () => {
  let state = hangman.create('LA CORUÑA')
  for (const letter of 'LACORUÑ') state = hangman.guess(state, letter)
  assert.equal(hangman.outcome(state), 'won')
  assert.equal(state.lives, hangman.LIVES)
  for (const city of hangman.CITIES) {
    assert.ok([...city].every((c) => c === ' ' || hangman.LETTERS.includes(c)), city)
  }
})

test('ahorcado: se pierde al agotar las vidas y repetir letra no resta', () => {
  let state = hangman.guess(hangman.create('VIGO'), 'Z')
  assert.equal(hangman.guess(state, 'Z'), state)
  for (const letter of 'ABCDEFHJK') state = hangman.guess(state, letter)
  assert.equal(state.lives, 0)
  assert.equal(hangman.outcome(state), 'lost')
  assert.equal(hangman.guess(state, 'V'), state)
})

test('parejas: colores distintos y una carta no es pareja de sí misma', () => {
  const colors = pairs.colors()
  assert.equal(new Set(colors).size, pairs.PAIRS)
  assert.ok(colors.every((c) => /^#[0-9a-f]{6}$/.test(c)))
  const cards = ['#000000', '#000000', '#ffffff']
  assert.equal(pairs.isPair(cards, 0, 1), true)
  assert.equal(pairs.isPair(cards, 0, 0), false)
  assert.equal(pairs.isPair(cards, 0, 2), false)
})
