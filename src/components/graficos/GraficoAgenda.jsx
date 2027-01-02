import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, SERIFA, ZONA_FOTO, dibujarAgenda } from '../../lib/graficoAgenda'
import { partidosDelIcs } from '../../lib/calendarioIcs'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { RZ, useEscudos } from '../../lib/partidosPrueba'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo } from './CamposPrueba'

// Plantilla "Agenda" (réplica del "Fixture" de River): los partidos oficiales
// del Real Zaragoza de un mes, sacados del calendario público (/calendario.ics),
// con escudos, fecha y hora, y estadio. Se puede quitar alguno y cambiar el
// estadio a mano.
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const MES_CORTO = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
const INICIAL = { mes: '', titulo: '', quitados: [], lugares: {}, fondo: 'azul', velo: 85, ajusteFoto: { zoom: 1, dx: 0, dy: 0 } }

// La fuente con serifa del título (public/fonts), una vez.
let fuente = null
function cargarSerifa() {
  if (fuente) return fuente
  fuente = Promise.all([700, 900].map(w => new FontFace('Playfair Display', `url(/fonts/PlayfairDisplay-${w}.woff2)`, { weight: String(w) }).load().then(f => document.fonts.add(f))))
    .then(() => document.fonts.load(`900 40px ${SERIFA}`)).catch(() => {})
  return fuente
}

export default function GraficoAgenda({ fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_agenda', INICIAL))
  useGuardarLocal('redaccion_grafico_agenda', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const [serifa, setSerifa] = useState(false)
  useEffect(() => { cargarSerifa().then(() => setSerifa(true)) }, [])

  const [todos, setTodos] = useState([])
  useEffect(() => {
    fetch('/calendario.ics', { cache: 'no-store' }).then(r => r.text()).then(t => setTodos(partidosDelIcs(t))).catch(() => setTodos([]))
  }, [])
  // Por defecto, el mes de hoy (o el siguiente con partidos si este ya no tiene).
  const mesHoy = hoy().slice(0, 7)
  const conPartidos = todos.filter(p => p.etiqueta !== 'AMISTOSO').map(p => p.fecha.slice(0, 7))
  const mes = datos.mes || conPartidos.filter(m => m >= mesHoy).sort()[0] || mesHoy
  const delMes = todos.filter(p => p.fecha.startsWith(mes) && p.etiqueta !== 'AMISTOSO').sort((a, b) => a.fecha.localeCompare(b.fecha))
  const quitados = datos.quitados || []
  const lugares = datos.lugares || {}
  const visibles = delMes.filter(p => !quitados.includes(p.fecha))
  const partidos = visibles.map(p => {
    const d = new Date(`${p.fecha}T12:00:00`)
    const dia = `${SEMANA[d.getDay()]} ${d.getDate()} ${MES_CORTO[d.getMonth()]}`
    return { enCasa: p.enCasa, fechaTxt: p.hora ? `${dia} - ${p.hora}H` : `${dia} - A confirmar`, lugar: lugares[p.fecha] || p.lugar || (p.enCasa ? 'Ibercaja Estadio' : '') }
  })
  const escudos = useEscudos(visibles.map(p => p.rival))
  const [escudoClub] = useEscudos([RZ])
  const nombreMes = MESES[Number(mes.slice(5, 7)) - 1]

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarAgenda(contextoGrafico(c), { ...datos, mes: nombreMes, titulo: datos.titulo || 'Calendario', partidos }, { foto, escudos, escudoClub })
  })
  void fuentesListas; void serifa

  const meses = [...new Set([mesHoy, ...conPartidos])].sort()
  const alternar = f => cambiar({ quitados: quitados.includes(f) ? quitados.filter(x => x !== f) : [...quitados, f] })
  const setLugar = (f, v) => cambiar({ lugares: { ...lugares, [f]: v } })
  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-agenda-${slug(nombreMes)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Mes</legend>
          <label className="graficos-campo">
            Mes
            <select value={mes} onChange={e => cambiar({ mes: e.target.value, quitados: [] })}>
              {meses.map(m => <option key={m} value={m}>{MESES[Number(m.slice(5, 7)) - 1]} {m.slice(0, 4)}</option>)}
            </select>
          </label>
          <label className="graficos-campo">Título<input value={datos.titulo} placeholder="Calendario" onChange={e => cambiar({ titulo: e.target.value })} /></label>
          {delMes.map(p => (
            <div key={p.fecha} className="graficos-fila">
              <label className="graficos-check">
                <input type="checkbox" checked={!quitados.includes(p.fecha)} onChange={() => alternar(p.fecha)} />
                {' '}{p.fecha.slice(8, 10)}/{p.fecha.slice(5, 7)} · {p.enCasa ? `${RZ} - ${p.rival}` : `${p.rival} - ${RZ}`}{p.etiqueta ? ` (${p.etiqueta})` : ''}{p.hora ? ` · ${p.hora}` : ' · sin hora'}
              </label>
              <label className="graficos-campo">Estadio<input value={lugares[p.fecha] ?? ''} placeholder={p.lugar || (p.enCasa ? 'Ibercaja Estadio' : 'Estadio')} onChange={e => setLugar(p.fecha, e.target.value)} /></label>
            </div>
          ))}
          {!delMes.length && <p className="graficos-nota">No hay partidos oficiales ese mes en el calendario.</p>}
          <p className="graficos-nota">Salen solos del calendario de la web (sin amistosos), hasta 9. Sin hora confirmada sale «A confirmar». El estadio viene del calendario; cámbialo si quieres.</p>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} />
      </form>
    </div>
  )
}
