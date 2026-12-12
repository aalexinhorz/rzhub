import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import SEO, { SITE_URL } from '../components/SEO'
import Footer from '../components/Footer'
import { cargarProximoYUltimo } from '../lib/partidoActual'
import { cargarEquipos, cargarJugadores, colorDeEscudo, equipacionDe, aclarar, ID_ZARAGOZA } from '../lib/cabezones/equipos'
import { crearMotor, ANCHO, ALTO, DURACION_PARTIDO, DIFICULTADES } from '../lib/cabezones/motor'
import './Cabezones.css'

// Cabezones RZ: fútbol de cabezones 1 contra 1. Neutral: cualquier
// equipo contra cualquiera (Real Zaragoza y los rivales con plantilla
// en la base de datos). Sin ranking: solo un historial en el navegador.

const CLAVE_HISTORIAL = 'cabezones_historial'
const CLAVE_SONIDO = 'cabezones_sonido'
const DURACION_PRESENTACION = 2600

const leerLocal = (clave, porDefecto) => {
  try { const v = localStorage.getItem(clave); return v ? JSON.parse(v) : porDefecto } catch { return porDefecto }
}
const guardarLocal = (clave, valor) => {
  try { localStorage.setItem(clave, JSON.stringify(valor)) } catch { /* modo privado */ }
}

const iniciales = nombre => (nombre || '?').split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase()

function cargarImagen(src, externa) {
  return new Promise(resolve => {
    if (!src) { resolve(null); return }
    const img = new Image()
    if (externa) img.referrerPolicy = 'no-referrer'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = encodeURI(src)
  })
}

// Sonidos sintetizados con Web Audio (sin archivos que descargar).
function crearSonidos() {
  let ac = null
  const contexto = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)())
  const tono = (freq, dur, tipo = 'square', vol = 0.08, desliz = 0) => {
    try {
      const a = contexto()
      const o = a.createOscillator()
      const gain = a.createGain()
      o.type = tipo
      o.frequency.setValueAtTime(freq, a.currentTime)
      if (desliz) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + desliz), a.currentTime + dur)
      gain.gain.setValueAtTime(vol, a.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur)
      o.connect(gain).connect(a.destination)
      o.start()
      o.stop(a.currentTime + dur)
    } catch { /* sin audio */ }
  }
  const ruido = (dur, vol = 0.1) => {
    try {
      const a = contexto()
      const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate)
      const d = buf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
      const src = a.createBufferSource()
      const gain = a.createGain()
      gain.gain.value = vol
      src.buffer = buf
      src.connect(gain).connect(a.destination)
      src.start()
    } catch { /* sin audio */ }
  }
  return {
    salto: () => tono(300, 0.1, 'sine', 0.04, 200),
    chute: () => tono(160, 0.06, 'triangle', 0.05, -60),
    golpe: () => { tono(110, 0.12, 'square', 0.08, -60); ruido(0.05, 0.08) },
    toque: () => tono(330, 0.07, 'sine', 0.07, -140),
    palo: () => tono(950, 0.22, 'triangle', 0.06, -350),
    carga: () => tono(220, 0.35, 'sawtooth', 0.05, 660),
    super: () => { ruido(0.4, 0.15); tono(90, 0.4, 'sawtooth', 0.08, -40) },
    silbato: () => { tono(2100, 0.12, 'sine', 0.05); setTimeout(() => tono(2100, 0.25, 'sine', 0.05), 150) },
    gol: () => { ruido(1.2, 0.07); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tono(f, 0.22, 'square', 0.06), i * 110)) },
    final: () => { tono(2100, 0.2, 'sine', 0.05); setTimeout(() => tono(2100, 0.2, 'sine', 0.05), 260); setTimeout(() => tono(2100, 0.6, 'sine', 0.05), 520) },
  }
}

// ---------- Elección de equipo y jugador ----------
function SelectorEquipo({ titulo, numero, equipos, equipo, onEquipo, jugadores, jugador, onJugador, onFotoRota, proximo }) {
  return (
    <section className="cabezones-paso">
      <h2 className="cabezones-paso__titulo"><span>{numero}</span> {titulo}</h2>
      <div className="cabezones-escudos">
        {equipos.map(e => (
          <button
            key={e.id} type="button" title={e.nombre}
            className={`cabezones-escudo${e.id === equipo?.id ? ' es-elegida' : ''}`}
            onClick={() => onEquipo(e.id)}
          >
            {e.escudo ? <img src={encodeURI(e.escudo)} alt={e.nombre} loading="lazy" /> : <b>{iniciales(e.nombre)}</b>}
            {e.nombre === proximo && <em>Próximo</em>}
          </button>
        ))}
      </div>
      {equipo && <p className="cabezones-paso__equipo">{equipo.nombre}</p>}
      {!jugadores ? <div className="rz-skeleton cabezones-skeleton" /> : (
        <div className="cabezones-caras">
          {jugadores.map(j => (
            <button
              key={j.id} type="button"
              className={`cabezones-cara${j.id === jugador?.id ? ' es-elegida' : ''}`}
              onClick={() => onJugador(j.id)}
            >
              <img src={j.foto} alt="" referrerPolicy={j.externa ? 'no-referrer' : undefined} onError={() => onFotoRota(j.id)} />
              <span>{j.corto}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export default function Cabezones() {
  const [equipos, setEquipos] = useState([])
  const [plantillas, setPlantillas] = useState({})
  const [fotosRotas, setFotosRotas] = useState(() => new Set())
  const [proximoRival, setProximoRival] = useState(undefined) // undefined = cargando
  const [eleccion, setEleccion] = useState({ equipoA: null, jugadorA: null, equipoB: null, jugadorB: null })
  const [dificultad, setDificultad] = useState('normal')
  const [pantalla, setPantalla] = useState('eleccion') // eleccion | partido
  const [partidoN, setPartidoN] = useState(0)
  const [azar] = useState(() => [Math.random(), Math.random(), Math.random()])

  useEffect(() => {
    cargarEquipos().then(lista => {
      setEquipos(lista)
      setPlantillas(prev => ({ ...prev, [ID_ZARAGOZA]: lista[0].jugadores }))
    })
    cargarProximoYUltimo('rival').then(({ proximo }) => setProximoRival(proximo?.rival || null))
  }, [])

  // Por defecto: Real Zaragoza contra el rival del próximo partido, con
  // jugadores al azar.
  const alAzar = (lista, n) => (lista?.length ? lista[Math.floor(azar[n] * lista.length)] : null)
  const equipoA = equipos.find(e => e.id === (eleccion.equipoA || ID_ZARAGOZA)) || null
  const equipoB = equipos.find(e => e.id === eleccion.equipoB)
    || (proximoRival === undefined ? null : equipos.find(e => e.nombre === proximoRival) || alAzar(equipos.slice(1), 1))

  const jugadoresDe = useCallback(e => plantillas[e?.id]?.filter(j => !fotosRotas.has(j.id)) || null, [plantillas, fotosRotas])
  const jugadoresA = useMemo(() => jugadoresDe(equipoA), [jugadoresDe, equipoA])
  const jugadoresB = useMemo(() => jugadoresDe(equipoB), [jugadoresDe, equipoB])
  const jugadorA = jugadoresA?.find(j => j.id === eleccion.jugadorA) || alAzar(jugadoresA, 0)
  const jugadorB = jugadoresB?.find(j => j.id === eleccion.jugadorB) || alAzar(jugadoresB, 2)

  // Plantillas de los equipos elegidos (se piden una vez cada una).
  useEffect(() => {
    for (const e of [equipoA, equipoB]) {
      if (!e || plantillas[e.id]) continue
      cargarJugadores(e.id).then(lista => setPlantillas(prev => (prev[e.id] ? prev : { ...prev, [e.id]: lista })))
    }
  }, [equipoA, equipoB, plantillas])

  const fotoRota = id => setFotosRotas(prev => new Set(prev).add(id))
  const elegir = cambios => setEleccion(prev => ({ ...prev, ...cambios }))

  const listo = equipoA && equipoB && jugadorA && jugadorB
  const empezar = () => {
    if (!listo) return
    setPartidoN(n => n + 1)
    setPantalla('partido')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="cabezones-page">
      <SEO title="Cabezones RZ | RZ Hub" description="Juego de cabezones del Real Zaragoza." path="/cabezones" noindex />

      {pantalla === 'eleccion' ? (
        <>
          <div className="cabezones-hero">
            <p className="rz-eyebrow rz-eyebrow--yellow">Juego · Partido rápido</p>
            <h1 className="cabezones-hero__titulo">Cabezones RZ</h1>
            <p className="cabezones-hero__sub">Uno contra uno, 60 segundos. Elige equipo y jugador, carga el súper chut y a por el partido.</p>
          </div>

          <div className="cabezones-body">
            <div className="cabezones-eleccion">
              <SelectorEquipo
                numero="1" titulo="Tu equipo" equipos={equipos} equipo={equipoA}
                onEquipo={id => elegir({ equipoA: id, jugadorA: null })}
                jugadores={jugadoresA} jugador={jugadorA} onJugador={id => elegir({ jugadorA: id })}
                onFotoRota={fotoRota}
              />
              <SelectorEquipo
                numero="2" titulo="Rival" equipos={equipos} equipo={equipoB} proximo={proximoRival}
                onEquipo={id => elegir({ equipoB: id, jugadorB: null })}
                jugadores={jugadoresB} jugador={jugadorB} onJugador={id => elegir({ jugadorB: id })}
                onFotoRota={fotoRota}
              />
              <section className="cabezones-paso">
                <h2 className="cabezones-paso__titulo"><span>3</span> Nivel</h2>
                <div className="cabezones-niveles">
                  {Object.entries(DIFICULTADES).map(([id, d]) => (
                    <button key={id} type="button" className={`cabezones-nivel${id === dificultad ? ' es-elegida' : ''}`} onClick={() => setDificultad(id)}>
                      {d.label}
                    </button>
                  ))}
                </div>
              </section>

              <button type="button" className="rz-btn rz-btn--primary rz-btn--lg cabezones-jugar" disabled={!listo} onClick={empezar}>
                {listo ? `¡A jugar! ${jugadorA.corto} vs ${jugadorB.corto}` : 'Cargando…'}
              </button>
              <div className="cabezones-ayuda">
                <p><b>Ordenador:</b> ← → moverte · ↑ saltar · espacio chutar · Z súper chut · P pausa</p>
                <p><b>Móvil:</b> botones en pantalla, mejor en horizontal.</p>
                <p>La barra de súper se llena con el tiempo y tocando el balón. Cuando está llena, pulsa súper y chuta: si el balonazo le da al rival, lo deja aturdido.</p>
              </div>
            </div>
            <Footer />
          </div>
        </>
      ) : (
        <Partido
          key={partidoN}
          equipoA={equipoA} jugadorA={jugadorA} equipoB={equipoB} jugadorB={jugadorB}
          dificultad={dificultad}
          onRevancha={() => setPartidoN(n => n + 1)}
          onSalir={() => setPantalla('eleccion')}
        />
      )}
    </div>
  )
}

// ---------- Partido ----------
function Partido({ equipoA, jugadorA, equipoB, jugadorB, dificultad, onRevancha, onSalir }) {
  const canvasRef = useRef(null)
  const marcoRef = useRef(null)
  const motorRef = useRef(null)
  const barraARef = useRef(null)
  const barraBRef = useRef(null)
  const botonSuperRef = useRef(null)
  const [presentando, setPresentando] = useState(true)
  const [goles, setGoles] = useState({ local: 0, rival: 0 })
  const [tiempo, setTiempo] = useState(DURACION_PARTIDO)
  const [final, setFinal] = useState(null)
  const [pausado, setPausado] = useState(false)
  const [sonido, setSonido] = useState(() => leerLocal(CLAVE_SONIDO, true))
  const [historial, setHistorial] = useState(() => leerLocal(CLAVE_HISTORIAL, { g: 0, e: 0, p: 0 }))
  const [copiado, setCopiado] = useState(false)
  const sonidoRef = useRef(sonido)
  useEffect(() => { sonidoRef.current = sonido }, [sonido])

  useEffect(() => {
    const canvas = canvasRef.current
    const sonidos = crearSonidos()
    let motor = null
    let cancelado = false
    let rafBarras = 0

    const ajustar = () => {
      const ancho = canvas.clientWidth
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(ancho * dpr)
      canvas.height = Math.round(ancho * dpr * ALTO / ANCHO)
    }
    ajustar()
    const ro = new ResizeObserver(ajustar)
    ro.observe(canvas)

    const esperaMinima = new Promise(r => setTimeout(r, DURACION_PRESENTACION))
    const imagenes = Promise.all([
      cargarImagen(jugadorA.foto, jugadorA.externa), cargarImagen(equipoA.escudo),
      cargarImagen(jugadorB.foto, jugadorB.externa), cargarImagen(equipoB.escudo),
    ])

    Promise.all([imagenes, esperaMinima]).then(([[fotoA, escudoA, fotoB, escudoB]]) => {
      if (cancelado) return
      const kitA = equipacionDe(equipoA.id, escudoA && colorDeEscudo(escudoA))
      const kitB = equipacionDe(equipoB.id, escudoB && colorDeEscudo(escudoB), kitA)
      const fondoCabeza = kit => aclarar(kit.camiseta === '#ffffff' ? kit.secundario : kit.camiseta, 0.7)
      const recursos = {
        local: { foto: fotoA, cara: jugadorA.cara, escudo: escudoA, kit: kitA, iniciales: iniciales(jugadorA.nombre), fondoCabeza: fondoCabeza(kitA) },
        rival: { foto: fotoB, cara: jugadorB.cara, escudo: escudoB, kit: kitB, iniciales: iniciales(jugadorB.nombre), fondoCabeza: fondoCabeza(kitB) },
      }
      motor = crearMotor({
        canvas, recursos, dificultad,
        onMarcador: g => setGoles(g),
        onTiempo: s => setTiempo(s),
        onFin: g => {
          const res = g.local > g.rival ? 'g' : g.local < g.rival ? 'p' : 'e'
          setHistorial(h => {
            const nuevo = { ...h, [res]: (h[res] || 0) + 1 }
            guardarLocal(CLAVE_HISTORIAL, nuevo)
            return nuevo
          })
          setFinal({ ...g, res })
        },
        onSonido: tipo => { if (sonidoRef.current) sonidos[tipo]?.() },
      })
      motorRef.current = motor
      setPresentando(false)
      motor.iniciar()

      // Barras de súper: se actualizan fuera de React, cada fotograma.
      const barras = () => {
        const { local, rival } = motor.estado
        if (barraARef.current) barraARef.current.style.transform = `scaleX(${local.poder})`
        if (barraBRef.current) barraBRef.current.style.transform = `scaleX(${rival.poder})`
        botonSuperRef.current?.classList.toggle('es-lleno', local.poder >= 1 || local.cargado > 0)
        barraARef.current?.parentElement.classList.toggle('es-lleno', local.poder >= 1)
        barraBRef.current?.parentElement.classList.toggle('es-lleno', rival.poder >= 1)
        rafBarras = requestAnimationFrame(barras)
      }
      barras()
    })

    return () => { cancelado = true; motor?.destruir(); cancelAnimationFrame(rafBarras); ro.disconnect() }
  }, [equipoA, jugadorA, equipoB, jugadorB, dificultad])

  const alternarPausa = useCallback(() => {
    const m = motorRef.current
    if (!m) return
    setPausado(m.pausar(!m.pausado))
  }, [])

  // Teclado.
  useEffect(() => {
    const teclas = {
      ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der',
      ArrowUp: 'salto', KeyW: 'salto', Space: 'chute', KeyJ: 'chute', KeyX: 'chute',
      KeyZ: 'poder', KeyK: 'poder', ShiftLeft: 'poder', ShiftRight: 'poder',
    }
    const abajo = e => {
      if (e.code === 'KeyP' || e.code === 'Escape') { alternarPausa(); return }
      const accion = teclas[e.code]
      if (!accion) return
      e.preventDefault()
      if (!e.repeat) motorRef.current?.pulsar(accion)
    }
    const arriba = e => {
      const accion = teclas[e.code]
      if (accion && motorRef.current) motorRef.current.entrada[accion] = false
    }
    window.addEventListener('keydown', abajo)
    window.addEventListener('keyup', arriba)
    return () => { window.removeEventListener('keydown', abajo); window.removeEventListener('keyup', arriba) }
  }, [alternarPausa])

  // Si se cambia de pestaña, pausa.
  useEffect(() => {
    const vis = () => { if (document.hidden && motorRef.current && !motorRef.current.pausado) setPausado(motorRef.current.pausar(true)) }
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [])

  // Botones táctiles: un solo manejador para todos (data-accion).
  const tocar = useCallback(e => {
    const el = e.target.closest('[data-accion]')
    if (!el) return
    e.preventDefault()
    el.setPointerCapture?.(e.pointerId)
    motorRef.current?.pulsar(el.dataset.accion)
  }, [])
  const soltar = useCallback(e => {
    const el = e.target.closest('[data-accion]')
    if (el && motorRef.current) motorRef.current.entrada[el.dataset.accion] = false
  }, [])

  const pantallaCompleta = () => {
    const el = marcoRef.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen?.()
    else el.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {})
  }
  const puedeFullscreen = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen
  const alternarSonido = () => setSonido(s => { guardarLocal(CLAVE_SONIDO, !s); return !s })

  const compartir = async () => {
    const texto = `⚽ Cabezones RZ\n${equipoA.nombre} ${final.local}-${final.rival} ${equipoB.nombre}\n${jugadorA.corto} vs ${jugadorB.corto} · nivel ${DIFICULTADES[dificultad].label}\n${SITE_URL}/cabezones`
    try {
      if (navigator.share) await navigator.share({ text: texto })
      else { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2000) }
    } catch { /* cancelado */ }
  }

  return (
    <div className="cabezones-partido" ref={marcoRef}>
      <div className="cabezones-marcador">
        <div className="cabezones-marcador__lado">
          <div className="cabezones-marcador__equipo">
            {equipoA.escudo && <img src={encodeURI(equipoA.escudo)} alt="" />}
            <span><b>{equipoA.nombre}</b><small>{jugadorA.corto}</small></span>
          </div>
          <div className="cabezones-barra"><i ref={barraARef} /></div>
        </div>
        <div className="cabezones-marcador__centro">
          <strong>{goles.local}</strong>
          <span className={`cabezones-reloj${tiempo <= 10 ? ' es-ultimos' : ''}`}>{tiempo}″</span>
          <strong>{goles.rival}</strong>
        </div>
        <div className="cabezones-marcador__lado es-rival">
          <div className="cabezones-marcador__equipo">
            <span><b>{equipoB.nombre}</b><small>{jugadorB.corto}</small></span>
            {equipoB.escudo && <img src={encodeURI(equipoB.escudo)} alt="" />}
          </div>
          <div className="cabezones-barra"><i ref={barraBRef} /></div>
        </div>
      </div>

      <div className="cabezones-campo">
        <canvas ref={canvasRef} className="cabezones-canvas" aria-label={`Partido de Cabezones RZ: ${jugadorA.corto} contra ${jugadorB.corto}`} />

        {presentando && (
          <div className="cabezones-presentacion">
            <p className="cabezones-presentacion__tipo">Amistoso · {DIFICULTADES[dificultad].label}</p>
            <div className="cabezones-presentacion__duelo">
              <Ficha jugador={jugadorA} equipo={equipoA} lado="izq" />
              <span className="cabezones-presentacion__vs">VS</span>
              <Ficha jugador={jugadorB} equipo={equipoB} lado="der" />
            </div>
            {equipoA.estadio && <p className="cabezones-presentacion__estadio">{equipoA.estadio}</p>}
          </div>
        )}

        {final && (
          <div className="cabezones-final">
            <p className="cabezones-final__titulo">{final.res === 'g' ? '¡Victoria!' : final.res === 'e' ? 'Empate' : 'Derrota'}</p>
            <div className="cabezones-final__marcador">
              {equipoA.escudo && <img src={encodeURI(equipoA.escudo)} alt="" />}
              <strong>{final.local} – {final.rival}</strong>
              {equipoB.escudo && <img src={encodeURI(equipoB.escudo)} alt="" />}
            </div>
            <p className="cabezones-final__historial">Tus partidos: {historial.g} G · {historial.e} E · {historial.p} P</p>
            <div className="cabezones-final__botones">
              <button type="button" className="rz-btn rz-btn--primary" onClick={onRevancha}>Revancha</button>
              <button type="button" className="rz-btn rz-btn--ghost" onClick={compartir}>{copiado ? '✓ Copiado' : 'Compartir'}</button>
              <button type="button" className="rz-btn rz-btn--ghost" onClick={onSalir}>Cambiar equipos</button>
            </div>
          </div>
        )}
      </div>

      <div className="cabezones-controles" onPointerDown={tocar} onPointerUp={soltar} onPointerCancel={soltar} onContextMenu={e => e.preventDefault()}>
        <div className="cabezones-controles__grupo">
          <button type="button" className="cabezones-tecla" aria-label="Izquierda" data-accion="izq">◀</button>
          <button type="button" className="cabezones-tecla" aria-label="Derecha" data-accion="der">▶</button>
        </div>
        <div className="cabezones-controles__menu">
          <button type="button" onClick={alternarPausa} aria-label={pausado ? 'Reanudar' : 'Pausa'}>{pausado ? '▶' : '❚❚'}</button>
          <button type="button" onClick={alternarSonido} aria-label={sonido ? 'Silenciar' : 'Activar sonido'}>{sonido ? '🔊' : '🔇'}</button>
          {puedeFullscreen && <button type="button" onClick={pantallaCompleta} aria-label="Pantalla completa">⛶</button>}
          <button type="button" onClick={onSalir} aria-label="Salir">✕</button>
        </div>
        <div className="cabezones-controles__grupo">
          <button type="button" ref={botonSuperRef} className="cabezones-tecla cabezones-tecla--super" aria-label="Súper chut" data-accion="poder">🔥</button>
          <button type="button" className="cabezones-tecla cabezones-tecla--chute" data-accion="chute">CHUT</button>
          <button type="button" className="cabezones-tecla cabezones-tecla--salto" aria-label="Saltar" data-accion="salto">▲</button>
        </div>
      </div>
    </div>
  )
}

function Ficha({ jugador, equipo, lado }) {
  return (
    <div className={`cabezones-ficha es-${lado}`}>
      <div className="cabezones-ficha__cara">
        <img src={jugador.foto} alt="" referrerPolicy={jugador.externa ? 'no-referrer' : undefined} />
      </div>
      <strong>{jugador.corto}</strong>
      <span>
        {equipo.escudo && <img src={encodeURI(equipo.escudo)} alt="" />}
        {equipo.nombre}
      </span>
    </div>
  )
}
