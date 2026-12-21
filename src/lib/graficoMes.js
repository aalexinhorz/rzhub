// "Mes" (1080×1350, réplica del calendario mensual del FC Barcelona): foto a
// toda página, el mes enorme en el centro y, debajo, los partidos en una
// rejilla de 3 columnas: cuadro con el escudo del rival y la franja de la
// competición, el día grande (con * si la fecha u hora está por confirmar),
// el día de la semana y casa/fuera. Notas al pie y el escudo abajo.

import { imagen } from './graficosTexto'
import { siluetaBlanca } from './graficosComun'
import { TEXTO, TITULOS, fondoLiso, fotoEn, logoArriba, tamPorCap, texto, veloVertical } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
// Logo de la competición liso del color que se pida, centrado en (cx, cy) con alto h.
function logoLisoEn(g, img, cx, cy, h, color) {
  const w = Math.min(LADO - 20, (h * img.naturalWidth) / img.naturalHeight)
  const hh = (w * img.naturalHeight) / img.naturalWidth
  const c = siluetaBlanca(img, Math.round(w * 3), Math.round(hh * 3))
  if (color !== '#ffffff') {
    const t = document.createElement('canvas'); t.width = c.width; t.height = c.height
    const x = t.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, t.width, t.height)
    g.drawImage(t, cx - w / 2, cy - hh / 2, w, hh)
  } else g.drawImage(c, cx - w / 2, cy - hh / 2, w, hh)
}
const COLS = [135, 410, 686], TOP0 = 850, PASO = 170, LADO = 112, CAJA = 95, FRANJA = 30

/**
 * datos: { mes, partidos: [{ dia, semana, sede, asterisco, comp }], notas, fondo, velo, ajusteFoto }
 * recursos: { foto, logo, escudoClub, escudos: [img], logos: { liga, copa } }
 */
export function dibujarMes(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 85)) / 100
  veloVertical(g, 0, ANCHO, 280, 860, o, datos.fondo)
  logoArriba(g, recursos.logo, 46, 42, 60)

  // El mes, enorme y centrado.
  if (datos.mes) {
    const t = tamPorCap(g, 700, TITULOS, 205)
    g.save()
    texto(g, datos.mes.toUpperCase(), 540, 795, `700 ${t}px ${TITULOS}`, '#ffffff', 'center', '2px')
    g.restore()
  }

  const ps = (datos.partidos || []).slice(0, 9)
  const fDia = `700 ${tamPorCap(g, 700, TITULOS, 60)}px ${TITULOS}`
  const fAst = `800 ${tamPorCap(g, 800, TEXTO, 30)}px ${TEXTO}`
  const fSem = `500 ${tamPorCap(g, 500, TEXTO, 15)}px ${TEXTO}`
  const fSede = `400 ${tamPorCap(g, 400, TEXTO, 15)}px ${TEXTO}`
  ps.forEach((p, i) => {
    const x = COLS[i % 3], top = TOP0 + Math.floor(i / 3) * PASO
    // En casa: cuadro azul; fuera: cuadro amarillo. La franja, siempre azul oscuro.
    const casa = p.sede === 'Casa'
    const gr = g.createLinearGradient(x, top, x + LADO, top + CAJA)
    if (casa) { gr.addColorStop(0, '#1f55c4'); gr.addColorStop(1, '#0b2a7c') } else { gr.addColorStop(0, '#ffd84a'); gr.addColorStop(1, '#f2b800') }
    g.fillStyle = gr
    g.fillRect(x, top, LADO, CAJA)
    g.fillStyle = '#061640'
    g.fillRect(x, top + CAJA, LADO, FRANJA)
    imagen(g, recursos.escudos?.[i], x + LADO / 2, top + CAJA / 2, 66)
    const lc = recursos.logos?.[p.comp]
    if (lc?.naturalWidth) logoLisoEn(g, lc, x + LADO / 2, top + CAJA + FRANJA / 2, 20, '#ffffff')
    // Día, día de la semana y casa/fuera.
    const xt = x + LADO + 14
    g.font = fDia
    const wDia = g.measureText(p.dia).width
    texto(g, p.dia, xt, top + 62, fDia, '#ffffff', 'left')
    if (p.asterisco) texto(g, '*', xt + wDia + 4, top + 34, fAst, '#ffffff', 'left')
    texto(g, String(p.semana || '').toUpperCase(), xt, top + 96, fSem, '#ffffff', 'left', '0.5px')
    texto(g, p.sede || '', xt, top + 122, fSede, 'rgba(255,255,255,0.78)', 'left')
  })

  // Notas al pie (abajo a la derecha) y el escudo del club abajo en el centro.
  const notas = String(datos.notas || '').split('\n').map(l => l.trim()).filter(Boolean)
  const fn = `500 ${tamPorCap(g, 500, TEXTO, 11.5)}px ${TEXTO}`
  notas.forEach((l, i) => texto(g, l.toUpperCase(), 690, 1222 + i * 22, fn, '#ffffff', 'left', '0.3px'))
  imagen(g, recursos.escudoClub, 540, 1262, 84)
  g.restore()
}
