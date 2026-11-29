const { arcade, reflex } = globalThis

const t = arcade.setup({
  es: {
    title: 'Reflejos', hits: 'Aciertos', best: 'Mejor', pad: 'Pulsa cuando se ponga verde',
    help: 'Espera a que el cuadrado se ponga verde y púlsalo antes de que se apague. También vale la barra espaciadora.',
    ready: 'Pulsa «Empezar».', wait: 'Espera…', hit: '¡Bien! {ms} ms', late: 'Tarde: {ms} ms.',
    early: 'Demasiado pronto.', missed: 'Se ha apagado.',
  },
  en: {
    title: 'Reflexes', hits: 'Hits', best: 'Best', pad: 'Press when it turns green',
    help: 'Wait for the square to turn green and press it before it goes out. The space bar works too.',
    ready: 'Press “Start”.', wait: 'Wait for it…', hit: 'Nice! {ms} ms', late: 'Too late: {ms} ms.',
    early: 'Too soon.', missed: 'It went out.',
  },
})

const el = (id) => document.getElementById(id)
const pad = el('pad')
let lit = null
let playing = false
let timers = []
let hits = 0
let best = Infinity

pad.setAttribute('aria-label', t('pad'))

function stop() {
  timers.forEach(clearTimeout)
  timers = []
  playing = false
  lit = null
  pad.classList.remove('go')
  pad.disabled = true
  el('start').disabled = false
}

function finish(key, values, tone) {
  stop()
  arcade.say(t(key, values), tone)
  el('start').textContent = t('restart')
  el('start').focus()
}

function start() {
  stop()
  playing = true
  el('start').disabled = true
  pad.disabled = false
  pad.focus()
  arcade.say(t('wait'))
  const wait = reflex.delay()
  timers.push(
    setTimeout(() => {
      pad.classList.add('go')
      lit = performance.now()
    }, wait),
    // Un margen para que una pulsación en el límite llegue a contarse como tardía.
    setTimeout(() => finish('missed', {}, 'bad'), wait + reflex.WINDOW + 250),
  )
}

function press() {
  if (!playing) return
  const { result, ms } = reflex.judge(lit, performance.now())
  if (result === 'hit') {
    hits += 1
    best = Math.min(best, ms)
    arcade.put('hits', hits)
    arcade.put('best', `${best} ms`)
  }
  finish(result, { ms }, result === 'hit' ? 'good' : 'bad')
}

// `pointerdown` mide el instante del toque, no el de soltar.
pad.addEventListener('pointerdown', press)
pad.addEventListener('keydown', (event) => {
  if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
    event.preventDefault()
    press()
  }
})
el('start').addEventListener('click', start)
arcade.say(t('ready'))
