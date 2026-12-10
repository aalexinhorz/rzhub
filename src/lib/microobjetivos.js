// Microobjetivos de Ibai Gómez: la liga (38 jornadas) en bloques de 4
// partidos con una meta de 8 puntos de 12 cada uno (Ibai la cuenta así en
// todos los bloques); las jornadas 37 y 38 quedan fuera, para el final.
// Todo se calcula con los resultados del Real Zaragoza en liga_calendario y,
// si se quiere, con resultados simulados para los partidos que faltan.

export const RZ = 'Real Zaragoza'
export const TAM_BLOQUE = 4
export const JORNADAS = 38
export const BLOQUES = 9 // 9 × 4 = 36; la 37 y la 38, aparte
export const metaDe = () => 8
export const PUNTOS = { v: 3, e: 1, d: 0 }

// Partido de liga_calendario → { jornada, fecha, rival, local, gf, gc, res }
export function partidoRZ(p) {
  const local = p.equipo_local === RZ
  const jugado = p.goles_local != null && p.goles_visitante != null
  const gf = jugado ? (local ? p.goles_local : p.goles_visitante) : null
  const gc = jugado ? (local ? p.goles_visitante : p.goles_local) : null
  return {
    jornada: p.jornada, fecha: p.fecha, local,
    rival: local ? p.equipo_visitante : p.equipo_local,
    gf, gc, res: jugado ? (gf > gc ? 'v' : gf === gc ? 'e' : 'd') : null,
    // Marcador como se escribe siempre: local primero.
    marcador: jugado ? `${p.goles_local}-${p.goles_visitante}` : null,
  }
}

// simulados: { [jornada]: 'v' | 'e' | 'd' } para los partidos sin jugar.
export function calcularBloques(partidos, simulados = {}) {
  const porJornada = Object.fromEntries(partidos.map(p => [p.jornada, p]))
  const bloques = []
  let colchon = 0
  for (let n = 1; n <= BLOQUES + 1; n++) {
    const final = n > BLOQUES
    const jornadas = final ? [JORNADAS - 1, JORNADAS] : Array.from({ length: TAM_BLOQUE }, (_, i) => (n - 1) * TAM_BLOQUE + i + 1)
    const lista = jornadas.map(j => {
      const p = porJornada[j] || { jornada: j, rival: '', res: null }
      const sim = p.res ? null : simulados[j] || null
      return { ...p, sim, efectivo: p.res || sim }
    })
    const reales = lista.filter(p => p.res)
    const puntos = reales.reduce((s, p) => s + PUNTOS[p.res], 0)
    const conSim = lista.filter(p => p.efectivo).reduce((s, p) => s + PUNTOS[p.efectivo], 0)
    const pendientes = lista.filter(p => !p.res).length
    const meta = final ? null : metaDe(n)
    const max = puntos + pendientes * 3
    let estado
    if (final) estado = pendientes === 0 ? 'jugado' : reales.length ? 'en-juego' : 'pendiente'
    else if (puntos >= meta) estado = pendientes ? 'asegurado' : 'cumplido'
    else if (max < meta) estado = 'fallado'
    else estado = pendientes === lista.length ? 'pendiente' : 'en-juego'
    // Colchón: lo que sobra (o falta) respecto a la meta en los bloques ya
    // cerrados (contando los simulados como jugados).
    const cerrado = lista.every(p => p.efectivo)
    if (!final && cerrado) colchon += conSim - meta
    bloques.push({ n, final, jornadas, partidos: lista, puntos, conSim, meta, pendientes, max, estado, cerrado, colchonTras: final ? null : colchon })
  }
  return bloques
}

export function resumen(partidos, simulados = {}) {
  const bloques = calcularBloques(partidos, simulados)
  const reales = partidos.filter(p => p.res)
  const puntos = reales.reduce((s, p) => s + PUNTOS[p.res], 0)
  const actual = bloques.find(b => !b.final && b.pendientes > 0) || null
  // Como lo cuenta Ibai: bloques cerrados y también el que está en juego.
  const colchonReal = calcularBloques(partidos).filter(b => !b.final && b.pendientes < b.partidos.length).reduce((s, b) => s + b.puntos - b.meta, 0)
  const totalConSim = partidos.reduce((s, p) => s + (p.res ? PUNTOS[p.res] : simulados[p.jornada] ? PUNTOS[simulados[p.jornada]] : 0), 0)
  const sinDecidir = partidos.filter(p => !p.res && !simulados[p.jornada]).length
  const ritmo = reales.length ? puntos / reales.length : 0
  return {
    bloques, puntos, jugados: reales.length, actual, colchonReal,
    totalConSim, sinDecidir,
    // Si se cumplen todas las metas que faltan (y 3 de 6 en el final).
    siSeCumple: puntos + bloques.filter(b => !b.final).reduce((s, b) => s + (b.pendientes ? Math.max(0, b.meta - b.puntos) : 0), 0) + 3,
    proyeccion: Math.round(ritmo * JORNADAS),
  }
}

// Qué necesita el bloque en juego: combinaciones con los partidos que quedan.
export function necesita(bloque) {
  if (!bloque || bloque.final) return null
  const faltan = bloque.meta - bloque.puntos
  if (faltan <= 0) return { faltan: 0, texto: 'Meta del bloque cumplida' }
  const q = bloque.pendientes
  if (faltan > q * 3) return { faltan, texto: 'Ya no se puede cumplir la meta de este bloque' }
  let texto
  if (q === 1) texto = faltan <= 1 ? 'Le vale con un empate' : 'Necesita ganar'
  else {
    const victorias = Math.floor(faltan / 3), resto = faltan % 3
    const partes = []
    if (victorias) partes.push(`${victorias} ${victorias === 1 ? 'victoria' : 'victorias'}`)
    if (resto) partes.push(`${resto} ${resto === 1 ? 'empate' : 'empates'}`)
    texto = faltan <= q ? `Le valen ${faltan} ${faltan === 1 ? 'empate' : 'empates'} o una victoria` : `Necesita al menos ${partes.join(' y ')}`
  }
  return { faltan, texto }
}
