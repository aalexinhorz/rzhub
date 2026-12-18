import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA } from '../../lib/graficosComun'
import { ANCHO, ALTO, TIPO_TABLA_COMPLETA, ZONA_FOTO, dibujarTablaCompleta } from '../../lib/graficoTablaCompleta'
import { useDatosGraficos } from '../../lib/datosGraficos'
import { colorEquipo } from '../../lib/colorEscudo'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { RZ, nombreCorto, useEscudos } from '../../lib/partidosPrueba'
import { useTipoTitular } from '../../lib/useTipoTitular'
import AccionesGrafico from './AccionesGrafico'
import EditorFuente from './EditorFuente'
import { CampoFoto } from './comunes'
import { CampoFondo } from './CamposPrueba'

// Plantilla "Clasificación completa" (3:4): las 20 filas de la tabla, cada
// una del color de su equipo, con las zonas en vertical. Como "Top de la
// tabla", pero entera.
const AZUL_RZ = '#0b3a9c'
const coloresCache = new Map()
const colorDe = img => {
  if (!img) return null
  if (!coloresCache.has(img)) coloresCache.set(img, colorEquipo(img) || '#333333')
  return coloresCache.get(img)
}
// Zonas de Primera Federación, con el color del cuadrado del puesto: 1.º
// sube directo (verde), 2.º-5.º juegan el playoff (azul), 16.º-20.º bajan
// (rojo).
const ZONAS = [
  { desde: 1, hasta: 1, texto: '', color: '#1f9a3a' },
  { desde: 2, hasta: 5, texto: '', color: '#1d63c9' },
  { desde: 16, hasta: 20, texto: '', color: '#c8262c' },
]

export default function GraficoTablaCompleta({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const datosG = useDatosGraficos()
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_tabla_completa', { titulo: 'Clasificación', temporada: '26/27', zonas: ZONAS, acento: '#4e9ba5', nombres: {}, colores: {}, tipo: TIPO_TABLA_COMPLETA, fondo: 'negro', velo: 70, ajusteFoto: { zoom: 1, dx: 0, dy: 0 } }))
  useGuardarLocal('redaccion_grafico_tabla_completa', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const { tipo, cargadas } = useTipoTitular(datos.tipo, TIPO_TABLA_COMPLETA)

  // Tramo: desde el puesto que elijas, de 5 a 20 equipos.
  const completa = [...(datosG?.equipos || [])].sort((a, b) => a.pos - b.pos)
  const cuantos = Math.min(20, Math.max(5, Number(datos.cuantos) || 20))
  const desde = Math.min(Math.max(1, Number(datos.desde) || 1), Math.max(1, completa.length - cuantos + 1))
  const tabla = completa.slice(desde - 1, desde - 1 + cuantos)
  const escudos = useEscudos(tabla.map(t => t.equipo))
  const auto = Object.fromEntries(tabla.map((t, i) => [t.equipo, t.equipo === RZ ? AZUL_RZ : colorDe(escudos[i])]))
  const filas = tabla.map(t => ({ pos: t.pos, nombre: datos.nombres?.[t.equipo] || nombreCorto(t.equipo), pj: t.pj, dg: (t.gf ?? 0) - (t.gc ?? 0), pts: t.pts, marcado: (datos.marcados || []).includes(t.equipo), color: datos.colores?.[t.equipo] || auto[t.equipo] || '#333333' }))

  const zonas = (datos.zonas || []).some(z => z.color) ? datos.zonas : ZONAS
  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarTablaCompleta(contextoGrafico(c), { ...datos, zonas, tipo, filas }, { foto, logo, escudos })
  })
  void fuentesListas; void cargadas

  const setNombre = (eq, v) => setDatos(d => ({ ...d, nombres: { ...(d.nombres || {}), [eq]: v } }))
  const marcar = eq => setDatos(d => { const m = d.marcados || []; return { ...d, marcados: m.includes(eq) ? m.filter(x => x !== eq) : [...m, eq] } })
  const setColor = (eq, v) => setDatos(d => ({ ...d, colores: { ...(d.colores || {}), [eq]: v } }))
  const zona = (i, c) => setDatos(d => ({ ...d, zonas: zonas.map((z, j) => (j === i ? { ...z, ...c } : z)) }))
  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas graficos-canvas--34" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo="rzhub-clasificacion.jpg" />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Cabecera</legend>
          <div className="graficos-fila">
            <label className="graficos-campo">Título<input value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
            <label className="graficos-campo graficos-campo--valor">Pastilla<input value={datos.temporada} onChange={e => cambiar({ temporada: e.target.value })} /></label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Tabla</legend>
          <label className="graficos-campo">Posición
            <select value={datos.lado || 'derecha'} onChange={e => cambiar({ lado: e.target.value })}>
              <option value="derecha">A la derecha</option>
              <option value="izquierda">A la izquierda</option>
            </select>
          </label>
        </fieldset>
        <fieldset>
          <legend>Tramo</legend>
          <div className="graficos-fila">
            <label className="graficos-campo graficos-campo--valor">Desde el puesto<input type="number" min="1" max="16" value={desde} onChange={e => cambiar({ desde: Number(e.target.value) })} /></label>
            <label className="graficos-campo graficos-campo--valor">Equipos<input type="number" min="5" max="20" value={cuantos} onChange={e => cambiar({ cuantos: Number(e.target.value) })} /></label>
          </div>
          <p className="graficos-nota">Del {desde}.º al {desde + tabla.length - 1}.º. De 5 a 20 equipos.</p>
        </fieldset>
        <fieldset>
          <legend>Zonas</legend>
          {zonas.map((z, i) => (
            <div key={i} className="graficos-fila">
              <label className="graficos-campo graficos-campo--valor">Del<input type="number" min="1" max="20" value={z.desde} onChange={e => zona(i, { desde: Number(e.target.value) })} /></label>
              <label className="graficos-campo graficos-campo--valor">Al<input type="number" min="1" max="20" value={z.hasta} onChange={e => zona(i, { hasta: Number(e.target.value) })} /></label>
              <label className="graficos-campo graficos-campo--valor">Color<input type="color" value={z.color || '#333333'} onChange={e => zona(i, { color: e.target.value })} /></label>
            </div>
          ))}
          <p className="graficos-nota">De serie: ascenso directo (verde), playoff (azul) y descenso (rojo). El color va en el cuadrado del número.</p>
        </fieldset>
        <fieldset>
          <legend>Equipos</legend>
          <p className="graficos-nota">La clasificación sale sola de la web. El color de cada fila sale de su escudo (el Real Zaragoza, azul); cambia nombres o colores si quieres.</p>
          {tabla.map(t => (
            <div key={t.equipo} className="graficos-fila">
              <label className="graficos-campo">{t.pos}.º<input value={datos.nombres?.[t.equipo] ?? ''} placeholder={nombreCorto(t.equipo)} onChange={e => setNombre(t.equipo, e.target.value)} /></label>
              <label className="graficos-campo graficos-campo--valor">Color<input type="color" value={datos.colores?.[t.equipo] || auto[t.equipo] || '#333333'} onChange={e => setColor(t.equipo, e.target.value)} /></label>
              <label className="graficos-check" title="El número del puesto, en amarillo"><input type="checkbox" checked={(datos.marcados || []).includes(t.equipo)} onChange={() => marcar(t.equipo)} /> Amarillo</label>
            </div>
          ))}
          <div className="graficos-fila">
            <label className="graficos-campo graficos-campo--valor">Línea del borde<input type="color" value={datos.acento || '#4e9ba5'} onChange={e => cambiar({ acento: e.target.value })} /></label>
            <button type="button" className="graficos-volver" onClick={() => cambiar({ nombres: {}, colores: {} })}>Volver a nombres y colores de serie</button>
          </div>
        </fieldset>
        <EditorFuente titulo="Tipografía" valor={tipo} porDefecto={TIPO_TABLA_COMPLETA} onChange={t => cambiar({ tipo: t })} />
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} />
      </form>
    </div>
  )
}
