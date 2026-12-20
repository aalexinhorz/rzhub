// Fuente de datos común de las plantillas de "Datos, rankings y fichas":
// jugadores del Real Zaragoza (estadísticas de Flashscore acumuladas +
// totales oficiales de AupaZaragoza) y equipos de la liga (clasificación,
// en casa y fuera). Cada plantilla elige una estadística del catálogo y se
// rellena sola; todo se puede retocar a mano después.

import { useEffect, useState, useSyncExternalStore } from 'react'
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
    const campos = f.slice(5).split('+')
    if (campos.every(k => j.aupa[k] == null)) return null // p. ej., tarjetas en Copa: no las tenemos
    return campos.reduce((s, k) => s + (Number(j.aupa[k]) || 0), 0)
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

// ── Competición (liga, Copa o las dos): la elegida se recuerda ──
export const COMPETICIONES = { liga: 'Solo liga', copa: 'Solo Copa del Rey', todas: 'Liga y Copa' }
const CLAVE_COMP = 'rzhub_graficos_competicion'
let competicion = (() => { try { return COMPETICIONES[localStorage.getItem(CLAVE_COMP)] ? localStorage.getItem(CLAVE_COMP) : 'liga' } catch { return 'liga' } })()
const oyentes = new Set()
export function setCompeticion(c) {
  competicion = c
  try { localStorage.setItem(CLAVE_COMP, c) } catch { /* sin almacenamiento */ }
  oyentes.forEach(f => f())
}
export function useCompeticion() {
  const c = useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f) }, () => competicion)
  return [c, setCompeticion]
}

// ── Carga (una vez por sesión) ──
let cache = null
let promesa = null
const sinTildes = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
async function cargar() {
  const [{ data: filas }, { data: aupa }, { data: players }, { data: liga }, { data: partidos }, { data: golesFs }] = await Promise.all([
    supabase.from('stats_jugador_partido').select('player_id, nombre_flashscore, minutos, posicion, rating, stats, fecha, rival, sede, porra_partido_id').order('fecha'),
    supabase.from('estadisticas_jugadores').select('*'),
    supabase.from('players').select('id, name, short_name').or('is_zaragoza.eq.true,is_cantera.eq.true'),
    supabase.from('liga_calendario').select('*'),
    supabase.from('porra_partidos').select('id, competicion, goleadores').eq('finalizado', true),
    supabase.from('stats_equipo_partido').select('porra_partido_id, goleadores'),
  ])
  const nombres = Object.fromEntries((players || []).map(p => [p.id, p.name]))
  const cortos = Object.fromEntries((players || []).map(p => [p.id, p.short_name || p.name]))
  const esCopa = Object.fromEntries((partidos || []).map(p => [p.id, !!p.competicion]))
  const porAupa = Object.fromEntries((aupa || []).map(a => [a.player_id, a]))
  // Goles y asistencias de Copa: los del resumen de Flashscore de cada
  // partido (stats_equipo_partido.goleadores, que también tienen los partidos
  // sin fichas de jugadores); si un partido no los tiene, los de la porra.
  const idDeNombre = n => (players || []).find(p => sinTildes(p.name) === sinTildes(n) || sinTildes(p.short_name) === sinTildes(n))?.id
  const golesPorPartido = Object.fromEntries((golesFs || []).filter(x => Array.isArray(x.goleadores)).map(x => [x.porra_partido_id, x.goleadores]))
  const golesCopa = {}, asistCopa = {}, golesLiga = {}, asistLiga = {}
  for (const p of partidos || []) {
    const [gl, as] = p.competicion ? [golesCopa, asistCopa] : [golesLiga, asistLiga]
    const fs = golesPorPartido[p.id]
    if (fs) {
      for (const g of fs) {
        if (g.propia) continue
        if (g.player_id) gl[g.player_id] = (gl[g.player_id] || 0) + 1
        if (g.asistente_id) as[g.asistente_id] = (as[g.asistente_id] || 0) + 1
      }
    } else for (const g of p.goleadores || []) { const id = idDeNombre(g); if (id) gl[id] = (gl[id] || 0) + 1 }
  }
  // AupaZaragoza tarda horas (o días) en meter el último partido: en liga,
  // goles y asistencias = lo más alto entre AupaZaragoza y el resumen de
  // Flashscore de cada partido.
  for (const a of aupa || []) {
    a.goles = Math.max(Number(a.goles) || 0, golesLiga[a.player_id] || 0)
    a.asistencias = Math.max(Number(a.asistencias) || 0, asistLiga[a.player_id] || 0)
  }

  const conjunto = filtro => {
    const sub = (filas || []).filter(f => filtro(esCopa[f.porra_partido_id]))
    const notas = {}
    for (const f of sub) {
      if (f.player_id && f.rating != null && f.minutos) { const n = (notas[f.player_id] ||= { s: 0, n: 0 }); n.s += Number(f.rating); n.n++ }
    }
    return { sub, notas }
  }
  // "Oficial" de Copa (lo que AupaZaragoza da en liga): partidos, minutos,
  // goles y asistencias (Flashscore); sin tarjetas.
  const oficialCopa = (id, sub) => {
    const mias = sub.filter(f => f.player_id === id && f.minutos)
    return { partidos_jugados: mias.length, titular: null, minutos: mias.reduce((t, f) => t + f.minutos, 0), goles: golesCopa[id] || 0, asistencias: asistCopa[id] || 0, amarillas: null, rojas: null, doble_amarilla: null }
  }
  const sumar = (a, b) => {
    if (!a) return b
    const r = {}
    for (const k of ['partidos_jugados', 'titular', 'minutos', 'goles', 'asistencias', 'amarillas', 'rojas', 'doble_amarilla']) r[k] = a[k] == null && b[k] == null ? null : (Number(a[k]) || 0) + (Number(b[k]) || 0)
    return r
  }
  const construir = comp => {
    const { sub, notas } = conjunto(c => (comp === 'liga' ? !c : comp === 'copa' ? c : true))
    const copaSub = comp === 'liga' ? [] : conjunto(c => c).sub
    const js = acumular(sub, nombres).filter(j => j.player_id).map(j => {
      const of = comp === 'liga' ? porAupa[j.player_id] || null
        : comp === 'copa' ? oficialCopa(j.player_id, copaSub)
        : sumar(porAupa[j.player_id] || null, oficialCopa(j.player_id, copaSub))
      return { ...j, aupa: of, notaSuma: notas[j.player_id]?.s || 0, notaN: notas[j.player_id]?.n || 0, corto: cortos[j.player_id] || j.nombre }
    })
    // Con datos oficiales de liga pero sin partidos en Flashscore.
    if (comp !== 'copa') {
      for (const a of aupa || []) {
        if (!js.some(j => j.player_id === a.player_id) && nombres[a.player_id]) {
          js.push({ clave: `p${a.player_id}`, player_id: a.player_id, nombre: nombres[a.player_id], corto: cortos[a.player_id], minutos: a.minutos || 0, minutosStats: 0, partidos: a.partidos_jugados || 0, stats: {}, aupa: comp === 'liga' ? a : sumar(a, oficialCopa(a.player_id, copaSub)), notaSuma: 0, notaN: 0, grupo: null })
        }
      }
    }
    return js
  }
  const filasDe = comp => (filas || []).filter(f => (comp === 'todas' ? true : comp === 'copa' ? esCopa[f.porra_partido_id] : !esCopa[f.porra_partido_id]))
  return {
    porComp: { liga: construir('liga'), copa: construir('copa'), todas: construir('todas') },
    filasComp: { liga: filasDe('liga'), copa: filasDe('copa'), todas: filasDe('todas') },
    esCopa, filas: filas || [], equipos: tablaEquipos(liga || []),
  }
}

/** { jugadores (de la competición elegida), filas, equipos, competicion } o null mientras carga. */
export function useDatosGraficos() {
  const [d, setD] = useState(cache)
  const [comp] = useCompeticion()
  useEffect(() => {
    if (cache) return
    promesa ||= cargar().then(r => (cache = r))
    promesa.then(setD)
  }, [])
  return d ? { ...d, jugadores: d.porComp[comp], filasCompeticion: d.filasComp[comp], competicion: comp } : null
}

/** Jugador acumulado a partir del id del selector de Gráficos ("z38") o de players.id. */
export const jugadorDe = (datos, id) => {
  const n = Number(String(id || '').replace(/^z/, ''))
  return n ? datos?.jugadores.find(j => j.player_id === n) || null : null
}

/**
 * Varios jugadores como si fueran uno (para sumar "Jardí + Sans"): totales
 * sumados, y los "por 90" y porcentajes con todos sus minutos e intentos.
 */
export function combinarJugadores(js) {
  if (js.length === 1) return js[0]
  const stats = {}
  for (const j of js) {
    for (const [k, a] of Object.entries(j.stats || {})) {
      const s = (stats[k] ||= { n: 0, num: 0, den: 0 })
      s.n += a.n; s.num += a.num; s.den += a.den
    }
  }
  const aupa = {}
  for (const j of js) for (const [k, v] of Object.entries(j.aupa || {})) if (typeof v === 'number') aupa[k] = (aupa[k] || 0) + v
  return {
    nombre: js.map(j => j.nombre).join(' + '),
    minutos: js.reduce((s, j) => s + (j.minutos || 0), 0),
    minutosStats: js.reduce((s, j) => s + (j.minutosStats || 0), 0),
    partidos: js.reduce((s, j) => s + (j.partidos || 0), 0),
    stats, aupa: Object.keys(aupa).length ? aupa : null,
    notaSuma: js.reduce((s, j) => s + (j.notaSuma || 0), 0), notaN: js.reduce((s, j) => s + (j.notaN || 0), 0),
  }
}
