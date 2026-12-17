// "Minuto a minuto" (1080×1350): tres franjas de 446 px separadas por una
// línea blanca, cada una con su foto, el minuto enorme en Humane (amarillo)
// y debajo el marcador en una caja: escudo, "2 - 1" (el gol que entra, en
// amarillo) y escudo. Medidas de la referencia.

import { imagen } from './graficosTexto'
import { AMARILLO, TEXTO, TITULOS, fondoLiso, fotoEn, logoArriba, rgbFondo, tamPorCap, texto, textoAjustado, veloHorizontal } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
const ALTO_FRANJA = 446, PASO_FRANJA = 452
export const zonaFranja = i => ({ x: 0, y: i * PASO_FRANJA, w: ANCHO, h: ALTO_FRANJA })

/**
 * datos: { filas: [{ minuto, golesLocal, golesVisitante, marca ('local' | 'visitante'), ajusteFoto }] (3),
 *          local, visitante (nombres de equipo), fondo, velo }
 * recursos: { fotos: [img, img, img], escudoLocal, escudoVisitante, logo }
 */
export function dibujarMinutos(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, ANCHO, ALTO) // las líneas blancas entre franjas
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  const tamMin = tamPorCap(g, 700, TITULOS, 191)
  const tamMarcador = tamPorCap(g, 800, TEXTO, 45)
  const filas = (datos.filas || []).slice(0, 3)
  for (let i = 0; i < 3; i++) {
    const f = filas[i] || {}
    const z = zonaFranja(i)
    fotoEn(g, recursos.fotos?.[i], z, f.ajusteFoto, datos.fondo)
    g.save()
    g.beginPath(); g.rect(z.x, z.y, z.w, z.h); g.clip()
    veloHorizontal(g, 380, 1000, z.y, z.h, o, datos.fondo)
    g.restore()
    const top = z.y
    // Minuto, centrado en x = 830.
    if (f.minuto) textoAjustado(g, String(f.minuto), 830, top + 258, 700, TITULOS, tamMin, 440, AMARILLO, 'center')
    // Caja del marcador.
    const bx = 620, by = top + 296, bw = 403, bh = 100
    g.fillStyle = `rgba(${rgbFondo(datos.fondo)},0.55)`
    g.beginPath(); g.roundRect(bx, by, bw, bh, 4); g.fill()
    g.fillStyle = 'rgba(0,0,0,0.25)'
    g.fillRect(740, by, 165, bh)
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1.5
    g.beginPath(); g.roundRect(bx, by, bw, bh, 4); g.stroke()
    g.beginPath(); g.moveTo(740, by); g.lineTo(740, by + bh); g.moveTo(905, by); g.lineTo(905, by + bh); g.stroke()
    imagen(g, recursos.escudoLocal, 680, by + bh / 2, 72)
    imagen(g, recursos.escudoVisitante, 964, by + bh / 2, 72)
    // "2 - 1": el número del equipo que marca, en amarillo.
    const fuente = `800 ${tamMarcador}px ${TEXTO}`
    const partes = [[String(f.golesLocal ?? ''), f.marca === 'local'], [' - ', false], [String(f.golesVisitante ?? ''), f.marca !== 'local']]
    g.font = fuente
    const anchos = partes.map(([t]) => g.measureText(t).width)
    let x = 822.5 - anchos.reduce((s, a) => s + a, 0) / 2
    partes.forEach(([t, am], j) => { texto(g, t, x, by + 72, fuente, am ? AMARILLO : '#ffffff', 'left'); x += anchos[j] })
  }
  logoArriba(g, recursos.logo)
  g.restore()
}
