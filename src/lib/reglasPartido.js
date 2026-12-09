// Reglas puras de "qué partido toca" (sin Supabase ni Vite): las usan la
// web (partidoActual.js) y scripts/prerender-seo.mjs.

export const DURACION_PARTIDO_MS = 2.5 * 3600_000
// El Vestuario Blanquillo sigue mostrando el último resultado hasta que
// faltan 4 días (96 h) para el siguiente saque inicial (pedido expreso).
export const HORAS_ANTES_SIGUIENTE = 96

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
// Para dejar a mano un partido ya jugado en portada hasta una hora concreta,
// aunque el siguiente ya esté dentro de su ventana. Ej.: Real Zaragoza - Águilas
// (7/12/2026) hasta el miércoles 9/12 a las 0:00 de Madrid; luego, el Castilla.
const MANTENER_ULTIMO = [{ kickoff: '2026-12-07T19:30:00Z', hasta: '2026-12-08T23:00:00Z' }]

export function elegirPartidoActual({ proximo, ultimo }, ahora = Date.now()) {
  if (ultimo && MANTENER_ULTIMO.some(m => new Date(m.kickoff).getTime() === new Date(ultimo.kickoff).getTime() && ahora < Date.parse(m.hasta))) return ultimo
  if (!proximo) return ultimo || null
  const saqueProximo = new Date(proximo.kickoff).getTime()
  if (ahora >= saqueProximo) return proximo
  if (ultimo && ultimo.kickoff !== proximo.kickoff && ahora < saqueProximo - HORAS_ANTES_SIGUIENTE * 3600_000) return ultimo
  return proximo
}
