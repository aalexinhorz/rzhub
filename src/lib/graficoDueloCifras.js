// "Duelo de cifras" (1080×1350): dos franjas de 672 px separadas por una
// línea blanca. Arriba la foto a la izquierda y los datos a la derecha; abajo
// al revés. Cada lado: "En *30* partidos", la cifra enorme en Humane
// (amarillo que se oscurece hacia abajo), la etiqueta, una línea y el
// escudo. Medidas de la referencia.

import { imagen } from './graficosTexto'
import { AMARILLO, TEXTO, TITULOS, fondoLiso, fotoEn, lineaDestacada, logoArriba, tamPorCap, textoAjustado, veloHorizontal } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
const ALTO_FRANJA = 672, PASO_FRANJA = 678
export const zonaFranja = i => ({ x: 0, y: i * PASO_FRANJA, w: ANCHO, h: ALTO_FRANJA })
const CENTROS = [800, 300] // centro de los datos en cada franja

/**
 * datos: { lados: [{ arriba ("En *30* partidos"), cifra, etiqueta, equipo, ajusteFoto }] (2), fondo, velo }
 * recursos: { fotos: [img, img], escudos: [img, img], logo }
 */
export function dibujarDueloCifras(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, ANCHO, ALTO) // la línea blanca entre franjas
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  const tamArriba = tamPorCap(g, 500, TEXTO, 25)
  const tamCifra = tamPorCap(g, 700, TITULOS, 244)
  const tamEtiq = tamPorCap(g, 800, TEXTO, 46)
  for (let i = 0; i < 2; i++) {
    const l = (datos.lados || [])[i] || {}
    const z = zonaFranja(i)
    const top = z.y, cx = CENTROS[i]
    fotoEn(g, recursos.fotos?.[i], z, l.ajusteFoto, datos.fondo)
    g.save()
    g.beginPath(); g.rect(z.x, z.y, z.w, z.h); g.clip()
    if (i === 0) veloHorizontal(g, 430, 980, top, z.h, o, datos.fondo)
    else veloHorizontal(g, 650, 100, top, z.h, o, datos.fondo)
    g.restore()

    if (l.arriba) lineaDestacada(g, l.arriba.toUpperCase(), cx, top + 107, `500 ${tamArriba}px ${TEXTO}`, `800 ${tamArriba}px ${TEXTO}`, '#ffffff', AMARILLO, '1.5px', 460)
    if (l.cifra !== undefined && l.cifra !== '') {
      const gr = g.createLinearGradient(0, top + 145, 0, top + 389)
      gr.addColorStop(0, '#ffe24d')
      gr.addColorStop(0.55, AMARILLO)
      gr.addColorStop(1, '#d9a800')
      textoAjustado(g, String(l.cifra), cx, top + 389, 700, TITULOS, tamCifra, 460, gr, 'center')
    }
    if (l.etiqueta) textoAjustado(g, l.etiqueta.toUpperCase(), cx, top + 467, 800, TEXTO, tamEtiq, 440, '#ffffff', 'center', '1px')
    // Línea fina que se desvanece en los extremos.
    const lg = g.createLinearGradient(cx - 175, 0, cx + 175, 0)
    lg.addColorStop(0, 'rgba(255,255,255,0)')
    lg.addColorStop(0.5, 'rgba(255,255,255,0.35)')
    lg.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = lg
    g.fillRect(cx - 175, top + 496, 350, 2)
    imagen(g, recursos.escudos?.[i], cx, top + 560, 72)
  }
  logoArriba(g, recursos.logo)
  g.restore()
}
