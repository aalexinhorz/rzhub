import { useEffect, useMemo, useRef, useState } from 'react'
import { contextoGrafico, ESCALA } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarCierreCarrusel } from '../../lib/graficoCarrusel'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "¡Síguenos!": la diapositiva de cierre del carrusel, suelta,
// para usarla sola (al final de un hilo, en stories…).
const INICIAL = {
  etiqueta: 'Súmate a RZ Hub', titulo: '¡Síguenos!', texto: 'Y no te pierdas más contenidos como este',
  credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoSiguenos({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_siguenos', INICIAL))
  useGuardarLocal('redaccion_grafico_siguenos', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const recursos = useMemo(() => ({ logo, fotoCierre: foto }), [logo, foto])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarCierreCarrusel(contextoGrafico(c), datos, recursos)
  }, [datos, recursos, fuentesListas])

  const campo = (clave, etiqueta) => (
    <label className="graficos-campo">{etiqueta}<input value={datos[clave]} onChange={e => cambiar({ [clave]: e.target.value })} /></label>
  )

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo="rzhub-siguenos.jpg" />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Textos</legend>
          {campo('etiqueta', 'Pastilla de arriba')}
          {campo('titulo', 'Título')}
          {campo('texto', 'Texto')}
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        <p className="graficos-nota">La foto es opcional: va de fondo, teñida de azul.</p>
      </form>
    </div>
  )
}
