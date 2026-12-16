// "Los datos del partido" (1080×1350): portada del carrusel de datos de un
// partido. Título amarillo a la izquierda con el crédito de la foto debajo,
// dos bloques de color con los escudos (local a la izquierda) y el logo de la
// competición entre ellos, la foto con las esquinas de arriba redondeadas, la
// pastilla "Desliza para descubrirlo →" y el logo de RZ Hub abajo.

import { encajeEn } from './graficosComun'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, hayImagen, imagen, logoRz, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 0, y: 412, w: ANCHO, h: 792 }
const M = 92
const BLOQUE = { w: 170, y: 72, h: 340 }

/**
 * datos: { titulo ("Los datos\ndel partido"), credito, pastilla ("*Desliza* para descubrirlo"),
 *          colorLocal, colorVisitante, ajusteFoto }
 * recursos: { foto, logo, escudoLocal, escudoVisitante, logoCompeticion }
 */
export function dibujarPortadaDatos(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  const fondo = g.createLinearGradient(0, 0, ANCHO, ALTO)
  fondo.addColorStop(0, '#0a3fae')
  fondo.addColorStop(0.55, '#012a78')
  fondo.addColorStop(1, AZUL_OSCURO)
  g.fillStyle = fondo
  g.fillRect(0, 0, ANCHO, ALTO)

  // Bloques de color con los escudos, que llegan hasta la foto.
  const xLocal = 530, xVisit = ANCHO - 94 - BLOQUE.w
  const bloque = (x, color, escudo) => {
    g.fillStyle = color || '#0045bf'
    g.beginPath(); g.roundRect(x, BLOQUE.y, BLOQUE.w, BLOQUE.h + 30, [26, 26, 0, 0]); g.fill()
    imagen(g, escudo, x + BLOQUE.w / 2, BLOQUE.y + 102, 124)
  }
  bloque(xLocal, datos.colorLocal, recursos.escudoLocal)
  bloque(xVisit, datos.colorVisitante, recursos.escudoVisitante)
  imagen(g, recursos.logoCompeticion, (xLocal + BLOQUE.w + xVisit) / 2, BLOQUE.y + 140, 66)

  // Título: una línea por renglón.
  const lineas = (datos.titulo || '').toUpperCase().split('\n').filter(Boolean).slice(0, 3)
  const anchoTit = xLocal - M - 30
  const tam = Math.min(...lineas.map(l => ajustar(g, l, s => `700 ${s}px ${TITULOS}`, 170, anchoTit, 70)), 170)
  const salto = tam * 0.82
  const yUlt = 352
  lineas.forEach((l, i) => texto(g, l, M, yUlt - (lineas.length - 1 - i) * salto, `700 ${tam}px ${TITULOS}`, AMARILLO, 'left', '0.5px'))
  // "FOTO:" siempre, en Archivo light, y el nombre que se escriba en semibold
  // (si se escribe con "Foto:" delante, no se repite).
  const nombre = (datos.credito || '').replace(/^\s*foto\s*:?\s*/i, '').trim().toUpperCase()
  const f1 = `300 21px ${TEXTO}`, f2 = `600 21px ${TEXTO}`
  texto(g, 'FOTO:', M, 388, f1, '#ffffff')
  g.font = f1
  if (nombre) texto(g, nombre, M + g.measureText('FOTO: ').width, 388, f2, '#ffffff')

  // Foto con las esquinas de arriba redondeadas.
  const z = ZONA_FOTO
  g.save()
  g.beginPath(); g.roundRect(z.x, z.y, z.w, z.h, [44, 44, 0, 0])
  g.fillStyle = '#0b2a6b'; g.fill()
  g.clip()
  if (hayImagen(recursos.foto)) {
    const { zoom = 1, dx = 0, dy = 0 } = datos.ajusteFoto || {}
    const e = encajeEn(recursos.foto, z, zoom, dx, dy)
    g.drawImage(recursos.foto, e.x, e.y, e.w, e.h)
  }
  g.restore()

  // Pastilla: lo que va entre *asteriscos*, en negrita.
  if (datos.pastilla) {
    const trozos = datos.pastilla.split('*').map((t, i) => [t, i % 2 === 1]).filter(t => t[0])
    const f = neg => `${neg ? 800 : 500} 40px ${TEXTO}`
    const flecha = 44
    let w = 0
    for (const [t, neg] of trozos) { g.font = f(neg); w += g.measureText(t).width }
    const ancho = w + flecha + 26 + 84
    const x0 = ANCHO / 2 - ancho / 2, y0 = 1106, alto = 66
    g.fillStyle = AMARILLO
    g.beginPath(); g.roundRect(x0, y0, ancho, alto, alto / 2); g.fill()
    let x = x0 + 42
    for (const [t, neg] of trozos) {
      texto(g, t, x, y0 + 46, f(neg), AZUL_OSCURO)
      g.font = f(neg); x += g.measureText(t).width
    }
    // Flecha →
    const xf = x + 16, yf = y0 + alto / 2
    g.save()
    g.strokeStyle = AZUL_OSCURO; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(xf, yf); g.lineTo(xf + 30, yf)
    g.moveTo(xf + 18, yf - 12); g.lineTo(xf + 30, yf); g.lineTo(xf + 18, yf + 12)
    g.stroke()
    g.restore()
  }

  // Abajo: franja oscura con el logo.
  g.fillStyle = AZUL_OSCURO
  g.fillRect(0, z.y + z.h, ANCHO, ALTO - z.y - z.h)
  if (hayImagen(recursos.logo)) logoRz(g, recursos.logo, ANCHO / 2 - 75, 1250, 150)
  g.restore()
}
