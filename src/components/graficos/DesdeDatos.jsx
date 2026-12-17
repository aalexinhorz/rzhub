import { useState } from 'react'
import { COMPETICIONES, STATS_EQUIPO, STATS_JUGADOR, combinarJugadores, useCompeticion, formatoEquipo, formatoValor, statEquipo, statJugador, useDatosGraficos, valorEquipo, valorJugador } from '../../lib/datosGraficos'

const sinComillas = n => (n || '').replace(/["“”]/g, '').trim()

/** Liga, Copa o las dos (para todas las plantillas a la vez; se recuerda). */
export function SelectCompeticion() {
  const [comp, setComp] = useCompeticion()
  return (
    <label className="graficos-campo">
      Competición
      <select value={comp} onChange={e => setComp(e.target.value)}>
        {Object.entries(COMPETICIONES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </label>
  )
}
export const NOTA_COPA = 'En Copa: goles y asistencias del resumen de Flashscore y minutos de las alineaciones (todos los partidos); el resto de estadísticas de Flashscore, solo donde las hay (Burgos y Tudelano no tienen); tarjetas, no.'

// Selectores de estadística (src/lib/datosGraficos.js) para rellenar las
// plantillas solas. "A mano" deja la fila como se haya escrito.
const GRUPOS_J = [
  ['Temporada (oficial)', s => s.fuente.startsWith('aupa.')],
  ['Flashscore', s => !s.fuente.startsWith('aupa.') && s.modo !== 'p90' && s.modo !== 'pct'],
  ['Por 90 minutos y porcentajes', s => s.modo === 'p90' || s.modo === 'pct'],
]

export function SelectStatJugador({ value, onChange, etiqueta = 'Estadística', aMano = 'A mano', soloPorPartido = false }) {
  return (
    <label className="graficos-campo">
      {etiqueta}
      <select value={value || ''} onChange={e => onChange(e.target.value)}>
        <option value="">{aMano}</option>
        {GRUPOS_J.map(([g, f]) => (
          <optgroup key={g} label={g}>
            {STATS_JUGADOR.filter(f).filter(s => !soloPorPartido || !['amarillas', 'rojas', 'titular', 'ga'].includes(s.id) || s.id === 'ga')
              .filter(s => !soloPorPartido || s.modo !== 'p90')
              .map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

export function SelectStatEquipo({ value, onChange, etiqueta = 'Estadística', aMano = 'A mano' }) {
  return (
    <label className="graficos-campo">
      {etiqueta}
      <select value={value || ''} onChange={e => onChange(e.target.value)}>
        <option value="">{aMano}</option>
        {STATS_EQUIPO.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
    </label>
  )
}

/**
 * "Rellenar con la clasificación": los N primeros equipos por una
 * estadística de la liga. onRellenar(filas [{ equipo, nombre, valor }], indiceRZ, stat).
 */
export function RellenarEquipos({ cantidad, onRellenar }) {
  const datos = useDatosGraficos()
  const [id, setId] = useState('gf')
  const [asc, setAsc] = useState(false)
  const [conRZ, setConRZ] = useState(true)
  const rellenar = () => {
    const st = statEquipo(id)
    if (!datos || !st) return
    const lista = datos.equipos.map(t => ({ t, v: valorEquipo(t, st) })).filter(x => x.v != null)
      .sort((a, b) => (asc ? a.v - b.v : b.v - a.v) || a.t.pos - b.t.pos)
    let top = lista.slice(0, cantidad)
    const rz = lista.find(x => x.t.equipo === 'Real Zaragoza')
    // Si el Real Zaragoza no entra, ocupa el último hueco (con su número).
    if (conRZ && rz && !top.includes(rz)) top = [...top.slice(0, cantidad - 1), rz]
    const filas = top.map(({ t, v }) => { const n = sinComillas(t.equipo); return { equipo: n, nombre: n, valor: formatoEquipo(v, st) } })
    onRellenar(filas, filas.findIndex(f => f.equipo === 'Real Zaragoza'), st)
  }
  return (
    <fieldset>
      <legend>Rellenar con la clasificación</legend>
      <div className="graficos-fila">
        <SelectStatEquipo value={id} onChange={v => setId(v || 'gf')} aMano="—" />
        <label className="graficos-campo">
          Orden
          <select value={asc ? 'asc' : 'desc'} onChange={e => setAsc(e.target.value === 'asc')}>
            <option value="desc">De mayor a menor</option>
            <option value="asc">De menor a mayor</option>
          </select>
        </label>
      </div>
      <label className="graficos-check"><input type="checkbox" checked={conRZ} onChange={e => setConRZ(e.target.checked)} /> Que salga siempre el Real Zaragoza (si no entra, en el último puesto)</label>
      <button type="button" className="graficos-volver" disabled={!datos} onClick={rellenar}>{datos ? `Rellenar los ${cantidad} primeros` : 'Cargando datos…'}</button>
      <p className="graficos-nota">Salen de la clasificación de Primera Federación (Grupo 2) que tiene la web. Después puedes retocar cualquier fila.</p>
    </fieldset>
  )
}

/**
 * "Rellenar con datos" para una cifra: de 1 a 4 jugadores del Real Zaragoza
 * o equipos de la liga y una estadística. Con varios, se suman (los "por 90"
 * y porcentajes, con todos sus minutos e intentos juntos).
 * onRellenar({ numero, etiqueta, detalle, nombre, playerIds: [], equipos: [] })
 */
export function RellenarCifra({ onRellenar, titulo = 'Rellenar con datos', boton = 'Rellenar', max = 4 }) {
  const datos = useDatosGraficos()
  const [tipo, setTipo] = useState('jugador')
  const [quienes, setQuienes] = useState([''])
  const [id, setId] = useState('')
  const jugadores = (datos?.jugadores || []).slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const equipos = (datos?.equipos || []).slice().sort((a, b) => a.equipo.localeCompare(b.equipo, 'es'))
  const elegidos = quienes.filter(Boolean)
  const rellenar = () => {
    if (!datos || !elegidos.length) return
    if (tipo === 'jugador') {
      const js = elegidos.map(q => datos.jugadores.find(x => String(x.player_id) === q)).filter(Boolean)
      const st = statJugador(id)
      if (!js.length || !st) return
      const j = combinarJugadores(js)
      const minutos = js.reduce((t, x) => t + (x.aupa?.minutos ?? x.minutos ?? 0), 0)
      onRellenar({ numero: formatoValor(valorJugador(j, st), st), etiqueta: st.etiqueta, detalle: `${minutos}'`, nombre: js.map(x => x.corto || x.nombre).join(' + '), playerIds: js.map(x => x.player_id), equipos: [] })
    } else {
      const ts = elegidos.map(q => datos.equipos.find(x => x.equipo === q)).filter(Boolean)
      const st = statEquipo(id)
      if (!ts.length || !st) return
      const total = ts.reduce((t, x) => t + (valorEquipo(x, st) || 0), 0)
      const valor = ts.length > 1 && (st.campo.endsWith('pj') || st.campo === 'pos') ? total / ts.length : total
      const pj = ts.reduce((t, x) => t + ((st.campo.startsWith('casa.') ? x.casa?.pj : st.campo.startsWith('fuera.') ? x.fuera?.pj : x.pj) || 0), 0)
      const nombres = ts.map(x => sinComillas(x.equipo))
      onRellenar({ numero: formatoEquipo(valor, st), etiqueta: st.etiqueta, detalle: `${pj}PJ`, nombre: nombres.join(' + '), playerIds: [], equipos: nombres })
    }
  }
  const cambiarQuien = (i, v) => setQuienes(q => q.map((x, k) => (k === i ? v : x)))
  return (
    <fieldset>
      <legend>{titulo}</legend>
      <label className="graficos-campo">
        De
        <select value={tipo} onChange={e => { setTipo(e.target.value); setQuienes(['']); setId('') }}>
          <option value="jugador">Jugadores del Real Zaragoza</option>
          <option value="equipo">Equipos de la liga</option>
        </select>
      </label>
      {tipo === 'jugador' && <SelectCompeticion />}
      {quienes.map((q, i) => (
        <div className="graficos-fila" key={i}>
          <label className="graficos-campo">
            {tipo === 'jugador' ? `Jugador ${i + 1}` : `Equipo ${i + 1}`}
            <select value={q} onChange={e => cambiarQuien(i, e.target.value)}>
              <option value="">—</option>
              {tipo === 'jugador'
                ? jugadores.map(j => <option key={j.player_id} value={String(j.player_id)}>{j.nombre}</option>)
                : equipos.map(t => <option key={t.equipo} value={t.equipo}>{sinComillas(t.equipo)}</option>)}
            </select>
          </label>
          {quienes.length > 1 && <button type="button" className="graficos-mini-boton" onClick={() => setQuienes(qs => qs.filter((_, k) => k !== i))}>Quitar</button>}
        </div>
      ))}
      {quienes.length < max && <button type="button" className="graficos-mini-boton" onClick={() => setQuienes(qs => [...qs, ''])}>+ Añadir {tipo === 'jugador' ? 'jugador' : 'equipo'}</button>}
      <div className="graficos-fila">
        {tipo === 'jugador'
          ? <SelectStatJugador value={id} onChange={setId} aMano="—" />
          : <SelectStatEquipo value={id} onChange={setId} aMano="—" />}
        <button type="button" className="graficos-volver" disabled={!datos || !elegidos.length || !id} onClick={rellenar}>{datos ? boton : 'Cargando datos…'}</button>
      </div>
      {elegidos.length > 1 && <p className="graficos-nota">Con varios, se suman (los «por 90» y los porcentajes, con todos sus minutos e intentos juntos).</p>}
    </fieldset>
  )
}
