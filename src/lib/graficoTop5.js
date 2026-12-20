// "Top 5" (1080×1350, réplica de OneFootball): foto arriba que se funde con
// el fondo, la pastilla con la estadística ("GOLES"), 5 filas en caja
// (puesto, escudo, NOMBRE en normal + APELLIDO en negrita, número) y dos
// líneas abajo ("MÁXIMOS GOLEADORES" / "EN *PRIMERA FEDERACIÓN*"). El verde
// lima de la referencia pasa a nuestro amarillo.

import { imagen } from './graficosTexto'
import { AMARILLO, TEXTO, fondoLiso, fotoEn, lineaDestacada, logoArriba, tamPorCap, texto, trozos, veloVertical } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: 780 }
const X0 = 157, X1 = 986, ALTO_FILA = 80, PASO = 94, Y_ULTIMA = 1106

// "Pau Sans" -> PAU (normal) + SANS (negrita); con *asteriscos*, lo que digan.
const partesNombre = n => {
  const t = String(n || '').trim()
  if (t.includes('*')) return trozos(t)
  const i = t.lastIndexOf(' ')
  return i < 0 ? [{ t, destacado: true }] : [{ t: t.slice(0, i + 1), destacado: false }, { t: t.slice(i + 1), destacado: true }]
}

// Texto en varios trozos, alineado a la izquierda, que se estrecha si no cabe.
function nombreEn(g, partes, x, y, fNormal, fNegrita, color, maxW) {
  const anchos = partes.map(p => { g.font = p.destacado ? fNegrita : fNormal; return g.measureText(p.t).width })
  const total = anchos.reduce((s, a) => s + a, 0)
  const k = total > maxW ? maxW / total : 1
  g.save()
  g.translate(x, y); g.scale(k, 1)
  let cx = 0
  partes.forEach((p, i) => { texto(g, p.t, cx, 0, p.destacado ? fNegrita : fNormal, color, 'left'); cx += anchos[i] })
  g.restore()
}

/**
 * datos: { etiqueta, linea1, linea2, filas: [{ nombre, valor }], destacada, fondo, velo, ajusteFoto }
 * recursos: { foto, logo, escudos: [img] }
 */
export function dibujarTop5(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  // Franjas diagonales muy suaves en el fondo, como la referencia.
  g.save()
  g.fillStyle = 'rgba(255,255,255,0.025)'
  for (const x of [-200, 380, 900]) { g.beginPath(); g.moveTo(x, ALTO); g.lineTo(x + 420, ALTO); g.lineTo(x + 900, 600); g.lineTo(x + 480, 600); g.closePath(); g.fill() }
  g.restore()
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  veloVertical(g, 0, ANCHO, 390, 730, o, datos.fondo)
  logoArriba(g, recursos.logo, 46, 42, 64)

  const filas = (datos.filas || []).filter(f => f.nombre || f.valor).slice(0, 5)
  const n = filas.length
  const y0 = Y_ULTIMA - (n - 1) * PASO
  const oscuro = datos.fondo === 'negro' ? 'rgba(4,4,6,0.94)' : 'rgba(3,12,38,0.94)'

  // Pastilla de la estadística, encima de la columna de los números.
  if (datos.etiqueta && n) {
    const fp = `800 ${tamPorCap(g, 800, TEXTO, 17)}px ${TEXTO}`
    g.font = fp
    if ('letterSpacing' in g) g.letterSpacing = '1px'
    const w = g.measureText(datos.etiqueta.toUpperCase()).width + 32
    if ('letterSpacing' in g) g.letterSpacing = '0px'
    g.fillStyle = AMARILLO
    g.beginPath(); g.roundRect(X1 - 1 - w, y0 - 52, w, 37, 7); g.fill()
    texto(g, datos.etiqueta.toUpperCase(), X1 - 1 - w / 2, y0 - 52 + 18.5 + 8.5, fp, '#0a1a3d', 'center', '1px')
  }

  const fPos = `800 ${tamPorCap(g, 800, TEXTO, 38)}px ${TEXTO}`
  const fNormal = `500 ${tamPorCap(g, 500, TEXTO, 31)}px ${TEXTO}`
  const fNegrita = `800 ${tamPorCap(g, 800, TEXTO, 31)}px ${TEXTO}`
  const fValor = `800 ${tamPorCap(g, 800, TEXTO, 32)}px ${TEXTO}`
  filas.forEach((f, i) => {
    const top = y0 + i * PASO, cy = top + ALTO_FILA / 2
    const marcada = datos.destacada === i
    const color = marcada ? AMARILLO : '#ffffff'
    g.fillStyle = oscuro
    g.beginPath(); g.roundRect(X0, top, X1 - X0, ALTO_FILA, 7); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 2
    g.beginPath(); g.roundRect(X0 + 1, top + 1, X1 - X0 - 2, ALTO_FILA - 2, 6); g.stroke()
    // Puesto: el 1 en amarillo (todos los empatados), como la referencia.
    const pos = f.pos ?? i + 1
    texto(g, String(pos), 112, cy + 19, fPos, pos === 1 || marcada ? AMARILLO : '#ffffff', 'center')
    imagen(g, recursos.escudos?.[i], 204, cy, 48)
    g.font = fValor
    const valor = String(f.valor ?? '')
    const wv = g.measureText(valor).width
    texto(g, valor, 962, cy + 16, fValor, color, 'right')
    nombreEn(g, partesNombre(f.nombre).map(p => ({ ...p, t: p.t.toUpperCase() })), 247, cy + 15.5, fNormal, fNegrita, color, 962 - wv - 28 - 247)
  })

  // Las dos líneas de abajo (con *destacado* en amarillo).
  const t1 = tamPorCap(g, 800, TEXTO, 23), t2 = tamPorCap(g, 500, TEXTO, 23)
  if (datos.linea1) lineaDestacada(g, datos.linea1.toUpperCase(), 540, 1258, `800 ${t1}px ${TEXTO}`, `800 ${t1}px ${TEXTO}`, '#ffffff', AMARILLO, '1px', 900)
  if (datos.linea2) lineaDestacada(g, datos.linea2.toUpperCase(), 540, 1295, `500 ${t2}px ${TEXTO}`, `800 ${t2}px ${TEXTO}`, '#ffffff', AMARILLO, '1px', 900)
  g.restore()
}
