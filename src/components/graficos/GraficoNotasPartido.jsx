import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { contextoGrafico, descargarVarios, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ALTO_STORIES, ZONA_FOTO, ZONA_FOTO_STORIES, dibujarGraficoNotasPartido, dibujarNotasStories } from '../../lib/graficoNotasPartido'
import { useImagenesPartido } from '../../lib/graficosPartidos'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { colorEquipo } from '../../lib/colorEscudo'
import { AZUL } from '../../lib/graficosTexto'
import { nombresPartido } from '../../lib/partidoSeo'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Las notas del partido": para anunciar que se abren las notas
// de un partido jugado. Marcador y escudos salen solos del partido; la caja
// del rival toma el color de su escudo (se puede cambiar).
const INICIAL = { partidoId: '', titulo: 'Las notas del partido', formato: 'post', colorRival: '', credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 } }
const SIN_COLOR = 'rgba(255,255,255,0.16)'

export default function GraficoNotasPartido({ logo }) { // al cargar las fuentes cambia la prop fuentesListas y se vuelve a dibujar
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_notas_partido', INICIAL))
  useGuardarLocal('redaccion_grafico_notas_partido', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const stories = datos.formato === 'stories'
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(stories ? ZONA_FOTO_STORIES : ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const [partidos, setPartidos] = useState([])

  useEffect(() => {
    supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, goles_zaragoza, goles_rival, kickoff')
      .eq('finalizado', true).order('kickoff', { ascending: false }).limit(30)
      .then(({ data }) => setPartidos(data || []))
  }, [])

  const p = partidos.find(x => String(x.id) === datos.partidoId) || partidos[0] || null
  const { local, visitante, zaragozaLocal } = p ? nombresPartido(p) : { local: '', visitante: '', zaragozaLocal: true }
  const competicion = p?.competicion ? p.competicion.split(' · ')[0] : 'Primera Federación'
  const imgs = useImagenesPartido(local, visitante, competicion)
  const escudoRival = zaragozaLocal ? imgs.escudoVisitante : imgs.escudoLocal
  const colorAuto = useMemo(() => (escudoRival ? colorEquipo(escudoRival) : null), [escudoRival])
  const colorRival = datos.colorRival || colorAuto || SIN_COLOR

  const recursos = useMemo(() => ({ foto, logo, ...imgs }), [foto, logo, imgs])
  const datosDibujo = {
    ...datos,
    golesLocal: p ? (zaragozaLocal ? p.goles_zaragoza : p.goles_rival) : '',
    golesVisitante: p ? (zaragozaLocal ? p.goles_rival : p.goles_zaragoza) : '',
    colorLocal: zaragozaLocal ? AZUL : colorRival,
    colorVisitante: zaragozaLocal ? colorRival : AZUL,
  }
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    ;(stories ? dibujarNotasStories : dibujarGraficoNotasPartido)(contextoGrafico(c), datosDibujo, recursos)
  }) // tras cada render: dibujar es barato

  const base = `rzhub-notas-${slug(`${local} ${visitante}`)}`
  const descargarAmbas = () => {
    const canvases = [[dibujarGraficoNotasPartido, ALTO], [dibujarNotasStories, ALTO_STORIES]].map(([fn, alto]) => {
      const c = document.createElement('canvas')
      c.width = ANCHO * ESCALA
      c.height = alto * ESCALA
      fn(contextoGrafico(c), datosDibujo, recursos)
      return c
    })
    descargarVarios(canvases, [`${base}.jpg`, `${base}-stories.jpg`])
  }

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={(stories ? ALTO_STORIES : ALTO) * ESCALA} className={`graficos-canvas${stories ? ' graficos-canvas--stories' : ''}`} {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`${base}${stories ? '-stories' : ''}.jpg`} />
        <button type="button" className="rz-btn rz-btn--ghost graficos-ambas" onClick={descargarAmbas}>⬇ Descargar las dos (post + stories)</button>
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Formato</legend>
          <div className="graficos-fila">
            <label className="graficos-check"><input type="radio" name="notas-formato" checked={!stories} onChange={() => cambiar({ formato: 'post' })} /> Post (1080×1350)</label>
            <label className="graficos-check"><input type="radio" name="notas-formato" checked={stories} onChange={() => cambiar({ formato: 'stories' })} /> Stories (1080×1920)</label>
          </div>
          {stories && <p className="graficos-nota">El mismo diseño en vertical, con hueco para el sticker de enlace: Buffer lo pone justo debajo del aviso.</p>}
        </fieldset>
        <fieldset>
          <legend>Partido</legend>
          <label className="graficos-campo">
            Partido jugado
            <select value={p ? String(p.id) : ''} onChange={e => cambiar({ partidoId: e.target.value, colorRival: '' })}>
              {partidos.map(x => {
                const n = nombresPartido(x)
                return <option key={x.id} value={x.id}>{n.local} {x.sede === 'local' ? x.goles_zaragoza : x.goles_rival}-{x.sede === 'local' ? x.goles_rival : x.goles_zaragoza} {n.visitante} ({x.competicion ? 'Copa' : `J${x.jornada}`})</option>
              })}
            </select>
          </label>
          <div className="graficos-fila graficos-fila--equipo">
            <label className="graficos-campo graficos-campo--color">
              Color rival
              <input type="color" value={/^#[0-9a-f]{6}$/i.test(colorRival) ? colorRival : '#ffffff'} onChange={e => cambiar({ colorRival: e.target.value })} />
            </label>
            {datos.colorRival && <button type="button" className="graficos-mini-boton" onClick={() => cambiar({ colorRival: '' })}>Color automático</button>}
          </div>
          <p className="graficos-nota">La caja del rival coge sola el color de su escudo; cámbialo si no te convence.</p>
        </fieldset>
        <fieldset>
          <legend>Texto</legend>
          <label className="graficos-campo">Título<input value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        <p className="graficos-nota">El crédito sale debajo del título como «FOTO: NOMBRE».</p>
      </form>
    </div>
  )
}
