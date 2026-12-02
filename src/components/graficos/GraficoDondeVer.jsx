import { useEffect, useMemo, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarDondeVer, separarCanales } from '../../lib/graficoDondeVer'
import { etiquetaPartido, useImagenesPartido, useProximosPartidos } from '../../lib/graficosPartidos'
import { leerLocal, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'

// Plantilla "Dónde verlo" (sin foto): el partido, día y hora y los canales donde se ve.
// Los canales salen solos de la televisión guardada en "Partidos y
// horarios" (porra_partidos.tv); si se escriben aquí, mandan los de aquí.
const INICIAL = {
  partidoId: '', titulo: '¿Dónde ver | el partido?', fecha: '', hora: '', canales: '', etiquetaCanales: 'En televisión',
  extra: '', cierre: 'Haz tu predicción en rzhub.es/porra',
}

export default function GraficoDondeVer({ logo }) { // al cargar las fuentes cambia la prop fuentesListas y se vuelve a dibujar
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_donde_ver_v3', INICIAL))
  useGuardarLocal('redaccion_grafico_donde_ver_v3', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const partidos = useProximosPartidos()
  const partido = partidos.find(p => p.id === datos.partidoId) || partidos[0] || null
  const imgs = useImagenesPartido(partido?.local, partido?.visitante, partido?.competicion)
  const recursos = useMemo(() => ({ logo, ...imgs }), [logo, imgs])

  const auto = partido ? {
    fecha: partido.fecha.replace(',', ''),
    hora: partido.hora_confirmada === false ? '' : partido.hora,
    canales: partido.tv || '',
  } : { fecha: '', hora: '', canales: '' }
  const final = {
    fecha: datos.fecha || auto.fecha,
    hora: datos.hora || auto.hora,
    canales: separarCanales(datos.canales || auto.canales),
  }

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    dibujarDondeVer(contextoGrafico(c), {
      ...datos, ...final,
      local: partido?.local || '', visitante: partido?.visitante || '',
      competicion: partido ? `${partido.ronda} · ${partido.competicion}` : '',
    }, recursos)
  }) // tras cada render: los textos automáticos se calculan en cada uno y dibujar es barato

  const campo = (clave, etiqueta, placeholder) => (
    <label className="graficos-campo">{etiqueta}<input value={datos[clave]} placeholder={placeholder ?? auto[clave]} onChange={e => cambiar({ [clave]: e.target.value })} /></label>
  )

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-donde-ver-${slug(partido ? `${partido.local} ${partido.visitante}` : '')}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partido</legend>
          <label className="graficos-campo">
            Partido
            <select value={partido?.id || ''} onChange={e => cambiar({ partidoId: e.target.value, fecha: '', hora: '', canales: '' })}>
              {partidos.map(p => <option key={p.id} value={p.id}>{etiquetaPartido(p)}</option>)}
            </select>
          </label>
          <div className="graficos-fila">
            {campo('fecha', 'Día')}
            {campo('hora', 'Hora', auto.hora || 'Sin hora oficial')}
          </div>
        </fieldset>
        <fieldset>
          <legend>Dónde verlo</legend>
          {campo('canales', 'Canales (separados por comas)', auto.canales || 'Movistar+, Orange…')}
          {!auto.canales && !datos.canales && <p className="graficos-nota graficos-nota--aviso">Este partido no tiene la televisión guardada: escríbela aquí o ponla en «Partidos y horarios».</p>}
          {campo('etiquetaCanales', 'Rótulo encima de los canales', 'En televisión')}
          {campo('extra', 'Línea de abajo (opcional)', 'Radio: Aragón Radio y COPE Zaragoza')}
          <p className="graficos-nota">Los canales salen solos de la televisión del partido en «Partidos y horarios». Caben hasta 5; cuantos menos, más grandes.</p>
        </fieldset>
        <fieldset>
          <legend>Texto</legend>
          <label className="graficos-campo">Título (la | separa la línea blanca de la amarilla)<input value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          <label className="graficos-campo">Pastilla de abajo<input value={datos.cierre} onChange={e => cambiar({ cierre: e.target.value })} placeholder="Vacío, no sale" /></label>
        </fieldset>
      </form>
    </div>
  )
}
