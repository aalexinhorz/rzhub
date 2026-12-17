// "Portada 2" (1080×1350): foto a toda página que se funde en azul abajo,
// pastilla amarilla, título en Humane centrado (los renglones entre
// *asteriscos* van en una caja amarilla con letra azul), subtítulo, una
// rayita amarilla y, abajo del todo, el logo (con la flecha a la derecha).

import { encajeEn } from './graficosComun'
import { AMARILLO, TEXTO, TITULOS, hayImagen, partir, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
const M = 77
const AZUL_TEXTO = '#0b2a86' // el azul de la letra dentro de la caja amarilla
const ANCHO_TITULO = ANCHO - 2 * M - 20

// Renglones del título: "Pau Sans y la\n*Vuelta al once*".
function renglones(t) {
  return String(t || '').toUpperCase().split('\n').map(l => l.trim()).filter(Boolean).slice(0, 4)
    .map(l => ({ t: l.replace(/\*/g, '').trim(), caja: /^\*.*\*$/.test(l) }))
}

/**
 * datos: { etiqueta, conEtiqueta, titulo, subtitulo, flecha (bool), credito, ajusteFoto, velo (0-100) }
 * recursos: { foto, logo }
 */
export function dibujarPortada2(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  const fondo = g.createLinearGradient(0, 0, 0, ALTO)
  fondo.addColorStop(0, '#0a2a7c')
  fondo.addColorStop(1, '#0b2f96')
  g.fillStyle = fondo
  g.fillRect(0, 0, ANCHO, ALTO)
  if (hayImagen(recursos.foto)) {
    const { zoom = 1, dx = 0, dy = 0 } = datos.ajusteFoto || {}
    const e = encajeEn(recursos.foto, ZONA_FOTO, zoom, dx, dy)
    g.drawImage(recursos.foto, e.x, e.y, e.w, e.h)
  }
  // La foto se funde en azul de la mitad para abajo (y una luz blanca arriba).
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  const abajo = g.createLinearGradient(0, ALTO * 0.34, 0, ALTO * 0.72)
  abajo.addColorStop(0, 'rgba(10,40,130,0)')
  abajo.addColorStop(0.5, `rgba(10,40,130,${0.9 * o})`)
  abajo.addColorStop(1, `rgba(10,40,135,${o})`)
  g.fillStyle = abajo
  g.fillRect(0, 0, ANCHO, ALTO)
  const arriba = g.createLinearGradient(0, 0, 0, 200)
  arriba.addColorStop(0, 'rgba(255,255,255,0.35)')
  arriba.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = arriba
  g.fillRect(0, 0, ANCHO, 200)

  // Logo abajo del todo, centrado, dentro de la zona segura de Instagram
  // (que no lo tapen los botones ni el recorte 3:4 de la cuadrícula del perfil).
  const logo = recursos.logo
  const LOGO_H = 52, LOGO_Y = ALTO - 84 - LOGO_H
  if (hayImagen(logo)) {
    const w = (LOGO_H * logo.naturalWidth) / logo.naturalHeight
    g.drawImage(logo, ANCHO / 2 - w / 2, LOGO_Y, w, LOGO_H)
  }
  if (datos.credito) {
    g.save()
    g.translate(ANCHO - 30, 560)
    g.rotate(-Math.PI / 2)
    texto(g, `FOTO: ${datos.credito.toUpperCase()}`, 0, 0, `600 14px ${TEXTO}`, 'rgba(255,255,255,0.75)', 'left', '1px')
    g.restore()
  }

  // Rayita amarilla centrada sobre el logo y flecha a la derecha, a su altura.
  g.fillStyle = AMARILLO
  g.fillRect(ANCHO / 2 - 42, LOGO_Y - 52, 85, 12)
  if (datos.flecha !== false) {
    g.save()
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'
    const y = LOGO_Y + LOGO_H / 2, x1 = ANCHO - M - 63, x2 = ANCHO - M
    g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y)
    g.moveTo(x2 - 22, y - 21); g.lineTo(x2, y); g.lineTo(x2 - 22, y + 21)
    g.stroke()
    g.restore()
  }

  // De abajo arriba: subtítulo, título y pastilla.
  let y = LOGO_Y - 100
  if (datos.subtitulo) {
    g.font = `400 32px ${TEXTO}`
    const ls = partir(g, datos.subtitulo, ANCHO - 2 * M - 40).slice(0, 2)
    y -= (ls.length - 1) * 42
    ls.forEach((l, i) => texto(g, l, ANCHO / 2, y + i * 42, `400 32px ${TEXTO}`, '#ffffff', 'center'))
    y -= 70
  } else y -= 20

  const lineas = renglones(datos.titulo)
  // Título en Humane Bold. Cada renglón, lo más grande posible hasta su
  // altura de mayúscula (la caja, más).
  g.font = `700 100px ${TITULOS}`
  const mayus100 = g.measureText('H').actualBoundingBoxAscent
  const tam = lineas.map(l => {
    const max = Math.round(((l.caja ? 166 : 150) / mayus100) * 100)
    g.font = `700 ${max}px ${TITULOS}`
    const w = g.measureText(l.t).width + (l.caja ? 40 : 0)
    return w > ANCHO_TITULO ? Math.floor(max * ANCHO_TITULO / w) : max
  })
  const PAD_Y = 20, PAD_X = 18, HUECO = 20
  for (let i = lineas.length - 1; i >= 0; i--) {
    const l = lineas[i]
    const mayus = (mayus100 * tam[i]) / 100
    const fuente = `700 ${tam[i]}px ${TITULOS}`
    if (l.caja) {
      g.font = fuente
      const w = g.measureText(l.t).width
      const base = y - PAD_Y
      g.fillStyle = AMARILLO
      g.fillRect(ANCHO / 2 - w / 2 - PAD_X, base - mayus - PAD_Y, w + 2 * PAD_X, mayus + 2 * PAD_Y)
      texto(g, l.t, ANCHO / 2, base, fuente, AZUL_TEXTO, 'center')
      y = base - mayus - PAD_Y - HUECO
    } else {
      texto(g, l.t, ANCHO / 2, y, fuente, '#ffffff', 'center')
      y -= mayus + HUECO
    }
  }

  // Pastilla, con sitio para las tildes del primer renglón.
  if (datos.etiqueta && datos.conEtiqueta !== false) {
    const t = datos.etiqueta.toUpperCase()
    g.font = `800 26px ${TEXTO}`
    const w = g.measureText(t).width + 72
    const h = 60
    const yP = y - 30 - h
    g.fillStyle = AMARILLO
    g.beginPath(); g.roundRect(ANCHO / 2 - w / 2, yP, w, h, h / 2); g.fill()
    texto(g, t, ANCHO / 2, yP + 40, `800 26px ${TEXTO}`, AZUL_TEXTO, 'center')
  }
  g.restore()
}
