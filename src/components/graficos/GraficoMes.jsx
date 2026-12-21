import { useEffect, useRef, useState } from 'react'
import { cargarImagen, contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarMes } from '../../lib/graficoMes'
import { partidosDelIcs } from '../../lib/calendarioIcs'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { RZ, useEscudos } from '../../lib/partidosPrueba'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo } from './CamposPrueba'

// Plantilla "Mes": los partidos del Real Zaragoza de un mes (del calendario
// público, /calendario.ics) con el mes enorme y la rejilla de escudos.
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const LOGOS = { liga: '/escudos/competiciones/primera-federacion-blanco.svg', copa: '/escudos/competiciones/copa-del-rey-blanco.svg' }
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
const INICIAL = { mes: '', titulo: '', notas: '*Hora por confirmar.', quitados: [], fondo: 'azul', velo: 85, ajusteFoto: { zoom: 1, dx: 0, dy: 0 } }

function useImagenes(rutas) {
  const clave = JSON.stringify(rutas)
  const [r, setR] = useState({ clave: '', imgs: {} })
  useEffect(() => {
    let activo = true
    const lista = JSON.parse(clave)
    Promise.all(Object.entries(lista).map(([k, u]) => cargarImagen(u).then(img => [k, img]).catch(() => [k, null])))
      .then(par => { if (activo) setR({ clave, imgs: Object.fromEntries(par) }) })
    return () => { activo = false }
  }, [clave])
  return r.clave === clave ? r.imgs : {}
}

export default function GraficoMes({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_mes', INICIAL))
  useGuardarLocal('redaccion_grafico_mes', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)

  const [todos, setTodos] = useState([])
  useEffect(() => {
    fetch('/calendario.ics', { cache: 'no-store' }).then(r => r.text()).then(t => setTodos(partidosDelIcs(t))).catch(() => setTodos([]))
  }, [])
  // Por defecto, el mes de hoy (o el siguiente con partidos si este ya no tiene).
  const mesHoy = hoy().slice(0, 7)
  const mes = datos.mes || todos.map(p => p.fecha.slice(0, 7)).filter(m => m >= mesHoy).sort()[0] || mesHoy
  const delMes = todos.filter(p => p.fecha.startsWith(mes) && p.etiqueta !== 'AMISTOSO').sort((a, b) => a.fecha.localeCompare(b.fecha))
  const quitados = datos.quitados || []
  const visibles = delMes.filter(p => !quitados.includes(p.fecha))
  const partidos = visibles.map(p => ({
    dia: p.fecha.slice(8, 10),
    semana: SEMANA[new Date(`${p.fecha}T12:00:00`).getDay()],
    sede: p.enCasa ? 'Casa' : 'Fuera',
    asterisco: !p.hora,
    comp: p.etiqueta === 'COPA' ? 'copa' : 'liga',
  }))
  const escudos = useEscudos(visibles.map(p => p.rival))
  const [escudoClub] = useEscudos([RZ])
  const logos = useImagenes(LOGOS)
  const nombreMes = datos.titulo || MESES[Number(mes.slice(5, 7)) - 1]

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarMes(contextoGrafico(c), { ...datos, mes: nombreMes, partidos }, { foto, logo, escudos, escudoClub, logos })
  })
  void fuentesListas

  const meses = [...new Set([mesHoy, ...todos.map(p => p.fecha.slice(0, 7))])].sort()
  const alternar = f => cambiar({ quitados: quitados.includes(f) ? quitados.filter(x => x !== f) : [...quitados, f] })
  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-${slug(nombreMes)}.jpg`} />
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
          <label className="graficos-campo">Título<input value={datos.titulo} placeholder={MESES[Number(mes.slice(5, 7)) - 1]} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          {delMes.map(p => (
            <label key={p.fecha} className="graficos-check">
              <input type="checkbox" checked={!quitados.includes(p.fecha)} onChange={() => alternar(p.fecha)} />
              {' '}{p.fecha.slice(8, 10)}/{p.fecha.slice(5, 7)} · {p.enCasa ? `${RZ} - ${p.rival}` : `${p.rival} - ${RZ}`}{p.etiqueta ? ` (${p.etiqueta})` : ''}{p.hora ? ` · ${p.hora}` : ' · sin hora*'}
            </label>
          ))}
          {!delMes.length && <p className="graficos-nota">No hay partidos oficiales ese mes en el calendario.</p>}
          <p className="graficos-nota">Salen solos del calendario de la web (sin amistosos); hasta 9. Los que no tienen hora confirmada llevan *.</p>
          <label className="graficos-campo">Notas al pie<textarea rows={2} value={datos.notas} onChange={e => cambiar({ notas: e.target.value })} placeholder={'*Hora por confirmar.\n**Si se clasifica.'} /></label>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} />
      </form>
    </div>
  )
}
