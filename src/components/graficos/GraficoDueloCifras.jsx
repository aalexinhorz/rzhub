import { useEffect, useMemo, useRef, useState } from 'react'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarDueloCifras, zonaFranja } from '../../lib/graficoDueloCifras'
import { unirArrastres } from '../../lib/graficosPrueba'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo, SelectEquipo } from './CamposPrueba'

// Plantilla "Duelo de cifras" (de prueba): dos franjas, cada una con su foto
// y su cifra (dos jugadores, dos temporadas…).
const AJ = { zoom: 1, dx: 0, dy: 0 }
const INICIAL = {
  lados: [
    { arriba: 'En *17* partidos', cifra: '8', etiqueta: 'Goles', equipo: 'Real Zaragoza', ajusteFoto: AJ },
    { arriba: 'En *17* partidos', cifra: '6', etiqueta: 'Goles', equipo: 'Real Zaragoza', ajusteFoto: AJ },
  ],
  fondo: 'azul', velo: 100,
}

export default function GraficoDueloCifras({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const equipos = useEquiposGraficos()
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_duelo_cifras', INICIAL))
  useGuardarLocal('redaccion_grafico_duelo_cifras', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const lado = (i, c) => setDatos(d => ({ ...d, lados: d.lados.map((x, j) => (j === i ? { ...x, ...c } : x)) }))
  const f0 = useFotoArrastrable(zonaFranja(0), datos.lados[0].ajusteFoto, a => lado(0, { ajusteFoto: a }))
  const f1 = useFotoArrastrable(zonaFranja(1), datos.lados[1].ajusteFoto, a => lado(1, { ajusteFoto: a }))
  const fotos = [f0, f1]

  const clave = datos.lados.map(l => l.equipo).join('|')
  const [escudos, setEscudos] = useState({ clave: '', lista: [] })
  useEffect(() => {
    let activo = true
    Promise.all(clave.split('|').map(n => cargarImagen(encodeURI(escudoDe(n) || ''))))
      .then(lista => { if (activo) setEscudos({ clave, lista }) })
    return () => { activo = false }
  }, [clave])
  const handlers = useMemo(() => unirArrastres(f0.handlers, f1.handlers), [f0.handlers, f1.handlers])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarDueloCifras(contextoGrafico(c), datos, { logo, fotos: [f0.foto, f1.foto], escudos: escudos.lista })
  }, [datos, logo, f0.foto, f1.foto, escudos, fuentesListas])

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo="rzhub-duelo-de-cifras.jpg" />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        {datos.lados.map((l, i) => (
          <div key={i}>
            <fieldset>
              <legend>{i === 0 ? 'Arriba (datos a la derecha)' : 'Abajo (datos a la izquierda)'}</legend>
              <label className="graficos-campo">Encima de la cifra<input value={l.arriba} onChange={e => lado(i, { arriba: e.target.value })} /></label>
              <div className="graficos-fila">
                <label className="graficos-campo graficos-campo--valor">Cifra<input value={l.cifra} onChange={e => lado(i, { cifra: e.target.value })} /></label>
                <label className="graficos-campo">Etiqueta<input value={l.etiqueta} onChange={e => lado(i, { etiqueta: e.target.value })} /></label>
              </div>
              <SelectEquipo etiqueta="Escudo" valor={l.equipo} equipos={equipos} onChange={equipo => lado(i, { equipo })} />
            </fieldset>
            <CampoFoto titulo={i === 0 ? 'Foto de arriba' : 'Foto de abajo'} foto={fotos[i].foto} retoque={fotos[i].retoque} elegirFoto={fotos[i].elegirFoto} ajuste={l.ajusteFoto} setAjuste={a => lado(i, { ajusteFoto: a })} />
          </div>
        ))}
        <p className="graficos-nota">En «Encima de la cifra», lo que va entre *asteriscos* sale en amarillo y en negrita. Arrastra cada foto dentro de su franja.</p>
        <CampoFondo datos={datos} cambiar={cambiar} />
      </form>
    </div>
  )
}
