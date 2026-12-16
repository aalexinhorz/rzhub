// Fuente de datos común de las plantillas de "Datos, rankings y fichas":
// jugadores del Real Zaragoza (estadísticas de Flashscore acumuladas +
// totales oficiales de AupaZaragoza) y equipos de la liga (clasificación,
// en casa y fuera). Cada plantilla elige una estadística del catálogo y se
// rellena sola; todo se puede retocar a mano después.

import { useEffect, useState } from 'react'
import { supabase } from '../hooks/useAuth'
import { calcularClasificacion } from './clasificacion'
import { acumular, leerValor } from './statsAcumuladas'

// ── Jugadores ──
// modo: 'total' (suma de la temporada), 'p90' (por 90 minutos), 'pct'
// (aciertos/intentos), 'media'. fuente: etiqueta de Flashscore, o
// aupa.<campo> (estadisticas_jugadores), o _minutos/_partidos/_nota.
const J = (id, label, fuente, modo, etiqueta = label) => ({ id, label, fuente, modo, etiqueta })
export const STATS_JUGADOR = [
  J('partidos', 'Partidos jugados', 'aupa.partidos_jugados', 'total', 'Partidos'),
  J('titular', 'Partidos de titular', 'aupa.titular', 'total', 'Titularidades'),
  J('minutos', 'Minutos', 'aupa.minutos', 'total'),
  J('goles', 'Goles', 'aupa.goles', 'total'),
  J('asistencias', 'Asistencias', 'aupa.asistencias', 'total'),
  J('ga', 'Goles + asistencias', 'aupa.goles+asistencias', 'total', 'Goles y asistencias'),
  J('amarillas', 'Tarjetas amarillas', 'aupa.amarillas', 'total', 'Amarillas'),
  J('rojas', 'Tarjetas rojas', 'aupa.rojas', 'total', 'Rojas'),
  J('nota', 'Nota media (Flashscore)', '_nota', 'media', 'Nota media'),
  J('xg', 'Goles esperados (xG)', 'Goles esperados (xG)', 'total', 'xG'),
  J('xg90', 'xG por 90 minutos', 'Goles esperados (xG)', 'p90', "xG por 90'"),
  J('xa', 'Asistencias esperadas (xA)', 'Asistencias esperadas (xA)', 'total', 'xA'),
  J('remates', 'Remates', 'Remates totales', 'total'),
  J('remates90', 'Remates por 90 minutos', 'Remates totales', 'p90', "Remates por 90'"),
  J('apuerta', 'Remates a puerta', 'Remates a puerta', 'total'),
  J('toquesarea', 'Toques en el área rival', 'Toques en el área rival', 'total'),
  J('paseclave', 'Pases clave', 'Pases clave', 'total'),
  J('ocasiones', 'Grandes ocasiones creadas', 'Grandes ocasiones creadas', 'total'),
  J('pasespct', '% de pases completados', 'Pases completados', 'pct', '% Pases'),
  J('progresivos', 'Pases progresivos', 'Pases progresivos', 'total'),
  J('conducciones', 'Conducciones progresivas', 'Conducciones progresivas', 'total'),
  J('regates', 'Regates completados', 'Regates completados', 'total', 'Regates'),
  J('regatespct', '% de regates completados', 'Regates completados', 'pct', '% Regates'),
  J('centros', 'Centros completados', 'Centros completados', 'total', 'Centros'),
  J('recuperaciones', 'Recuperaciones', 'Recuperaciones', 'total'),
  J('recuperaciones90', 'Recuperaciones por 90 minutos', 'Recuperaciones', 'p90', "Recuperaciones por 90'"),
  J('intercepciones', 'Intercepciones', 'Intercepciones', 'total'),
  J('despejes', 'Despejes', 'Despejes', 'total'),
  J('entradas', 'Entradas ganadas', 'Entradas ganadas', 'total'),
  J('duelos', 'Duelos ganados', 'Duelos ganados', 'total'),
  J('duelospct', '% de duelos ganados', 'Duelos ganados', 'pct', '% Duelos ganados'),
  J('aereospct', '% de duelos aéreos ganados', 'Duelos aéreos ganados', 'pct', '% Duelos aéreos'),
  J('faltasrec', 'Faltas recibidas', 'Faltas recibidas', 'total'),
  J('faltas', 'Faltas cometidas', 'Faltas cometidas', 'total'),
  J('paradas', 'Paradas', 'Paradas', 'total'),
  J('evitados', 'Goles evitados', 'Goles evitados', 'total'),
]
export const statJugador = id => STATS_JUGADOR.find(s => s.id === id)

/** Valor numérico de una estadística para un jugador acumulado (o null). */
export function valorJugador(j, stat) {
  if (!j || !stat) return null
  const f = stat.fuente
  if (f.startsWith('aupa.')) {
    if (!j.aupa) return null
    return f.slice(5).split('+').reduce((s, k) => s + (Number(j.aupa[k]) || 0), 0)
  }
  if (f === '_nota') return j.notaN ? j.notaSuma / j.notaN : null
  const a = j.stats?.[f]
  if (stat.modo === 'pct') return a?.den ? (a.num / a.den) * 100 : null
  const total = a ? a.n + a.num : 0
  if (stat.modo === 'p90') return j.minutosStats ? (total / j.minutosStats) * 90 : null
  return total
}

export function formatoValor(v, stat) {
  if (v == null || Number.isNaN(v)) return ''
  if (stat?.modo === 'pct') return `${Math.round(v)}%`
  if (stat?.modo === 'p90' || stat?.modo === 'media' || !Number.isInteger(Math.round(v * 100) / 100)) {
    return (Math.round(v * 100) / 100).toFixed(stat?.modo === 'media' ? 1 : 2).replace('.', ',')
  }
  return String(Math.round(v))
}

/** Valor de una estadística de un jugador en un partido (fila de stats_jugador_partido). */
export function valorEnPartido(fila, stat) {
  if (!fila || !stat) return null
  if (stat.fuente === 'aupa.minutos') return fila.minutos ?? null
  if (stat.fuente === 'aupa.partidos_jugados') return fila.minutos ? 1 : 0
  if (stat.fuente === '_nota') return fila.rating != null ? Number(fila.rating) : null
  const buscar = etiquetas => (fila.stats || []).filter(s => etiquetas.includes(s.etiqueta)).reduce((t, s) => {
    const v = leerValor(s.valor)
    return t + (v ? ('n' in v ? v.n : v.num) : 0)
  }, 0)
  if (stat.fuente === 'aupa.goles') return buscar(['Gol', 'Goles'])
  if (stat.fuente === 'aupa.asistencias') return buscar(['Asistencia', 'Asistencias'])
  if (stat.fuente === 'aupa.goles+asistencias') return buscar(['Gol', 'Goles', 'Asistencia', 'Asistencias'])
  if (stat.fuente.startsWith('aupa.')) return null // tarjetas: no van por partido
  const s = (fila.stats || []).find(x => x.etiqueta === stat.fuente)
  const v = s && leerValor(s.valor)
  if (!fila.stats?.length) return null
  if (!v) return stat.modo === 'pct' ? null : 0
  if (stat.modo === 'pct') return v.den ? (v.num / v.den) * 100 : null
  return 'n' in v ? v.n : v.num
}

// ── Equipos ──
const E = (id, label, campo, etiqueta = label) => ({ id, label, campo, etiqueta })
export const STATS_EQUIPO = [
  E('pts', 'Puntos', 'pts'),
  E('gf', 'Goles a favor', 'gf'),
  E('gc', 'Goles en contra', 'gc'),
  E('dg', 'Diferencia de goles', 'dg'),
  E('g', 'Victorias', 'g'),
  E('e', 'Empates', 'e'),
  E('p', 'Derrotas', 'p'),
  E('ptsCasa', 'Puntos en casa', 'casa.pts'),
  E('ptsFuera', 'Puntos fuera', 'fuera.pts'),
  E('gfCasa', 'Goles a favor en casa', 'casa.gf'),
  E('gfFuera', 'Goles a favor fuera', 'fuera.gf'),
  E('gcCasa', 'Goles en contra en casa', 'casa.gc'),
  E('gcFuera', 'Goles en contra fuera', 'fuera.gc'),
  E('gfpj', 'Goles a favor por partido', 'gfpj'),
  E('gcpj', 'Goles en contra por partido', 'gcpj'),
  E('pos', 'Posición', 'pos'),
  E('rachaInvicto', 'Racha sin perder (actual)', 'racha.invicto', 'Partidos sin perder'),
  E('rachaVictorias', 'Victorias seguidas (actual)', 'racha.victorias', 'Victorias seguidas'),
  E('rachaSinGanar', 'Partidos sin ganar (actual)', 'racha.sinGanar', 'Partidos sin ganar'),
  E('rachaCero', 'Porterías a cero seguidas (actual)', 'racha.cero', 'Porterías a cero seguidas'),
  E('rachaMarcando', 'Partidos seguidos marcando (actual)', 'racha.marcando', 'Partidos seguidos marcando'),
  E('mejorInvicto', 'Mejor racha sin perder (temporada)', 'mejor.invicto', 'Mejor racha sin perder'),
  E('mejorVictorias', 'Mejor racha de victorias (temporada)', 'mejor.victorias', 'Mejor racha de victorias'),
]
export const statEquipo = id => STATS_EQUIPO.find(s => s.id === id)
export function valorEquipo(t, stat) {
  if (!t || !stat) return null
  const v = stat.campo.split('.').reduce((o, k) => o?.[k], t)
  return v == null ? null : Number(v)
}
export const formatoEquipo = (v, stat) => (v == null ? '' : stat?.campo.endsWith('pj') ? v.toFixed(2).replace('.', ',') : stat?.campo === 'dg' && v > 0 ? `+${v}` : String(v))

function tablaEquipos(liga) {
  const tabla = calcularClasificacion(liga).map((t, i) => ({ ...t, pos: i + 1 }))
  const lado = {}
  const de = (n, l) => ((lado[n] ||= { casa: { pj: 0, pts: 0, gf: 0, gc: 0 }, fuera: { pj: 0, pts: 0, gf: 0, gc: 0 } })[l])
  for (const f of liga) {
    if (f.goles_local == null || f.goles_visitante == null) continue
    const c = de(f.equipo_local, 'casa'), v = de(f.equipo_visitante, 'fuera')
    c.pj++; v.pj++
    c.gf += f.goles_local; c.gc += f.goles_visitante; v.gf += f.goles_visitante; v.gc += f.goles_local
    c.pts += f.goles_local > f.goles_visitante ? 3 : f.goles_local === f.goles_visitante ? 1 : 0
    v.pts += f.goles_visitante > f.goles_local ? 3 : f.goles_local === f.goles_visitante ? 1 : 0
  }
  // Rachas: la actual (contando hacia atrás desde el último partido) y la
  // mejor de la temporada, con los resultados en orden.
  const partidos = {}
  const orden = [...liga].filter(f => f.goles_local != null && f.goles_visitante != null)
    .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || (a.jornada - b.jornada))
  for (const f of orden) {
    (partidos[f.equipo_local] ||= []).push({ gf: f.goles_local, gc: f.goles_visitante })
    ;(partidos[f.equipo_visitante] ||= []).push({ gf: f.goles_visitante, gc: f.goles_local })
  }
  const CONDICION = {
    invicto: r => r.gf >= r.gc, victorias: r => r.gf > r.gc, sinGanar: r => r.gf <= r.gc,
    cero: r => r.gc === 0, marcando: r => r.gf > 0,
  }
  const rachas = lista => {
    const racha = {}, mejor = {}
    for (const [k, ok] of Object.entries(CONDICION)) {
      let actual = 0, max = 0, n = 0
      for (const r of lista) { n = ok(r) ? n + 1 : 0; max = Math.max(max, n) }
      for (let i = lista.length - 1; i >= 0 && ok(lista[i]); i--) actual++
      racha[k] = actual; mejor[k] = max
    }
    return { racha, mejor }
  }
  return tabla.map(t => ({ ...t, ...lado[t.equipo], ...rachas(partidos[t.equipo] || []), gfpj: t.pj ? t.gf / t.pj : 0, gcpj: t.pj ? t.gc / t.pj : 0 }))
}

// ── Carga (una vez por sesión) ──
let cache = null
let promesa = null
async function cargar() {
  const [{ data: filas }, { data: aupa }, { data: players }, { data: liga }] = await Promise.all([
    supabase.from('stats_jugador_partido').select('player_id, nombre_flashscore, minutos, posicion, rating, stats, fecha, rival, sede, porra_partido_id').order('fecha'),
    supabase.from('estadisticas_jugadores').select('*'),
    supabase.from('players').select('id, name, short_name').or('is_zaragoza.eq.true,is_cantera.eq.true'),
    supabase.from('liga_calendario').select('*'),
  ])
  const nombres = Object.fromEntries((players || []).map(p => [p.id, p.name]))
  const porAupa = Object.fromEntries((aupa || []).map(a => [a.player_id, a]))
  const notas = {}
  for (const f of filas || []) {
    if (f.player_id && f.rating != null && f.minutos) {
      const n = (notas[f.player_id] ||= { s: 0, n: 0 })
      n.s += Number(f.rating); n.n++
    }
  }
  const jugadores = acumular(filas || [], nombres).filter(j => j.player_id).map(j => ({
    ...j, aupa: porAupa[j.player_id] || null, notaSuma: notas[j.player_id]?.s || 0, notaN: notas[j.player_id]?.n || 0,
    corto: (players || []).find(p => p.id === j.player_id)?.short_name || j.nombre,
  }))
  // Jugadores con datos de AupaZaragoza pero sin partidos en Flashscore.
  for (const a of aupa || []) {
    if (!jugadores.some(j => j.player_id === a.player_id) && nombres[a.player_id]) {
      jugadores.push({ clave: `p${a.player_id}`, player_id: a.player_id, nombre: nombres[a.player_id], minutos: a.minutos || 0, minutosStats: 0, partidos: a.partidos_jugados || 0, stats: {}, aupa: a, notaSuma: 0, notaN: 0, grupo: null })
    }
  }
  return { jugadores, filas: filas || [], equipos: tablaEquipos(liga || []) }
}

/** { jugadores, filas, equipos } o null mientras carga. */
export function useDatosGraficos() {
  const [d, setD] = useState(cache)
  useEffect(() => {
    if (cache) return
    promesa ||= cargar().then(r => (cache = r))
    promesa.then(setD)
  }, [])
  return d
}

/** Jugador acumulado a partir del id del selector de Gráficos ("z38") o de players.id. */
export const jugadorDe = (datos, id) => {
  const n = Number(String(id || '').replace(/^z/, ''))
  return n ? datos?.jugadores.find(j => j.player_id === n) || null : null
}
