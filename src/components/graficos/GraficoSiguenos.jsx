import { useEffect, useRef } from 'react'
import { cargarImagen, contextoGrafico, ESCALA } from '../../lib/graficosComun'
import AccionesGrafico from './AccionesGrafico'

// Plantilla "¡Síguenos!": una imagen ya terminada (public/graficos/siguenos.jpg,
// 2160×2700) lista para descargar o compartir. Para cambiarla, se sustituye
// ese archivo.
const ANCHO = 1080
const ALTO = 1350

export default function GraficoSiguenos() {
  const canvasRef = useRef(null)
  useEffect(() => {
    cargarImagen('/graficos/siguenos.jpg').then(img => {
      const c = canvasRef.current
      if (c && img) contextoGrafico(c).drawImage(img, 0, 0, ANCHO, ALTO)
    })
  }, [])
  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo="rzhub-siguenos.jpg" />
      </div>
      <div className="graficos-form">
        <p className="graficos-nota">Imagen lista: descárgala o compártela tal cual.</p>
      </div>
    </div>
  )
}
