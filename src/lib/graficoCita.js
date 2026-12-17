// "Cita" (1080×1350): foto a toda página, velo abajo, la insignia amarilla
// de comillas con dos líneas a los lados, la frase en Humane centrada (lo
// que va entre *asteriscos*, en amarillo), el autor en amarillo y de dónde
// sale debajo. Medidas de la referencia.

import { AMARILLO, TEXTO, creditoLateral, fondoLiso, fotoEn, logoArriba, tamPorCap, texto, veloVertical } from './graficosPrueba'
import { AZUL_OSCURO } from './graficosTexto'
import { cssFuente } from './fuentesEditables'

// Tipografía de serie de la frase: Archivo Bold, peso alternativo Regular,
// tamaño automático, interlineado 99 % y espaciado −6,5 px.
export const TIPO_CITA = {
  familia: 'Archivo', peso: 700, pesoAlt: 400, tamano: 0, interlineado: 99, espaciado: -6.5,
  mayusculas: true, cursiva: false, color: '#ffffff', colorDestacado: AMARILLO,
}

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
const CAP = 92 // mayúsculas de la frase (tamaño automático)
const ANCHO_FRASE = 860
const BASE_ULTIMA = 1208

// Palabras de la frase con sus marcas: *destacado* y _peso alternativo_.
function palabras(t, mayusculas) {
  const out = []
  let txt = String(t || '').replace(/«/g, '“').replace(/»/g, '”')
  if (mayusculas) txt = txt.toUpperCase()
  let destacado = false, alt = false, trozo = ''
  const cerrar = () => { trozo.split(/\s+/).filter(Boolean).forEach(p => out.push({ p, destacado, alt })); trozo = '' }
  for (const c of txt) {
    if (c === '*') { cerrar(); destacado = !destacado } else if (c === '_') { cerrar(); alt = !alt } else trozo += c
  }
  cerrar()
  return out
}

/**
 * datos: { frase, tipo (tipografía, ver TIPO_CITA), autor, fuente, fondo, velo, credito, ajusteFoto }
 * recursos: { foto, logo }
 */
export function dibujarCita(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  veloVertical(g, 0, ANCHO, ALTO * 0.4, ALTO * 0.9, o, datos.fondo)
  logoArriba(g, recursos.logo)
  creditoLateral(g, datos.credito, 1052, 560)

  // Frase: de abajo arriba, hasta 4 líneas. Tamaño automático: el que da
  // mayúsculas de 92 px (o menos si no cabe); fijo: el elegido.
  const tipo = { ...TIPO_CITA, ...(datos.tipo || {}) }
  const tipoDe = w => (w.alt ? { ...tipo, peso: tipo.pesoAlt } : tipo)
  g.font = cssFuente(tipo, 100)
  const cap100 = g.measureText('H').actualBoundingBoxAscent || 70
  const fijo = tipo.tamano > 0
  let tam = fijo ? tipo.tamano : Math.round((CAP / cap100) * 100)
  const pals = palabras(datos.frase, tipo.mayusculas)
  if ('letterSpacing' in g) g.letterSpacing = `${tipo.espaciado || 0}px`
  let lineas, esp
  for (;;) {
    g.font = cssFuente(tipo, tam)
    esp = g.measureText(' ').width
    lineas = [[]]
    let w = 0
    for (const p of pals) {
      g.font = cssFuente(tipoDe(p), tam)
      const a = g.measureText(p.p).width
      const l = lineas[lineas.length - 1]
      if (l.length && w + esp + a > ANCHO_FRASE) { lineas.push([{ ...p, a }]); w = a } else { l.push({ ...p, a }); w += (l.length > 1 ? esp : 0) + a }
    }
    lineas = lineas.filter(l => l.length)
    if (fijo || lineas.length <= 4 || tam < 40) break
    tam -= 4
  }
  if ('letterSpacing' in g) g.letterSpacing = '0px'
  const paso = tam * (tipo.interlineado / 100), cap = (cap100 * tam) / 100
  const espaciado = `${tipo.espaciado || 0}px`
  lineas.forEach((l, i) => {
    const y = BASE_ULTIMA - (lineas.length - 1 - i) * paso
    let x = ANCHO / 2 - (l.reduce((s, p) => s + p.a, 0) + esp * (l.length - 1)) / 2
    l.forEach(p => { texto(g, p.p, x, y, cssFuente(tipoDe(p), tam), p.destacado ? tipo.colorDestacado : tipo.color, 'left', espaciado); x += p.a + esp })
  })

  // Insignia de comillas: 45 px por encima de la primera línea.
  const yTopFrase = BASE_ULTIMA - (lineas.length - 1) * paso - cap
  const h = 66, w = 118
  const yI = yTopFrase - 45 - h, cy = yI + h / 2
  const xI = ANCHO / 2 - w / 2
  for (const [a, b] of [[xI - 117, xI], [xI + w + 117, xI + w]]) {
    const gr = g.createLinearGradient(a, 0, b, 0)
    gr.addColorStop(0, 'rgba(255,213,0,0)')
    gr.addColorStop(1, 'rgba(255,213,0,0.9)')
    g.fillStyle = gr
    g.fillRect(Math.min(a, b), cy - 1, Math.abs(b - a), 2)
  }
  g.fillStyle = AMARILLO
  g.beginPath(); g.roundRect(xI, yI, w, h, 6); g.fill()
  const fC = `900 64px ${TEXTO}`
  g.font = fC
  const m = g.measureText('“/”')
  texto(g, '“/”', ANCHO / 2, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, fC, AZUL_OSCURO, 'center')

  // Autor y fuente.
  if (datos.autor) {
    const t = tamPorCap(g, 800, TEXTO, 18)
    texto(g, datos.autor.toUpperCase(), ANCHO / 2, 1268, `800 ${t}px ${TEXTO}`, AMARILLO, 'center', '-1px')
  }
  if (datos.fuente) {
    const t = tamPorCap(g, 500, TEXTO, 18)
    texto(g, datos.fuente.toUpperCase(), ANCHO / 2, 1301, `500 ${t}px ${TEXTO}`, '#ffffff', 'center', '-1px')
  }
  g.restore()
}
