// Formato sencillo de los artículos (ver src/components/CuerpoArticulo.jsx).

export function bloquesDe(texto) {
  const bloques = []
  let parrafo = []
  const cerrar = () => { if (parrafo.length) { bloques.push({ tipo: 'p', texto: parrafo.join('\n') }); parrafo = [] } }
  for (const cruda of String(texto || '').split('\n')) {
    const l = cruda.trim()
    const img = l.match(/^!\[([^\]]*)\]\((\S+)\)$/)
    if (!l) cerrar()
    else if (img) { cerrar(); bloques.push({ tipo: 'img', pie: img[1], url: img[2] }) }
    else if (l.startsWith('>')) { cerrar(); bloques.push({ tipo: 'cita', texto: l.replace(/^>\s*/, '') }) }
    else if (l.startsWith('## ')) { cerrar(); bloques.push({ tipo: 'h2', texto: l.slice(3) }) }
    else parrafo.push(cruda)
  }
  cerrar()
  return bloques
}

/** Palabras del texto (sin las marcas), para el tiempo de lectura. */
export const palabras = texto => String(texto || '').replace(/!\[[^\]]*\]\(\S+\)|\*\*|^[>#]+/gm, ' ').split(/\s+/).filter(Boolean).length
