// "Portada" (1080×1350): foto a toda página que se funde en azul abajo
// (el degradado de Portada 3), logo arriba a la izquierda, titular enorme
// centrado con tipografía editable (las *palabras entre asteriscos* con el
// color destacado) y las flechas de "desliza" debajo.

import { encajeEn } from './graficosComun'
import { TEXTO, hayImagen, texto } from './graficosTexto'
import { cssFuente } from './fuentesEditables'

// Tipografía de serie del titular.
export const TIPO_TITULAR = {
  familia: 'Archivo', peso: 800, pesoAlt: 300, tamano: 126, interlineado: 76, espaciado: -5,
  mayusculas: true, cursiva: false, color: '#ffffff', colorDestacado: '#012260', colorCaja: '#ffc803', // caja azul (1,34,96) con letra amarilla (255,200,3)
}

export const ANCHO = 1080
export const ALTO = 1350
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
const M = 60
const ANCHO_TITULO = ANCHO - 2 * M

// "_Pau Sans_ y la *vuelta al once*" -> palabras con sus marcas: entre
// *asteriscos*, destacado; entre _barras bajas_, con el peso alternativo.
function palabras(t, mayusculas) {
  const out = []
  const txt = String(t || '')
  let destacado = false, alt = false, trozo = ''
  const cerrar = () => { trozo.split(/\s+/).filter(Boolean).forEach(p => out.push({ p, destacado, alt })); trozo = '' }
  for (const c of mayusculas ? txt.toUpperCase() : txt) {
    if (c === '*') { cerrar(); destacado = !destacado } else if (c === '_') { cerrar(); alt = !alt } else trozo += c
  }
  cerrar()
  return out
}

// Tipografía de una palabra (la del titular o, si va entre _barras bajas_, con el peso alternativo).
const tipoDe = (tipo, w) => (w.alt ? { ...tipo, peso: tipo.pesoAlt } : tipo)

// Ancho de una línea; con caja, cada tramo destacado suma su relleno.
const anchoLinea = (l, esp, padX) => l.reduce((s, w, i) => s + w.a + (i ? esp : 0) + (padX && w.destacado && (i === 0 || !l[i - 1].destacado) ? 2 * padX : 0), 0)
const PAD_X = 0.09, PAD_Y = 0.07 // relleno de la caja, en proporción al tamaño

// Reparte las palabras en líneas. Con tamaño automático, el mayor (de max a
// min) con el que cabe en maxLineas; con tamaño fijo, ese (solo baja si una
// palabra sola no cabe).
function repartir(g, pals, tipo, max, min, maxLineas, caja) {
  const fijo = tipo.tamano > 0
  let tam = fijo ? tipo.tamano : max, lineas = []
  if ('letterSpacing' in g) g.letterSpacing = `${tipo.espaciado || 0}px`
  for (; tam >= min; tam -= 2) {
    g.font = cssFuente(tipo, tam)
    const esp = g.measureText(' ').width
    const padX = caja ? PAD_X * tam : 0
    lineas = [[]]
    let cabe = true
    for (const pal of pals) {
      g.font = cssFuente(tipoDe(tipo, pal), tam)
      const w = { ...pal, a: g.measureText(pal.p).width }
      g.font = cssFuente(tipo, tam)
      if (anchoLinea([w], esp, padX) > ANCHO_TITULO) { cabe = false; break }
      const l = lineas[lineas.length - 1]
      if (l.length && anchoLinea([...l, w], esp, padX) > ANCHO_TITULO) lineas.push([w]); else l.push(w)
    }
    if (cabe && (fijo || lineas.length <= maxLineas)) break
  }
  g.font = cssFuente(tipo, tam)
  const esp = g.measureText(' ').width
  const cap = g.measureText('H').actualBoundingBoxAscent
  if ('letterSpacing' in g) g.letterSpacing = '0px'
  return { lineas: lineas.filter(l => l.length), tam, esp, cap }
}

// Cuatro flechas "»" macizas de "desliza", centradas en (cx, cy): cada una
// de 22×26 px, cada 27 px, más opacas de izquierda a derecha (medidas de la
// referencia).
export function flechasDesliza(g, cx, cy) {
  const paso = 27, n = 4, ancho = (n - 1) * paso + 22
  const x0 = cx - ancho / 2, y0 = cy - 13
  const alfas = [0.42, 0.52, 0.68, 0.95]
  g.save()
  g.lineJoin = 'miter'
  for (let i = 0; i < n; i++) {
    const x = x0 + i * paso
    g.beginPath()
    g.moveTo(x, y0); g.lineTo(x + 12, y0); g.lineTo(x + 22, y0 + 13)
    g.lineTo(x + 12, y0 + 26); g.lineTo(x, y0 + 26); g.lineTo(x + 10, y0 + 13); g.closePath()
    g.fillStyle = `rgba(222,222,222,${alfas[i]})`
    g.fill()
    g.strokeStyle = 'rgba(235,235,235,0.85)'; g.lineWidth = 1.2
    g.stroke()
  }
  g.restore()
}

/**
 * datos: { titulo, destacado ('caja' | 'color'), tipo (tipografía, ver TIPO_TITULAR), flechas (bool), credito, ajusteFoto, velo (0-100) }
 * recursos: { foto, logo }
 */
export function dibujarPortada(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  g.fillStyle = '#011947'
  g.fillRect(0, 0, ANCHO, ALTO)
  if (hayImagen(recursos.foto)) {
    const { zoom = 1, dx = 0, dy = 0 } = datos.ajusteFoto || {}
    const e = encajeEn(recursos.foto, ZONA_FOTO, zoom, dx, dy)
    g.drawImage(recursos.foto, e.x, e.y, e.w, e.h)
  }
  // Degradado azul de abajo, el mismo de Portada 3 (suave, sin corte).
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  const abajo = g.createLinearGradient(0, ALTO * 0.38, 0, ALTO * 0.86)
  abajo.addColorStop(0, 'rgba(10,40,130,0)')
  abajo.addColorStop(0.2, `rgba(10,40,130,${0.12 * o})`)
  abajo.addColorStop(0.42, `rgba(10,40,130,${0.45 * o})`)
  abajo.addColorStop(0.68, `rgba(10,40,130,${0.85 * o})`)
  abajo.addColorStop(1, `rgba(10,40,135,${o})`)
  g.fillStyle = abajo
  g.fillRect(0, 0, ANCHO, ALTO)

  // Logo arriba a la izquierda, con algo de sombra por si la foto es clara.
  const logo = recursos.logo
  if (hayImagen(logo)) {
    const h = 64
    g.save()
    g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 16
    g.drawImage(logo, 48, 44, (h * logo.naturalWidth) / logo.naturalHeight, h)
    g.restore()
  }

  // Flechitas.
  const yF = 1295
  if (datos.flechas !== false) flechasDesliza(g, ANCHO / 2, yF)

  // Titular, de abajo arriba: la última línea, justo encima de las flechitas.
  // Lo destacado va en una caja (texto azul) o solo con el color destacado.
  const tipo = { ...TIPO_TITULAR, ...(datos.tipo || {}) }
  const caja = datos.destacado !== 'color'
  const t = repartir(g, palabras(datos.titulo, tipo.mayusculas), tipo, 132, 40, 4, caja)
  const padX = caja ? PAD_X * t.tam : 0, padY = PAD_Y * t.tam
  const conCaja = caja && t.lineas.some(l => l.some(w => w.destacado))
  const paso = Math.max(t.tam * (tipo.interlineado / 100), conCaja ? t.cap + 2 * padY + 0.05 * t.tam : 0)
  const ultimaCaja = conCaja && t.lineas[t.lineas.length - 1].some(w => w.destacado)
  const yUltima = (datos.flechas !== false ? yF - 70 : 1250) - (ultimaCaja ? padY : 0)
  const espaciado = `${tipo.espaciado || 0}px`
  t.lineas.forEach((l, i) => {
    const y = yUltima - (t.lineas.length - 1 - i) * paso
    let x = ANCHO / 2 - anchoLinea(l, t.esp, padX) / 2
    l.forEach((w, j) => {
      if (caja && w.destacado && (j === 0 || !l[j - 1].destacado)) {
        let fin = j, ancho = 0
        while (fin < l.length && l[fin].destacado) { ancho += l[fin].a + (fin > j ? t.esp : 0); fin++ }
        g.fillStyle = tipo.colorDestacado
        g.fillRect(x, y - t.cap - padY, ancho + 2 * padX, t.cap + 2 * padY)
        x += padX
      }
      const color = !w.destacado ? tipo.color : caja ? tipo.colorCaja : tipo.colorDestacado
      texto(g, w.p, x, y, cssFuente(tipoDe(tipo, w), t.tam), color, 'left', espaciado)
      x += w.a
      if (caja && w.destacado && (j === l.length - 1 || !l[j + 1].destacado)) x += padX
      x += t.esp
    })
  })
  // Crédito de la foto, centrado entre el titular y las flechas.
  if (datos.credito) {
    const yC = datos.flechas !== false ? (yUltima + (ultimaCaja ? padY : 0) + yF - 13) / 2 + 6 : yUltima + (ultimaCaja ? padY : 0) + 40
    texto(g, `FOTO: ${datos.credito.toUpperCase()}`, ANCHO / 2, yC, `600 15px ${TEXTO}`, 'rgba(255,255,255,0.7)', 'center', '1px')
  }
  g.restore()
}
