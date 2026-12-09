import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarBloqueSolo, dibujarGraficoMicroobjetivos } from '../../lib/graficoMicroobjetivos'
import { leerLocal, useGuardarLocal } from '../../lib/graficosHooks'
import { RZ, partidoRZ, resumen } from '../../lib/microobjetivos'
import AccionesGrafico from './AccionesGrafico'

// Plantilla "Microobjetivos": los bloques de 4 partidos de Ibai Gómez, que
// salen solos de los resultados de liga (como /microobjetivos).
const INICIAL = { seleccion: [], etiqueta: 'Microobjetivos de Ibai Gómez', titulo: 'Los microobjetivos | de Ibai', pie: 'Síguelo en directo en rzhub.es/microobjetivos' }

export default function GraficoMicroobjetivos({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [partidos, setPartidos] = useState(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_microobjetivos_v2', INICIAL))
  useGuardarLocal('redaccion_grafico_microobjetivos_v2', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))

  useEffect(() => {
    supabase.from('liga_calendario').select('jornada, fecha, equipo_local, equipo_visitante, goles_local, goles_visitante')
      .or(`equipo_local.eq."${RZ}",equipo_visitante.eq."${RZ}"`).order('jornada')
      .then(({ data }) => setPartidos((data || []).map(partidoRZ)))
  }, [])
  const r = useMemo(() => (partidos ? resumen(partidos) : null), [partidos])
  const seleccion = datos.seleccion || []
  const solo = seleccion.length === 1
  const bloqueN = solo ? seleccion[0] : r?.actual?.n || 1
  const alternar = n => cambiar({ seleccion: seleccion.includes(n) ? seleccion.filter(x => x !== n) : [...seleccion, n].sort((a, b) => a - b) })

  // Escudos de los rivales del bloque elegido.
  // Escudos de todos los rivales de liga (salen en la vista grande y en las tarjetas con lista).
  const rivales = r ? [...new Set(r.bloques.flatMap(b => b.partidos.map(p => p.rival)).filter(Boolean))].join('|') : ''
  const [escudos, setEscudos] = useState({})
  useEffect(() => {
    if (!rivales) return
    let activo = true
    const lista = rivales.split('|')
    Promise.all(lista.map(e => cargarImagen(encodeURI(escudoDe(e) || '')))).then(imgs => { if (activo) setEscudos(Object.fromEntries(lista.map((e, i) => [e, imgs[i]]))) })
    return () => { activo = false }
  }, [rivales])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    if (solo) dibujarBloqueSolo(contextoGrafico(c), { ...datos, bloque: bloqueN, r }, { logo, escudos })
    else dibujarGraficoMicroobjetivos(contextoGrafico(c), { ...datos, seleccion, r }, { logo, escudos })
  }, [datos, seleccion, solo, bloqueN, r, logo, escudos, fuentesListas])

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={seleccion.length ? `rzhub-microobjetivos-bloque-${seleccion.join('-')}.jpg` : `rzhub-microobjetivos-j${r?.jugados || 0}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Qué sacar</legend>
          <div className="micro-chips">
            {(r?.bloques || []).filter(b => !b.final).map(b => (
              <label key={b.n} className={`micro-chip${seleccion.includes(b.n) ? ' es-on' : ''}${r?.actual?.n === b.n ? ' es-actual' : ''}`}>
                <input type="checkbox" checked={seleccion.includes(b.n)} onChange={() => alternar(b.n)} />
                B{b.n}
              </label>
            ))}
          </div>
          <div className="graficos-acciones">
            <button type="button" className="graficos-mini-boton" onClick={() => cambiar({ seleccion: [] })}>Todos</button>
            {r?.actual && <button type="button" className="graficos-mini-boton" onClick={() => cambiar({ seleccion: [r.actual.n] })}>Solo el actual (B{r.actual.n})</button>}
          </div>
          <p className="graficos-nota">Sin marcar ninguno salen todos. Con uno, sale en grande con sus partidos.</p>
          <style>{`
            .micro-chips { display: flex; flex-wrap: wrap; gap: 6px; }
            .micro-chip { display: inline-flex; align-items: center; justify-content: center; min-width: 46px; padding: 8px 10px; border-radius: 999px; border: 1px solid rgba(127,127,127,.4); cursor: pointer; font-weight: 700; font-size: 14px; user-select: none; }
            .micro-chip input { position: absolute; opacity: 0; pointer-events: none; }
            .micro-chip.es-actual { border-color: #ffc800; }
            .micro-chip.es-on { background: #ffc800; border-color: #ffc800; color: #03101f; }
          `}</style>
        </fieldset>
        <fieldset>
          <legend>Texto</legend>
          <label className="graficos-campo">Pastilla de arriba a la derecha<input value={datos.etiqueta ?? ''} onChange={e => cambiar({ etiqueta: e.target.value })} placeholder="Vacío, no sale" /></label>
          {!solo && <label className="graficos-campo">Título (la | separa lo blanco de lo amarillo)<input value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>}
          <label className="graficos-campo">Pie<input value={datos.pie} onChange={e => cambiar({ pie: e.target.value })} placeholder="Vacío, no sale" /></label>
        </fieldset>
        <p className="graficos-nota">Los bloques, los puntos y el colchón salen solos de los resultados de liga.</p>
      </form>
    </div>
  )
}
