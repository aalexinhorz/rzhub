import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, cargarAnton, dibujarPortada3 } from '../../lib/graficoPortada3'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Portada 3" (de prueba, 3:4): foto a toda página, pastilla
// amarilla y titular enorme centrado abajo.
const INICIAL = {
  etiqueta: 'Última hora', conEtiqueta: true,
  titulo: 'Pau Sans: «Estoy *donde quiero* estar»',
  cristal: true, fuerte: false, flechas: true, velo: 100, credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoPortada3({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_portada3', INICIAL))
  useGuardarLocal('redaccion_grafico_portada3', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const [anton, setAnton] = useState(false)
  useEffect(() => { cargarAnton().then(() => setAnton(true)) }, [])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarPortada3(contextoGrafico(c), datos, { logo, foto })
  }, [datos, logo, foto, fuentesListas, anton])

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas graficos-canvas--34" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-${slug(datos.titulo)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Textos</legend>
          <label className="graficos-check"><input type="checkbox" checked={datos.conEtiqueta !== false} onChange={e => cambiar({ conEtiqueta: e.target.checked })} /> Pastilla</label>
          {datos.conEtiqueta !== false && <label className="graficos-campo">Texto de la pastilla<input value={datos.etiqueta} onChange={e => cambiar({ etiqueta: e.target.value })} /></label>}
          <label className="graficos-campo">Titular<textarea rows={3} value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          <p className="graficos-nota">Lo que pongas entre *asteriscos* va en una caja amarilla con letra azul. Se reparte solo en hasta 3 líneas; para cortar en un sitio concreto, pulsa Intro. Formato 3:4 (1080×1440), el nuevo de Instagram.</p>
          <label className="graficos-check"><input type="checkbox" checked={datos.flechas !== false} onChange={e => cambiar({ flechas: e.target.checked })} /> Flechas de «desliza» abajo</label>
          <label className="graficos-check"><input type="checkbox" checked={datos.cristal !== false} onChange={e => cambiar({ cristal: e.target.checked })} /> Efecto cristal en el titular</label>
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        <label className="graficos-check"><input type="checkbox" checked={!!datos.fuerte} onChange={e => cambiar({ fuerte: e.target.checked })} /> Degradado fuerte</label>
        {foto && (
          <label className="graficos-campo">
            Oscuro de abajo: {datos.velo ?? 100} %
            <input type="range" min="0" max="100" step="5" value={datos.velo ?? 100} onChange={e => cambiar({ velo: Number(e.target.value) })} />
          </label>
        )}
      </form>
    </div>
  )
}
