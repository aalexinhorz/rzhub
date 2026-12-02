// "Dónde verlo" para redes (1080×1350, 4:5), sin foto: todo gráfico.
// Arriba el título en grande; en medio los escudos con el día y la hora
// entre ellos; abajo, en tarjetas grandes, los canales donde se ve el
// partido, una línea opcional (radio u otros) y la invitación a la Porra
// (rzhub.es/porra).

import { casilla } from './graficoRival'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, imagen, logoRz, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const M = 60
const FONDO = '#002261'
const ANCHO_UTIL = ANCHO - 2 * M

// "Movistar+, Orange, FootballClub y FanPlay TV" → ['Movistar+', 'Orange', 'FootballClub', 'FanPlay TV']
export const separarCanales = tv => (tv || '').split(/\s*(?:,|\by\b|\/|·)\s*/).map(c => c.trim()).filter(Boolean)

function pastilla(g, t, cx, y, alto, fuente, fondo, tinta, espaciado) {
  g.font = fuente
  if ('letterSpacing' in g) g.letterSpacing = espaciado
  const w = g.measureText(t).width + alto * 0.9
  if ('letterSpacing' in g) g.letterSpacing = '0px'
  g.fillStyle = fondo
  g.beginPath(); g.roundRect(cx - w / 2, y, w, alto, alto / 2); g.fill()
  texto(g, t, cx + 1, y + alto * 0.68, fuente, tinta, 'center', espaciado)
}

function triangulo(g, cx, cy, r) {
  g.fillStyle = AMARILLO
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill()
  g.fillStyle = AZUL_OSCURO
  const t = r * 0.42
  g.beginPath()
  g.moveTo(cx - t * 0.7, cy - t)
  g.lineTo(cx + t * 1.05, cy)
  g.lineTo(cx - t * 0.7, cy + t)
  g.closePath()
  g.fill()
}

/**
 * datos: { titulo, local, visitante, competicion, fecha, hora, canales: [..], etiquetaCanales, extra, cierre, credito, ajusteFoto }
 * recursos: { foto, logo, escudoLocal, escudoVisitante, logoCompeticion }
 */
export function dibujarDondeVer(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'

  // Fondo: el azul de siempre (como Horario).
  const fondo = g.createLinearGradient(0, 0, 0, ALTO)
  fondo.addColorStop(0, FONDO)
  fondo.addColorStop(1, AZUL_OSCURO)
  g.fillStyle = fondo
  g.fillRect(0, 0, ANCHO, ALTO)

  // Cabecera: competición en pastilla y logo.
  logoRz(g, recursos.logo, ANCHO - M - 120, 40, 120, true)
  if (datos.competicion) {
    const comp = datos.competicion.toUpperCase()
    g.font = `700 18px ${TEXTO}`
    if ('letterSpacing' in g) g.letterSpacing = '2.5px'
    const w = g.measureText(comp).width + 40
    if ('letterSpacing' in g) g.letterSpacing = '0px'
    pastilla(g, comp, M + w / 2, 54, 44, `700 18px ${TEXTO}`, AMARILLO, AZUL_OSCURO, '2.5px')
  }

  // Título.
  const [t1, t2] = (datos.titulo || '¿Dónde ver | el partido?').split('|').map(t => t.trim().toUpperCase())
  const tt = Math.min(ajustar(g, t1 || '', n => `700 ${n}px ${TITULOS}`, 150, ANCHO_UTIL, 60), ajustar(g, t2 || '', n => `700 ${n}px ${TITULOS}`, 150, ANCHO_UTIL, 60))
  texto(g, t1 || '', ANCHO / 2, 246, `700 ${tt}px ${TITULOS}`, '#ffffff', 'center', '2px')
  if (t2) texto(g, t2, ANCHO / 2, 246 + tt * 0.92, `700 ${tt}px ${TITULOS}`, AMARILLO, 'center', '2px')

  // Escudos con el día y la hora en medio.
  const lado = 168
  const yEsc = 418
  const xL = M + 10
  const xV = ANCHO - M - 10 - lado
  casilla(g, recursos.escudoLocal, xL, yEsc, lado, datos.local === 'Real Zaragoza')
  casilla(g, recursos.escudoVisitante, xV, yEsc, lado, datos.visitante === 'Real Zaragoza')
  const nombre = (n, cx) => {
    const t = (n || '').toUpperCase()
    const tn = ajustar(g, t, k => `700 ${k}px ${TEXTO}`, 22, lado + 60, 14)
    texto(g, t, cx, yEsc + lado + 40, `700 ${tn}px ${TEXTO}`, '#ffffff', 'center', '1px')
  }
  nombre(datos.local, xL + lado / 2)
  nombre(datos.visitante, xV + lado / 2)
  const anchoMedio = xV - (xL + lado) - 40
  if (datos.fecha) {
    const f = datos.fecha.toUpperCase()
    const tf = ajustar(g, f, n => `700 ${n}px ${TEXTO}`, 26, anchoMedio, 16)
    texto(g, f, ANCHO / 2, yEsc + 34, `700 ${tf}px ${TEXTO}`, '#ffffff', 'center', '1.5px')
  }
  if (datos.hora) {
    g.save()
    g.shadowColor = 'rgba(0,0,0,0.3)'
    g.shadowBlur = 24
    texto(g, datos.hora, ANCHO / 2, yEsc + 150, `700 128px ${TITULOS}`, AMARILLO, 'center', '3px')
    g.restore()
  } else {
    texto(g, 'HORA POR CONFIRMAR', ANCHO / 2, yEsc + 110, `700 22px ${TEXTO}`, AMARILLO, 'center', '2px')
  }
  if (recursos.logoCompeticion) imagen(g, recursos.logoCompeticion, ANCHO / 2, yEsc + lado + 30, 46)

  // Canales.
  const canales = (datos.canales || []).slice(0, 5)
  // Hueco de y=690 a 1180 (1150 con línea extra): rótulo y tarjetas, centrados juntos.
  const hueco = datos.extra ? 460 : 490
  const gap = 14
  const n = Math.max(canales.length, 1)
  const h = Math.min(n === 1 ? 170 : 130, (hueco - 44 - gap * (n - 1)) / n)
  const total = 44 + h * canales.length + gap * Math.max(canales.length - 1, 0)
  const yEtiqueta = 690 + (hueco - total) / 2 + 18
  texto(g, (datos.etiquetaCanales || 'En televisión').toUpperCase(), ANCHO / 2, yEtiqueta, `700 18px ${TEXTO}`, AMARILLO, 'center', '4px')
  if (canales.length) {
    const y0 = yEtiqueta + 26
    canales.forEach((c, i) => {
      const y = y0 + i * (h + gap)
      g.fillStyle = 'rgba(255,255,255,0.08)'
      g.strokeStyle = 'rgba(255,255,255,0.18)'
      g.lineWidth = 1.5
      g.beginPath(); g.roundRect(M, y, ANCHO_UTIL, h, Math.min(24, h / 2)); g.fill(); g.stroke()
      const r = h * 0.3
      triangulo(g, M + 28 + r, y + h / 2, r)
      const n = c.toUpperCase()
      const tn = ajustar(g, n, k => `700 ${k}px ${TITULOS}`, Math.round(h * 0.78), ANCHO_UTIL - (56 + 2 * r) - 30, 28)
      texto(g, n, M + 56 + 2 * r, y + h / 2 + tn * 0.36, `700 ${tn}px ${TITULOS}`, '#ffffff', 'left', '1px')
    })
  }

  // Línea extra (radio, etc.).
  if (datos.extra) {
    const t = ajustar(g, datos.extra, n => `600 ${n}px ${TEXTO}`, 24, ANCHO_UTIL, 16)
    texto(g, datos.extra, ANCHO / 2, 1212, `600 ${t}px ${TEXTO}`, 'rgba(255,255,255,0.85)', 'center')
  }

  // Cierre.
  const cierre = (datos.cierre ?? 'Haz tu predicción en rzhub.es/porra').toUpperCase()
  if (cierre) pastilla(g, cierre, ANCHO / 2, 1250, 48, `700 20px ${TEXTO}`, AMARILLO, AZUL_OSCURO, '2px')
  g.restore()
}
