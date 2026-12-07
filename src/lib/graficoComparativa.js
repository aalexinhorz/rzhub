// "Comparativa" para redes (1080×1350, 4:5), con el estilo de RZ Hub: fondo
// azul marino, cifras enormes en Humane, amarillo y blanco. Dos cifras
// enfrentadas (izquierda y derecha) con un detalle al lado ("0G+4A",
// "27PJ"), una pastilla y una línea de texto; en el centro "VS" con escudos
// o tarjetas de jugador. Arriba el logo, un antetítulo y el título; abajo la
// foto, que se funde con el azul, y la etiqueta de sección.

import { encajeEn } from './graficosComun'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, creditoVertical, fondoAzul, hayImagen, imagen, logoRz, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const Y_FOTO = 600
export const ZONA_FOTO = { x: 0, y: Y_FOTO, w: ANCHO, h: ALTO - Y_FOTO }
export const COLORES = {
  amarillo: { nombre: 'Amarillo', color: AMARILLO },
  blanco: { nombre: 'Blanco', color: '#ffffff' },
  celeste: { nombre: 'Celeste', color: '#7fb2ff' },
}
const colorDe = c => COLORES[c]?.color || AMARILLO
const BLANCO_SUAVE = 'rgba(255,255,255,0.85)'

function pastilla(g, t, cx, y, color, anchoMax) {
  if (!t) return
  const fuente = tam => `800 ${tam}px ${TEXTO}`
  const txt = t.toUpperCase()
  const tam = ajustar(g, txt, fuente, 32, anchoMax - 40, 18)
  g.font = fuente(tam)
  const w = Math.min(anchoMax, g.measureText(txt).width + 44)
  g.fillStyle = color
  g.beginPath(); g.roundRect(cx - w / 2, y, w, 52, 6); g.fill()
  texto(g, txt, cx, y + 26 + tam * 0.36, fuente(tam), AZUL_OSCURO, 'center', '0.5px')
}

function linea(g, t, cx, y, anchoMax) {
  if (!t) return
  const fuente = tam => `700 ${tam}px ${TITULOS}`
  const txt = t.toUpperCase()
  const tam = ajustar(g, txt, fuente, 64, anchoMax, 30)
  texto(g, txt, cx, y, fuente(tam), '#ffffff', 'center', '1px')
}

// Tarjeta de jugador: foto sobre azul y el nombre en una franja del color.
function tarjeta(g, jugador, cx, cy, color) {
  const w = 126, h = 156, x = cx - w / 2, y = cy - h / 2
  g.save()
  g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 18; g.shadowOffsetY = 6
  g.fillStyle = '#0a3a9a'
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill()
  g.restore()
  g.save()
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.clip()
  const fondoT = g.createLinearGradient(0, y, 0, y + h)
  fondoT.addColorStop(0, '#1453c4'); fondoT.addColorStop(1, '#06265f')
  g.fillStyle = fondoT; g.fillRect(x, y, w, h)
  if (hayImagen(jugador.foto)) {
    const f = jugador.foto
    const s = Math.max((w - 10) / f.naturalWidth, (h - 32) / f.naturalHeight)
    g.drawImage(f, cx - f.naturalWidth * s / 2, y + h - 32 - f.naturalHeight * s, f.naturalWidth * s, f.naturalHeight * s)
  }
  g.fillStyle = color
  g.fillRect(x, y + h - 32, w, 32)
  const fuente = tam => `800 ${tam}px ${TEXTO}`
  const nombre = (jugador.nombre || '').toUpperCase()
  const tam = ajustar(g, nombre, fuente, 16, w - 12, 10)
  texto(g, nombre, cx, y + h - 10, fuente(tam), AZUL_OSCURO, 'center', '0.5px')
  g.restore()
  g.strokeStyle = color; g.lineWidth = 2
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.stroke()
}

function lado(g, d, r, izq, conImagenes, yBase) {
  const color = colorDe(d.color)
  const cx = izq ? 280 : 800
  const cxNum = conImagenes ? (izq ? 245 : 835) : cx
  const numero = String(d.numero ?? '')
  const fuenteNum = tam => `700 ${tam}px ${TITULOS}`
  const tamNum = ajustar(g, numero, fuenteNum, 290, conImagenes ? 250 : 400, 120)
  texto(g, numero, cxNum, yBase, fuenteNum(tamNum), color, 'center', '0px')
  if (d.detalle) {
    g.font = fuenteNum(tamNum)
    const anchoNum = g.measureText(numero).width
    const fDet = tam => `700 ${tam}px ${TEXTO}`
    const xDet = izq ? cxNum - anchoNum / 2 - 16 : cxNum + anchoNum / 2 + 16
    const espacio = izq ? xDet - 40 : ANCHO - 40 - xDet
    const tam = ajustar(g, d.detalle, fDet, 32, Math.max(60, espacio), 16)
    texto(g, d.detalle, xDet, yBase - 80, fDet(tam), BLANCO_SUAVE, izq ? 'right' : 'left')
  }
  const anchoTexto = 440
  if (d.orden === 'linea') {
    linea(g, d.linea, cx, yBase + 66, anchoTexto)
    pastilla(g, d.pastilla, cx, yBase + 86, color, anchoTexto)
  } else {
    pastilla(g, d.pastilla, cx, yBase + 22, color, anchoTexto)
    linea(g, d.linea, cx, yBase + 132, anchoTexto)
  }
  const xImg = izq ? 425 : 655
  const yImg = yBase - 95
  if (d.imagen === 'escudo' && hayImagen(r.escudo)) imagen(g, r.escudo, xImg, yImg, 124)
  if (d.imagen === 'jugador' && r.jugador) tarjeta(g, r.jugador, xImg, yImg, color)
}

function foto(g, datos, recursos) {
  const { x, y, w, h } = ZONA_FOTO
  if (hayImagen(recursos.foto)) {
    g.save()
    g.beginPath(); g.rect(x, y, w, h); g.clip()
    const a = datos.ajusteFoto || {}
    const e = encajeEn(recursos.foto, ZONA_FOTO, a.zoom, a.dx, a.dy)
    g.drawImage(recursos.foto, e.x, e.y, e.w, e.h)
    g.restore()
  }
  if (!hayImagen(recursos.foto)) return
  // La foto se funde con el azul del fondo (el de fondoAzul a esa altura) y se
  // oscurece abajo para la etiqueta.
  const arriba = g.createLinearGradient(0, y, 0, y + 300)
  arriba.addColorStop(0, 'rgba(0,33,93,1)'); arriba.addColorStop(0.15, 'rgba(0,33,93,0.9)'); arriba.addColorStop(1, 'rgba(0,33,93,0)')
  g.fillStyle = arriba; g.fillRect(x, y, w, 300)
  const abajo = g.createLinearGradient(0, ALTO - 260, 0, ALTO)
  abajo.addColorStop(0, 'rgba(1,25,71,0)'); abajo.addColorStop(1, 'rgba(1,25,71,0.9)')
  g.fillStyle = abajo; g.fillRect(x, ALTO - 260, w, 260)
}

export function dibujarComparativa(g, datos, recursos) {
  fondoAzul(g, ANCHO, ALTO)
  foto(g, datos, recursos)

  logoRz(g, recursos.logo, ANCHO / 2 - 90, 44, 180)
  let y = 170
  if (datos.antetitulo) {
    const f = tam => `500 ${tam}px ${TEXTO}`
    texto(g, datos.antetitulo, ANCHO / 2, y, f(ajustar(g, datos.antetitulo, f, 26, 880, 16)), BLANCO_SUAVE, 'center')
    y += 20
  }
  if (datos.titulo) {
    const f = tam => `700 ${tam}px ${TITULOS}`
    const t = datos.titulo.toUpperCase()
    const tam = ajustar(g, t, f, 120, 960, 50)
    texto(g, t, ANCHO / 2, y + tam * 0.78, f(tam), AMARILLO, 'center', '1px')
    y += tam * 0.78
  }

  const yBase = Math.max(y + 250, 460)
  const conImagenes = [datos.izq, datos.der].some(d => d.imagen && d.imagen !== 'ninguna')
  lado(g, datos.izq, recursos.izq || {}, true, conImagenes, yBase)
  lado(g, datos.der, recursos.der || {}, false, conImagenes, yBase)
  texto(g, datos.vs || 'VS', ANCHO / 2, yBase - 70, `700 96px ${TITULOS}`, '#ffffff', 'center')

  // Etiqueta de sección abajo, como en el resto de plantillas.
  if (datos.seccion) {
    g.font = `800 22px ${TEXTO}`
    const t = datos.seccion.toUpperCase()
    const w = g.measureText(t).width + 30 + 16
    const x0 = ANCHO / 2 - w / 2
    g.fillStyle = AMARILLO; g.fillRect(x0, ALTO - 74, 30, 7)
    texto(g, t, x0 + 46, ALTO - 62, `800 22px ${TEXTO}`, '#ffffff', 'left', '1px')
  }
  if (datos.nota) texto(g, datos.nota, ANCHO / 2, ALTO - 26, `500 22px ${TEXTO}`, BLANCO_SUAVE, 'center')
  creditoVertical(g, datos.credito, ANCHO - 30, ALTO - 120)
}
