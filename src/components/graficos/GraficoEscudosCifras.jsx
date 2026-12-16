import { useEffect, useMemo, useRef, useState } from 'react'
import { ESCUDOS_CLUBS } from '../../lib/escudos'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarEscudosCifras } from '../../lib/graficoEscudosCifras'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { RellenarEquipos } from './DesdeDatos'
import { CampoFoto } from './comunes'

// Plantilla "Escudos y cifras": hasta 5 equipos con el escudo grande y su
// cifra (rachas, goles, puntos…), con la foto a la izquierda. Se rellena sola
// con la clasificación (también las rachas actuales) o a mano.
const EQUIPOS = [...new Set(['Real Zaragoza', ...Object.keys(ESCUDOS_CLUBS)])].sort((a, b) => a.localeCompare(b, 'es'))
const FILA = { equipo: '', nombre: '', valor: '' }
const INICIAL = {
  titulo: 'Racha sin perder', subtitulo: 'Primera Federación · Grupo 2',
  explicacion: 'Equipos con más partidos seguidos sin perder en el Grupo 2 de Primera Federación 26/27',
  credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 }, filas: [FILA, FILA, FILA, FILA], destacada: -1,
}

export default function GraficoEscudosCifras({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_escudos_cifras', INICIAL))
  useGuardarLocal('redaccion_grafico_escudos_cifras', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const [escudos, setEscudos] = useState([])

  const clave = datos.filas.map(f => f.equipo).join('|')
  useEffect(() => {
    let activo = true
    Promise.all(clave.split('|').map(e => cargarImagen(encodeURI(escudoDe(e) || ''))))
      .then(imgs => { if (activo) setEscudos(imgs.map(escudo => ({ escudo }))) })
    return () => { activo = false }
  }, [clave])
  const recursos = useMemo(() => ({ foto, logo, filas: escudos }), [foto, logo, escudos])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarEscudosCifras(contextoGrafico(c), datos, recursos)
  }, [datos, recursos, fuentesListas])

  const cambiarFila = (i, c) => setDatos(d => ({ ...d, filas: d.filas.map((f, j) => (j === i ? { ...f, ...c } : f)) }))
  const filasCon = n => Array.from({ length: n }, (_, i) => datos.filas[i] || { ...FILA })

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-${slug(datos.titulo)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <RellenarEquipos
          cantidad={datos.filas.length}
          onRellenar={(filas, iRZ, st) => setDatos(d => ({ ...d, filas, destacada: iRZ, titulo: st.etiqueta }))}
        />
        <fieldset>
          <legend>Textos</legend>
          <label className="graficos-campo">Título<input value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          <label className="graficos-campo">Subtítulo (en amarillo)<input value={datos.subtitulo} onChange={e => cambiar({ subtitulo: e.target.value })} /></label>
          <label className="graficos-campo">Explicación (abajo)<textarea rows={2} value={datos.explicacion} onChange={e => cambiar({ explicacion: e.target.value })} /></label>
        </fieldset>
        <fieldset>
          <legend>Equipos</legend>
          <div className="graficos-fila">
            <label className="graficos-campo">
              Cuántos
              <select value={datos.filas.length} onChange={e => cambiar({ filas: filasCon(Number(e.target.value)) })}>
                {[3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label className="graficos-campo">
              En amarillo
              <select value={datos.destacada ?? -1} onChange={e => cambiar({ destacada: Number(e.target.value) })}>
                <option value={-1}>Ninguno</option>
                {datos.filas.map((f, i) => f.equipo && <option key={i} value={i}>{f.equipo}</option>)}
              </select>
            </label>
          </div>
          <datalist id="graficos-equipos-escudos">{EQUIPOS.map(e => <option key={e} value={e} />)}</datalist>
          {datos.filas.map((f, i) => (
            <div className="graficos-fila" key={i}>
              <label className="graficos-campo">Equipo {i + 1}<input list="graficos-equipos-escudos" value={f.equipo} onChange={e => cambiarFila(i, { equipo: e.target.value, nombre: e.target.value })} /></label>
              <label className="graficos-campo graficos-campo--valor">Cifra<input value={f.valor} onChange={e => cambiarFila(i, { valor: e.target.value })} /></label>
            </div>
          ))}
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
