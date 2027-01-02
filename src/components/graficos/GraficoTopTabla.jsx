import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA } from '../../lib/graficosComun'
import { ANCHO, ALTO, TIPO_TABLA, ZONA_FOTO, dibujarTopTabla } from '../../lib/graficoTopTabla'
import { useDatosGraficos } from '../../lib/datosGraficos'
import { colorEquipo } from '../../lib/colorEscudo'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { RZ, nombreCorto as corto, useEscudos } from '../../lib/partidosPrueba'
import { useTipoTitular } from '../../lib/useTipoTitular'
import AccionesGrafico from './AccionesGrafico'
import EditorFuente from './EditorFuente'
import { CampoFoto } from './comunes'
import { CampoFondo } from './CamposPrueba'

// Plantilla "Top de la tabla" (de prueba, 3:4): foto y las primeras filas de
// la clasificación (o las de alrededor del Real Zaragoza), cada una del color
// de su equipo. Nombres y colores se pueden cambiar; tipografía editable.
const AZUL_RZ = '#0b3a9c'
const coloresCache = new Map()
const colorDe = img => {
  if (!img) return null
  if (!coloresCache.has(img)) coloresCache.set(img, colorEquipo(img) || '#333333')
  return coloresCache.get(img)
}
export default function GraficoTopTabla({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const datosG = useDatosGraficos()
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_top_tabla', { cuantos: 3, desde: 'arriba', competicion: 'Primera Federación', acento: '#ffd500', nombres: {}, colores: {}, tipo: TIPO_TABLA, fondo: 'azul', velo: 70, ajusteFoto: { zoom: 1, dx: 0, dy: 0 } }))
  useGuardarLocal('redaccion_grafico_top_tabla', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const { tipo, cargadas } = useTipoTitular(datos.tipo, TIPO_TABLA)

  const tabla = [...(datosG?.equipos || [])].sort((a, b) => a.pos - b.pos)
  const n = Math.min(5, Math.max(1, Number(datos.cuantos) || 3))
  const iRZ = tabla.findIndex(t => t.equipo === RZ)
  const inicio = datos.desde === 'rz' && iRZ >= 0 ? Math.max(0, Math.min(tabla.length - n, iRZ - Math.floor(n / 2))) : 0
  // "Elegir": los equipos que se marquen (estén donde estén), en el orden de la tabla.
  const elegidos = datos.elegidos || []
  const sel = datos.desde === 'elegir' ? tabla.filter(t => elegidos.includes(t.equipo)).slice(0, 5) : tabla.slice(inicio, inicio + n)
  const escudos = useEscudos(sel.map(t => t.equipo))
  // Color de cada equipo sacado de su escudo (el Real Zaragoza, azul).
  const auto = Object.fromEntries(sel.map((t, i) => [t.equipo, t.equipo === RZ ? AZUL_RZ : colorDe(escudos[i])]))
  const filas = sel.map(t => ({ pos: t.pos, nombre: datos.nombres?.[t.equipo] || corto(t.equipo), pj: t.pj, pts: t.pts, marcado: (datos.marcados || []).includes(t.equipo), color: datos.colores?.[t.equipo] || auto[t.equipo] || '#333333' }))

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarTopTabla(contextoGrafico(c), { ...datos, tipo, filas }, { foto, logo, escudos })
  })
  void fuentesListas; void cargadas

  const setNombre = (eq, v) => setDatos(d => ({ ...d, nombres: { ...(d.nombres || {}), [eq]: v } }))
  const marcar = eq => setDatos(d => { const m = d.marcados || []; return { ...d, marcados: m.includes(eq) ? m.filter(x => x !== eq) : [...m, eq] } })
  const elegir = eq => setDatos(d => { const m = d.elegidos || []; return { ...d, elegidos: m.includes(eq) ? m.filter(x => x !== eq) : m.length >= 5 ? m : [...m, eq] } })
  const setColor = (eq, v) => setDatos(d => ({ ...d, colores: { ...(d.colores || {}), [eq]: v } }))
  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas graficos-canvas--34" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo="rzhub-clasificacion-top.jpg" />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Clasificación</legend>
          <div className="graficos-fila">
            {datos.desde !== 'elegir' && <label className="graficos-campo">Cuántos<select value={n} onChange={e => cambiar({ cuantos: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map(k => <option key={k} value={k}>{k}</option>)}</select></label>}
            <label className="graficos-campo">Qué filas<select value={datos.desde} onChange={e => cambiar({ desde: e.target.value })}><option value="arriba">Los primeros</option><option value="rz">Alrededor del Real Zaragoza</option><option value="elegir">Elegir equipos</option></select></label>
          </div>
          {datos.desde === 'elegir' && (
            <div className="graficos-lista-partidos">
              {tabla.map(t => (
                <label key={t.equipo} className="graficos-check">
                  <input type="checkbox" checked={elegidos.includes(t.equipo)} disabled={!elegidos.includes(t.equipo) && elegidos.length >= 5} onChange={() => elegir(t.equipo)} /> {t.pos}.º {corto(t.equipo)}
                </label>
              ))}
              <p className="graficos-nota">Marca los que quieras (hasta 5), estén donde estén: salen con su puesto real, en el orden de la tabla.</p>
            </div>
          )}
          <label className="graficos-campo">Competición (cabecera)<input value={datos.competicion} onChange={e => cambiar({ competicion: e.target.value })} /></label>
          {sel.map(t => (
            <div key={t.equipo} className="graficos-fila">
              <label className="graficos-campo">{t.pos}.º · nombre<input value={datos.nombres?.[t.equipo] ?? ''} placeholder={corto(t.equipo)} onChange={e => setNombre(t.equipo, e.target.value)} /></label>
              <label className="graficos-campo graficos-campo--valor">Color<input type="color" value={datos.colores?.[t.equipo] || auto[t.equipo] || '#333333'} onChange={e => setColor(t.equipo, e.target.value)} /></label>
              <label className="graficos-check" title="El número del puesto, en amarillo"><input type="checkbox" checked={(datos.marcados || []).includes(t.equipo)} onChange={() => marcar(t.equipo)} /> Amarillo</label>
            </div>
          ))}
          <div className="graficos-fila">
            <label className="graficos-campo graficos-campo--valor">Línea del borde<input type="color" value={datos.acento || '#ffd500'} onChange={e => cambiar({ acento: e.target.value })} /></label>
            <button type="button" className="graficos-volver" onClick={() => cambiar({ nombres: {}, colores: {} })}>Volver a nombres y colores de serie</button>
          </div>
          <p className="graficos-nota">Datos de la clasificación de la web. El color sale del escudo; cámbialo si no te convence (la referencia usa cian en la línea del borde).</p>
        </fieldset>
        <EditorFuente titulo="Tipografía" valor={tipo} porDefecto={TIPO_TABLA} onChange={t => cambiar({ tipo: t })} />
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} />
      </form>
    </div>
  )
}
