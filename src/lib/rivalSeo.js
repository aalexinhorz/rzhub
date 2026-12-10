// SEO de las fichas de rival (/rival/:slug): se usa en la web (SEO) y en el
// prerender (scripts/prerender-seo.mjs), así título y descripción coinciden.

export function balanceRival(enfrentamientos = []) {
  const b = { pj: 0, v: 0, e: 0, d: 0, gf: 0, gc: 0 }
  for (const m of enfrentamientos) {
    if (m.goles_zaragoza == null || m.goles_rival == null) continue
    b.pj++; b.gf += m.goles_zaragoza; b.gc += m.goles_rival
    if (m.goles_zaragoza > m.goles_rival) b.v++
    else if (m.goles_zaragoza < m.goles_rival) b.d++
    else b.e++
  }
  return b
}

export function seoRival(rival, enfrentamientos = []) {
  const b = balanceRival(enfrentamientos)
  if (b.pj >= 5) {
    return {
      title: `Real Zaragoza vs ${rival.nombre}: historial, enfrentamientos y plantilla | RZ Hub`,
      description: `Historial del Real Zaragoza contra el ${rival.nombre}: ${b.pj} partidos oficiales, ${b.v} victorias del Real Zaragoza, ${b.e} empates y ${b.d} del ${rival.nombre}. Todos los resultados, goleadores y la plantilla.`,
      keywords: `Real Zaragoza ${rival.nombre}, Real Zaragoza vs ${rival.nombre} historial, ${rival.nombre} Real Zaragoza enfrentamientos, plantilla ${rival.nombre}, alineación ${rival.nombre}`,
    }
  }
  return {
    title: `${rival.nombre} | Ficha del rival | RZ Hub`,
    description: `Historia, plantilla completa y enfrentamientos del Real Zaragoza contra el ${rival.nombre}.`,
    keywords: `Real Zaragoza ${rival.nombre}, plantilla ${rival.nombre}`,
  }
}

// Frase de historial para páginas de partido (null si no hay datos).
export function fraseHistorial(nombre, enfrentamientos = []) {
  const b = balanceRival(enfrentamientos)
  if (!b.pj) return null
  return `El Real Zaragoza y el ${nombre} se han enfrentado ${b.pj} ${b.pj === 1 ? 'vez' : 'veces'} en partido oficial: ${b.v} ${b.v === 1 ? 'victoria' : 'victorias'} del Real Zaragoza, ${b.e} ${b.e === 1 ? 'empate' : 'empates'} y ${b.d} ${b.d === 1 ? 'victoria' : 'victorias'} del ${nombre} (goles: ${b.gf}-${b.gc}).`
}
