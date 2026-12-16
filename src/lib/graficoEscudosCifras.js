// "Escudos y cifras" (1080×1350): un ránking corto de equipos con el escudo
// grande y su cifra al lado (rachas, goles, puntos…), en un panel azul a la
// derecha, y la foto a la izquierda, a toda altura.

import { encajeEn } from './graficosComun'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, creditoVertical, hayImagen, imagen, logoRz, partir, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const PANEL = 545
const X = ANCHO - PANEL // donde empieza el panel de datos
export const ZONA_FOTO = { x: 0, y: 0, w: X, h: ALTO }
const M = 60

/**
 * datos: { titulo, subtitulo, explicacion, credito, ajusteFoto,
 *          filas: [{ equipo, valor }], destacada (índice; -1 ninguna) }
 * recursos: { foto, logo, filas: [{ escudo }] }
 */
export function dibujarEscudosCifras(g, datos, recursos) {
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

  // Foto a toda altura a la izquierda.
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

  // Todo lo demás, en coordenadas del panel (de 0 a PANEL).
  g.translate(X, 0)
  const centro = PANEL / 2
  // Título y subtítulo.
  const titulo = (datos.titulo || '').toUpperCase()
  if (titulo) {
    const t = ajustar(g, titulo, s => `700 ${s}px ${TITULOS}`, 150, PANEL - 2 * M, 60)
    texto(g, titulo, centro, 268, `700 ${t}px ${TITULOS}`, '#ffffff', 'center', '0.5px')
  }
  if (datos.subtitulo) {
    const sub = datos.subtitulo.toUpperCase()
    const t = ajustar(g, sub, s => `700 ${s}px ${TEXTO}`, 25, PANEL - 2 * M, 14)
    texto(g, sub, centro, 312, `700 ${t}px ${TEXTO}`, AMARILLO, 'center', '1px')
  }

  // Filas: escudo grande y cifra.
  const filas = (datos.filas || []).map((f, k) => ({ ...f, k })).filter(f => f.equipo || f.valor).slice(0, 5)
  const y0 = 360, y1 = 1095
  const alto = filas.length ? Math.min(205, (y1 - y0) / filas.length) : 0
  const lado = Math.min(175, alto - 22)
  filas.forEach((f, i) => {
    const cy = y0 + i * alto + alto / 2
    imagen(g, recursos.filas?.[f.k]?.escudo, M + 105, cy, lado)
    const valor = String(f.valor ?? '')
    const tam = Math.min(210, alto * 1.02)
    g.font = `700 ${tam}px ${TITULOS}`
    const cap = g.measureText('0').actualBoundingBoxAscent
    texto(g, valor, M + 320, cy + cap / 2, `700 ${tam}px ${TITULOS}`, f.k === datos.destacada ? AMARILLO : '#ffffff', 'center')
  })

  if (hayImagen(recursos.logo)) logoRz(g, recursos.logo, centro - 80, 1125, 160)
  if (datos.explicacion) {
    g.font = `500 22px ${TEXTO}`
    partir(g, datos.explicacion, PANEL - 2 * M).slice(0, 3)
      .forEach((l, i) => texto(g, l, centro, 1240 + i * 30, `500 22px ${TEXTO}`, 'rgba(255,255,255,0.85)', 'center'))
  }
  g.restore()
}
