// Estadísticas acumuladas por jugador a partir de stats_jugador_partido (una
// fila por jugador y partido, con las de Flashscore). Puro, sin Supabase.
//
// - Lo que se cuenta (remates, recuperaciones…) se suma y se da por 90 min.
// - Lo que viene como "14/20 (70%)" se suma por separado (aciertos e
//   intentos) para sacar el porcentaje real de todos los partidos.
// - xG, xA, goles evitados: números con decimales que también se suman.

// "14/20 (70%)" → { num: 14, den: 20 }; "0.07" → { n: 0.07 }; "7.2 / 10" (rendimiento) → null
export function leerValor(v) {
  const t = String(v ?? '').trim()
  const frac = t.match(/^(-?\d+)\s*\/\s*(\d+)\s*\(/)
  if (frac) return { num: Number(frac[1]), den: Number(frac[2]) }
  if (/\/\s*10$/.test(t)) return null
  const n = t.match(/^-?\d+(?:\.\d+)?$/)
  return n ? { n: Number(t) } : null
}

const GRUPO_DE_POSICION = [
  [/guardameta|portero/i, 'portero'],
  [/delantero|extremo/i, 'delantero'],
  [/centrocampista|mediapunta|pivote|medio/i, 'medio'],
  [/defensa|lateral|central/i, 'defensa'],
]
export const grupoDePosicion = pos => (GRUPO_DE_POSICION.find(([re]) => re.test(pos || '')) || [null, null])[1]

/** filas: stats_jugador_partido → [{ clave, player_id, nombre, minutos, partidos, grupo, stats: { etiqueta: { n, num, den } } }] */
export function acumular(filas, nombres = {}) {
  const por = new Map()
  for (const f of filas) {
    if (!f.minutos) continue
    const clave = f.player_id ? `p${f.player_id}` : `f${f.nombre_flashscore}`
    let j = por.get(clave)
    if (!j) por.set(clave, j = { clave, player_id: f.player_id, nombre: nombres[f.player_id] || f.nombre_flashscore, minutos: 0, minutosStats: 0, partidos: 0, posiciones: {}, stats: {} })
    j.minutos += f.minutos
    j.partidos += 1
    // Partidos con solo los minutos (Copa sin estadísticas en Flashscore):
    // cuentan para los minutos, no para el "por 90".
    if (f.stats?.length) j.minutosStats += f.minutos
    // La posición puede venir como "Defensa/Lateral": cuenta la primera.
    const pos = (f.posicion || '').split('/')[0]
    if (pos) j.posiciones[pos] = (j.posiciones[pos] || 0) + f.minutos
    const vistas = new Set()
    for (const s of f.stats || []) {
      if (vistas.has(s.etiqueta)) continue // "Toques" o "Pases completados" salen en dos secciones
      vistas.add(s.etiqueta)
      const v = leerValor(s.valor)
      if (!v) continue
      const a = j.stats[s.etiqueta] || (j.stats[s.etiqueta] = { n: 0, num: 0, den: 0 })
      if ('n' in v) a.n += v.n
      else { a.num += v.num; a.den += v.den }
    }
  }
  return [...por.values()].map(j => {
    const pos = Object.entries(j.posiciones).sort((a, b) => b[1] - a[1])[0]?.[0]
    return { ...j, grupo: grupoDePosicion(pos) || 'medio' }
  }).sort((a, b) => b.minutos - a.minutos)
}

// Ejes del radar por posición. tipo: 'p90' (cuenta por 90 min; en los
// "a/b" cuenta los aciertos), 'pct' (aciertos / intentos).
export const EJES = {
  portero: [
    { etiqueta: 'Paradas', fuente: 'Paradas', tipo: 'p90' },
    { etiqueta: 'Goles evitados', fuente: 'Goles evitados', tipo: 'p90' },
    { etiqueta: '% Pases', fuente: 'Pases completados', tipo: 'pct' },
    { etiqueta: '% Pases largos', fuente: 'Pases largos completados', tipo: 'pct' },
    { etiqueta: 'Toques', fuente: 'Toques', tipo: 'p90' },
    { etiqueta: 'Salidas de líbero', fuente: 'Actuar como líbero', tipo: 'p90' },
    { etiqueta: 'Blocajes aéreos', fuente: 'Blocajes aéreos exitosos', tipo: 'p90' },
    { etiqueta: 'Pases al último tercio', fuente: 'Pases al tercio final completados', tipo: 'p90' },
  ],
  defensa: [
    { etiqueta: '% Duelos ganados', fuente: 'Duelos ganados', tipo: 'pct' },
    { etiqueta: '% Duelos aéreos', fuente: 'Duelos aéreos ganados', tipo: 'pct' },
    { etiqueta: '% Entradas ganadas', fuente: 'Entradas ganadas', tipo: 'pct' },
    { etiqueta: 'Intercepciones', fuente: 'Intercepciones', tipo: 'p90' },
    { etiqueta: 'Recuperaciones', fuente: 'Recuperaciones', tipo: 'p90' },
    { etiqueta: 'Despejes', fuente: 'Despejes', tipo: 'p90' },
    { etiqueta: '% Pases', fuente: 'Pases completados', tipo: 'pct' },
    { etiqueta: 'Pases progresivos', fuente: 'Pases progresivos', tipo: 'p90' },
    { etiqueta: '% Pases largos', fuente: 'Pases largos completados', tipo: 'pct' },
    { etiqueta: 'Conducciones progresivas', fuente: 'Conducciones progresivas', tipo: 'p90' },
  ],
  medio: [
    { etiqueta: '% Pases', fuente: 'Pases completados', tipo: 'pct' },
    { etiqueta: 'Pases progresivos', fuente: 'Pases progresivos', tipo: 'p90' },
    { etiqueta: 'Pases al último tercio', fuente: 'Pases al tercio final completados', tipo: 'p90' },
    { etiqueta: 'Pases clave', fuente: 'Pases clave', tipo: 'p90' },
    { etiqueta: 'Asistencias esperadas (xA)', fuente: 'Asistencias esperadas (xA)', tipo: 'p90' },
    { etiqueta: 'Conducciones progresivas', fuente: 'Conducciones progresivas', tipo: 'p90' },
    { etiqueta: '% Regates', fuente: 'Regates completados', tipo: 'pct' },
    { etiqueta: 'Remates', fuente: 'Remates totales', tipo: 'p90' },
    { etiqueta: 'Recuperaciones', fuente: 'Recuperaciones', tipo: 'p90' },
    { etiqueta: '% Duelos ganados', fuente: 'Duelos ganados', tipo: 'pct' },
  ],
  delantero: [
    { etiqueta: 'Goles esperados (xG)', fuente: 'Goles esperados (xG)', tipo: 'p90' },
    { etiqueta: 'Remates', fuente: 'Remates totales', tipo: 'p90' },
    { etiqueta: 'Remates a puerta', fuente: 'Remates a puerta', tipo: 'p90' },
    { etiqueta: 'Toques en el área rival', fuente: 'Toques en el área rival', tipo: 'p90' },
    { etiqueta: 'Regates completados', fuente: 'Regates completados', tipo: 'p90' },
    { etiqueta: 'Pases clave', fuente: 'Pases clave', tipo: 'p90' },
    { etiqueta: 'Asistencias esperadas (xA)', fuente: 'Asistencias esperadas (xA)', tipo: 'p90' },
    { etiqueta: '% Duelos ganados', fuente: 'Duelos ganados', tipo: 'pct' },
    { etiqueta: 'Faltas recibidas', fuente: 'Faltas recibidas', tipo: 'p90' },
    { etiqueta: 'Recuperaciones', fuente: 'Recuperaciones', tipo: 'p90' },
  ],
}
export const GRUPOS = { portero: 'Porteros', defensa: 'Defensas', medio: 'Centrocampistas', delantero: 'Delanteros' }

/** Valor de un eje para un jugador (null si no hay datos: un % sin intentos). */
export function valorEje(j, eje) {
  const a = j.stats[eje.fuente]
  if (eje.tipo === 'pct') return a?.den ? (a.num / a.den) * 100 : null
  const total = a ? a.n + a.num : 0
  const minutos = j.minutosStats ?? j.minutos
  return minutos ? (total / minutos) * 90 : null
}

/** "Media" de un grupo de jugadores, con la forma de un jugador (para el radar). */
export function mediaDe(jugadores, nombre) {
  const stats = {}
  let minutos = 0, minutosStats = 0
  for (const j of jugadores) {
    minutos += j.minutos
    minutosStats += j.minutosStats
    for (const [k, a] of Object.entries(j.stats)) {
      const s = stats[k] || (stats[k] = { n: 0, num: 0, den: 0 })
      s.n += a.n; s.num += a.num; s.den += a.den
    }
  }
  return { clave: 'media', nombre, minutos, minutosStats, partidos: jugadores.length, stats, esMedia: true }
}

export const formatoEje = (v, eje) => (v == null ? '–'
  : eje.tipo === 'pct' ? `${Math.round(v)}%`
  : v.toFixed(2).replace('.', ','))
