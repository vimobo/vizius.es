// Ahorcado con ciudades de España y diez vidas.
;(function (root) {
  const LIVES = 10
  const LETTERS = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ']

  const CITIES = [
    'BARCELONA', 'MADRID', 'VALENCIA', 'SEVILLA', 'ZARAGOZA', 'MALAGA', 'GRANADA', 'CORDOBA',
    'TOLEDO', 'SALAMANCA', 'VALLADOLID', 'BILBAO', 'SAN SEBASTIAN', 'SANTANDER', 'OVIEDO', 'GIJON',
    'LA CORUÑA', 'VIGO', 'PAMPLONA', 'LOGROÑO', 'BURGOS', 'LEON', 'CADIZ', 'ALMERIA', 'JAEN',
    'HUELVA', 'TARRAGONA', 'GIRONA', 'LLEIDA', 'PALMA', 'IBIZA', 'MENORCA',
    'SANTIAGO DE COMPOSTELA', 'MERIDA', 'CACERES', 'ALICANTE', 'CASTELLON', 'MURCIA', 'ALBACETE',
    'CUENCA',
  ]

  const create = (word) => ({ word, tried: [], lives: LIVES })

  const solved = (state) =>
    [...state.word].every((char) => char === ' ' || state.tried.includes(char))

  const outcome = (state) => (solved(state) ? 'won' : state.lives <= 0 ? 'lost' : null)

  function guess(state, letter) {
    if (outcome(state) || state.tried.includes(letter)) return state
    return {
      ...state,
      tried: [...state.tried, letter],
      lives: state.word.includes(letter) ? state.lives : state.lives - 1,
    }
  }

  root.hangman = { LIVES, LETTERS, CITIES, create, solved, outcome, guess }
})(globalThis)
