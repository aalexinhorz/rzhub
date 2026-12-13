import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SEO from '../components/SEO'
import Footer from '../components/Footer'
import { supabase } from '../hooks/useAuth'
import { ESCUDO_ZARAGOZA, useEscudo } from '../lib/escudos'
import { ESPERADOS, partidoNarrado } from '../lib/simuladorPartido'
import { formations } from '../lib/formations'
import { cargarImagen, compartirCanvas, contextoGrafico, descargarCanvas, ESCALA } from '../lib/graficosComun'
import { ANCHO, ALTO, dibujarMiSimulacion } from '../lib/graficoMiSimulacion'
import './SimulacionPartido.css'

// /simulacion/:rival — "Jugar uno": el partido de Copa simulado en directo,
// con el reloj corriendo, goleadores, tarjetas, prórroga y penaltis.
const RZ = 'Real Zaragoza'
const MS_MINUTO = 260 // un minuto de partido, en milisegundos (a velocidad x1)
const MS_PENALTI = 1300

// Quién marca: según su sitio en el once y, en el Real Zaragoza, los goles
// que lleva esta temporada.
const PESO = { POR: 0, DEF: 0.6, MED: 1.8, DEL: 4 }
const GRUPO_RZ = { POR: 'POR', DEF: 'DEF', LD: 'DEF', LI: 'DEF', MC: 'MED', MED: 'MED', 'MED/DEF': 'MED', DEL: 'DEL', ED: 'DEL', EI: 'DEL' }
const GRUPO_RIVAL = { Portero: 'POR', Defensa: 'DEF', Centrocampista: 'MED', Delantero: 'DEL' }
// Cuentas cuyo once guardado es el "once probable" (como en Partido.jsx).
const AUTORES_ONCE = ['20cca270-3dfa-4a7c-8cab-918eeffa5940', '8c70d58c-bf4f-446e-8bbc-b91461647dac']
const corto = n => { const p = (n || '').trim().split(/\s+/); return p.length > 1 ? p.slice(1).join(' ') : p[0] }

// Los dos onces: el once probable guardado (Real Zaragoza y rival) y, si no
// hay, uno 4-3-3 con los que más juegan. Cada jugador con su sitio en el campo.
async function cargarOnces(params) {
  const [{ data: rz }, { data: stats }, { data: rival }, { data: onces }] = await Promise.all([
    supabase.from('players').select('id, name, short_name, position, number').eq('is_zaragoza', true),
    supabase.from('estadisticas_jugadores').select('player_id, goles, minutos, dorsal'),
    supabase.from('rivales_plantilla').select('id, nombre, posicion').eq('rival_id', params.rivalId),
    supabase.from('lineups').select('formation, slots, equipo, created_at').in('user_id', AUTORES_ONCE).order('created_at', { ascending: false }).limit(30),
  ])
  const st = Object.fromEntries((stats || []).map(x => [x.player_id, x]))
  const porId = Object.fromEntries((rz || []).map(p => [p.id, p]))
  const bajas = new Set(params.bajas || [])

  const desdeOnce = (once, deRz) => {
    const huecos = formations[once?.formation]
    if (!huecos) return null
    const xi = huecos.map(h => {
      const j = once.slots?.[h.id]
      if (!j) return null
      if (deRz) {
        const p = porId[Number(String(j.id).replace('db_', ''))]
        const nombre = p?.short_name || j.shortName || corto(j.name)
        return { nombre, dorsal: st[p?.id]?.dorsal ?? p?.number ?? null, x: h.x, y: h.y, peso: PESO[h.label] + 1.5 * (st[p?.id]?.goles || 0) }
      }
      if (bajas.has(j.name)) return null
      return { nombre: corto(j.name), dorsal: null, x: h.x, y: h.y, peso: PESO[h.label] }
    }).filter(Boolean)
    return xi.length >= 9 ? xi : null
  }

  const huecos433 = formations['4-3-3']
  const autoXi = (lista, grupo) => {
    const usados = new Set()
    return huecos433.map(h => {
      const j = lista.find(x => grupo(x) === h.label && !usados.has(x.clave))
      if (!j) return null
      usados.add(j.clave)
      return { nombre: j.nombre, dorsal: j.dorsal, x: h.x, y: h.y, peso: PESO[h.label] + (j.goles || 0) * 1.5 }
    }).filter(Boolean)
  }
  const onceRz = (onces || []).find(o => !o.equipo)
  const onceRival = (onces || []).find(o => o.equipo === params.rivalId)
  const listaRz = (rz || []).map(p => ({ clave: p.id, nombre: p.short_name || p.name, pos: p.position, dorsal: st[p.id]?.dorsal ?? p.number, goles: st[p.id]?.goles || 0, min: st[p.id]?.minutos || 0 }))
    .sort((a, b) => b.min - a.min)
  const listaRival = (rival || []).filter(j => !bajas.has(j.nombre)).map(j => ({ clave: j.id, nombre: corto(j.nombre), pos: j.posicion }))
  return {
    rz: desdeOnce(onceRz, true) || autoXi(listaRz, j => GRUPO_RZ[j.pos]),
    rival: desdeOnce(onceRival, false) || autoXi(listaRival, j => GRUPO_RIVAL[j.pos]),
  }
}

// Ventana con la imagen de tu resultado para compartirla.
function CompartirResultado({ datos, escudoRival, onCerrar }) {
  const canvasRef = useRef(null)
  const [listo, setListo] = useState(false)
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    let vivo = true
    Promise.all(['/LOGO_RZHUB.webp', ESCUDO_ZARAGOZA, escudoRival, '/escudos/competiciones/copa-del-rey.svg'].map(u => cargarImagen(u ? encodeURI(u) : null)))
      .then(async ([logo, escudoRz, esc, logoCompeticion]) => {
        await document.fonts?.ready
        if (!vivo || !canvasRef.current) return
        dibujarMiSimulacion(contextoGrafico(canvasRef.current), datos, { logo, escudoRz, escudoRival: esc, logoCompeticion })
        setListo(true)
      })
    return () => { vivo = false }
  }, [datos, escudoRival])
  const archivo = `rzhub-mi-simulacion-${datos.golesRz}-${datos.golesRival}.jpg`
  const compartir = async () => {
    const ok = await compartirCanvas(canvasRef.current, archivo)
    if (!ok) setAviso('Tu navegador no deja compartir: se ha descargado.')
  }
  return (
    <div className="simj-modal" role="dialog" aria-modal="true" onClick={onCerrar}>
      <div className="simj-modal__caja" onClick={e => e.stopPropagation()}>
        <button type="button" className="simj-modal__cerrar" onClick={onCerrar} aria-label="Cerrar">✕</button>
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="simj-modal__lienzo" />
        <div className="simj-controles">
          <button type="button" className="es-principal" disabled={!listo} onClick={compartir}>📤 Compartir</button>
          <button type="button" disabled={!listo} onClick={() => descargarCanvas(canvasRef.current, archivo)}>⬇ Descargar</button>
        </div>
        {aviso && <p className="simj-nota">{aviso}</p>}
      </div>
    </div>
  )
}

function Escudo({ nombre }) {
  const src = useEscudo(nombre)
  const url = nombre === RZ ? ESCUDO_ZARAGOZA : src
  return url ? <img className="simj-escudo" src={url} alt="" /> : <span className="simj-escudo" />
}

// ---------- Pantalla tipo "simular partido" de los videojuegos ----------

const iniciales = n => (n || '?').split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase()
// Sitio de cada uno en el campo horizontal (viewBox 100×64): el Real Zaragoza
// ataca hacia la derecha y el rival hacia la izquierda; las dos líneas se
// cruzan en el medio, como en el campo de verdad.
const sitio = (j, deRz) => {
  const X = 4 + (100 - j.y) * 0.9, Y = j.x * 0.64
  return deRz ? { X, Y } : { X: 100 - X, Y: 64 - Y }
}

function Campo({ onces, t, golAhora }) {
  // Quién aprieta: una ola suave que empuja a los dos equipos.
  const empuje = Math.sin(t / 6.3) * 0.6 + Math.sin(t / 2.7 + 1) * 0.4
  const pos = (j, i, deRz) => {
    const { X, Y } = sitio(j, deRz)
    const vaiven = Math.sin(t * 0.9 + i * 1.7 + (deRz ? 0 : 3)) * 1.4
    return { X: Math.min(97, Math.max(3, X + empuje * 6 + vaiven)), Y: Y + Math.cos(t * 0.7 + i * 2.3) * 1.2 }
  }
  const todos = [...onces.rz.map((j, i) => ({ ...pos(j, i, true), j, rz: true })), ...onces.rival.map((j, i) => ({ ...pos(j, i, false), j, rz: false }))]
  // El balón, en los pies de alguien del equipo que aprieta.
  const conBalon = todos.filter(p => (empuje >= 0) === p.rz && p.j.y < 80)
  const b = conBalon[Math.abs(Math.floor(t * 7.3)) % Math.max(1, conBalon.length)] || { X: 50, Y: 32 }
  return (
    <div className="simj-campo">
      <svg viewBox="0 0 100 64" className="simj-campo__svg" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => <rect key={i} x={i * 10} y="0" width="10" height="64" className={i % 2 ? 'franja' : 'franja franja--b'} />)}
        <g className="lineas">
          <rect x="1" y="1" width="98" height="62" />
          <line x1="50" y1="1" x2="50" y2="63" />
          <circle cx="50" cy="32" r="8" />
          <rect x="1" y="17" width="14" height="30" /><rect x="85" y="17" width="14" height="30" />
          <rect x="1" y="25" width="5" height="14" /><rect x="94" y="25" width="5" height="14" />
        </g>
        {todos.map((p, i) => (
          <g key={i} className={`simj-ficha ${p.rz ? 'es-rz' : 'es-rival'}`} style={{ transform: `translate(${p.X}px, ${p.Y}px)` }}>
            <circle r="2.6" />
            <text y="0.9">{p.j.dorsal ?? iniciales(p.j.nombre)}</text>
          </g>
        ))}
        <circle className="simj-balon" r="1" style={{ transform: `translate(${b.X + 1.8}px, ${b.Y + 1.8}px)` }} />
      </svg>
      {golAhora && <div className={`simj-campo__gol${golAhora.lado === 'rz' ? ' es-rz' : ''}`}>¡GOL! <span>{golAhora.jugador}</span></div>}
    </div>
  )
}

function Alineacion({ titulo, xi: titulares, eventos, t, fin, lado, derecha }) {
  // Por posición: portero, defensas, medios y delanteros (de atrás adelante
  // y, en cada línea, de una banda a la otra).
  const xi = [...titulares].sort((a, b) => (Math.round(b.y / 6) - Math.round(a.y / 6)) || a.x - b.x)
  return (
    <div className={`simj-xi${derecha ? ' es-derecha' : ''}`}>
      <p className="simj-xi__titulo">{titulo}</p>
      <ol>
        {xi.map((j, i) => {
          const goles = eventos.filter(e => e.tipo === 'gol' && e.lado === lado && e.jugador === j.nombre).length
          const amarilla = eventos.some(e => e.tipo === 'amarilla' && e.lado === lado && e.jugador === j.nombre)
          // Condición física: baja con el partido, cada uno a su ritmo.
          const gasto = 0.25 + ((i * 37) % 23) / 100
          const condicion = Math.max(0.3, 1 - (fin ? t / fin : 0) * gasto * (j.y > 80 ? 0.3 : 1))
          return (
            <li key={i}>
              <span className="simj-xi__dorsal">{j.dorsal ?? iniciales(j.nombre)}</span>
              <span className="simj-xi__nombre">{j.nombre}{goles > 0 && <em> {'⚽'.repeat(goles)}</em>}{amarilla && <em> 🟨</em>}</span>
              <span className="simj-xi__fisico"><i style={{ width: `${condicion * 100}%` }} className={condicion < 0.6 ? 'es-bajo' : ''} /></span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default function SimulacionPartido() {
  const { rival: slug } = useParams()
  const rival = Object.keys(ESPERADOS).find(r => ESPERADOS[r].rivalId === slug)
  const params = rival ? ESPERADOS[rival] : null
  const [jugadores, setJugadores] = useState(null)
  const [partido, setPartido] = useState(null)
  const [t, setT] = useState(0) // tiempo de partido transcurrido (minutos de la línea de tiempo)
  const [pen, setPen] = useState(0) // penaltis ya lanzados
  const [velocidad, setVelocidad] = useState(1)
  const [semilla, setSemilla] = useState(0)
  const ultimo = useRef(null)
  const [compartiendo, setCompartiendo] = useState(false)
  const escudoRival = useEscudo(rival || '')

  useEffect(() => { if (params) cargarOnces(params).then(setJugadores) }, [params])
  useEffect(() => {
    if (!params || !jugadores) return
    setPartido(partidoNarrado(params, jugadores))
    setT(0)
    setPen(0)
  }, [params, jugadores, semilla])

  const fin = partido?.fin ?? 0
  const nPen = partido?.tanda?.lanz.length ?? 0
  const enJuego = partido && t < fin
  const enPenaltis = partido && t >= fin && pen < nPen
  const acabado = partido && t >= fin && pen >= nPen

  // El reloj.
  useEffect(() => {
    if (!partido || acabado) return
    const id = setInterval(() => {
      if (t < fin) setT(x => Math.min(fin, x + 1))
      else setPen(x => x + 1)
    }, (t < fin ? MS_MINUTO : MS_PENALTI) / velocidad)
    return () => clearInterval(id)
  }, [partido, t, fin, acabado, velocidad])

  const visibles = useMemo(() => (partido ? partido.eventos.filter(e => e.m <= t) : []), [partido, t])
  const marcador = visibles.reduce((m, e) => (e.tipo === 'gol' ? { ...m, [e.lado]: m[e.lado] + 1 } : m), { rz: 0, rival: 0 })
  const penaltis = partido?.tanda ? partido.tanda.lanz.slice(0, pen) : []
  const golesPen = lado => penaltis.filter(l => l.lado === lado && l.gol).length


  // Lo que marca el reloj y en qué parte estamos.
  let reloj = "0'", parte = 'Primera parte'
  if (partido) {
    const a1 = partido.alargue1, a2 = partido.alargue2
    const finPrimera = 45 + a1 + 0.5, fin90 = 90 + a2 + 0.5
    if (t < finPrimera) { reloj = t > 45 ? `45+${Math.ceil(t - 45)}'` : `${Math.max(0, Math.ceil(t))}'`; parte = 'Primera parte' }
    else if (t < fin90) { const m = Math.ceil(t) - a1; reloj = m > 90 ? `90+${m - 90}'` : `${Math.max(46, m)}'`; parte = 'Segunda parte' }
    else if (partido.prorroga && t < fin) {
      const m = Math.ceil(t) - (a2 + 1)
      reloj = `${Math.min(120, Math.max(91, m))}'`
      parte = m <= 105 ? 'Prórroga · 1.ª parte' : 'Prórroga · 2.ª parte'
    } else { reloj = partido.prorroga ? "120'" : "90'"; parte = 'Final' }
    if (enPenaltis || (acabado && partido.tanda)) parte = acabado ? 'Final · penaltis' : 'Tanda de penaltis'
    else if (acabado) parte = partido.prorroga ? 'Final tras la prórroga' : 'Final'
  }

  if (!params) {
    return (
      <div className="simj"><div className="simj-contenedor"><p>No hay simulación para este partido.</p><Link to="/proximo-partido">Volver al partido</Link></div><Footer /></div>
    )
  }

  const pasaRz = partido?.pasaRz
  return (
    <div className="simj">
      <SEO
        title={`Simula el Real Zaragoza - ${rival} en directo | RZ Hub`}
        description={`Juega el Real Zaragoza - ${rival} de Copa del Rey minuto a minuto: goles, goleadores, tarjetas, prórroga y penaltis. ¿Pasa el Real Zaragoza?`}
        path={`/simulacion/${slug}`}
      />
      <div className="simj-contenedor">
        <p className="simj-eyebrow">Copa del Rey · Simulación</p>

        <section className="simj-marcador">
          <div className="simj-equipo"><Escudo nombre={RZ} /><span>Real Zaragoza</span></div>
          <div className="simj-centro">
            <div className="simj-goles">{marcador.rz}<span>-</span>{marcador.rival}</div>
            {partido?.tanda && t >= fin && <div className="simj-pen">({golesPen('rz')}-{golesPen('rival')} pen.)</div>}
            <div className={`simj-reloj${enJuego ? ' es-vivo' : ''}`}>{enPenaltis || (acabado && partido?.tanda) ? 'PEN' : reloj}</div>
            <div className="simj-parte">{parte}</div>
          </div>
          <div className="simj-equipo"><Escudo nombre={rival} /><span>{rival}</span></div>
        </section>

        {partido && (
          <div className="simj-barra" aria-hidden="true"><i style={{ width: `${Math.min(100, (t / fin) * 100)}%` }} /></div>
        )}

        {partido && jugadores && (
          <section className="simj-pantalla">
            <Alineacion titulo="Real Zaragoza" xi={jugadores.rz} eventos={visibles} t={t} fin={fin} lado="rz" />
            <Campo onces={jugadores} t={Math.min(t, fin)} golAhora={visibles.filter(e => e.tipo === 'gol' && t - e.m < 3 && t < fin).at(-1)} />
            <Alineacion titulo={rival} xi={jugadores.rival} eventos={visibles} t={t} fin={fin} lado="rival" derecha />
          </section>
        )}

        <div className="simj-controles">
          {!acabado && (
            <>
              <button type="button" onClick={() => setVelocidad(v => (v === 1 ? 2 : v === 2 ? 4 : 1))}>⏩ x{velocidad}</button>
              <button type="button" onClick={() => { setT(fin); setPen(nPen) }}>⏭ Ir al final</button>
            </>
          )}
          {acabado && <button type="button" className="es-principal" onClick={() => setCompartiendo(true)}>📸 Comparte tu resultado</button>}
          {acabado && <button type="button" onClick={() => setSemilla(s => s + 1)}>🔁 Jugar otro</button>}
        </div>

        {acabado && (
          <div className={`simj-resultado${pasaRz ? ' es-pasa' : ''}`}>
            {pasaRz ? '🦁 ¡El Real Zaragoza pasa a octavos!' : `El ${rival} pasa a octavos.`}
          </div>
        )}

        <ol className="simj-eventos">
          <li className="simj-ev simj-ev--info"><span className="simj-ev__min">0'</span><span>⚽ Empieza el partido en el Ibercaja Estadio</span></li>
          {visibles.map((e, i) => {
            const ref = i === visibles.length - 1 ? ultimo : null
            if (e.tipo === 'gol') return (
              <li key={i} ref={ref} className={`simj-ev simj-ev--gol simj-ev--${e.lado}`}>
                <span className="simj-ev__min">{e.minuto}</span>
                <span>⚽ <b>¡Gol {e.lado === 'rz' ? 'del Real Zaragoza' : `del ${rival}`}!</b> {e.jugador}</span>
              </li>
            )
            if (e.tipo === 'amarilla') return (
              <li key={i} ref={ref} className={`simj-ev simj-ev--${e.lado}`}><span className="simj-ev__min">{e.minuto}</span><span>🟨 {e.jugador} ({e.lado === 'rz' ? 'Real Zaragoza' : rival})</span></li>
            )
            const textos = { descanso: '⏸ Descanso', final90: partido.prorroga ? '⏱ Final de los 90 minutos: ¡hay prórroga!' : '🏁 Final del partido', descansoPr: '⏸ Descanso de la prórroga', final120: partido.tanda ? '🎯 Final de la prórroga: ¡penaltis!' : '🏁 Final de la prórroga' }
            return <li key={i} ref={ref} className="simj-ev simj-ev--info"><span className="simj-ev__min" /><span>{textos[e.tipo]}</span></li>
          })}
          {penaltis.map((l, i) => (
            <li key={`p${i}`} ref={i === penaltis.length - 1 ? ultimo : null} className={`simj-ev simj-ev--${l.lado}`}>
              <span className="simj-ev__min">{l.gol ? '✅' : '❌'}</span>
              <span>{l.jugador} ({l.lado === 'rz' ? 'Real Zaragoza' : rival}) {l.gol ? 'marca' : 'falla'}</span>
            </li>
          ))}
        </ol>

        {compartiendo && partido && (
          <CompartirResultado
            escudoRival={escudoRival}
            onCerrar={() => setCompartiendo(false)}
            datos={{
              slug, rival, pasaRz: partido.pasaRz, golesRz: marcador.rz, golesRival: marcador.rival, prorroga: !!partido.prorroga,
              penaltis: partido.tanda ? `${partido.tanda.rz}-${partido.tanda.rival}` : null,
              golesListaRz: partido.eventos.filter(e => e.tipo === 'gol' && e.lado === 'rz'),
              golesListaRival: partido.eventos.filter(e => e.tipo === 'gol' && e.lado === 'rival'),
            }}
          />
        )}

        <p className="simj-nota">
          Cada partido sale al azar con el mismo modelo que las <Link to="/proximo-partido">50.000 simulaciones de la previa</Link>: los goles esperados de cada equipo según el consenso de los pronósticos, y los goleadores según la posición y los goles que lleva cada uno.
        </p>
      </div>
      <Footer />
    </div>
  )
}
