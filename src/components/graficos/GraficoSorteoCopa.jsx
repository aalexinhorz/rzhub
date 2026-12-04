import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, descargarVarios, ESCALA } from '../../lib/graficosComun'
import { ANCHO, ALTO, ALTO_STORIES, cargarRecursosPromo, dibujarPromoSorteo, dibujarPromoSorteoStories, TEXTOS_PROMO } from '../../lib/graficoSorteoCopa'
import { CATEGORIAS } from '../../lib/sorteoCopa'
import { leerLocal, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'

// Plantilla "Sorteo de Copa": anuncio del simulador de rzhub.es/sorteo-copa
// ("¿Contra quién nos toca?", el Real Zaragoza contra una interrogación y los
// equipos de Primera que le pueden tocar).
const RIVALES = [...CATEGORIAS.super.equipos, ...CATEGORIAS.primera.equipos]

export default function GraficoSorteoCopa({ fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => ({ formato: 'post', ...TEXTOS_PROMO, ...leerLocal('redaccion_grafico_sorteo_copa_v2', {}) }))
  useGuardarLocal('redaccion_grafico_sorteo_copa_v2', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const [recursos, setRecursos] = useState(null)
  const stories = datos.formato === 'stories'
  useEffect(() => { cargarRecursosPromo(RIVALES).then(setRecursos) }, [])

  useEffect(() => {
    const c = canvasRef.current
    if (!c || !recursos) return
    ;(stories ? dibujarPromoSorteoStories : dibujarPromoSorteo)(contextoGrafico(c), recursos, datos)
  }, [recursos, datos, fuentesListas, stories])

  const descargarAmbas = () => {
    if (!recursos) return
    const canvases = [[dibujarPromoSorteo, ALTO], [dibujarPromoSorteoStories, ALTO_STORIES]].map(([fn, alto]) => {
      const c = document.createElement('canvas')
      c.width = ANCHO * ESCALA
      c.height = alto * ESCALA
      fn(contextoGrafico(c), recursos, datos)
      return c
    })
    descargarVarios(canvases, ['rzhub-simula-el-sorteo.jpg', 'rzhub-simula-el-sorteo-stories.jpg'])
  }

  const campo = (clave, etiqueta, placeholder) => (
    <label className="graficos-campo">{etiqueta}<input value={datos[clave]} placeholder={placeholder} onChange={e => cambiar({ [clave]: e.target.value })} /></label>
  )

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={(stories ? ALTO_STORIES : ALTO) * ESCALA} className={`graficos-canvas${stories ? ' graficos-canvas--stories' : ''}`} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-simula-el-sorteo${stories ? '-stories' : ''}.jpg`} />
        <button type="button" className="rz-btn rz-btn--ghost graficos-ambas" onClick={descargarAmbas}>⬇ Descargar las dos (post + stories)</button>
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Formato</legend>
          <div className="graficos-fila">
            <label className="graficos-check"><input type="radio" name="sorteo-formato" checked={!stories} onChange={() => cambiar({ formato: 'post' })} /> Post (1080×1350)</label>
            <label className="graficos-check"><input type="radio" name="sorteo-formato" checked={stories} onChange={() => cambiar({ formato: 'stories' })} /> Stories (1080×1920)</label>
          </div>
          {stories && (
            <>
              <p className="graficos-nota">El mismo diseño en vertical, con hueco para el sticker de enlace: Buffer lo pone justo debajo del aviso. Enlaza rzhub.es/sorteo-copa.</p>
              {campo('avisoEnlace', 'Aviso encima del enlace', 'Simula el sorteo aquí')}
            </>
          )}
        </fieldset>
        <fieldset>
          <legend>Texto</legend>
          {campo('etiqueta', 'Rótulo de arriba')}
          {campo('titulo', 'Título (la | separa la línea blanca de la amarilla)')}
          {campo('rotuloRivales', 'Rótulo encima de los escudos')}
          {campo('cta', 'Botón')}
          {campo('url', 'Enlace del botón')}
          {campo('nota', 'Línea de abajo (vacía, no sale)', 'Vacío, no sale')}
        </fieldset>
      </form>
    </div>
  )
}
