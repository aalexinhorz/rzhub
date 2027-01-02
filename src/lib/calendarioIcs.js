// Partidos del calendario público (/calendario.ics): { fecha, hora (null si
// no está confirmada), rival, enCasa, etiqueta (J17, COPA, AMISTOSO), lugar }.
import { extractRival, isAway } from './ics'

function etiquetaDe(summary) {
  const entre = (summary.match(/\(([^)]*)\)\s*$/) || [])[1] || ''
  const jornada = entre.match(/^J(\d+)/i)
  if (jornada) return `J${jornada[1]}`
  if (/copa/i.test(entre)) return 'COPA'
  if (/amistoso/i.test(entre)) return 'AMISTOSO'
  return ''
}

export function partidosDelIcs(texto) {
  const out = []
  for (const bloque of texto.split('BEGIN:VEVENT').slice(1)) {
    const summary = (bloque.match(/SUMMARY:([^\r\n]+)/) || [])[1]?.trim()
    const dt = bloque.match(/DTSTART([^:\r\n]*):([^\r\n]+)/)
    if (!summary || !dt) continue
    const valor = dt[2].trim()
    let fecha
    let hora = null
    if (!valor.includes('T')) {
      fecha = `${valor.slice(0, 4)}-${valor.slice(4, 6)}-${valor.slice(6, 8)}` // sin hora confirmada
    } else if (valor.endsWith('Z')) {
      const d = new Date(`${valor.slice(0, 4)}-${valor.slice(4, 6)}-${valor.slice(6, 8)}T${valor.slice(9, 11)}:${valor.slice(11, 13)}:00Z`)
      fecha = d.toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
      hora = d.toLocaleTimeString('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' })
    } else {
      fecha = `${valor.slice(0, 4)}-${valor.slice(4, 6)}-${valor.slice(6, 8)}` // TZID=Europe/Madrid
      hora = `${valor.slice(9, 11)}:${valor.slice(11, 13)}`
    }
    const lugar = (bloque.match(/LOCATION:([^\r\n]+)/) || [])[1]?.replace(/\\,/g, ',').trim() || ''
    out.push({ fecha, hora, rival: extractRival(summary), enCasa: !isAway(summary), etiqueta: etiquetaDe(summary), lugar })
  }
  return out
}
