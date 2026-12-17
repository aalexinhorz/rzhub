import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarCita } from '../../lib/graficoCita'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo } from './CamposPrueba'

// Plantilla "Cita" (de prueba): foto, insignia de comillas, la frase y el autor.
const INICIAL = {
  frase: '¿Qué tenemos distinto a los demás? *La afición.*',
  autor: 'Nombre del entrenador', fuente: 'Rueda de prensa',
  fondo: 'azul', velo: 100, credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoCita({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_cita', INICIAL))
  useGuardarLocal('redaccion_grafico_cita', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarCita(contextoGrafico(c), datos, { logo, foto })
  }, [datos, logo, foto, fuentesListas])

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-cita-${slug(datos.autor)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Cita</legend>
          <label className="graficos-campo">Frase<textarea rows={3} value={datos.frase} onChange={e => cambiar({ frase: e.target.value })} /></label>
          <p className="graficos-nota">Lo que pongas entre *asteriscos* sale en amarillo. Se reparte solo en hasta 4 líneas.</p>
          <label className="graficos-campo">Autor (en amarillo)<input value={datos.autor} onChange={e => cambiar({ autor: e.target.value })} /></label>
          <label className="graficos-campo">De dónde sale (debajo)<input value={datos.fuente} onChange={e => cambiar({ fuente: e.target.value })} /></label>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
