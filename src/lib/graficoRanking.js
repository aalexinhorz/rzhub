// "Ranking" (1080×1350, réplica del gráfico de OneFootball de títulos de los
// entrenadores de la Premier): a la izquierda la cabecera (logo + dos líneas)
// y una lista larga (hasta 20) con escudo, NOMBRE y el número en una caja;
// la primera fila en blanco y negrita, el resto en gris. A la derecha, la
// foto que se funde con el fondo. El verde lima pasa a nuestro amarillo.

import { hayImagen, imagen } from './graficosTexto'
import { AMARILLO, TEXTO, fondoLiso, fotoEn, rgbFondo, tamPorCap, texto, trozos } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 480, y: 0, w: 600, h: ALTO }
export const MAX_FILAS = 20
const CAJA_X = 516, CAJA_W = 106

// Texto a la izquierda que se estrecha si no cabe.
function estrecho(g, t, x, y, fuente, color, maxW, espaciado = '0px') {
  g.font = fuente
  if ('letterSpacing' in g) g.letterSpacing = espaciado
  const w = g.measureText(t).width
  if ('letterSpacing' in g) g.letterSpacing = '0px'
  const k = w > maxW ? maxW / w : 1
  g.save(); g.translate(x, y); g.scale(k, 1)
  texto(g, t, 0, 0, fuente, color, 'left', espaciado)
  g.restore()
}

/**
 * datos: { linea1, linea2, cabecera, filas: [{ nombre, valor }], destacada, fondo, velo, ajusteFoto }
 * recursos: { foto, logo, escudos: [img] }
 */
export function dibujarRanking(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  // Franjas diagonales en zigzag muy suaves, como la referencia.
  g.save()
  g.fillStyle = 'rgba(255,255,255,0.03)'
  for (let k = -1; k < 6; k++) {
    const y = k * 260
    g.beginPath(); g.moveTo(0, y + 120); g.lineTo(560, y - 60); g.lineTo(560, y + 20); g.lineTo(0, y + 200); g.closePath(); g.fill()
  }
  g.restore()

  // Foto a la derecha, fundida con el fondo hacia la izquierda.
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  const c = rgbFondo(datos.fondo)
  const gr = g.createLinearGradient(820, 0, 480, 0)
  gr.addColorStop(0, `rgba(${c},0)`)
  gr.addColorStop(0.35, `rgba(${c},${0.3 * o})`)
  gr.addColorStop(0.7, `rgba(${c},${0.78 * o})`)
  gr.addColorStop(1, `rgba(${c},${o})`)
  g.fillStyle = gr
  g.fillRect(0, 0, 820, ALTO)

  // Cabecera: logo, línea 1 en amarillo (negrita) y línea 2 en blanco.
  let xt = 78
  if (hayImagen(recursos.logo)) {
    const h = 56, w = (h * recursos.logo.naturalWidth) / recursos.logo.naturalHeight
    g.drawImage(recursos.logo, 78, 40, w, h)
    xt = 78 + w + 18
  }
  const fl1 = `700 ${tamPorCap(g, 700, TEXTO, 15.5)}px ${TEXTO}`
  const fl2 = `400 ${tamPorCap(g, 400, TEXTO, 15.5)}px ${TEXTO}`
  if (datos.linea1) estrecho(g, datos.linea1, xt, 63, fl1, AMARILLO, 440 - xt)
  if (datos.linea2) estrecho(g, datos.linea2, xt, 90, fl2, '#ffffff', 440 - xt)
  if (datos.cabecera) {
    const fc = `800 ${tamPorCap(g, 800, TEXTO, 21)}px ${TEXTO}`
    g.font = fc
    const w = g.measureText(datos.cabecera.toUpperCase()).width
    const k = w > CAJA_W + 30 ? (CAJA_W + 30) / w : 1
    g.save(); g.translate(CAJA_X + CAJA_W / 2, 85); g.scale(k, 1)
    texto(g, datos.cabecera.toUpperCase(), 0, 0, fc, AMARILLO, 'center')
    g.restore()
  }

  // Filas: reparten el alto disponible (con 20, como la referencia).
  const filas = (datos.filas || []).filter(f => f.nombre || f.valor).slice(0, MAX_FILAS)
  const n = filas.length
  const paso = n >= 20 ? 59.8 : Math.min(76, 1180 / Math.max(n, 1))
  const cajaH = Math.min(44, paso - 14)
  const cap = Math.min(21, paso * 0.36)
  const y0 = 137
  filas.forEach((f, i) => {
    const cy = y0 + i * paso
    const primera = i === 0 || datos.destacada === i
    imagen(g, recursos.escudos?.[i], 101, cy, Math.min(44, paso - 12))
    const fNom = `${primera ? 800 : 700} ${tamPorCap(g, primera ? 800 : 700, TEXTO, cap)}px ${TEXTO}`
    const nombre = trozos(f.nombre).map(p => p.t).join('').toUpperCase()
    estrecho(g, nombre, 139, cy + cap / 2, fNom, primera ? '#ffffff' : 'rgba(255,255,255,0.72)', CAJA_X - 139 - 16, '0.5px')
    // Caja del número.
    g.fillStyle = primera ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.07)'
    g.beginPath(); g.roundRect(CAJA_X, cy - cajaH / 2, CAJA_W, cajaH, 8); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.32)'; g.lineWidth = 2
    g.beginPath(); g.roundRect(CAJA_X + 1, cy - cajaH / 2 + 1, CAJA_W - 2, cajaH - 2, 7); g.stroke()
    const fv = `${primera ? 800 : 600} ${tamPorCap(g, primera ? 800 : 600, TEXTO, cap * 0.95)}px ${TEXTO}`
    const v = String(f.valor ?? '')
    g.font = fv
    const wv = g.measureText(v).width
    const kv = wv > CAJA_W - 14 ? (CAJA_W - 14) / wv : 1
    g.save(); g.translate(CAJA_X + CAJA_W / 2, cy + (cap * 0.95) / 2); g.scale(kv, 1)
    texto(g, v, 0, 0, fv, AMARILLO, 'center')
    g.restore()
  })
  g.restore()
}
