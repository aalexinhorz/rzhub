import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { cargarImagen, contextoGrafico, ESCALA, slug, urlParaCanvas } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarGraficoRadar } from '../../lib/graficoRadar'
import { leerLocal, useGuardarLocal } from '../../lib/graficosHooks'
import { EJES, GRUPOS, formatoEje, mediaDe, valorEje } from '../../lib/statsAcumuladas'
import { useDatosGraficos } from '../../lib/datosGraficos'
import { ESCUDO_ZARAGOZA } from '../../lib/escudos'
import AccionesGrafico from './AccionesGrafico'
import { SelectCompeticion } from './DesdeDatos'

// Plantilla "Radar": un jugador contra otro o contra la media de los de su
// posición, con todo lo que ha guardado scripts/flashscore-stats.mjs
// (stats_jugador_partido) sumado por jugador.
const INICIAL = { a: '', b: 'media', nombreA: '', nombreB: '', grupo: '', minimo: 180, antetitulo: 'Temporada 2026/27 · por 90 minutos' }
const fechaCorta = f => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'numeric' })

export default function GraficoRadar({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_radar', INICIAL))
  useGuardarLocal('redaccion_grafico_radar', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const [base, setBase] = useState(null)
  const [fotos, setFotos] = useState({})

  // Datos por competición (src/lib/datosGraficos.js) y, aparte, las fotos.
  const datosG = useDatosGraficos()
  useEffect(() => {
    supabase.from('players').select('id, short_name, name, photo').then(({ data: jugadores }) => setBase({
      fotos: Object.fromEntries((jugadores || []).map(p => [p.id, p.photo])),
      cortos: Object.fromEntries((jugadores || []).map(p => [p.id, p.short_name || p.name])),
    }))
  }, [])
  const conStats = (datosG?.filasCompeticion || []).filter(f => f.stats?.length)
  const partidosConStats = new Set(conStats.map(f => f.porra_partido_id)).size
  const desde = conStats.map(f => f.fecha).sort()[0]

  // Solo los que tienen estadísticas de Flashscore en esa competición.
  const todos = (datosG?.jugadores || []).filter(j => j.minutosStats > 0)
  const minimo = Number(datos.minimo) || 0
  const a = todos.find(j => j.clave === datos.a) || todos[0] || null
  const grupo = datos.grupo || a?.grupo || 'medio'
  const ejes = EJES[grupo]
  const delGrupo = todos.filter(j => j.grupo === grupo && j.minutosStats >= minimo)
  const b = datos.b === 'media'
    ? (a ? { ...mediaDe(delGrupo.filter(j => j.clave !== a.clave), 'Media'), subtitulo: GRUPOS[grupo] } : null)
    : todos.find(j => j.clave === datos.b) || null
  const bVacia = b?.esMedia && !b.partidos

  // Escala de cada eje: de 0 (o el mínimo, si es negativo) al mejor del grupo.
  const filasEjes = !a ? [] : (() => {
    const comparados = [...delGrupo, a, ...(b && !bVacia ? [b] : [])]
    return ejes.map(e => {
      const vals = comparados.map(j => valorEje(j, e)).filter(v => v != null)
      const lo = Math.min(0, ...vals)
      const hi = Math.max(...vals, lo + 1e-9)
      const va = valorEje(a, e)
      const vb = b && !bVacia ? valorEje(b, e) : null
      return {
        etiqueta: e.etiqueta, ta: formatoEje(va, e), tb: formatoEje(vb, e),
        ra: va == null ? 0 : (va - lo) / (hi - lo), rb: vb == null ? 0 : (vb - lo) / (hi - lo),
      }
    })
  })()

  // Fotos de la base de datos (con CORS, para poder descargar el canvas).
  const idA = a?.player_id, idB = b?.player_id
  useEffect(() => {
    if (!base) return
    let activo = true
    Promise.all([...[idA, idB].map(id => (id && base.fotos[id] ? cargarImagen(urlParaCanvas(base.fotos[id]), { cors: true }) : null)), cargarImagen(ESCUDO_ZARAGOZA)])
      .then(([fotoA, fotoB, escudo]) => { if (activo) setFotos({ fotoA, fotoB, escudo }) })
    return () => { activo = false }
  }, [base, idA, idB])

  const competicionPie = { liga: 'En liga', copa: 'En Copa', todas: 'Liga y Copa' }[datosG?.competicion || 'liga']
  const pie = desde ? `${competicionPie}: ${partidosConStats} partidos desde el ${fechaCorta(desde)} · Por 90' salvo los % · Cada eje llega hasta el mejor de la plantilla (mín. ${minimo}') · Datos: Flashscore` : ''
  const recursos = useMemo(() => ({ logo, ...fotos }), [logo, fotos])
  useEffect(() => {
    const c = canvasRef.current
    if (c && a && base) dibujarGraficoRadar(contextoGrafico(c), {
      antetitulo: datos.antetitulo, ejes: filasEjes, pie,
      a: { ...a, corto: base.cortos[a.player_id], titulo: datos.nombreA || a.nombre },
      b: bVacia || !b ? null : { ...b, corto: base.cortos[b.player_id], titulo: datos.nombreB || b.nombre },
    }, recursos)
  }) // tras cada render: dibujar es barato
  void fuentesListas

  const opciones = todos.map(j => <option key={j.clave} value={j.clave}>{j.nombre} ({GRUPOS[j.grupo].slice(0, -1)}, {j.minutos}')</option>)

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-radar-${slug(a?.nombre)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Jugadores</legend>
          <SelectCompeticion />
          <label className="graficos-campo">
            Jugador (amarillo)
            <select value={a?.clave || ''} onChange={e => cambiar({ a: e.target.value, grupo: '', nombreA: '' })}>{opciones}</select>
          </label>
          <label className="graficos-campo">Nombre en grande<input value={datos.nombreA} placeholder={a?.nombre} onChange={e => cambiar({ nombreA: e.target.value })} /></label>
          <label className="graficos-campo">
            Contra (blanco)
            <select value={datos.b} onChange={e => cambiar({ b: e.target.value, nombreB: '' })}>
              <option value="media">Media de los {GRUPOS[grupo].toLowerCase()} de la plantilla</option>
              {opciones}
            </select>
          </label>
          <label className="graficos-campo">Nombre en grande<input value={datos.nombreB} placeholder={b?.nombre} onChange={e => cambiar({ nombreB: e.target.value })} /></label>
          {bVacia && <p className="graficos-nota">No hay otros {GRUPOS[grupo].toLowerCase()} con {minimo}' o más para hacer la media: elige un jugador o baja el mínimo.</p>}
          <label className="graficos-campo">
            Estadísticas de
            <select value={grupo} onChange={e => cambiar({ grupo: e.target.value })}>
              {Object.entries(GRUPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="graficos-campo">
            Mínimo de minutos (media y escala)
            <input type="number" min="0" step="45" value={datos.minimo} onChange={e => cambiar({ minimo: e.target.value })} />
          </label>
          <label className="graficos-campo">Antetítulo<input value={datos.antetitulo} onChange={e => cambiar({ antetitulo: e.target.value })} /></label>
          <p className="graficos-nota">En la card sale el nombre del Lineup; el grande lo puedes cambiar (si lo dejas vacío, el nombre completo). Todo sale solo de las estadísticas de Flashscore de cada partido (se suman tras cada jornada). Los ejes cambian según la posición; cada uno va hasta el mejor de la plantilla en esa estadística.</p>
        </fieldset>
      </form>
    </div>
  )
}
