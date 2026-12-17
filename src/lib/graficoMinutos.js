// "Minuto a minuto" (1080×1350): tres franjas de 446 px separadas por una
// línea blanca, cada una con su foto, el minuto enorme en Humane (amarillo)
// y debajo el marcador en una caja: escudo, "2 - 1" (el gol que entra, en
// amarillo) y escudo. Medidas de la referencia.

import { imagen } from './graficosTexto'
import { AMARILLO, TEXTO, TITULOS, fondoLiso, fotoEn, logoArriba, rgbFondo, tamPorCap, texto, textoAjustado, veloHorizontal } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
// De 2 a 4 franjas separadas por 6 px de blanco; con 3, cada una mide 446
// (la referencia). Todo lo de dentro se escala con su alto.
const SEP = 6, ALTO_REF = 446
export const altoFranja = n => (ALTO - SEP * (n - 1)) / n
export const zonaFranja = (i, n = 3) => ({ x: 0, y: i * (altoFranja(n) + SEP), w: ANCHO, h: altoFranja(n) })

/**
 * datos: { filas: [{ minuto, golesLocal, golesVisitante, marca ('local' | 'visitante'), ajusteFoto }] (2-4),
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
  const filas = (datos.filas || []).slice(0, 4)
  const n = Math.max(2, Math.min(4, filas.length || 3))
  const k = altoFranja(n) / ALTO_REF
  const tamMin = tamPorCap(g, 700, TITULOS, 191 * Math.min(1, k * 1.05))
  const kb = Math.min(1.15, k) // la caja no crece tanto (con 2 franjas se saldría)
  const tamMarcador = tamPorCap(g, 800, TEXTO, 45 * kb)
  for (let i = 0; i < n; i++) {
    const f = filas[i] || {}
    const z = zonaFranja(i, n)
    fotoEn(g, recursos.fotos?.[i], z, f.ajusteFoto, datos.fondo)
    g.save()
    g.beginPath(); g.rect(z.x, z.y, z.w, z.h); g.clip()
    veloHorizontal(g, 380, 1000, z.y, z.h, o, datos.fondo)
    g.restore()
    const top = z.y
    // Minuto, centrado en x = 830.
    if (f.minuto) textoAjustado(g, String(f.minuto), 830, top + 258 * k, 700, TITULOS, tamMin, 440, AMARILLO, 'center')
    // Caja del marcador (centrada en x = 821, como la referencia).
    const bh = 100 * kb, bw = 403 * Math.max(0.8, kb), bx = 821.5 - bw / 2, by = top + 296 * k
    const c1 = bx + bw * (120 / 403), c2 = bx + bw * (285 / 403)
    g.fillStyle = `rgba(${rgbFondo(datos.fondo)},0.55)`
    g.beginPath(); g.roundRect(bx, by, bw, bh, 4); g.fill()
    g.fillStyle = 'rgba(0,0,0,0.25)'
    g.fillRect(c1, by, c2 - c1, bh)
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1.5
    g.beginPath(); g.roundRect(bx, by, bw, bh, 4); g.stroke()
    g.beginPath(); g.moveTo(c1, by); g.lineTo(c1, by + bh); g.moveTo(c2, by); g.lineTo(c2, by + bh); g.stroke()
    imagen(g, recursos.escudoLocal, (bx + c1) / 2, by + bh / 2, 72 * kb)
    imagen(g, recursos.escudoVisitante, (c2 + bx + bw) / 2, by + bh / 2, 72 * kb)
    // "2 - 1": el número del equipo que marca, en amarillo.
    const fuente = `800 ${tamMarcador}px ${TEXTO}`
    const partes = [[String(f.golesLocal ?? ''), f.marca === 'local'], [' - ', false], [String(f.golesVisitante ?? ''), f.marca !== 'local']]
    g.font = fuente
    const anchos = partes.map(([t]) => g.measureText(t).width)
    let x = (c1 + c2) / 2 - anchos.reduce((s2, a) => s2 + a, 0) / 2
    partes.forEach(([t, am], j) => { texto(g, t, x, by + bh / 2 + tamMarcador * 0.36, fuente, am ? AMARILLO : '#ffffff', 'left'); x += anchos[j] })
  }
  logoArriba(g, recursos.logo)
  g.restore()
}
