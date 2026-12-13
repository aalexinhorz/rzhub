import { useEffect, useRef, useState } from 'react'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarSimulacion } from '../../lib/graficoSimulacion'
import { leerLocal, useGuardarLocal } from '../../lib/graficosHooks'
import { ESPERADOS, simular } from '../../lib/simuladorPartido'
import AccionesGrafico from './AccionesGrafico'

// Plantilla "Simulación del partido": el mismo simulador de la previa
// (50.000 partidos, Monte Carlo) contado en una imagen.
const N = 50000
const rivales = Object.keys(ESPERADOS)
const INICIAL = {
  rival: rivales[0], titulo: '*50.000* simulaciones', subtitulo: 'Real Zaragoza - FC Barcelona · Copa del Rey',
  etiqueta: 'Monte Carlo', nota: 'Prórroga y penaltis incluidos. El fútbol no entiende de simulaciones.',
}

export default function GraficoSimulacion({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_simulacion', INICIAL))
  useGuardarLocal('redaccion_grafico_simulacion', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const [res, setRes] = useState(null)
  const [escudos, setEscudos] = useState({})

  useEffect(() => { if (ESPERADOS[datos.rival]) setRes(simular(ESPERADOS[datos.rival], N)) }, [datos.rival])
  useEffect(() => {
    Promise.all(['Real Zaragoza', datos.rival].map(n => cargarImagen(encodeURI(escudoDe(n) || '')).catch(() => null)))
      .then(([escudoRz, escudoRival]) => setEscudos({ escudoRz, escudoRival }))
  }, [datos.rival])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarSimulacion(contextoGrafico(c), { ...datos, res }, { logo, ...escudos })
  }, [datos, res, logo, escudos, fuentesListas])

  const campo = (clave, etiqueta) => (
    <label className="graficos-campo">{etiqueta}<input value={datos[clave]} onChange={e => cambiar({ [clave]: e.target.value })} /></label>
  )

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-simulacion-${slug(datos.rival)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partido</legend>
          <label className="graficos-campo">
            Rival
            <select value={datos.rival} onChange={e => cambiar({ rival: e.target.value })}>
              {rivales.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <button type="button" className="rz-btn" onClick={() => setRes(simular(ESPERADOS[datos.rival], N))}>Volver a simular</button>
          <p className="graficos-nota">Son las mismas {N.toLocaleString('es-ES')} simulaciones que la previa del partido; cada vez salen unas décimas distintas.</p>
        </fieldset>
        <fieldset>
          <legend>Textos</legend>
          {campo('titulo', 'Título (lo que va entre *asteriscos* sale en amarillo)')}
          {campo('subtitulo', 'Subtítulo')}
          {campo('etiqueta', 'Etiqueta (arriba a la derecha)')}
          {campo('nota', 'Nota al pie')}
        </fieldset>
      </form>
    </div>
  )
}
