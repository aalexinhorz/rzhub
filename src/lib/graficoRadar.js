// "Radar" para redes (1080×1350): un jugador (amarillo) contra otro o contra
// la media de su posición (blanco), con las estadísticas acumuladas de
// Flashscore (src/lib/statsAcumuladas.js). Cada eje va de 0 (o del valor
// más bajo, si hay negativos) al mejor de la plantilla en esa estadística.

import { AMARILLO, TEXTO, TITULOS, ajustar, fondoAzul, hayImagen, logoRz, partir, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const M = 60
const CX = ANCHO / 2
const CY = 745
const R = 300

// Card del jugador como en el Lineup: foto sobre degradado azul claro,
// escudo arriba a la izquierda y el nombre corto en una barra azul. El
// borde de fuera, del color del jugador en el radar.
const CARD = { w: 156, h: 196, barra: 34 }
function cardLineup(g, j, img, escudo, x, y, color) {
  const { w, h, barra } = CARD
  g.save()
  g.shadowColor = 'rgba(0,0,0,0.35)'
  g.shadowBlur = 18
  g.shadowOffsetY = 6
  g.beginPath(); g.roundRect(x, y, w, h, 16)
  const fondo = g.createLinearGradient(0, y, 0, y + h)
  fondo.addColorStop(0, '#c8d8f0'); fondo.addColorStop(0.6, '#ffffff')
  g.fillStyle = fondo; g.fill()
  g.restore()
  g.save()
  g.beginPath(); g.roundRect(x, y, w, h, 16); g.clip()
  const altoFoto = h - barra
  const zona = g.createLinearGradient(0, y, 0, y + altoFoto)
  zona.addColorStop(0, '#c8d8f0'); zona.addColorStop(1, '#e8f0fa')
  g.fillStyle = zona; g.fillRect(x, y, w, altoFoto)
  if (hayImagen(img)) {
    // object-fit: cover con object-position 50% 10% (como en el Lineup).
    const s = Math.max(w / img.naturalWidth, altoFoto / img.naturalHeight)
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s
    g.drawImage(img, x + (w - iw) / 2, y + (altoFoto - ih) * 0.1, iw, ih)
  }
  g.fillStyle = '#0B4390'
  g.fillRect(x, y + altoFoto, w, barra)
  g.restore()
  if (hayImagen(escudo)) {
    g.save(); g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 4
    const lado = 34, k = Math.min(lado / escudo.naturalWidth, lado / escudo.naturalHeight)
    g.drawImage(escudo, x + 9, y + 9, escudo.naturalWidth * k, escudo.naturalHeight * k)
    g.restore()
  }
  const corto = j.corto || j.nombre
  const t = ajustar(g, corto, n => `700 ${n}px ${TEXTO}`, 19, w - 14, 11)
  texto(g, corto, x + w / 2, y + h - barra / 2 + t * 0.36, `700 ${t}px ${TEXTO}`, '#ffffff', 'center', '0.3px')
  g.beginPath(); g.roundRect(x - 4, y - 4, w + 8, h + 8, 19)
  g.lineWidth = 4; g.strokeStyle = color; g.stroke()
}

// Bloque de un jugador en la cabecera: su card, el nombre (editable) y los
// minutos. La media no lleva card: el texto va pegado al borde.
function cabecera(g, j, img, escudo, lado, color) {
  if (!j) return
  const conCard = !j.esMedia
  const yCard = 108
  if (conCard) cardLineup(g, j, img, escudo, lado === 'izq' ? M : ANCHO - M - CARD.w, yCard, color)
  const alinear = lado === 'izq' ? 'left' : 'right'
  const hueco = conCard ? CARD.w + 24 : 0
  const x = lado === 'izq' ? M + hueco : ANCHO - M - hueco
  const nombre = (j.titulo || j.nombre).toUpperCase()
  const t = ajustar(g, nombre, s => `700 ${s}px ${TITULOS}`, 112, conCard ? 260 : 400, 46)
  texto(g, nombre, x, 232, `700 ${t}px ${TITULOS}`, color, alinear)
  const sub = j.esMedia ? `${j.subtitulo} · ${j.partidos} jugadores · ${j.minutos}'` : `${j.minutos}' · ${j.partidos} ${j.partidos === 1 ? 'partido' : 'partidos'}`
  texto(g, sub, x, 272, `600 21px ${TEXTO}`, 'rgba(255,255,255,0.75)', alinear)
}

/**
 * datos: { antetitulo, a, b, ejes: [{ etiqueta, va, vb, ta, tb, ra, rb }], pie }
 *   (ra/rb: 0-1 en el eje; ta/tb: texto del valor)
 * recursos: { logo, fotoA, fotoB, escudo }
 */
export function dibujarGraficoRadar(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoAzul(g, ANCHO, ALTO)
  const brillo = g.createRadialGradient(CX, CY, 0, CX, CY, 560)
  brillo.addColorStop(0, 'rgba(0,69,191,0.45)')
  brillo.addColorStop(1, 'rgba(0,69,191,0)')
  g.fillStyle = brillo
  g.fillRect(0, 0, ANCHO, ALTO)

  if (datos.antetitulo) texto(g, datos.antetitulo.toUpperCase(), CX, 74, `800 17px ${TEXTO}`, AMARILLO, 'center', '2.5px')
  cabecera(g, datos.a, recursos.fotoA, recursos.escudo, 'izq', AMARILLO)
  cabecera(g, datos.b, recursos.fotoB, recursos.escudo, 'der', '#ffffff')
  texto(g, 'VS', CX, 246, `700 96px ${TITULOS}`, 'rgba(255,255,255,0.9)', 'center')

  const ejes = datos.ejes || []
  const n = ejes.length
  if (n >= 3) {
    const ang = i => -Math.PI / 2 + (i * 2 * Math.PI) / n
    const punto = (i, r) => [CX + Math.cos(ang(i)) * R * r, CY + Math.sin(ang(i)) * R * r]

    // Rejilla: polígonos al 25, 50, 75 y 100 % y los radios.
    for (const r of [0.25, 0.5, 0.75, 1]) {
      g.beginPath()
      for (let i = 0; i < n; i++) { const [x, y] = punto(i, r); i ? g.lineTo(x, y) : g.moveTo(x, y) }
      g.closePath()
      g.strokeStyle = r === 1 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)'
      g.lineWidth = 2
      g.stroke()
    }
    for (let i = 0; i < n; i++) {
      const [x, y] = punto(i, 1)
      g.beginPath(); g.moveTo(CX, CY); g.lineTo(x, y)
      g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 2; g.stroke()
    }

    const forma = (clave, relleno, borde) => {
      const r = i => Math.max(0.04, Math.min(1, ejes[i][clave] ?? 0))
      g.beginPath()
      for (let i = 0; i < n; i++) { const [x, y] = punto(i, r(i)); i ? g.lineTo(x, y) : g.moveTo(x, y) }
      g.closePath()
      g.fillStyle = relleno; g.fill()
      g.lineJoin = 'round'; g.strokeStyle = borde; g.lineWidth = 4; g.stroke()
      for (let i = 0; i < n; i++) {
        const [x, y] = punto(i, r(i))
        g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fillStyle = borde; g.fill()
      }
    }
    if (datos.b) forma('rb', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.9)')
    forma('ra', 'rgba(255,213,0,0.26)', AMARILLO)

    // Etiquetas: nombre del eje y "A vs B".
    ejes.forEach((e, i) => {
      const c = Math.cos(ang(i)), s = Math.sin(ang(i))
      const x = CX + c * (R + 34)
      const y = CY + s * (R + 34)
      const alinear = c > 0.25 ? 'left' : c < -0.25 ? 'right' : 'center'
      g.font = `600 19px ${TEXTO}`
      const lineas = partir(g, e.etiqueta, 190)
      const altoBloque = lineas.length * 22 + 30
      let y0 = s < -0.6 ? y - altoBloque + 14 : s > 0.6 ? y + 20 : y - altoBloque / 2 + 16
      lineas.forEach((l, k) => texto(g, l, x, y0 + k * 22, `600 19px ${TEXTO}`, 'rgba(255,255,255,0.85)', alinear))
      y0 += lineas.length * 22 + 6
      // Valores: el de A en amarillo, "vs", el de B en blanco.
      const partes = datos.b ? [[e.ta, `800 24px ${TEXTO}`, AMARILLO], [' vs ', `500 19px ${TEXTO}`, 'rgba(255,255,255,0.6)'], [e.tb, `800 24px ${TEXTO}`, '#ffffff']] : [[e.ta, `800 24px ${TEXTO}`, AMARILLO]]
      const anchos = partes.map(([t, f]) => { g.font = f; return g.measureText(t).width })
      const total = anchos.reduce((a, b) => a + b, 0)
      let xv = alinear === 'left' ? x : alinear === 'right' ? x - total : x - total / 2
      partes.forEach(([t, f, col], k) => { texto(g, t, xv, y0, f, col, 'left'); xv += anchos[k] })
    })
  }

  if (datos.pie) {
    g.font = `500 16px ${TEXTO}`
    partir(g, datos.pie, ANCHO - 2 * M).forEach((l, k) => texto(g, l, CX, 1198 + k * 21, `500 16px ${TEXTO}`, 'rgba(255,255,255,0.55)', 'center'))
  }
  if (recursos.logo) logoRz(g, recursos.logo, CX - 65, 1256, 130)
  g.restore()
}
