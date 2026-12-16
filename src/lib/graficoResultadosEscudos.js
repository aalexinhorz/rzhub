// "Resultados" (1080×1350): los partidos del Real Zaragoza en una cuadrícula
// de casillas con el escudo del rival y "V | 0-2" (verde si ganó, amarillo
// si empató, rojo si perdió), en el panel azul de la derecha, con la foto a la
// izquierda a toda altura.

import { encajeEn } from './graficosComun'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, creditoVertical, hayImagen, imagen, logoRz, partir, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const PANEL = 545
const X = ANCHO - PANEL
export const ZONA_FOTO = { x: 0, y: 0, w: X, h: ALTO }
const M = 50
export const COLOR_RESULTADO = { V: '#1fae5b', E: AMARILLO, D: '#d93a3d' }

/**
 * datos: { antetitulo, titulo, explicacion, credito, ajusteFoto,
 *          partidos: [{ rival, resultado: 'V'|'E'|'D', marcador: '0-2' }] }
 * recursos: { foto, logo, escudos: [Image] (en el orden de partidos) }
 */
export function dibujarResultadosEscudos(g, datos, recursos) {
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
  if (datos.antetitulo) {
    const a = datos.antetitulo.toUpperCase()
    const t = ajustar(g, a, s => `800 ${s}px ${TEXTO}`, 30, PANEL - 2 * M, 16)
    texto(g, a, centro, 158, `800 ${t}px ${TEXTO}`, AMARILLO, 'center', '1px')
  }
  const titulo = (datos.titulo || '').toUpperCase()
  if (titulo) {
    const t = ajustar(g, titulo, s => `700 ${s}px ${TITULOS}`, 128, PANEL - 2 * M, 56)
    texto(g, titulo, centro, 268, `700 ${t}px ${TITULOS}`, '#ffffff', 'center', '0.5px')
  }

  // Cuadrícula: más columnas cuantos más partidos; la última fila, centrada.
  const lista = (datos.partidos || []).slice(0, 20)
  const n = lista.length
  if (n) {
    const cols = n <= 4 ? 2 : n <= 9 ? 3 : n <= 16 ? 4 : 5
    const filas = Math.ceil(n / cols)
    const hueco = 14
    const arriba = 305, abajo = 1090
    const MG = 30 // la cuadrícula aprovecha casi todo el ancho del panel
    const w = Math.min((PANEL - 2 * MG - hueco * (cols - 1)) / cols, ((abajo - arriba - hueco * (filas - 1)) / filas) / 1.2)
    const h = w * 1.2
    const yIni = arriba + (abajo - arriba - (filas * h + (filas - 1) * hueco)) / 2
    lista.forEach((p, i) => {
      const fila = Math.floor(i / cols)
      const enFila = fila === filas - 1 ? n - fila * cols : cols
      const xIni = centro - (enFila * w + (enFila - 1) * hueco) / 2
      const x = xIni + (i - fila * cols) * (w + hueco)
      const y = yIni + fila * (h + hueco)
      const color = COLOR_RESULTADO[p.resultado] || COLOR_RESULTADO.E
      // Casilla: color del resultado con un brillo suave arriba.
      g.save()
      g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip()
      g.fillStyle = color; g.fillRect(x, y, w, h)
      const brillo = g.createLinearGradient(0, y, 0, y + h)
      brillo.addColorStop(0, 'rgba(255,255,255,0.22)')
      brillo.addColorStop(0.6, 'rgba(255,255,255,0)')
      g.fillStyle = brillo; g.fillRect(x, y, w, h)
      g.restore()
      imagen(g, recursos.escudos?.[i], x + w / 2, y + h * 0.42, w * 0.66)
      const txt = `${p.resultado} | ${p.marcador}`
      const t = ajustar(g, txt, s => `800 ${s}px ${TEXTO}`, Math.round(w * 0.2), w - 14, 12)
      texto(g, txt, x + w / 2, y + h - h * 0.08, `800 ${t}px ${TEXTO}`, p.resultado === 'E' ? AZUL_OSCURO : '#ffffff', 'center') // sobre amarillo, en azul oscuro
    })
  }

  if (hayImagen(recursos.logo)) logoRz(g, recursos.logo, centro - 80, 1115, 160)
  if (datos.explicacion) {
    g.font = `500 22px ${TEXTO}`
    partir(g, datos.explicacion, PANEL - 2 * M).slice(0, 3)
      .forEach((l, i) => texto(g, l, centro, 1235 + i * 30, `500 22px ${TEXTO}`, 'rgba(255,255,255,0.85)', 'center'))
  }
  g.restore()
}
