import { useState } from 'react'
import { STATS_EQUIPO, STATS_JUGADOR, formatoEquipo, formatoValor, statEquipo, statJugador, useDatosGraficos, valorEquipo, valorJugador } from '../../lib/datosGraficos'

const sinComillas = n => (n || '').replace(/["“”]/g, '').trim()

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
 * "Rellenar con datos" para una cifra suelta: un jugador del Real Zaragoza
 * o un equipo de la liga y una estadística.
 * onRellenar({ numero, etiqueta, detalle, nombre, playerId, equipo })
 */
export function RellenarCifra({ onRellenar, titulo = 'Rellenar con datos', boton = 'Rellenar' }) {
  const datos = useDatosGraficos()
  const [tipo, setTipo] = useState('jugador')
  const [quien, setQuien] = useState('')
  const [id, setId] = useState('')
  const jugadores = (datos?.jugadores || []).slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const equipos = (datos?.equipos || []).slice().sort((a, b) => a.equipo.localeCompare(b.equipo, 'es'))
  const rellenar = () => {
    if (!datos) return
    if (tipo === 'jugador') {
      const j = datos.jugadores.find(x => String(x.player_id) === quien)
      const st = statJugador(id)
      if (!j || !st) return
      const minutos = j.aupa?.minutos ?? j.minutos
      onRellenar({ numero: formatoValor(valorJugador(j, st), st), etiqueta: st.etiqueta, detalle: `${minutos}'`, nombre: j.nombre, playerId: j.player_id })
    } else {
      const t = datos.equipos.find(x => x.equipo === quien)
      const st = statEquipo(id)
      if (!t || !st) return
      const lado = st.campo.startsWith('casa.') ? t.casa : st.campo.startsWith('fuera.') ? t.fuera : t
      onRellenar({ numero: formatoEquipo(valorEquipo(t, st), st), etiqueta: st.etiqueta, detalle: `${lado?.pj ?? t.pj}PJ`, nombre: sinComillas(t.equipo), equipo: sinComillas(t.equipo) })
    }
  }
  return (
    <fieldset>
      <legend>{titulo}</legend>
      <div className="graficos-fila">
        <label className="graficos-campo">
          De
          <select value={tipo} onChange={e => { setTipo(e.target.value); setQuien(''); setId('') }}>
            <option value="jugador">Un jugador del Real Zaragoza</option>
            <option value="equipo">Un equipo de la liga</option>
          </select>
        </label>
        <label className="graficos-campo">
          {tipo === 'jugador' ? 'Jugador' : 'Equipo'}
          <select value={quien} onChange={e => setQuien(e.target.value)}>
            <option value="">—</option>
            {tipo === 'jugador'
              ? jugadores.map(j => <option key={j.player_id} value={String(j.player_id)}>{j.nombre}</option>)
              : equipos.map(t => <option key={t.equipo} value={t.equipo}>{sinComillas(t.equipo)}</option>)}
          </select>
        </label>
      </div>
      <div className="graficos-fila">
        {tipo === 'jugador'
          ? <SelectStatJugador value={id} onChange={setId} aMano="—" />
          : <SelectStatEquipo value={id} onChange={setId} aMano="—" />}
        <button type="button" className="graficos-volver" disabled={!datos || !quien || !id} onClick={rellenar}>{datos ? boton : 'Cargando datos…'}</button>
      </div>
    </fieldset>
  )
}
