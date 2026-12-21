// "Top de la tabla" (1080×1440, 3:4): foto a toda página y, abajo, la
// cabecera (Nº · competición · PJ · PTS) y 3-5 filas de la clasificación:
// columna oscura con el puesto en gris metalizado y una línea de color en el
// borde, y la fila del equipo de su color (oscura en el centro), con escudo,
// nombre, partidos y puntos. Medidas de la referencia (433).

import { imagen } from './graficosTexto'
import { cssFuente } from './fuentesEditables'
import { AMARILLO, fondoLiso, fotoEn, logoArriba, tamPorCap, texto, veloVertical } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1440
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
const X0 = 87, XN = 175, X1 = 995, ALTO_FILA = 100, ABAJO = 1350

export const TIPO_TABLA = {
  familia: 'Montserrat', peso: 800, pesoAlt: 600, tamano: 0, interlineado: 100, espaciado: -1,
  mayusculas: true, cursiva: false, color: '#ffffff', colorDestacado: AMARILLO,
}

const rgb = h => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h || ''); return m ? [1, 2, 3].map(i => parseInt(m[i], 16)) : [40, 40, 40] }
const tono = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`

/**
 * datos: { filas: [{ pos, nombre, pj, pts, color }], competicion, acento, tipo, fondo, velo, ajusteFoto }
 * recursos: { foto, logo, escudos: [img] }
 */
export function dibujarTopTabla(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 70)) / 100
  // El velo sube con la tabla: casi opaco ya a la altura de la cabecera,
  // tenga 1 o 5 filas (antes era fijo y con 4-5 la cabecera quedaba sin fondo).
  const nFilas = Math.min(5, (datos.filas || []).length)
  const yCab = ABAJO - nFilas * ALTO_FILA - 60
  veloVertical(g, 0, ANCHO, Math.min(ALTO * 0.5, yCab - 420), Math.min(ALTO * 0.95, yCab + 40), o, datos.fondo)
  logoArriba(g, recursos.logo, 40, 34, 64)

  const tipo = { ...TIPO_TABLA, ...(datos.tipo || {}) }
  const f = (cap, peso = tipo.peso) => { const t = tamPorCap(g, peso, `"${tipo.familia}", sans-serif`, cap) * (tipo.tamano ? tipo.tamano / 100 : 1); return cssFuente({ ...tipo, peso }, t) }
  const esp = `${tipo.espaciado || 0}px`
  const may = t => (tipo.mayusculas ? String(t).toUpperCase() : String(t))
  const filas = (datos.filas || []).slice(0, 5)
  const n = filas.length
  const y0 = ABAJO - n * ALTO_FILA

  // Cabecera.
  const fc = f(20, 700)
  const yc = y0 - 30
  texto(g, may('Nº'), 105, yc, fc, tipo.color, 'left', esp)
  if (datos.competicion) texto(g, may(datos.competicion), 208, yc, fc, tipo.color, 'left', esp)
  texto(g, may('PJ'), 833, yc, fc, tipo.color, 'center', esp)
  texto(g, may('PTS'), 920, yc, fc, tipo.color, 'center', esp)

  if (!n) { g.restore(); return }
  g.save()
  g.beginPath(); g.roundRect(X0, y0, X1 - X0, n * ALTO_FILA, 10); g.clip()
  filas.forEach((fi, i) => {
    const y = y0 + i * ALTO_FILA
    // Columna del puesto: gris muy oscuro, más negro abajo.
    const gn = g.createLinearGradient(0, y, 0, y + ALTO_FILA)
    gn.addColorStop(0, '#202020'); gn.addColorStop(1, '#050506')
    g.fillStyle = gn
    g.fillRect(X0, y, XN - X0, ALTO_FILA)
    // Fila del equipo: su color en los extremos y oscura en el centro.
    const c = rgb(fi.color)
    const gf = g.createLinearGradient(XN, 0, X1, 0)
    gf.addColorStop(0, tono(c, 0.85)); gf.addColorStop(0.25, tono(c, 0.8)); gf.addColorStop(0.55, tono(c, 0.22))
    gf.addColorStop(0.8, tono(c, 0.6)); gf.addColorStop(1, tono(c, 1.05))
    g.fillStyle = gf
    g.fillRect(XN, y, X1 - XN, ALTO_FILA)
    // Un poco más oscura abajo.
    const sombra = g.createLinearGradient(0, y, 0, y + ALTO_FILA)
    sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(1, 'rgba(0,0,0,0.22)')
    g.fillStyle = sombra
    g.fillRect(XN, y, X1 - XN, ALTO_FILA)
    // Raya clara entre filas.
    if (i) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(XN, y, X1 - XN, 1.5); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(X0, y, XN - X0, 1.5) }
    const cy = y + ALTO_FILA / 2
    // Puesto en gris metalizado.
    const fpos = f(31)
    g.font = fpos
    const capP = g.measureText('0').actualBoundingBoxAscent
    const gp = g.createLinearGradient(0, cy - capP / 2, 0, cy + capP / 2)
    // Las filas marcadas, con el puesto en amarillo (en vez de gris metalizado).
    if (fi.marcado) { gp.addColorStop(0, '#ffe24d'); gp.addColorStop(1, '#d9a800') }
    else { gp.addColorStop(0, '#a3a3a3'); gp.addColorStop(1, '#4a4a4a') }
    texto(g, String(fi.pos), 131, cy + capP / 2, fpos, gp, 'center')
    imagen(g, recursos.escudos?.[i], 240, cy, 74)
    // Nombre (se reduce si no cabe).
    let fn = f(28)
    g.font = fn
    if ('letterSpacing' in g) g.letterSpacing = esp
    const w = g.measureText(may(fi.nombre)).width
    if ('letterSpacing' in g) g.letterSpacing = '0px'
    if (w > 470) { const t = tamPorCap(g, tipo.peso, `"${tipo.familia}", sans-serif`, 28) * (tipo.tamano ? tipo.tamano / 100 : 1) * 470 / w; fn = cssFuente(tipo, t) }
    g.font = fn
    const capN = g.measureText('H').actualBoundingBoxAscent
    texto(g, may(fi.nombre), 310, cy + capN / 2, fn, tipo.color, 'left', esp)
    const fnum = f(25)
    g.font = fnum
    const capD = g.measureText('0').actualBoundingBoxAscent
    texto(g, String(fi.pj ?? ''), 833, cy + capD / 2, fnum, '#d6d6d6', 'center', esp)
    texto(g, String(fi.pts ?? ''), 920, cy + capD / 2, fnum, tipo.color, 'center', esp)
  })
  // Línea de color en el borde izquierdo (cian en la referencia).
  g.fillStyle = datos.acento || AMARILLO
  g.fillRect(X0, y0, 3, n * ALTO_FILA)
  g.restore()
  g.restore()
}
