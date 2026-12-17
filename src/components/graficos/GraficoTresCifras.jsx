import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarTresCifras } from '../../lib/graficoTresCifras'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo } from './CamposPrueba'

// Plantilla "Tres cifras" (de prueba): foto y dos o tres cifras enormes.
const INICIAL = {
  cifras: [{ valor: '17', etiqueta: 'Partidos' }, { valor: '8', etiqueta: 'Goles' }, { valor: '3', etiqueta: 'Asistencias' }],
  fondo: 'azul', velo: 100, credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoTresCifras({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_tres_cifras', INICIAL))
  useGuardarLocal('redaccion_grafico_tres_cifras', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const cifra = (i, c) => setDatos(d => ({ ...d, cifras: d.cifras.map((x, j) => (j === i ? { ...x, ...c } : x)) }))

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarTresCifras(contextoGrafico(c), datos, { logo, foto })
  }, [datos, logo, foto, fuentesListas])

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo="rzhub-cifras.jpg" />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Cifras</legend>
          {datos.cifras.map((c, i) => (
            <div key={i} className="graficos-fila">
              <label className="graficos-campo graficos-campo--valor">Cifra {i + 1}<input value={c.valor} onChange={e => cifra(i, { valor: e.target.value })} /></label>
              <label className="graficos-campo">Etiqueta<input value={c.etiqueta} onChange={e => cifra(i, { etiqueta: e.target.value })} /></label>
            </div>
          ))}
          <p className="graficos-nota">Deja una cifra y su etiqueta vacías para que salgan solo dos.</p>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
