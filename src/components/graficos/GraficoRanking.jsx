import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, MAX_FILAS, ZONA_FOTO, dibujarRanking } from '../../lib/graficoRanking'
import { formatoValor, statJugador, useDatosGraficos, valorJugador } from '../../lib/datosGraficos'
import { MINUTOS_ENE_JUN_2026 } from '../../lib/minutosEneJun2026'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { RZ, useEscudos } from '../../lib/partidosPrueba'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo, SelectEquipo } from './CamposPrueba'
import { NOTA_COPA, SelectCompeticion, SelectStatJugador } from './DesdeDatos'

// Plantilla "Ranking" (réplica de OneFootball): lista larga (hasta 20) del
// Real Zaragoza con el número en caja y la foto a la derecha. Fuentes:
//   · "Año 2026": minutos o partidos oficiales del año natural (enero-junio
//     de la 25/26 de Transfermarkt, fijo; julio-diciembre, liga + Copa en vivo).
//   · "Esta temporada": cualquier estadística, como en las otras plantillas.
//   · "A mano".
const FILA = { equipo: RZ, nombre: '', valor: '' }
const INICIAL = {
  fuente: 'anio', statAnio: 'minutos', stat: 'minutos', cantidad: 20, linea1: '', linea2: '', cabecera: '',
  nombres: {}, filas: Array(10).fill(FILA), destacada: 0, fondo: 'negro', velo: 100, ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}
const COMP = { liga: 'en Primera Federación 26/27', copa: 'en la Copa del Rey 26/27', todas: 'en liga y Copa 26/27' }
const sinTildes = t => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

// Año 2026: enero-junio (fijo) + esta temporada (liga y Copa).
function ranking2026(datosG, cual) {
  const por = new Map()
  const clave = (id, nombre) => (id ? `p${id}` : `n${sinTildes(nombre)}`)
  for (const j of datosG.porComp.todas) {
    const v = cual === 'minutos' ? j.aupa?.minutos ?? j.minutos : j.aupa?.partidos_jugados ?? j.partidos
    por.set(clave(j.player_id), { id: clave(j.player_id), nombre: j.nombre, v: Number(v) || 0 })
  }
  for (const m of MINUTOS_ENE_JUN_2026) {
    const k = clave(m.player_id, m.nombre)
    const x = por.get(k) || { id: k, nombre: m.nombre, v: 0 }
    x.v += cual === 'minutos' ? m.minutos : m.partidos
    por.set(k, x)
  }
  return [...por.values()].filter(x => x.v > 0).sort((a, b) => b.v - a.v)
}

export default function GraficoRanking({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_ranking', INICIAL))
  useGuardarLocal('redaccion_grafico_ranking', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const equipos = useEquiposGraficos()
  const datosG = useDatosGraficos()
  const cantidad = Math.max(3, Math.min(MAX_FILAS, Number(datos.cantidad) || 20))

  const stat = datos.fuente === 'temporada' ? statJugador(datos.stat) : null
  let lista = []
  if (datosG && datos.fuente === 'anio') lista = ranking2026(datosG, datos.statAnio).map(x => ({ ...x, valor: String(x.v) }))
  if (datosG && stat) {
    lista = datosG.jugadores.map(j => ({ id: `p${j.player_id}`, nombre: j.nombre, v: valorJugador(j, stat) }))
      .filter(x => x.v != null && x.v > 0).sort((a, b) => b.v - a.v).map(x => ({ ...x, valor: formatoValor(x.v, stat) }))
  }
  const auto = lista.slice(0, cantidad).map(x => ({ equipo: RZ, id: x.id, nombre: datos.nombres?.[x.id] || x.nombre, original: x.nombre, valor: x.valor }))
  const filas = datos.fuente === 'mano' ? datos.filas : auto

  const porDefecto = datos.fuente === 'anio'
    ? { linea1: 'Real Zaragoza', linea2: datos.statAnio === 'minutos' ? 'Minutos jugados en 2026' : 'Partidos jugados en 2026', cabecera: datos.statAnio === 'minutos' ? 'Minutos' : 'Partidos' }
    : stat ? { linea1: 'Real Zaragoza', linea2: `${stat.label} ${COMP[datosG?.competicion || 'liga']}`, cabecera: stat.etiqueta } : { linea1: 'Real Zaragoza', linea2: '', cabecera: '' }
  const textos = { linea1: datos.linea1 || porDefecto.linea1, linea2: datos.linea2 || porDefecto.linea2, cabecera: datos.cabecera || porDefecto.cabecera }
  const escudos = useEscudos(filas.map(f => f.equipo || RZ))

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarRanking(contextoGrafico(c), { ...datos, ...textos, filas }, { foto, logo, escudos })
  })
  void fuentesListas

  const pasarAMano = () => cambiar({ fuente: 'mano', filas: auto.length ? auto.map(({ equipo, nombre, valor }) => ({ equipo, nombre, valor })) : datos.filas })
  const cambiarFila = (i, c) => setDatos(d => ({ ...d, filas: d.filas.map((f, j) => (j === i ? { ...f, ...c } : f)) }))
  const setNombre = (id, v) => setDatos(d => ({ ...d, nombres: { ...(d.nombres || {}), [id]: v } }))
  const setCantidadMano = n => setDatos(d => ({ ...d, filas: Array.from({ length: n }, (_, i) => d.filas[i] || FILA) }))

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-ranking-${slug(textos.linea2 || 'jugadores')}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Datos</legend>
          <label className="graficos-campo">
            Fuente
            <select value={datos.fuente} onChange={e => (e.target.value === 'mano' ? pasarAMano() : cambiar({ fuente: e.target.value }))}>
              <option value="anio">Año 2026 (con la 25/26)</option>
              <option value="temporada">Esta temporada (cualquier estadística)</option>
              <option value="mano">A mano</option>
            </select>
          </label>
          {datos.fuente === 'anio' && (
            <>
              <label className="graficos-campo">
                Dato
                <select value={datos.statAnio} onChange={e => cambiar({ statAnio: e.target.value })}>
                  <option value="minutos">Minutos jugados</option>
                  <option value="partidos">Partidos jugados</option>
                </select>
              </label>
              <p className="graficos-nota">Solo partidos oficiales del Real Zaragoza en 2026: enero–junio de la Segunda 25/26 (Transfermarkt) + liga y Copa de esta temporada, que se actualiza con cada partido. Salen también los que ya no están.</p>
            </>
          )}
          {datos.fuente === 'temporada' && (
            <>
              <SelectCompeticion />
              <SelectStatJugador value={datos.stat} onChange={v => (v ? cambiar({ stat: v }) : pasarAMano())} aMano="A mano" />
              {datosG?.competicion !== 'liga' && <p className="graficos-nota">{NOTA_COPA}</p>}
            </>
          )}
          <label className="graficos-campo">
            Filas
            <select value={datos.fuente === 'mano' ? datos.filas.length : cantidad} onChange={e => (datos.fuente === 'mano' ? setCantidadMano(Number(e.target.value)) : cambiar({ cantidad: Number(e.target.value) }))}>
              {Array.from({ length: MAX_FILAS - 2 }, (_, i) => i + 3).map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          {!datosG && datos.fuente !== 'mano' && <p className="graficos-nota">Cargando…</p>}
        </fieldset>
        <fieldset>
          <legend>Jugadores</legend>
          <label className="graficos-campo">
            Fila destacada (blanco y negrita)
            <select value={datos.destacada ?? 0} onChange={e => cambiar({ destacada: Number(e.target.value) })}>
              <option value={-1}>Solo la primera</option>
              {filas.map((f, i) => (f.nombre && i > 0 ? <option key={i} value={i}>{f.nombre}</option> : null))}
            </select>
          </label>
          {datos.fuente !== 'mano'
            ? auto.map((f, i) => (
              <div key={f.id} className="graficos-fila">
                <label className="graficos-campo">{i + 1}.º<input value={datos.nombres?.[f.id] ?? ''} placeholder={f.original} onChange={e => setNombre(f.id, e.target.value)} /></label>
                <span className="graficos-nota">{f.valor}</span>
              </div>
            ))
            : datos.filas.map((f, i) => (
              <div key={i} className="graficos-fila">
                <label className="graficos-campo">{i + 1}.º<input value={f.nombre} placeholder="Nombre" onChange={e => cambiarFila(i, { nombre: e.target.value })} /></label>
                <label className="graficos-campo graficos-campo--valor">Número<input value={f.valor} onChange={e => cambiarFila(i, { valor: e.target.value })} /></label>
                <SelectEquipo etiqueta="Escudo" valor={f.equipo} equipos={equipos} onChange={equipo => cambiarFila(i, { equipo })} />
              </div>
            ))}
          <p className="graficos-nota">Cambia el nombre que sale escribiéndolo encima. Con «A mano» se copian las filas que hubiera.</p>
        </fieldset>
        <fieldset>
          <legend>Textos</legend>
          <label className="graficos-campo">Línea 1 (amarilla)<input value={datos.linea1} placeholder={porDefecto.linea1} onChange={e => cambiar({ linea1: e.target.value })} /></label>
          <label className="graficos-campo">Línea 2<input value={datos.linea2} placeholder={porDefecto.linea2} onChange={e => cambiar({ linea2: e.target.value })} /></label>
          <label className="graficos-campo">Encima de los números<input value={datos.cabecera} placeholder={porDefecto.cabecera} onChange={e => cambiar({ cabecera: e.target.value })} /></label>
          <p className="graficos-nota">Vacíos, se ponen solos.</p>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} />
      </form>
    </div>
  )
}
