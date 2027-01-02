// "Agenda" (1080×1350, réplica del "Fixture" mensual de River Plate): foto
// a toda página que se oscurece hacia abajo, cuadro con el escudo arriba en
// el centro, el mes en pequeño y "CALENDARIO" enorme con serifa, y los
// partidos en una rejilla de 3 columnas separada por líneas finas: los dos
// escudos con una "x", la fecha y hora y el estadio. La última fila, si no
// está llena, va centrada. Rojo de River → nuestro azul y amarillo.

import { imagen } from './graficosTexto'
import { AMARILLO, TEXTO, fondoLiso, fotoEn, rgbFondo, tamPorCap, texto } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
export const SERIFA = "'Playfair Display', Georgia, serif"
const COLS = [232, 540, 848], ANCHO_COL = 308, LINEAS_X = [386, 694]

// Texto centrado que se estrecha si no cabe.
function centrado(g, t, cx, y, fuente, color, maxW, espaciado = '0px') {
  g.font = fuente
  if ('letterSpacing' in g) g.letterSpacing = espaciado
  const w = g.measureText(t).width
  if ('letterSpacing' in g) g.letterSpacing = '0px'
  const k = w > maxW ? maxW / w : 1
  g.save(); g.translate(cx, y); g.scale(k, 1)
  texto(g, t, 0, 0, fuente, color, 'center', espaciado)
  g.restore()
}

/**
 * datos: { mes, titulo, partidos: [{ fechaTxt, lugar, enCasa }], fondo, velo, ajusteFoto }
 * recursos: { foto, escudoClub, escudos: [img del rival] }
 */
export function dibujarAgenda(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  // Oscurecido: un poco arriba y mucho abajo (donde van los partidos).
  const o = Math.max(0, Math.min(100, datos.velo ?? 85)) / 100
  const c = rgbFondo(datos.fondo)
  const gr = g.createLinearGradient(0, 0, 0, ALTO)
  gr.addColorStop(0, `rgba(${c},${0.25 * o})`)
  gr.addColorStop(0.3, `rgba(${c},${0.12 * o})`)
  gr.addColorStop(0.5, `rgba(${c},${0.45 * o})`)
  gr.addColorStop(0.75, `rgba(${c},${0.85 * o})`)
  gr.addColorStop(1, `rgba(${c},${o})`)
  g.fillStyle = gr
  g.fillRect(0, 0, ANCHO, ALTO)

  // Cuadro arriba en el centro con el escudo.
  g.fillStyle = '#0045bf'
  g.fillRect(510, 0, 60, 92)
  imagen(g, recursos.escudoClub, 540, 50, 40)

  // Mes (amarillo) y título enorme.
  if (datos.mes) centrado(g, datos.mes.toUpperCase(), 540, 140, `700 ${tamPorCap(g, 700, SERIFA, 24)}px ${SERIFA}`, AMARILLO, 400)
  if (datos.titulo) {
    g.save()
    g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 24
    centrado(g, datos.titulo.toUpperCase(), 540, 272, `900 ${tamPorCap(g, 900, SERIFA, 118)}px ${SERIFA}`, '#ffffff', 840)
    g.restore()
  }

  // Rejilla de partidos (hasta 9), de abajo arriba para que quede como la referencia.
  const ps = (datos.partidos || []).slice(0, 9)
  const filas = Math.ceil(ps.length / 3)
  const PASO = 252
  const top0 = 1252 - filas * PASO
  g.strokeStyle = 'rgba(255,255,255,0.32)'; g.lineWidth = 1.5
  if (ps.length) {
    // Líneas verticales por fila: entre columnas (3), en el centro (2) o a los lados (1).
    for (let f = 0; f < filas; f++) {
      const n = Math.min(3, ps.length - f * 3)
      const xs = n === 2 ? [540] : LINEAS_X
      const y0 = f === 0 ? top0 - 10 : top0 + f * PASO - 6, y1 = f === filas - 1 ? 1258 : top0 + (f + 1) * PASO - 6
      for (const x of xs) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke() }
    }
    for (let f = 1; f < filas; f++) { const y = top0 + f * PASO - 6; g.beginPath(); g.moveTo(215, y); g.lineTo(865, y); g.stroke() }
  }
  const fFecha = `800 ${tamPorCap(g, 800, TEXTO, 15.5)}px ${TEXTO}`
  const fLugar = `700 ${tamPorCap(g, 700, TEXTO, 11.5)}px ${TEXTO}`
  const fX = `400 ${tamPorCap(g, 400, TEXTO, 12)}px ${TEXTO}`
  ps.forEach((p, i) => {
    const fila = Math.floor(i / 3)
    const enFila = Math.min(3, ps.length - fila * 3)
    const col = (i % 3) + (enFila === 1 ? 1 : 0)
    // Dos en la última fila: centrados entre las columnas.
    const cx = enFila === 2 ? [386, 694][i % 3] : COLS[col]
    const top = top0 + fila * PASO
    const [izq, der] = p.enCasa ? [recursos.escudoClub, recursos.escudos?.[i]] : [recursos.escudos?.[i], recursos.escudoClub]
    imagen(g, izq, cx - 62, top + 68, 86)
    imagen(g, der, cx + 62, top + 68, 86)
    texto(g, 'x', cx, top + 74, fX, 'rgba(255,255,255,0.7)', 'center')
    centrado(g, p.fechaTxt.toUpperCase(), cx, top + 172, fFecha, '#ffffff', ANCHO_COL - 14, '0.5px')
    if (p.lugar) centrado(g, p.lugar.toUpperCase(), cx, top + 202, fLugar, 'rgba(255,255,255,0.92)', ANCHO_COL - 30, '0.6px')
  })

  // Remate abajo: franja de rayas inclinadas amarillas.
  g.save()
  g.beginPath(); g.rect(0, 1318, ANCHO, 32); g.clip()
  g.fillStyle = AMARILLO
  for (let x = -60; x < ANCHO + 60; x += 64) { g.beginPath(); g.moveTo(x, 1350); g.lineTo(x + 28, 1350); g.lineTo(x + 52, 1318); g.lineTo(x + 24, 1318); g.closePath(); g.fill() }
  g.restore()
  g.restore()
}
