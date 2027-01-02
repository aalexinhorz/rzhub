import { useEffect, useMemo, useRef, useState } from 'react'
import { cargarImagen, contextoGrafico, escudoDe, ESCALA, slug, urlParaCanvas } from '../../lib/graficosComun'
import usePlayers from '../../hooks/usePlayers'
import PlayerSelectorModal from '../PlayerSelectorModal'
import { ANCHO, ALTO, ZONA_FOTO, dibujarGraficoJugador } from '../../lib/graficoJugador'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useFotosManuales, useGuardarLocal, useRecursosJugadores } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Foto de jugador": foto a toda página con la tarjeta del Lineup
// del jugador, su nombre en grande, una etiqueta y una pastilla amarilla.
// El jugador se elige con el mismo buscador del Lineup (todos los jugadores
// de la base de datos, del Real Zaragoza y de fuera).
const INICIAL = {
  carta: { equipoId: 'real-zaragoza', jugadorId: '', nombre: '' }, nombre: '', etiqueta: '', pastilla: '2026/27',
  credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoJugador({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_jugador', INICIAL))
  useGuardarLocal('redaccion_grafico_jugador', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const equipos = useEquiposGraficos()
  const { players, loading: cargandoJugadores, error: errorJugadores, refetch, addCustomPlayer } = usePlayers()
  const [abierto, setAbierto] = useState(false)
  const botonRef = useRef(null)
  // Tarjetas guardadas con el selector antiguo (equipo + jugador) siguen saliendo.
  const [recAntiguo] = useRecursosJugadores([datos.carta.lineup ? {} : datos.carta], equipos)
  const lineup = datos.carta.lineup
  const [recLineup, setRecLineup] = useState({ clave: '', r: null })
  const claveLineup = lineup ? `${lineup.foto}|${lineup.escudo}` : ''
  useEffect(() => {
    if (!lineup) return
    let activo = true
    Promise.all([
      lineup.foto && !lineup.foto.includes('fallback') ? cargarImagen(urlParaCanvas(lineup.foto), { cors: true }).catch(() => null) : null,
      lineup.escudo ? cargarImagen(encodeURI(lineup.escudo), { cors: true }).catch(() => null) : null,
    ]).then(([foto, escudo]) => { if (activo) setRecLineup({ clave: claveLineup, r: { foto, escudo, esZaragoza: lineup.esZaragoza } }) })
    return () => { activo = false }
  }, [claveLineup]) // eslint-disable-line react-hooks/exhaustive-deps
  const recCarta = lineup ? (recLineup.clave === claveLineup ? recLineup.r : null) : recAntiguo
  const { fotos: fotosManuales, subir, quitar } = useFotosManuales()

  const recursos = useMemo(() => ({
    foto, logo,
    carta: datos.carta.lineup || datos.carta.jugadorId || datos.carta.nombre
      ? { ...recCarta, foto: fotosManuales.carta || recCarta?.foto, nombre: datos.carta.nombre }
      : null,
  }), [foto, logo, recCarta, fotosManuales, datos.carta])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarGraficoJugador(contextoGrafico(c), datos, recursos)
  }, [datos, recursos, fuentesListas])

  // Al elegir un jugador, su nombre completo pasa al nombre grande.
  const elegir = p => {
    const escudo = p.teamLogo || (p.isZaragoza || p.isCantera ? escudoDe('Real Zaragoza') : '')
    setDatos(d => ({ ...d, carta: { lineup: { foto: p.photo, escudo, esZaragoza: !!(p.isZaragoza || p.isCantera), nombreCompleto: p.name }, nombre: p.shortName || p.name }, nombre: p.name }))
    setAbierto(false)
  }

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-jugador-${slug(datos.nombre)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Jugador</legend>
          <div className="graficos-fila graficos-fila--jugador">
            <button type="button" ref={botonRef} className="graficos-mini-boton" onClick={() => setAbierto(true)}>
              {lineup?.nombreCompleto ? `${lineup.nombreCompleto} · cambiar` : 'Elegir jugador'}
            </button>
            <label className="graficos-campo">
              Nombre en la tarjeta
              <input value={datos.carta.nombre || ''} onChange={e => setDatos(d => ({ ...d, carta: { ...d.carta, nombre: e.target.value } }))} />
            </label>
            <span className="graficos-foto-jugador">
              <label className="graficos-mini-boton">
                <input type="file" accept="image/*" onChange={e => subir('carta', e.target.files?.[0])} />
                {fotosManuales.carta ? 'Cambiar foto' : 'Subir foto'}
              </label>
              {fotosManuales.carta && <button type="button" className="graficos-mini-boton" onClick={() => quitar('carta')}>Quitar</button>}
            </span>
          </div>
          <p className="graficos-nota">El mismo buscador del Lineup: todos los jugadores de la base de datos, del Real Zaragoza y de fuera.</p>
          <PlayerSelectorModal
            open={abierto} slot={null} currentPlayer={null} allPlayers={players} loading={cargandoJugadores} error={errorJugadores}
            onRetry={refetch} onSelect={elegir} onClose={() => setAbierto(false)} onAddCustomPlayer={addCustomPlayer} onRemoveCurrent={() => {}} triggerRef={botonRef}
          />
        </fieldset>
        <fieldset>
          <legend>Texto</legend>
          <label className="graficos-campo">Nombre en grande<input value={datos.nombre} onChange={e => cambiar({ nombre: e.target.value })} /></label>
          <div className="graficos-fila">
            <label className="graficos-campo">Etiqueta (encima, opcional)<input value={datos.etiqueta} onChange={e => cambiar({ etiqueta: e.target.value })} placeholder="P. ej. Jugador del mes" /></label>
            <label className="graficos-campo">Pastilla (debajo)<input value={datos.pastilla} onChange={e => cambiar({ pastilla: e.target.value })} placeholder="2026/27" /></label>
          </div>
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
