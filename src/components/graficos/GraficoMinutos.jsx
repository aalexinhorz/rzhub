import { useEffect, useMemo, useRef, useState } from 'react'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarMinutos, zonaFranja } from '../../lib/graficoMinutos'
import { unirArrastres } from '../../lib/graficosPrueba'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo, SelectEquipo } from './CamposPrueba'

// Plantilla "Minuto a minuto" (de prueba): tres franjas con foto, el minuto
// y el marcador de ese momento (para una remontada, los goles de un partido…).
const AJ = { zoom: 1, dx: 0, dy: 0 }
const INICIAL = {
  local: 'Real Zaragoza', visitante: '',
  filas: [
    { minuto: '86’', golesLocal: 1, golesVisitante: 1, marca: 'local', ajusteFoto: AJ },
    { minuto: '90’', golesLocal: 2, golesVisitante: 1, marca: 'local', ajusteFoto: AJ },
    { minuto: '90+4’', golesLocal: 3, golesVisitante: 1, marca: 'local', ajusteFoto: AJ },
  ],
  fondo: 'azul', velo: 100,
}

export default function GraficoMinutos({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const equipos = useEquiposGraficos()
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_minutos', INICIAL))
  useGuardarLocal('redaccion_grafico_minutos', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const fila = (i, c) => setDatos(d => ({ ...d, filas: d.filas.map((x, j) => (j === i ? { ...x, ...c } : x)) }))
  const f0 = useFotoArrastrable(zonaFranja(0), datos.filas[0].ajusteFoto, a => fila(0, { ajusteFoto: a }))
  const f1 = useFotoArrastrable(zonaFranja(1), datos.filas[1].ajusteFoto, a => fila(1, { ajusteFoto: a }))
  const f2 = useFotoArrastrable(zonaFranja(2), datos.filas[2].ajusteFoto, a => fila(2, { ajusteFoto: a }))
  const fotos = [f0, f1, f2]

  const [escudos, setEscudos] = useState({ clave: '', local: null, visitante: null })
  const clave = `${datos.local}|${datos.visitante}`
  useEffect(() => {
    let activo = true
    Promise.all([cargarImagen(encodeURI(escudoDe(datos.local) || '')), cargarImagen(encodeURI(escudoDe(datos.visitante) || ''))])
      .then(([local, visitante]) => { if (activo) setEscudos({ clave, local, visitante }) })
    return () => { activo = false }
  }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
  const handlers = useMemo(() => unirArrastres(f0.handlers, f1.handlers, f2.handlers), [f0.handlers, f1.handlers, f2.handlers])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarMinutos(contextoGrafico(c), datos, { logo, fotos: [f0.foto, f1.foto, f2.foto], escudoLocal: escudos.local, escudoVisitante: escudos.visitante })
  }, [datos, logo, f0.foto, f1.foto, f2.foto, escudos, fuentesListas])

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo="rzhub-minuto-a-minuto.jpg" />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partido</legend>
          <div className="graficos-fila">
            <SelectEquipo etiqueta="Local" valor={datos.local} equipos={equipos} onChange={local => cambiar({ local })} />
            <SelectEquipo etiqueta="Visitante" valor={datos.visitante} equipos={equipos} onChange={visitante => cambiar({ visitante })} />
          </div>
        </fieldset>
        {datos.filas.map((f, i) => (
          <div key={i}>
            <fieldset>
              <legend>Franja {i + 1}</legend>
              <div className="graficos-fila">
                <label className="graficos-campo graficos-campo--valor">Minuto<input value={f.minuto} onChange={e => fila(i, { minuto: e.target.value })} /></label>
                <label className="graficos-campo graficos-campo--valor">Local<input type="number" min="0" value={f.golesLocal} onChange={e => fila(i, { golesLocal: e.target.value })} /></label>
                <label className="graficos-campo graficos-campo--valor">Visitante<input type="number" min="0" value={f.golesVisitante} onChange={e => fila(i, { golesVisitante: e.target.value })} /></label>
                <label className="graficos-campo">
                  En amarillo
                  <select value={f.marca} onChange={e => fila(i, { marca: e.target.value })}>
                    <option value="local">El gol del local</option>
                    <option value="visitante">El gol del visitante</option>
                  </select>
                </label>
              </div>
            </fieldset>
            <CampoFoto titulo={`Foto de la franja ${i + 1}`} foto={fotos[i].foto} retoque={fotos[i].retoque} elegirFoto={fotos[i].elegirFoto} ajuste={f.ajusteFoto} setAjuste={a => fila(i, { ajusteFoto: a })} />
          </div>
        ))}
        <p className="graficos-nota">Pon el apóstrofo en el minuto (86’). Arrastra cada foto dentro de su franja para encuadrarla.</p>
        <CampoFondo datos={datos} cambiar={cambiar} />
      </form>
    </div>
  )
}
