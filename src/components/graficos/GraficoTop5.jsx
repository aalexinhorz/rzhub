import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarTop5 } from '../../lib/graficoTop5'
import { formatoValor, statJugador, useDatosGraficos, valorJugador } from '../../lib/datosGraficos'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { RZ, useEscudos } from '../../lib/partidosPrueba'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo, SelectEquipo } from './CamposPrueba'
import { NOTA_COPA, SelectCompeticion, SelectStatJugador } from './DesdeDatos'

// Plantilla "Top 5" (réplica de OneFootball): los 5 primeros del Real
// Zaragoza en una estadística de Flashscore / AupaZaragoza, en filas con
// caja. Con una estadística elegida se rellena sola (y se actualiza con cada
// partido); "A mano" deja escribir nombres, escudos y números.
const FILA = { equipo: RZ, nombre: '', valor: '' }
const INICIAL = { stat: 'goles', etiqueta: '', linea1: '', linea2: '', nombres: {}, filas: [FILA, FILA, FILA, FILA, FILA], destacada: -1, fondo: 'azul', velo: 100, ajusteFoto: { zoom: 1, dx: 0, dy: 0 } }
const COMP = { liga: 'en *Primera Federación* 26/27', copa: 'en la *Copa del Rey* 26/27', todas: 'en *liga y Copa* 26/27' }

export default function GraficoTop5({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_top5', INICIAL))
  useGuardarLocal('redaccion_grafico_top5', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const equipos = useEquiposGraficos()
  const datosG = useDatosGraficos()

  // Con estadística: los 5 primeros (empates, con el mismo puesto).
  const stat = statJugador(datos.stat)
  const top = stat && datosG
    ? datosG.jugadores.map(j => ({ j, v: valorJugador(j, stat) })).filter(x => x.v != null && x.v > 0).sort((a, b) => b.v - a.v).slice(0, 5)
    : []
  const auto = top.map(({ j, v }, i) => ({
    equipo: RZ, id: j.player_id, nombre: datos.nombres?.[j.player_id] || j.nombre, valor: formatoValor(v, stat),
    pos: top.findIndex(x => formatoValor(x.v, stat) === formatoValor(v, stat)) + 1 || i + 1,
  }))
  const filas = stat ? auto : datos.filas
  const porDefecto = {
    etiqueta: stat?.etiqueta || '',
    linea1: stat ? `${stat.label} del Real Zaragoza` : '',
    linea2: COMP[datosG?.competicion || 'liga'],
  }
  const textos = { etiqueta: datos.etiqueta || porDefecto.etiqueta, linea1: datos.linea1 || porDefecto.linea1, linea2: datos.linea2 || porDefecto.linea2 }
  const escudos = useEscudos(filas.map(f => f.equipo || ''))

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarTop5(contextoGrafico(c), { ...datos, ...textos, filas }, { foto, logo, escudos })
  })
  void fuentesListas

  const elegirStat = v => (v ? cambiar({ stat: v }) : cambiar({ stat: '', filas: [...auto, FILA, FILA, FILA, FILA, FILA].slice(0, 5).map(({ equipo, nombre, valor }) => ({ equipo, nombre, valor })) }))
  const cambiarFila = (i, c) => setDatos(d => ({ ...d, filas: d.filas.map((f, j) => (j === i ? { ...f, ...c } : f)) }))
  const setNombre = (id, v) => setDatos(d => ({ ...d, nombres: { ...(d.nombres || {}), [id]: v } }))

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-top5-${slug(textos.etiqueta || 'jugadores')}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Datos</legend>
          <SelectCompeticion />
          <SelectStatJugador value={datos.stat} onChange={elegirStat} aMano="A mano (escribe tú los 5)" />
          <p className="graficos-nota">
            {stat ? (datosG ? 'Salen solos los 5 primeros del Real Zaragoza y se actualizan con cada partido. Cambia los nombres abajo si quieres.' : 'Cargando…') : 'Escribe cada fila. Al pasar de una estadística a «A mano» se copian sus 5 filas.'}
            {datosG?.competicion !== 'liga' ? ` ${NOTA_COPA}` : ''}
          </p>
        </fieldset>
        <fieldset>
          <legend>Jugadores</legend>
          <label className="graficos-campo">
            En amarillo
            <select value={datos.destacada ?? -1} onChange={e => cambiar({ destacada: Number(e.target.value) })}>
              <option value={-1}>Ninguno</option>
              {filas.map((f, i) => (f.nombre ? <option key={i} value={i}>{f.nombre}</option> : null))}
            </select>
          </label>
          {stat
            ? auto.map(f => (
              <div key={f.id} className="graficos-fila">
                <label className="graficos-campo">{f.pos}.º<input value={datos.nombres?.[f.id] ?? ''} placeholder={f.nombre} onChange={e => setNombre(f.id, e.target.value)} /></label>
                <span className="graficos-nota">{f.valor}</span>
              </div>
            ))
            : datos.filas.map((f, i) => (
              <div key={i} className="graficos-fila">
                <label className="graficos-campo">{i + 1}.º<input value={f.nombre} placeholder="Nombre *Apellido*" onChange={e => cambiarFila(i, { nombre: e.target.value })} /></label>
                <label className="graficos-campo graficos-campo--valor">Número<input value={f.valor} onChange={e => cambiarFila(i, { valor: e.target.value })} /></label>
                <SelectEquipo etiqueta="Escudo" valor={f.equipo} equipos={equipos} onChange={equipo => cambiarFila(i, { equipo })} />
              </div>
            ))}
          <p className="graficos-nota">El apellido (la última palabra) sale en negrita. Para elegir tú qué va en negrita, ponlo entre *asteriscos*. Las filas vacías no salen.</p>
        </fieldset>
        <fieldset>
          <legend>Textos</legend>
          <label className="graficos-campo">Pastilla<input value={datos.etiqueta} placeholder={porDefecto.etiqueta} onChange={e => cambiar({ etiqueta: e.target.value })} /></label>
          <label className="graficos-campo">Línea 1 (negrita)<input value={datos.linea1} placeholder={porDefecto.linea1} onChange={e => cambiar({ linea1: e.target.value })} /></label>
          <label className="graficos-campo">Línea 2<input value={datos.linea2} placeholder={porDefecto.linea2} onChange={e => cambiar({ linea2: e.target.value })} /></label>
          <p className="graficos-nota">Vacíos, se ponen solos. Lo que va entre *asteriscos* sale en amarillo.</p>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} />
      </form>
    </div>
  )
}
