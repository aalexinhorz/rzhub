import { useEffect, useMemo, useRef, useState } from 'react'
import { partidosDelIcs } from '../../lib/calendarioIcs'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarGraficoCalendario, finDe, rangoMes } from '../../lib/graficoCalendario'
import AccionesGrafico from './AccionesGrafico'

// Plantilla "Calendario": los partidos salen de /calendario.ics (el mismo
// del calendario público), que distingue las horas confirmadas de las que
// aún no lo están (eventos de día entero → "SIN HORA").

const CLAVE_AJUSTES = 'redaccion_grafico_calendario'
const hoyMadrid = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })

function leerAjustes() {
  try { return JSON.parse(localStorage.getItem(CLAVE_AJUSTES)) || {} } catch { return {} }
}

export default function GraficoCalendario({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [partidos, setPartidos] = useState(null)
  const [ajustes, setAjustes] = useState(() => ({ semanas: 5, modo: 'mes', titulo: 'Calendario', subtitulo: 'Todos los partidos del Real Zaragoza', ...leerAjustes() }))
  const [desde, setDesde] = useState(hoyMadrid)
  const [mes, setMes] = useState(() => hoyMadrid().slice(0, 7))
  const porMes = ajustes.modo !== 'semanas'
  const [escudos, setEscudos] = useState({})

  useEffect(() => {
    fetch('/calendario.ics', { cache: 'no-store' }).then(r => r.text()).then(t => setPartidos(partidosDelIcs(t))).catch(() => setPartidos([]))
  }, [])

  useEffect(() => {
    try { localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(ajustes)) } catch { /* privado */ }
  }, [ajustes])

  const rango = porMes ? rangoMes(mes) : { desde, hasta: finDe(desde, ajustes.semanas) }
  const enRango = useMemo(() => (partidos || []).filter(p => p.fecha >= rango.desde && p.fecha <= rango.hasta), [partidos, rango.desde, rango.hasta])
  const clave = [...new Set(enRango.map(p => p.rival))].join('|')

  useEffect(() => {
    if (!clave) return
    let activo = true
    const rivales = clave.split('|')
    Promise.all(rivales.map(r => cargarImagen(encodeURI(escudoDe(r) || ''))))
      .then(imgs => { if (activo) setEscudos(e => ({ ...e, ...Object.fromEntries(rivales.map((r, i) => [r, imgs[i]])) })) })
    return () => { activo = false }
  }, [clave])

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas) dibujarGraficoCalendario(contextoGrafico(canvas), { ...ajustes, desde, mes: porMes ? mes : null, partidos: enRango }, { logo, escudos })
  }, [ajustes, desde, mes, porMes, enRango, logo, escudos, fuentesListas])

  const cambiar = cambios => setAjustes(a => ({ ...a, ...cambios }))

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas graficos-canvas--fijo" />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-calendario-${porMes ? mes : desde}.jpg`} />
      </div>

      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Fechas</legend>
          <label className="graficos-campo">
            Ver
            <select value={porMes ? 'mes' : 'semanas'} onChange={e => cambiar({ modo: e.target.value })}>
              <option value="mes">Un mes entero</option>
              <option value="semanas">Por semanas</option>
            </select>
          </label>
          {porMes ? (
            <label className="graficos-campo">
              Mes
              <input type="month" value={mes} onChange={e => e.target.value && setMes(e.target.value)} />
            </label>
          ) : (
            <div className="graficos-fila">
              <label className="graficos-campo">
                Desde
                <input type="date" value={desde} onChange={e => e.target.value && setDesde(e.target.value)} />
              </label>
              <label className="graficos-campo">
                Semanas
                <select value={ajustes.semanas} onChange={e => cambiar({ semanas: Number(e.target.value) })}>
                  {[4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
          )}
          {partidos && (
            <p className="graficos-nota">
              {enRango.length ? `${enRango.length} ${enRango.length === 1 ? 'partido' : 'partidos'} en estas fechas` : 'No hay partidos en estas fechas.'}
              {enRango.some(p => !p.hora) && ' · Los que no tienen hora confirmada salen como "SIN HORA".'}
            </p>
          )}
        </fieldset>
        <fieldset>
          <legend>Texto</legend>
          <label className="graficos-campo">
            Título
            <input value={ajustes.titulo} onChange={e => cambiar({ titulo: e.target.value })} />
          </label>
          <label className="graficos-campo">
            Subtítulo
            <input value={ajustes.subtitulo} onChange={e => cambiar({ subtitulo: e.target.value })} />
          </label>
        </fieldset>
      </form>
    </div>
  )
}
