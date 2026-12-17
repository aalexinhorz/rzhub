import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarPortada2 } from '../../lib/graficoPortada2'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Portada 2" (de prueba): foto a toda página, pastilla, título
// centrado con un renglón en caja amarilla, subtítulo y el logo abajo.
const INICIAL = {
  etiqueta: 'Actualidad',
  titulo: 'Pau Sans y la\n*Vuelta al once*',
  subtitulo: 'Las claves de su regreso a la titularidad',
  conEtiqueta: true, flecha: true, velo: 100, credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoPortada2({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_actualidad', INICIAL))
  useGuardarLocal('redaccion_grafico_actualidad', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarPortada2(contextoGrafico(c), datos, { logo, foto })
  }, [datos, logo, foto, fuentesListas])

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-${slug(datos.titulo.replace(/\*/g, ''))}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Textos</legend>
          <label className="graficos-check"><input type="checkbox" checked={datos.conEtiqueta !== false} onChange={e => cambiar({ conEtiqueta: e.target.checked })} /> Pastilla</label>
          {datos.conEtiqueta !== false && <label className="graficos-campo">Texto de la pastilla<input value={datos.etiqueta} onChange={e => cambiar({ etiqueta: e.target.value })} /></label>}
          <label className="graficos-campo">Título (un renglón por línea)<textarea rows={3} value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          <p className="graficos-nota">El renglón que pongas entre *asteriscos* sale en la caja amarilla. Hasta 4 renglones.</p>
          <label className="graficos-campo">Subtítulo<textarea rows={2} value={datos.subtitulo} onChange={e => cambiar({ subtitulo: e.target.value })} /></label>
          <label className="graficos-check"><input type="checkbox" checked={datos.flecha !== false} onChange={e => cambiar({ flecha: e.target.checked })} /> Flecha (para portada de carrusel)</label>
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        {foto && (
          <label className="graficos-campo">
            Azul de abajo: {datos.velo ?? 100} %
            <input type="range" min="0" max="100" step="5" value={datos.velo ?? 100} onChange={e => cambiar({ velo: Number(e.target.value) })} />
          </label>
        )}
      </form>
    </div>
  )
}
