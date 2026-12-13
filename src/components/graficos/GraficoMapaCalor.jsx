import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarMapaCalor } from '../../lib/graficoMapaCalor'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Mapa de calor": elige partido y jugador (tabla mapas_calor, que
// rellena scripts/sofascore-mapas-calor.mjs) y sale su mapa sobre el campo.
const INICIAL = { evento: '', jugador: '', titulo: '', nombre: '', frase: '', subtitulo: '', minutos: '', nota: '', credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 } }

const fechaCorta = f => (f ? f.split('-').reverse().slice(0, 2).join('/') : '')
const textoPartido = m => (m.sede === 'local'
  ? `Real Zaragoza ${m.goles_zaragoza}-${m.goles_rival} ${m.rival}`
  : `${m.rival} ${m.goles_rival}-${m.goles_zaragoza} Real Zaragoza`)

export default function GraficoMapaCalor({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_mapa_calor', INICIAL))
  useGuardarLocal('redaccion_grafico_mapa_calor', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const [filas, setFilas] = useState([])
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto || INICIAL.ajusteFoto, setAjuste)

  useEffect(() => {
    supabase.from('mapas_calor')
      .select('sofascore_event_id, sofascore_player_id, player_id, nombre, fecha, rival, sede, goles_zaragoza, goles_rival, minutos, rating, puntos')
      .order('fecha', { ascending: false })
      .then(({ data }) => {
        setFilas(data || [])
      })
  }, [])

  const partidos = useMemo(() => {
    const m = new Map()
    for (const f of filas) if (!m.has(f.sofascore_event_id)) m.set(f.sofascore_event_id, f)
    return [...m.values()]
  }, [filas])
  const jugadores = filas.filter(f => String(f.sofascore_event_id) === String(datos.evento)).sort((a, b) => b.minutos - a.minutos)
  const fila = jugadores.find(f => String(f.sofascore_player_id) === String(datos.jugador)) || null

  const elegir = f => cambiar({
    jugador: f ? String(f.sofascore_player_id) : '',
    titulo: f ? `MAPA DE CALOR: *${f.nombre}*` : '',
    nombre: f?.nombre || '',
    frase: f ? textoPartido(f) : '',
    subtitulo: f ? `${f.sede === 'local' ? 'Contra' : 'En el campo del'} ${f.rival} · ${fechaCorta(f.fecha)}` : '',
    minutos: f ? `${f.minutos}'` : '',
  })

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarMapaCalor(contextoGrafico(c), { ...datos, puntos: fila?.puntos || [] }, { logo, foto })
  }, [datos, fila, logo, foto, fuentesListas])

  const campo = (clave, etiqueta) => (
    <label className="graficos-campo">{etiqueta}<input value={datos[clave]} onChange={e => cambiar({ [clave]: e.target.value })} /></label>
  )

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-mapa-calor-${slug(`${datos.nombre} ${fila?.rival || ''}`)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partido y jugador</legend>
          <label className="graficos-campo">
            Partido
            <select value={datos.evento} onChange={e => { cambiar({ evento: e.target.value }); elegir(null) }}>
              <option value="">—</option>
              {partidos.map(p => <option key={p.sofascore_event_id} value={p.sofascore_event_id}>{fechaCorta(p.fecha)} · {textoPartido(p)}</option>)}
            </select>
          </label>
          <label className="graficos-campo">
            Jugador
            <select value={datos.jugador} disabled={!jugadores.length} onChange={e => elegir(jugadores.find(f => String(f.sofascore_player_id) === e.target.value))}>
              <option value="">—</option>
              {jugadores.map(f => <option key={f.sofascore_player_id} value={f.sofascore_player_id}>{f.nombre} ({f.minutos}')</option>)}
            </select>
          </label>
          {!partidos.length && <p className="graficos-nota">Aún no hay mapas de calor guardados.</p>}
        </fieldset>
        <fieldset>
          <legend>Textos</legend>
          {campo('frase', 'Frase de arriba')}
          {campo('titulo', 'Título (lo que va entre *asteriscos* sale en amarillo)')}
          {campo('subtitulo', 'Subtítulo')}
          {campo('minutos', 'Minutos')}
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto || INICIAL.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        <p className="graficos-nota">La foto va a la derecha: mejor un recorte del jugador sin fondo (PNG). Arrástrala para encuadrarla.</p>
      </form>
    </div>
  )
}
