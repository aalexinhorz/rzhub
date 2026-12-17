// "Tres cifras" (1080×1350): foto a toda página, velo abajo y dos o tres
// cifras enormes en Humane (amarillo) con su etiqueta en Archivo debajo,
// separadas por líneas finas. Medidas de la referencia.

import { AMARILLO, TEXTO, TITULOS, creditoLateral, fondoLiso, fotoEn, logoArriba, tamPorCap, textoAjustado, veloVertical } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
const BASE_CIFRA = 1211, CAP_CIFRA = 249
const BASE_ETIQ = 1273, CAP_ETIQ = 39

/**
 * datos: { cifras: [{ valor, etiqueta }] (2-3), fondo, velo, credito, ajusteFoto }
 * recursos: { foto, logo }
 */
export function dibujarTresCifras(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  veloVertical(g, 0, ANCHO, ALTO * 0.5, ALTO * 0.97, o, datos.fondo)
  logoArriba(g, recursos.logo)
  creditoLateral(g, datos.credito)

  const cifras = (datos.cifras || []).filter(c => c.valor !== '' || c.etiqueta).slice(0, 3)
  const n = cifras.length
  if (!n) { g.restore(); return }
  // Columnas: 3 a 205 / 540 / 875 (cada 335); 2, a 335 / 745.
  const paso = n === 3 ? 335 : 410
  const centros = cifras.map((_, i) => ANCHO / 2 + (i - (n - 1) / 2) * paso)
  const anchoCol = paso - 30
  const tamCifra = tamPorCap(g, 700, TITULOS, CAP_CIFRA)
  const tamEtiq = tamPorCap(g, 800, TEXTO, CAP_ETIQ)

  // Líneas finas entre columnas.
  for (let i = 1; i < n; i++) {
    const x = (centros[i - 1] + centros[i]) / 2
    const gr = g.createLinearGradient(0, 1040, 0, 1235)
    gr.addColorStop(0, 'rgba(255,255,255,0)')
    gr.addColorStop(0.5, 'rgba(255,255,255,0.22)')
    gr.addColorStop(1, 'rgba(255,255,255,0.05)')
    g.fillStyle = gr
    g.fillRect(x - 1, 1040, 2, 195)
  }
  cifras.forEach((c, i) => {
    textoAjustado(g, String(c.valor), centros[i], BASE_CIFRA, 700, TITULOS, tamCifra, anchoCol, AMARILLO, 'center')
    textoAjustado(g, String(c.etiqueta || '').toUpperCase(), centros[i], BASE_ETIQ, 800, TEXTO, tamEtiq, anchoCol, '#ffffff', 'center')
  })
  g.restore()
}
