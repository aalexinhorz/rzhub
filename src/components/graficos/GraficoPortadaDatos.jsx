import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { colorDeEscudo } from '../../lib/colorEscudo'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarPortadaDatos } from '../../lib/graficoPortadaDatos'
import { useImagenesPartido } from '../../lib/graficosPartidos'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { nombresPartido } from '../../lib/partidoSeo'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Los datos del partido": portada del carrusel de datos de un
// partido jugado. Escudos, colores (el del rival sale de su escudo) y
// competición salen solos del partido elegido; la foto y su crédito se suben.
const AZUL_RZ = '#0b47d1'
const INICIAL = {
  partidoId: '', titulo: 'Los datos\ndel partido', pastilla: '*Desliza* para descubrirlo',
  colorLocal: '', colorVisitante: '', credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}
const fechaCorta = f => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'numeric' })

export default function GraficoPortadaDatos({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_portada_datos', INICIAL))
  useGuardarLocal('redaccion_grafico_portada_datos', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const [partidos, setPartidos] = useState([])

  useEffect(() => {
    supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, fecha, goles_zaragoza, goles_rival')
      .eq('finalizado', true).order('kickoff', { ascending: false }).limit(30)
      .then(({ data }) => setPartidos(data || []))
  }, [])

  const p = partidos.find(x => x.id === datos.partidoId) || partidos[0] || null
  const { local, visitante } = p ? nombresPartido(p) : { local: '', visitante: '' }
  const competicion = p?.competicion ? 'Copa del Rey' : 'Primera Federación'
  const imgs = useImagenesPartido(local || null, visitante || null, competicion)

  // Color de cada bloque: el elegido a mano o, si no, el del escudo (azul para el Real Zaragoza).
  const auto = (nombre, img) => (nombre === 'Real Zaragoza' ? AZUL_RZ : (img && colorDeEscudo(img)) || '#5a6b8c')
  const colorLocal = datos.colorLocal || auto(local, imgs.escudoLocal)
  const colorVisitante = datos.colorVisitante || auto(visitante, imgs.escudoVisitante)

  const recursos = useMemo(() => ({ foto, logo, ...imgs }), [foto, logo, imgs])
  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarPortadaDatos(contextoGrafico(c), { ...datos, colorLocal, colorVisitante }, recursos)
  }) // tras cada render: los colores se calculan en cada uno y dibujar es barato
  void fuentesListas

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-datos-${slug(`${local}-${visitante}`)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partido</legend>
          <label className="graficos-campo">
            Partido
            <select value={p?.id || ''} onChange={e => cambiar({ partidoId: e.target.value, colorLocal: '', colorVisitante: '' })}>
              {partidos.map(x => { const n = nombresPartido(x); return <option key={x.id} value={x.id}>{n.local} - {n.visitante} ({fechaCorta(x.fecha)})</option> })}
            </select>
          </label>
          <div className="graficos-fila">
            <label className="graficos-campo">Color de {local || 'local'}<input type="color" value={colorLocal} onChange={e => cambiar({ colorLocal: e.target.value })} /></label>
            <label className="graficos-campo">Color de {visitante || 'visitante'}<input type="color" value={colorVisitante} onChange={e => cambiar({ colorVisitante: e.target.value })} /></label>
          </div>
          {(datos.colorLocal || datos.colorVisitante) && <button type="button" className="graficos-mini-boton" onClick={() => cambiar({ colorLocal: '', colorVisitante: '' })}>Volver a los colores de los escudos</button>}
          <p className="graficos-nota">Escudos, competición y colores salen solos del partido (el del rival, del color de su escudo); puedes cambiar los colores.</p>
        </fieldset>
        <fieldset>
          <legend>Textos</legend>
          <label className="graficos-campo">Título (una línea por renglón)<textarea rows={2} value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          <label className="graficos-campo">Pastilla<input value={datos.pastilla} onChange={e => cambiar({ pastilla: e.target.value })} /></label>
          <p className="graficos-nota">En la pastilla, lo que va entre *asteriscos* sale en negrita. El crédito de la foto va bajo el título («Foto: Nombre Apellido»).</p>
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
