import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarGraficoStatsPartido } from '../../lib/graficoStatsPartido'
import { useImagenesPartido } from '../../lib/graficosPartidos'
import { leerLocal, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'

// Plantilla "Estadísticas del partido": las de equipo que guarda
// scripts/flashscore-stats.mjs en stats_equipo_partido (partido, 1.ª o 2.ª
// parte). Sin foto. Se eligen de 4 a 10 estadísticas.
const PERIODOS = [['partido', 'Partido completo'], ['primera', '1.ª parte'], ['segunda', '2.ª parte']]
const TITULOS = { partido: 'Estadísticas del partido', primera: 'Estadísticas de la 1.ª parte', segunda: 'Estadísticas de la 2.ª parte' }
const POR_DEFECTO = ['Goles esperados (xG)', 'Posesión', 'Remates totales', 'Remates a puerta', 'Grandes ocasiones', 'Córneres', 'Pases', 'Duelos ganados']
const MAX = 10
const INICIAL = { partidoId: '', periodo: 'partido', titulo: '', seleccion: POR_DEFECTO }
const fechaCorta = f => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'numeric', year: 'numeric' })

export default function GraficoStatsPartido({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_stats_partido', INICIAL))
  useGuardarLocal('redaccion_grafico_stats_partido', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const [partidos, setPartidos] = useState([])

  useEffect(() => {
    supabase.from('stats_equipo_partido').select('*, porra_partidos(competicion, jornada)').order('fecha', { ascending: false })
      .then(({ data }) => setPartidos(data || []))
  }, [])

  const fila = partidos.find(p => p.porra_partido_id === datos.partidoId) || partidos[0] || null
  const zaragozaLocal = fila?.sede !== 'visitante'
  const local = fila ? (zaragozaLocal ? 'Real Zaragoza' : fila.rival) : ''
  const visitante = fila ? (zaragozaLocal ? fila.rival : 'Real Zaragoza') : ''
  const copa = !!fila?.porra_partidos?.competicion
  const imgs = useImagenesPartido(local || null, visitante || null, copa ? 'Copa del Rey' : 'Primera Federación')

  // Una entrada por estadística (algunas salen en dos secciones de Flashscore).
  const disponibles = useMemo(() => {
    const vistas = new Map()
    for (const s of fila?.periodos?.[datos.periodo] || fila?.periodos?.partido || []) if (!vistas.has(s.etiqueta)) vistas.set(s.etiqueta, s)
    return [...vistas.values()]
  }, [fila, datos.periodo])
  const elegidas = disponibles.filter(s => datos.seleccion.includes(s.etiqueta))
  const filas = elegidas.map(s => ({ etiqueta: s.etiqueta, local: zaragozaLocal ? s.rz : s.rival, visitante: zaragozaLocal ? s.rival : s.rz }))
  const titulo = datos.titulo || TITULOS[datos.periodo]
  const pie = fila ? `${copa ? fila.porra_partidos.competicion.split('·')[0].trim() : `Primera Federación · Jornada ${fila.porra_partidos?.jornada ?? ''}`} · ${fechaCorta(fila.fecha)} · Datos: Flashscore` : ''

  const recursos = useMemo(() => ({ logo, ...imgs }), [logo, imgs])
  useEffect(() => {
    const c = canvasRef.current
    if (!c || !fila) return
    dibujarGraficoStatsPartido(contextoGrafico(c), {
      titulo, local, visitante, zaragozaLocal, pie, filas,
      golesLocal: zaragozaLocal ? fila.goles_zaragoza : fila.goles_rival,
      golesVisitante: zaragozaLocal ? fila.goles_rival : fila.goles_zaragoza,
    }, recursos)
  }) // tras cada render: dibujar es barato
  void fuentesListas

  const alternar = etiqueta => setDatos(d => {
    if (d.seleccion.includes(etiqueta)) return { ...d, seleccion: d.seleccion.filter(e => e !== etiqueta) }
    if (elegidas.length >= MAX) return d
    return { ...d, seleccion: [...d.seleccion, etiqueta] }
  })

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-estadisticas-${slug(fila?.rival)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partido</legend>
          <label className="graficos-campo">
            Partido
            <select value={fila?.porra_partido_id || ''} onChange={e => cambiar({ partidoId: e.target.value })}>
              {!partidos.length && <option value="">Aún no hay partidos con estadísticas</option>}
              {partidos.map(p => (
                <option key={p.porra_partido_id} value={p.porra_partido_id}>
                  {p.sede === 'visitante' ? `${p.rival} ${p.goles_rival}-${p.goles_zaragoza} Real Zaragoza` : `Real Zaragoza ${p.goles_zaragoza}-${p.goles_rival} ${p.rival}`} ({fechaCorta(p.fecha)})
                </option>
              ))}
            </select>
          </label>
          <label className="graficos-campo">
            Parte
            <select value={datos.periodo} onChange={e => cambiar({ periodo: e.target.value, titulo: '' })}>
              {PERIODOS.filter(([k]) => !fila || fila.periodos?.[k]).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
          <label className="graficos-campo">
            Título
            <input value={datos.titulo} placeholder={TITULOS[datos.periodo]} onChange={e => cambiar({ titulo: e.target.value })} />
          </label>
          <p className="graficos-nota">Por defecto el título sale en amarillo; si pones algo entre *asteriscos*, solo eso va en amarillo. Las estadísticas se guardan solas tras cada partido (Flashscore).</p>
        </fieldset>
        <fieldset>
          <legend>Estadísticas ({elegidas.length}/{MAX})</legend>
          {disponibles.map(s => (
            <label key={s.etiqueta} className="graficos-check">
              <input type="checkbox" checked={datos.seleccion.includes(s.etiqueta)} disabled={!datos.seleccion.includes(s.etiqueta) && elegidas.length >= MAX} onChange={() => alternar(s.etiqueta)} />
              {' '}{s.etiqueta} <span style={{ opacity: 0.6 }}>({zaragozaLocal ? `${s.rz} · ${s.rival}` : `${s.rival} · ${s.rz}`})</span>
            </label>
          ))}
          <p className="graficos-nota">Salen en el orden de Flashscore. Entre 4 y 8 es lo que mejor se lee.</p>
        </fieldset>
      </form>
    </div>
  )
}
