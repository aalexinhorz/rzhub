// Reglas puras de "qué partido toca" (sin Supabase ni Vite): las usan la
// web (partidoActual.js) y scripts/prerender-seo.mjs.

export const DURACION_PARTIDO_MS = 2.5 * 3600_000
// El Vestuario Blanquillo sigue mostrando el último resultado hasta que
// faltan 4 días (96 h) para el siguiente saque inicial (pedido expreso).
export const HORAS_ANTES_SIGUIENTE = 96
export const DIAS_MAX_ULTIMO = 4

export const fechaMadrid = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })

export function diaAnterior(ymd) {
  const d = new Date(`${ymd}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

// Primer partido que aún no ha terminado (puede estar en juego), de una
// lista de porra_partidos ordenada por kickoff.
export function proximoDeLista(lista, ahora = Date.now()) {
  return lista.find(p => p.kickoff && new Date(p.kickoff).getTime() > ahora - DURACION_PARTIDO_MS) || null
}

// Banners: desde el día anterior al partido (hora de Madrid) hasta que acaba.
export function enVisperaOPartido(proximo, ahora = Date.now()) {
  return !!proximo && fechaMadrid(ahora) >= diaAnterior(fechaMadrid(proximo.kickoff))
}

// Vestuario Blanquillo: el partido en juego; si no, el último jugado (con su
// resultado) hasta que falten 96 h para el siguiente; luego, el siguiente.
// Pero el jugado se queda siempre, como mínimo, hasta el final del día
// siguiente (hora de Madrid): con dos partidos en pocos días (Real Zaragoza -
// FC Barcelona el martes 15/12 y Hércules el sábado 19/12) saltaba al
// siguiente nada más acabar.
const sumarDias = (ymd, n) => {
  const d = new Date(`${ymd}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
// Instante de las 0:00 de Madrid de ese día.
export function medianocheMadrid(ymd) {
  const utc = Date.parse(`${ymd}T00:00:00Z`)
  const enMadrid = Date.parse(`${new Date(utc).toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).replace(' ', 'T')}Z`)
  return utc - (enMadrid - utc)
}
export const finDiaSiguiente = kickoff => medianocheMadrid(sumarDias(fechaMadrid(kickoff), 2))

export function elegirPartidoActual({ proximo, ultimo }, ahora = Date.now()) {
  if (ultimo && ahora < finDiaSiguiente(ultimo.kickoff) && (!proximo || ahora < new Date(proximo.kickoff).getTime())) return ultimo
  if (!proximo) return ultimo || null
  const saqueProximo = new Date(proximo.kickoff).getTime()
  if (ahora >= saqueProximo) return proximo
  // Con parones largos (Navidad), el resultado no se queda más de 4 días:
  // luego ya se pasa al siguiente aunque falten más de 96 h.
  const topeUltimo = ultimo ? new Date(ultimo.kickoff).getTime() + DIAS_MAX_ULTIMO * 86400_000 : 0
  if (ultimo && ultimo.kickoff !== proximo.kickoff && ahora < saqueProximo - HORAS_ANTES_SIGUIENTE * 3600_000 && ahora < topeUltimo) return ultimo
  return proximo
}
