// Reglas de la supervivencia, sin pantalla para poder probarlas.
;(function (root) {
  const EVENTS = ['enemy', 'potion', 'meal', 'coins', 'trap']
  const MAX = 100

  const create = () => ({ life: 100, food: 50, points: 0, potions: 0, meals: 0, time: 60 })

  /** El enemigo pega más fuerte según se acaba el tiempo. */
  const enemyDamage = (time) => (time > 40 ? 10 : time > 20 ? 15 : 20)

  /** `null` mientras se juega; después, 'won' o 'lost'. */
  function outcome(state) {
    if (state.life <= 0 || state.food <= 0) return 'lost'
    return state.time <= 0 ? 'won' : null
  }

  function explore(state, event) {
    if (outcome(state)) return state
    const next = { ...state }
    if (event === 'enemy') next.life -= enemyDamage(state.time)
    else if (event === 'trap') next.life -= 20
    else if (event === 'potion') next.potions += 1
    else if (event === 'meal') next.meals += 1
    else if (event === 'coins') next.points += 1000
    next.life = Math.max(0, next.life)
    return next
  }

  /** Gasta una comida o una poción para recuperar 20, sin pasar de 100. */
  function use(state, item, stat) {
    if (outcome(state) || state[item] < 1) return state
    return { ...state, [item]: state[item] - 1, [stat]: Math.min(MAX, state[stat] + 20) }
  }

  const eat = (state) => use(state, 'meals', 'food')
  const heal = (state) => use(state, 'potions', 'life')

  /** Un segundo: pasa el tiempo y aumenta el hambre. */
  function tick(state) {
    if (outcome(state)) return state
    return { ...state, time: state.time - 1, food: Math.max(0, state.food - 3) }
  }

  root.survival = { EVENTS, create, enemyDamage, outcome, explore, eat, heal, tick }
})(globalThis)
