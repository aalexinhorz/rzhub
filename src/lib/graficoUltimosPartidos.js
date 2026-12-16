// "Últimos partidos" (1080×1350): los últimos partidos del Real Zaragoza en
// filas (escudo del rival, casa o avión y el marcador grande, con una franja
// del color del resultado), el resumen de goles y puntos y la explicación,
// en el panel azul de la derecha; la foto a la izquierda a toda altura.

import { encajeEn } from './graficosComun'
import { COLOR_RESULTADO } from './graficoResultadosEscudos'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, creditoVertical, hayImagen, imagen, logoRz, partir, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const PANEL = 545
const X = ANCHO - PANEL
export const ZONA_FOTO = { x: 0, y: 0, w: X, h: ALTO }
const M = 44

// Iconos de Material Icons (Apache 2.0), en una caja de 24.
const CASA = new Path2D('M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z')
const AVION = new Path2D('M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z')
function icono(g, ruta, cx, cy, lado, color) {
  g.save()
  g.translate(cx - lado / 2, cy - lado / 2)
  g.scale(lado / 24, lado / 24)
  g.fillStyle = color
  g.fill(ruta)
  g.restore()
}

/**
 * datos: { titulo, subtitulo, explicacion, credito, ajusteFoto,
 *          partidos: [{ rival, local: bool, resultado, marcador }],
 *          resumen: [{ valor, etiqueta }] }
 * recursos: { foto, logo, escudos: [Image] }
 */
export function dibujarUltimosPartidos(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  const fondo = g.createLinearGradient(X, 0, ANCHO, ALTO)
  fondo.addColorStop(0, '#0a3fae')
  fondo.addColorStop(0.6, '#012a78')
  fondo.addColorStop(1, AZUL_OSCURO)
  g.fillStyle = fondo
  g.fillRect(0, 0, ANCHO, ALTO)

  const z = ZONA_FOTO
  g.save()
  g.beginPath(); g.rect(z.x, z.y, z.w, z.h)
  g.fillStyle = '#0b2a6b'; g.fill(); g.clip()
  if (hayImagen(recursos.foto)) {
    const { zoom = 1, dx = 0, dy = 0 } = datos.ajusteFoto || {}
    const e = encajeEn(recursos.foto, z, zoom, dx, dy)
    g.drawImage(recursos.foto, e.x, e.y, e.w, e.h)
  }
  g.restore()
  creditoVertical(g, datos.credito, X - 26, ALTO - 40)

  g.translate(X, 0)
  const centro = PANEL / 2
  const titulo = (datos.titulo || '').toUpperCase()
  if (titulo) {
    const t = ajustar(g, titulo, s => `700 ${s}px ${TITULOS}`, 140, PANEL - 2 * M, 60)
    texto(g, titulo, centro, 222, `700 ${t}px ${TITULOS}`, '#ffffff', 'center', '0.5px')
  }
  if (datos.subtitulo) {
    const sub = datos.subtitulo.toUpperCase()
    const t = ajustar(g, sub, s => `800 ${s}px ${TEXTO}`, 28, PANEL - 2 * M, 15)
    texto(g, sub, centro, 268, `800 ${t}px ${TEXTO}`, AMARILLO, 'center', '1px')
  }

  // Filas.
  const lista = (datos.partidos || []).slice(0, 5)
  const n = lista.length
  const arriba = 300, abajo = n > 3 ? 960 : 900
  const hueco = 18
  const h = n ? Math.min(190, (abajo - arriba - hueco * (n - 1)) / n) : 0
  const w = PANEL - 2 * M
  lista.forEach((p, i) => {
    const y = arriba + i * (h + hueco)
    const color = COLOR_RESULTADO[p.resultado] || COLOR_RESULTADO.E
    g.save()
    g.beginPath(); g.roundRect(M, y, w, h, 18); g.clip()
    g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(M, y, w, h)
    // Franja del color del resultado, que se desvanece hacia dentro.
    const franja = g.createLinearGradient(M, 0, M + w * 0.55, 0)
    franja.addColorStop(0, color)
    franja.addColorStop(0.12, color)
    franja.addColorStop(1, 'rgba(255,255,255,0)')
    g.globalAlpha = 0.85
    g.fillStyle = franja; g.fillRect(M, y, w * 0.55, h)
    g.restore()
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1.5
    g.beginPath(); g.roundRect(M, y, w, h, 18); g.stroke()
    imagen(g, recursos.escudos?.[i], M + 118, y + h / 2, h * 0.74)
    icono(g, p.local ? CASA : AVION, M + 228, y + h / 2, Math.min(46, h * 0.3), '#ffffff')
    const tam = Math.min(150, h * 0.86)
    g.font = `700 ${tam}px ${TITULOS}`
    const cap = g.measureText('0').actualBoundingBoxAscent
    texto(g, p.marcador, M + w - 26, y + h / 2 + cap / 2, `700 ${tam}px ${TITULOS}`, p.resultado === 'E' ? AMARILLO : '#ffffff', 'right')
  })

  // Resumen: goles y puntos.
  const resumen = (datos.resumen || []).filter(r => r.valor !== '' && r.valor != null).slice(0, 3)
  if (resumen.length) {
    const yR = (n ? arriba + n * (h + hueco) : arriba) + 128
    const col = (PANEL - 2 * M) / resumen.length
    resumen.forEach((r, i) => {
      const cx = M + col * i + col / 2
      texto(g, String(r.valor), cx, yR, `700 132px ${TITULOS}`, AMARILLO, 'center')
      texto(g, r.etiqueta, cx, yR + 42, `700 30px ${TEXTO}`, '#ffffff', 'center')
    })
  }

  if (hayImagen(recursos.logo)) logoRz(g, recursos.logo, centro - 75, 1150, 150)
  if (datos.explicacion) {
    g.font = `500 22px ${TEXTO}`
    partir(g, datos.explicacion, PANEL - 2 * M).slice(0, 2)
      .forEach((l, i) => texto(g, l, centro, 1262 + i * 30, `500 22px ${TEXTO}`, 'rgba(255,255,255,0.85)', 'center'))
  }
  g.restore()
}
