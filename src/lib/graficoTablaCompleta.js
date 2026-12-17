// "Clasificación completa" (1080×1440, 3:4): foto a la izquierda y, a la
// derecha, el título con la pastilla de la temporada, la cabecera (Nº · PJ ·
// DG · PTS) y las 20 filas: columna oscura con el puesto en gris metalizado y
// la línea de color en el borde, y la fila del equipo de su color (oscura en
// el centro). A la izquierda de la tabla, en vertical, las zonas (ascenso,
// playoff, descenso). Medidas de la referencia (433), con filas de 56 px
// para que quepan 20.

import { imagen } from './graficosTexto'
import { cssFuente } from './fuentesEditables'
import { AMARILLO, fondoLiso, fotoEn, logoArriba, tamPorCap, texto, veloHorizontal } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1440
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
const X0 = 511, XN = 570, X1 = 1014, Y0 = 236
const XESC = 601, XNOM = 635, ANCHO_NOM = 190, XPJ = 850, XDG = 911, XPTS = 981
// Filas de 59 px como la referencia; con más de 18 equipos, de 56 para que quepan.
const pasoDe = n => (n > 18 ? 56 : 59)

export const TIPO_TABLA_COMPLETA = {
  familia: 'Montserrat', peso: 800, pesoAlt: 600, tamano: 0, interlineado: 100, espaciado: -1,
  mayusculas: true, cursiva: false, color: '#ffffff', colorDestacado: AMARILLO,
}

const rgb = h => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h || ''); return m ? [1, 2, 3].map(i => parseInt(m[i], 16)) : [40, 40, 40] }
const tono = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`

/**
 * datos: { titulo, temporada, filas: [{ pos, nombre, pj, dg, pts, color }],
 *          zonas: [{ desde, hasta, texto, color }], acento, tipo, fondo, velo, ajusteFoto }
 * recursos: { foto, logo, escudos: [img] }
 */
export function dibujarTablaCompleta(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 70)) / 100
  veloHorizontal(g, 300, 760, 0, ALTO, o, datos.fondo)
  logoArriba(g, recursos.logo, 40, 30, 64)

  const filas = (datos.filas || []).slice(0, 20)
  const n = filas.length
  const PASO = pasoDe(n), K = PASO / 59
  const tipo = { ...TIPO_TABLA_COMPLETA, ...(datos.tipo || {}) }
  const fam = `"${tipo.familia}", sans-serif`
  const k = tipo.tamano ? tipo.tamano / 100 : 1
  const f = (cap, peso = tipo.peso) => cssFuente({ ...tipo, peso }, tamPorCap(g, peso, fam, cap) * k)
  const esp = `${tipo.espaciado || 0}px`
  const may = t => (tipo.mayusculas ? String(t).toUpperCase() : String(t))

  // Título y pastilla de la temporada.
  if (datos.titulo) texto(g, may(datos.titulo), X0 + 3, 160, f(24), tipo.color, 'left', esp)
  if (datos.temporada) {
    const fp = f(15)
    g.font = fp
    const w = Math.max(100, g.measureText(datos.temporada).width + 34)
    g.fillStyle = AMARILLO
    g.beginPath(); g.roundRect(1015 - w, 131, w, 40, 20); g.fill()
    texto(g, datos.temporada, 1015 - w / 2, 151 + 7.5, fp, '#0b0d12', 'center')
  }
  // Cabecera.
  const fc = f(16, 700)
  texto(g, may('Nº'), X0 + 11, 211, fc, tipo.color, 'left', esp)
  texto(g, may('PJ'), XPJ, 211, fc, tipo.color, 'center', esp)
  texto(g, may('DG'), XDG, 211, fc, tipo.color, 'center', esp)
  texto(g, may('PTS'), XPTS, 211, fc, tipo.color, 'center', esp)

  // Color del cuadrado del puesto según su zona (ascenso directo, playoff, descenso…).
  const colorZona = {}
  for (const z of datos.zonas || []) if (z.color) for (let p = z.desde; p <= z.hasta; p++) colorZona[p] = z.color
  const oscuro = (h, k) => { const c = rgb(h); return tono(c, k) }
  if (n) {
    g.save()
    g.beginPath(); g.roundRect(X0, Y0, X1 - X0, n * PASO, 10); g.clip()
    const fpos = f(23 * K), fnom = f(19 * K), fnum = f(19 * K)
    filas.forEach((fi, i) => {
      const y = Y0 + i * PASO
      // Cuadrado del puesto: gris muy oscuro; del color de su zona si la tiene.
      const gn = g.createLinearGradient(0, y, 0, y + PASO)
      if (colorZona[fi.pos]) { gn.addColorStop(0, oscuro(colorZona[fi.pos], 1)); gn.addColorStop(1, oscuro(colorZona[fi.pos], 0.6)) }
      else { gn.addColorStop(0, 'rgba(32,32,34,0.92)'); gn.addColorStop(1, 'rgba(8,8,10,0.92)') }
      g.fillStyle = gn
      g.fillRect(X0, y, XN - X0, PASO)
      const c = rgb(fi.color)
      const gf = g.createLinearGradient(XN, 0, X1, 0)
      gf.addColorStop(0, tono(c, 0.85)); gf.addColorStop(0.25, tono(c, 0.8)); gf.addColorStop(0.55, tono(c, 0.22))
      gf.addColorStop(0.8, tono(c, 0.6)); gf.addColorStop(1, tono(c, 1.05))
      g.fillStyle = gf
      g.fillRect(XN, y, X1 - XN, PASO)
      const sombra = g.createLinearGradient(0, y, 0, y + PASO)
      sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(1, 'rgba(0,0,0,0.22)')
      g.fillStyle = sombra
      g.fillRect(XN, y, X1 - XN, PASO)
      if (i) { g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(XN, y, X1 - XN, 1.2); g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(X0, y, XN - X0, 1.2) }
      const cy = y + PASO / 2
      g.font = fpos
      const capP = g.measureText('0').actualBoundingBoxAscent
      const gp = g.createLinearGradient(0, cy - capP / 2, 0, cy + capP / 2)
      // Las filas marcadas, con el puesto en amarillo (en vez de gris metalizado).
      if (fi.marcado) { gp.addColorStop(0, '#ffe24d'); gp.addColorStop(1, '#d9a800') }
      else if (colorZona[fi.pos]) { gp.addColorStop(0, '#f4f4f4'); gp.addColorStop(1, '#c4c4c4') } // claro sobre el color
      else { gp.addColorStop(0, '#9a9a9a'); gp.addColorStop(1, '#4a4a4a') }
      texto(g, String(fi.pos), (X0 + XN) / 2, cy + capP / 2, fpos, gp, 'center')
      imagen(g, recursos.escudos?.[i], XESC, cy, 38 * K)
      // Nombre: se reduce si no cabe antes de la columna PJ.
      g.font = fnom
      if ('letterSpacing' in g) g.letterSpacing = esp
      const w = g.measureText(may(fi.nombre)).width
      if ('letterSpacing' in g) g.letterSpacing = '0px'
      const fn = w > ANCHO_NOM ? cssFuente(tipo, (tamPorCap(g, tipo.peso, fam, 19 * K) * k * ANCHO_NOM) / w) : fnom
      g.font = fn
      const capN = g.measureText('H').actualBoundingBoxAscent
      texto(g, may(fi.nombre), XNOM, cy + capN / 2, fn, tipo.color, 'left', esp)
      g.font = fnum
      const capD = g.measureText('0').actualBoundingBoxAscent
      texto(g, String(fi.pj ?? ''), XPJ, cy + capD / 2, fnum, tipo.color, 'center', esp)
      const dg = Number(fi.dg) || 0
      texto(g, dg > 0 ? `+${dg}` : String(dg), XDG, cy + capD / 2, fnum, tipo.color, 'center', esp)
      texto(g, String(fi.pts ?? ''), XPTS, cy + capD / 2, fnum, tipo.color, 'center', esp)
    })
    g.fillStyle = datos.acento || '#4e9ba5'
    g.fillRect(X0, Y0, 3, n * PASO)
    g.restore()
    // Zonas en vertical a la izquierda de la tabla.
    const fz = f(15, 800)
    const primero = filas[0].pos
    for (const z of datos.zonas || []) {
      // Filas visibles de la zona (el tramo puede empezar en cualquier puesto).
      const a = Math.max(1, z.desde - primero + 1), b = Math.min(n, z.hasta - primero + 1)
      if (!z.texto || a > b) continue
      const cy = Y0 + ((a - 1) + b) * PASO / 2
      // Si el texto es más largo que la zona, se encoge.
      const largo = (b - a + 1) * PASO - 10
      g.font = fz
      const wz = g.measureText(may(z.texto)).width
      const fzz = wz > largo ? cssFuente({ ...tipo, peso: 800 }, (tamPorCap(g, 800, fam, 15) * k * largo) / wz) : fz
      g.save()
      g.translate(X0 - 27, cy); g.rotate(Math.PI / 2)
      texto(g, may(z.texto), 0, 6, fzz, tipo.color, 'center', '0.5px')
      g.restore()
    }
  }
  g.restore()
}
