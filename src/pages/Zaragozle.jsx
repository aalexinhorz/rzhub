import { useState, useEffect, useCallback, useMemo } from 'react'
import SEO, { SITE_URL } from '../components/SEO'
import Footer from '../components/Footer'
import usePlayers from '../hooks/usePlayers'
import { fechaHoyMadrid, numeroPuzzle, calcularRacha } from '../lib/zaragozleRacha'
import { InvitacionRegistro } from '../components/SoloRegistrados'
import './Zaragozle.css'


// Jugadores del Real Zaragoza (con id de players, para la foto al acabar),
// y desde el 11/12/2026 también leyendas y vocabulario zaragocista (con pista).
// La palabra de un jugador va en mayúsculas y sin acentos; para los que tienen un
// short_name "roto" en Supabase (con espacio, punto o igual al nombre
// completo) se usa a mano una versión limpia de una sola palabra. El
// id enlaza con la tabla players para poder enseñar su foto al acabar.
// Como cada jugador tiene un nombre de longitud distinta, el tablero
// se adapta cada día al largo de esa palabra (no siempre son 5 letras,
// a diferencia del Wordle original) — es el precio de tematizar solo
// con la plantilla en vez de con vocabulario genérico.
// Lista hasta el 10/12/2026: no se toca, para que las partidas ya
// jugadas sigan cuadrando con su palabra.
const PALABRAS_ANTES = [
  { id: 39, palabra: 'ANARTZ' },
  { id: 56, palabra: 'ANDER' },
  { id: 17, palabra: 'BARRACHINA' },
  { id: 16, palabra: 'BERRAR' },
  { id: 34, palabra: 'CUENCA' },
  { id: 199, palabra: 'GARCIA' },
  { id: 197, palabra: 'GONZALEZ' },
  { id: 85, palabra: 'MONZON' },
  { id: 194, palabra: 'ESPIAU' },
  { id: 83, palabra: 'FACCHIN' },
  { id: 48, palabra: 'PINILLA' },
  { id: 81, palabra: 'VADILLO' },
  { id: 82, palabra: 'TOBAJAS' },
  { id: 37, palabra: 'JARDI' },
  { id: 433, palabra: 'DELGADO' },
  { id: 72, palabra: 'GABILONDO' },
  { id: 84, palabra: 'FRANCO' },
  { id: 388, palabra: 'LAKEN' },
  { id: 198, palabra: 'LALO' },
  { id: 26, palabra: 'TERRER' },
  { id: 463, palabra: 'SANGALLI' },
  { id: 387, palabra: 'MANOLACHE' },
  { id: 183, palabra: 'URENA' },
  { id: 43, palabra: 'SANS' },
  { id: 40, palabra: 'ADEMO' },
  { id: 41, palabra: 'PEREIRA' },
  { id: 38, palabra: 'DIEZ' },
  { id: 435, palabra: 'IRANZO' },
  { id: 25, palabra: 'SAIDU' },
  { id: 18, palabra: 'RUBIO' },
  { id: 185, palabra: 'WESTERVELD' },
  { id: 175, palabra: 'ESCUDERO' },
  { id: 7, palabra: 'TACHI' },
]

const PALABRAS = [
  { id: 39, palabra: 'ANARTZ' },
  { id: 56, palabra: 'ANDER' },
  { id: 17, palabra: 'BARRACHINA' },
  { id: 34, palabra: 'CUENCA' },
  { id: 197, palabra: 'DIEGO' },
  { id: 85, palabra: 'MONZON' },
  { id: 194, palabra: 'ESPIAU' },
  { id: 83, palabra: 'FACCHIN' },
  { id: 48, palabra: 'PINILLA' },
  { id: 81, palabra: 'VADILLO' },
  { id: 82, palabra: 'TOBAJAS' },
  { id: 37, palabra: 'JARDI' },
  { id: 433, palabra: 'DELGADO' },
  { id: 72, palabra: 'GABILONDO' },
  { id: 84, palabra: 'FRANCO' },
  { id: 388, palabra: 'LAKEN' },
  { id: 198, palabra: 'LALO' },
  { id: 26, palabra: 'TERRER' },
  { id: 463, palabra: 'SANGALLI' },
  { id: 183, palabra: 'UREÑA' },
  { id: 43, palabra: 'SANS' },
  { id: 40, palabra: 'ADEMO' },
  { id: 41, palabra: 'PEREIRA' },
  { id: 38, palabra: 'DIEZ' },
  { id: 435, palabra: 'IRANZO' },
  { id: 25, palabra: 'SAIDU' },
  { id: 18, palabra: 'RUBIO' },
  { id: 185, palabra: 'WESTERVELD' },
  { id: 175, palabra: 'ESCUDERO' },
  { id: 7, palabra: 'TACHI' },
  // Desde el 11/12/2026: leyendas (sin id, con texto al acabar) y
  // vocabulario zaragocista.
  { palabra: 'NAYIM', pista: 'Leyenda: el gol desde medio campo en París (1995)' },
  { palabra: 'ESNAIDER', pista: 'Leyenda: Juan Eduardo Esnáider, Recopa de 1995' },
  { palabra: 'POYET', pista: 'Leyenda: Gus Poyet, Recopa de 1995' },
  { palabra: 'CEDRUN', pista: 'Leyenda: Andoni Cedrún, portero de la Recopa' },
  { palabra: 'ARAGON', pista: 'Leyenda: Santiago Aragón, Recopa de 1995' },
  { palabra: 'PARDEZA', pista: 'Leyenda: Miguel Pardeza, Recopa de 1995' },
  { palabra: 'BELSUE', pista: 'Leyenda: Alberto Belsué, Recopa de 1995' },
  { palabra: 'CANI', pista: 'Leyenda: Rubén Gracia «Cani»' },
  { palabra: 'ZAPATER', pista: 'Leyenda: Alberto Zapater, capitán zaragozano' },
  { palabra: 'MILITO', pista: 'Leyenda: Diego Milito, el Príncipe' },
  { palabra: 'VILLA', pista: 'Leyenda: David Villa, del Real Zaragoza a campeón del mundo' },
  { palabra: 'VIOLETA', pista: 'Leyenda: José Luis Violeta, el León de Torrero' },
  { palabra: 'LAPETRA', pista: 'Leyenda: Carlos Lapetra, de los Magníficos' },
  { palabra: 'MARCELINO', pista: 'Leyenda: Marcelino Martínez, de los Magníficos' },
  { palabra: 'GALLETTI', pista: 'Leyenda: Luciano Galletti, final de Copa 2004' },
  { palabra: 'MOVILLA', pista: 'Leyenda: José María Movilla' },
  { palabra: 'AIMAR', pista: 'Leyenda: Pablo Aimar' },
  { palabra: 'ROMAREDA', pista: 'El estadio del Real Zaragoza' },
  { palabra: 'LEON', pista: 'El león del escudo del Real Zaragoza' },
  { palabra: 'PILAR', pista: 'La Virgen del Pilar, patrona de Zaragoza' },
  { palabra: 'CIERZO', pista: 'El viento de Zaragoza' },
  { palabra: 'RECOPA', pista: 'París, 10 de mayo de 1995' },
  { palabra: 'MAGNIFICOS', pista: 'La delantera de los años 60' },
  { palabra: 'TORRERO', pista: 'El barrio y el antiguo campo del Real Zaragoza' },
  { palabra: 'ASCENSO', pista: 'Lo que queremos todos' },
]

const FILAS_TECLADO = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BORRAR'],
]

// Mezcla de bits (como en los generadores de números aleatorios) para que
// dos fechas seguidas caigan en palabras sin relación.
function mezclar(h) {
  h ^= h >>> 16
  h = Math.imul(h, 0x45d9f3b)
  h ^= h >>> 16
  h = Math.imul(h, 0x45d9f3b)
  h ^= h >>> 16
  return h >>> 0
}

// Orden de las palabras desde el 14/12/2026: jugadores de la plantilla y
// leyendas/vocabulario barajados (siempre igual) e intercalados, para que no
// salgan dos del mismo tipo seguidos mientras queden de los dos. No se
// repite ninguna hasta pasar por todas.
function barajar(lista, semilla) {
  const r = [...lista]
  let h = semilla
  for (let i = r.length - 1; i > 0; i--) {
    h = mezclar(h + i)
    const j = h % (i + 1)
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
const ORDEN = (() => {
  const jugadores = barajar(PALABRAS.filter(p => p.id), 1932)
  const otras = barajar(PALABRAS.filter(p => !p.id), 1995)
  const out = []
  while (jugadores.length || otras.length) {
    if (jugadores.length) out.push(jugadores.shift())
    if (otras.length) out.push(otras.shift())
  }
  return out
})()

function hashString(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}

// Algoritmo estándar de Wordle: primero se marcan los aciertos exactos
// y se "consumen" esas letras del objetivo; solo después se buscan las
// letras presentes en otra posición entre las que quedan sin consumir.
// Así una letra repetida en el intento pero una sola vez en el objetivo
// no se marca "presente" dos veces.
function evaluarIntento(objetivo, intento) {
  const resultado = Array(intento.length).fill('ausente')
  const disponibles = [...objetivo]

  for (let i = 0; i < intento.length; i++) {
    if (intento[i] === objetivo[i]) {
      resultado[i] = 'correcta'
      disponibles[i] = null
    }
  }
  for (let i = 0; i < intento.length; i++) {
    if (resultado[i] === 'correcta') continue
    const idx = disponibles.indexOf(intento[i])
    if (idx !== -1) {
      resultado[i] = 'presente'
      disponibles[idx] = null
    }
  }
  return resultado
}

const EMOJI_ESTADO = { correcta: '🟩', presente: '🟨', ausente: '⬛' }

function Tecla({ letra, estado, onClick }) {
  const esAncha = letra === 'ENTER' || letra === 'BORRAR'
  return (
    <button
      type="button"
      className={`zaragozle-tecla${esAncha ? ' es-ancha' : ''}${estado ? ` es-${estado}` : ''}`}
      onClick={() => onClick(letra)}
    >
      {letra === 'BORRAR' ? '⌫' : letra === 'ENTER' ? 'ENTER' : letra}
    </button>
  )
}

function RachaZaragozle({ fecha }) {
  const { actual, mejor } = calcularRacha(fecha)
  return (
    <div className="zaragozle-racha">
      <span className="zaragozle-racha__dato"><strong>🔥 {actual}</strong> {actual === 1 ? 'día seguido' : 'días seguidos'}</span>
      <span className="zaragozle-racha__dato"><strong>{mejor}</strong> mejor racha</span>
    </div>
  )
}

export default function Zaragozle() {
  const { players } = usePlayers()
  const fecha = fechaHoyMadrid()
  const puzzle = numeroPuzzle(fecha)
  const storageKey = `zaragozle_${fecha}`

  // Hasta el 10/12/2026 se usaba la lista original (33 palabras); así las
  // partidas ya jugadas siguen cuadrando con su palabra.
  const entradaDia = useMemo(() => {
    const lista = fecha < '2026-12-11' ? PALABRAS_ANTES : PALABRAS
    // Fechas seguidas daban hashes seguidos, así que la palabra avanzaba de
    // uno en uno por la lista (y salían todas las leyendas seguidas). Desde
    // el 14/12/2026 se usa un orden fijo barajado; los días anteriores no cambian.
    if (fecha < '2026-12-14') return lista[hashString(fecha) % lista.length]
    const dias = Math.round((new Date(`${fecha}T00:00:00Z`) - new Date('2026-12-14T00:00:00Z')) / 86400000)
    return ORDEN[dias % ORDEN.length]
  }, [fecha])
  const objetivo = entradaDia.palabra
  const LARGO = objetivo.length
  // Una palabra larga (Westerveld, Barrachina...) merece algún intento
  // extra — el Wordle real siempre da 6 porque siempre son 5 letras,
  // pero aquí el largo varía según el jugador que toque ese día.
  const INTENTOS_MAX = Math.max(6, LARGO - 3)
  const jugadorObjetivo = entradaDia.id ? players.find(p => p.id === `db_${entradaDia.id}`) || null : null

  const [intentos, setIntentos] = useState([]) // [{letras, resultado}]
  const [actual, setActual] = useState('')
  const [estadoPartida, setEstadoPartida] = useState('jugando') // jugando | ganado | perdido
  const [sacudir, setSacudir] = useState(false)
  const [aviso, setAviso] = useState('')
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    const guardado = localStorage.getItem(storageKey)
    if (!guardado) return
    try {
      const datos = JSON.parse(guardado)
      setIntentos(datos.intentos || [])
      setEstadoPartida(datos.estado || 'jugando')
    } catch { /* localStorage corrupto: se ignora y se empieza de cero */ }
  }, [storageKey])

  function guardar(nuevosIntentos, nuevoEstado) {
    localStorage.setItem(storageKey, JSON.stringify({ intentos: nuevosIntentos, estado: nuevoEstado }))
  }

  const enviarIntento = useCallback(() => {
    if (estadoPartida !== 'jugando') return
    if (actual.length !== LARGO) {
      setAviso(`La palabra tiene ${LARGO} letras`)
      setSacudir(true)
      setTimeout(() => setSacudir(false), 500)
      setTimeout(() => setAviso(''), 1500)
      return
    }
    const resultado = evaluarIntento(objetivo, actual)
    const fila = { letras: actual, resultado }
    const nuevosIntentos = [...intentos, fila]
    setIntentos(nuevosIntentos)
    setActual('')

    let nuevoEstado = 'jugando'
    if (actual === objetivo) nuevoEstado = 'ganado'
    else if (nuevosIntentos.length >= INTENTOS_MAX) nuevoEstado = 'perdido'
    setEstadoPartida(nuevoEstado)
    guardar(nuevosIntentos, nuevoEstado)
  }, [actual, estadoPartida, intentos, objetivo, storageKey])

  const pulsarTecla = useCallback((tecla) => {
    if (estadoPartida !== 'jugando') return
    if (tecla === 'ENTER') { enviarIntento(); return }
    if (tecla === 'BORRAR') { setActual(a => a.slice(0, -1)); return }
    setActual(a => (a.length < LARGO ? a + tecla : a))
  }, [estadoPartida, enviarIntento])

  // Teclado físico: mismas teclas que el teclado en pantalla.
  useEffect(() => {
    function onKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tecla = e.key.toUpperCase()
      if (tecla === 'ENTER') { pulsarTecla('ENTER'); return }
      if (tecla === 'BACKSPACE') { pulsarTecla('BORRAR'); return }
      if (/^[A-ZÑ]$/.test(tecla)) pulsarTecla(tecla)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pulsarTecla])

  // Mejor estado conocido de cada letra, para colorear el teclado
  // (verde > amarillo > gris, nunca se "degrada" una letra ya en verde).
  const estadoLetras = useMemo(() => {
    const mapa = {}
    const prioridad = { ausente: 0, presente: 1, correcta: 2 }
    intentos.forEach(({ letras, resultado }) => {
      letras.split('').forEach((letra, i) => {
        if (!mapa[letra] || prioridad[resultado[i]] > prioridad[mapa[letra]]) mapa[letra] = resultado[i]
      })
    })
    return mapa
  }, [intentos])

  function compartir() {
    const cabecera = `Zaragozle #${puzzle} — ${estadoPartida === 'ganado' ? `${intentos.length}/${INTENTOS_MAX}` : 'X/' + INTENTOS_MAX}`
    const grid = intentos.map(({ resultado }) => resultado.map(r => EMOJI_ESTADO[r]).join('')).join('\n')
    const texto = `${cabecera}\n${grid}\n${SITE_URL}/zaragozle`
    navigator.clipboard?.writeText(texto).then(() => {
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    })
  }

  const filasVacias = Math.max(0, INTENTOS_MAX - intentos.length - (estadoPartida === 'jugando' ? 1 : 0))

  return (
    <div className="zaragozle-page">
      <SEO
        title="Zaragozle | El Wordle del Real Zaragoza | RZ Hub"
        description="Adivina cada día la palabra secreta relacionada con la plantilla del Real Zaragoza. Un Wordle temático zaragocista."
        keywords="zaragozle, wordle Real Zaragoza, juego diario Real Zaragoza"
        path="/zaragozle"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Zaragozle | RZ Hub',
          url: `${SITE_URL}/zaragozle`,
          applicationCategory: 'SportsApplication',
          operatingSystem: 'Web',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          description: 'Wordle diario temático del Real Zaragoza: adivina la palabra secreta relacionada con la plantilla.',
        }}
      />

      <div className="zaragozle-page__hero">
        <p className="rz-eyebrow rz-eyebrow--yellow zaragozle-page__eyebrow">Puzzle diario · #{puzzle}</p>
        <h1 className="zaragozle-page__title">Zaragozle</h1>
        <p className="zaragozle-page__subtitle">El Wordle del Real Zaragoza. Adivina la palabra secreta en {INTENTOS_MAX} intentos.</p>
      </div>

      <div className="zaragozle-page__body">
        <div className="zaragozle-page__container">

          <div
            className={`zaragozle-tablero${sacudir ? ' es-sacudida' : ''}`}
            style={{ '--largo': LARGO, maxWidth: `${Math.min(420, LARGO * 58)}px` }}
          >
            {intentos.map((fila, fi) => (
              <div className="zaragozle-fila" key={fi}>
                {fila.letras.split('').map((letra, i) => (
                  <span key={i} className={`zaragozle-casilla es-${fila.resultado[i]}`} style={{ animationDelay: `${i * 80}ms` }}>
                    {letra}
                  </span>
                ))}
              </div>
            ))}

            {estadoPartida === 'jugando' && (
              <div className="zaragozle-fila">
                {Array.from({ length: LARGO }).map((_, i) => (
                  <span key={i} className={`zaragozle-casilla${actual[i] ? ' es-escrita' : ''}`}>
                    {actual[i] || ''}
                  </span>
                ))}
              </div>
            )}

            {Array.from({ length: filasVacias }).map((_, fi) => (
              <div className="zaragozle-fila" key={`vacia-${fi}`}>
                {Array.from({ length: LARGO }).map((_, i) => <span key={i} className="zaragozle-casilla" />)}
              </div>
            ))}
          </div>

          {aviso && <p className="zaragozle-aviso">{aviso}</p>}

          {estadoPartida !== 'jugando' && (
            <div className={`zaragozle-resultado${estadoPartida === 'ganado' ? ' es-ganado' : ' es-perdido'}`}>
              <span className="zaragozle-resultado__titulo">
                {estadoPartida === 'ganado' ? '¡Lo has adivinado!' : 'Se acabaron los intentos'}
              </span>
              <span className="zaragozle-resultado__palabra">{objetivo}</span>
              {entradaDia.pista && <span className="zaragozle-resultado__pista">{entradaDia.pista}</span>}
              {jugadorObjetivo && (
                <div className="zaragozle-resultado__jugador">
                  <img src={jugadorObjetivo.photo} alt="" onError={e => { e.target.style.visibility = 'hidden' }} />
                  <span>{jugadorObjetivo.name}</span>
                </div>
              )}
              <button type="button" className="rz-btn rz-btn--primary" onClick={compartir}>
                {copiado ? '✓ ¡Copiado!' : '📋 Compartir resultado'}
              </button>
              <RachaZaragozle fecha={fecha} />
              <InvitacionRegistro titulo="¿Te ha gustado?" texto="Créate una cuenta gratis: haz la Porra de cada partido y pon notas a los jugadores." />
              <p className="zaragozle-resultado__vuelve">Vuelve mañana para una nueva palabra y no pierdas la racha.</p>
            </div>
          )}

          {estadoPartida === 'jugando' && (
            <div className="zaragozle-teclado">
              {FILAS_TECLADO.map((fila, i) => (
                <div className="zaragozle-teclado__fila" key={i}>
                  {fila.map(letra => (
                    <Tecla key={letra} letra={letra} estado={estadoLetras[letra]} onClick={pulsarTecla} />
                  ))}
                </div>
              ))}
            </div>
          )}

        </div>
        <Footer />
      </div>
    </div>
  )
}
