// "Portada 3" (1080×1440, 3:4): foto a toda página oscurecida abajo, logo
// arriba a la izquierda, pastilla amarilla centrada (texto negro en cursiva)
// y titular enorme centrado en blanco roto, en Anton algo estrechada.
// Medidas sacadas de la referencia (2160×2880 a la mitad).

import { encajeEn } from './graficosComun'
import { flechasDesliza } from './graficoPortada'
import { AMARILLO, TEXTO, TITULOS, hayImagen, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1440
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
const BLANCO = '#f2f2ec'
const AZUL_CAJA = '#0b2a86' // letra azul dentro de la caja amarilla, como en Portada
const MAYUS = 129 // altura de referencia de las mayúsculas del titular
const MAYUS_MAX = 146 // hasta dónde puede crecer para llenar el ancho
const ANCHO_TITULO = 1016 // 32 px de margen a cada lado
const K = 0.9 // Anton un poco más estrecha
export const FUENTE_TITULAR = `Anton, ${TITULOS}`

let hoja = null
export function cargarAnton() {
  if (typeof document === 'undefined') return Promise.resolve()
  if (!hoja) {
    hoja = new Promise(r => {
      const l = document.createElement('link')
      l.rel = 'stylesheet'
      l.href = 'https://fonts.googleapis.com/css2?family=Anton&family=Archivo:ital,wght@1,900&display=swap'
      l.onload = r; l.onerror = r
      document.head.appendChild(l)
    })
  }
  return hoja.then(() => Promise.all([document.fonts.load('400 100px Anton'), document.fonts.load('italic 900 40px Archivo')])).catch(() => null)
}

// Palabras del titular (en mayúsculas) con su marca: las que van entre
// *asteriscos* llevan caja amarilla. Los saltos de línea se respetan.
function parrafosDe(t) {
  // Anton no tiene « »: van como comillas inglesas.
  const limpio = String(t || '').toUpperCase().replace(/«/g, '“').replace(/»/g, '”')
  let caja = false
  return limpio.split('\n').map(par => {
    const out = []
    par.split('*').forEach((trozo, i) => {
      if (i > 0) caja = !caja
      trozo.split(/\s+/).filter(Boolean).forEach(p => out.push({ p, caja }))
    })
    return out
  })
}

// Reparte las palabras en líneas del ancho dado. Cada tramo con caja suma
// su relleno a los lados.
function lineasDe(g, t, ancho, padX) {
  const esp = g.measureText(' ').width * K
  const anchoDe = l => l.reduce((s, w, i) => s + w.a + (i ? esp : 0) + ((w.caja && (i === 0 || !l[i - 1].caja)) ? 2 * padX : 0), 0)
  const out = []
  for (const par of parrafosDe(t)) {
    let linea = []
    for (const w of par) {
      const pal = { ...w, a: g.measureText(w.p).width * K }
      if (linea.length && anchoDe([...linea, pal]) > ancho) { out.push(linea); linea = [pal] } else linea.push(pal)
    }
    if (linea.length) out.push(linea)
  }
  return { lineas: out, esp, anchoDe }
}

/**
 * datos: { etiqueta, conEtiqueta, flechas, titulo (*palabras* en caja amarilla), cristal, fuerte, credito, ajusteFoto, velo (0-100) }
 * recursos: { foto, logo }
 */
export function dibujarPortada3(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  g.fillStyle = '#0b0d12'
  g.fillRect(0, 0, ANCHO, ALTO)
  if (hayImagen(recursos.foto)) {
    const { zoom = 1, dx = 0, dy = 0 } = datos.ajusteFoto || {}
    const e = encajeEn(recursos.foto, ZONA_FOTO, zoom, dx, dy)
    g.drawImage(recursos.foto, e.x, e.y, e.w, e.h)
  }
  // Degradado azul de abajo, el mismo de Portada (suave, sin corte). Con
  // "degradado fuerte" empieza más arriba.
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  const fuerte = !!datos.fuerte
  const abajo = g.createLinearGradient(0, ALTO * (fuerte ? 0.3 : 0.38), 0, ALTO * (fuerte ? 0.8 : 0.86))
  abajo.addColorStop(0, 'rgba(10,40,130,0)')
  abajo.addColorStop(0.2, `rgba(10,40,130,${0.12 * o})`)
  abajo.addColorStop(0.42, `rgba(10,40,130,${0.45 * o})`)
  abajo.addColorStop(0.68, `rgba(10,40,130,${0.85 * o})`)
  abajo.addColorStop(1, `rgba(10,40,135,${o})`)
  g.fillStyle = abajo
  g.fillRect(0, 0, ANCHO, ALTO)
  // Sombra solo en la esquina de arriba a la izquierda, detrás del logo.
  const esquina = g.createRadialGradient(0, 0, 0, 0, 0, 560)
  esquina.addColorStop(0, 'rgba(4,10,30,0.6)')
  esquina.addColorStop(0.5, 'rgba(4,10,30,0.28)')
  esquina.addColorStop(1, 'rgba(4,10,30,0)')
  g.fillStyle = esquina
  g.fillRect(0, 0, 560, 560)

  const logo = recursos.logo
  if (hayImagen(logo)) {
    const h = 72
    g.drawImage(logo, 40, 36, (h * logo.naturalWidth) / logo.naturalHeight, h)
  }
  if (datos.credito) {
    g.save()
    g.translate(ANCHO - 28, 640)
    g.rotate(-Math.PI / 2)
    texto(g, `FOTO: ${datos.credito.toUpperCase()}`, 0, 0, `600 14px ${TEXTO}`, 'rgba(255,255,255,0.75)', 'left', '1px')
    g.restore()
  }

  // Titular: tamaño fijo (mayúsculas de 129 px); si una línea no cabe, se
  // parte, y si salen más de 3, se reduce. La última, con su base en 1312.
  g.font = `400 100px ${FUENTE_TITULAR}`
  const cap100 = g.measureText('H').actualBoundingBoxAscent
  const tam0 = Math.round((MAYUS / cap100) * 100)
  // Se empieza grande y se baja hasta que quepa en 3 líneas: así el titular
  // llena el ancho en vez de quedarse estrecho en el centro.
  let tam = Math.round((MAYUS_MAX / cap100) * 100), r
  for (;;) {
    g.font = `400 ${tam}px ${FUENTE_TITULAR}`
    r = lineasDe(g, datos.titulo, ANCHO_TITULO, 16 * tam / tam0)
    const masAncha = Math.max(0, ...r.lineas.map(r.anchoDe))
    if ((r.lineas.length <= 3 && masAncha <= ANCHO_TITULO) || tam < 60) break
    tam -= 4
  }
  const { lineas, esp, anchoDe } = r
  const k = tam / tam0
  const cap = (cap100 * tam) / 100
  const PAD_X = 16 * k, PAD_Y = 12 * k
  const conCaja = lineas.some(l => l.some(w => w.caja))
  const paso = conCaja ? cap + 2 * PAD_Y + 6 * k : cap * 1.1
  const yUltima = (datos.flechas !== false ? 1300 : 1312) - (lineas[lineas.length - 1]?.some(w => w.caja) ? PAD_Y : 0)
  const fuenteT = `400 ${tam}px ${FUENTE_TITULAR}`
  const pinta = (t, x, y, estilo) => {
    g.save()
    g.translate(x, y); g.scale(K, 1)
    g.font = fuenteT; g.fillStyle = typeof estilo === 'function' ? estilo() : estilo; g.textAlign = 'left'
    g.fillText(t, 0, 0)
    g.restore()
  }
  lineas.forEach((l, i) => {
    const y = yUltima - (lineas.length - 1 - i) * paso
    // Efecto cristal: blanco con un reflejo horizontal a media altura y una
    // sombra suave debajo.
    // (El degradado va en coordenadas de la palabra: de -cap a 0.)
    const blanco = datos.cristal === false ? BLANCO : () => {
      const gr = g.createLinearGradient(0, -cap, 0, 0)
      gr.addColorStop(0, '#ffffff')
      gr.addColorStop(0.44, '#eef0ea')
      gr.addColorStop(0.52, '#b9bdb5')
      gr.addColorStop(0.7, '#d6d9d2')
      gr.addColorStop(1, '#f2f3ee')
      return gr
    }
    let x = ANCHO / 2 - anchoDe(l) / 2
    l.forEach((w, j) => {
      const empieza = w.caja && (j === 0 || !l[j - 1].caja)
      if (empieza) {
        let fin = j, ancho = 0
        while (fin < l.length && l[fin].caja) { ancho += l[fin].a + (fin > j ? esp : 0); fin++ }
        g.fillStyle = AMARILLO
        g.fillRect(x, y - cap - PAD_Y, ancho + 2 * PAD_X, cap + 2 * PAD_Y)
        x += PAD_X
      }
      if (w.caja) pinta(w.p, x, y, AZUL_CAJA)
      else {
        g.save()
        if (datos.cristal !== false) { g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 18; g.shadowOffsetY = 4 }
        pinta(w.p, x, y, blanco)
        g.restore()
      }
      x += w.a
      if (w.caja && (j === l.length - 1 || !l[j + 1].caja)) x += PAD_X
      x += esp
    })
  })

  // Flechas de "desliza" abajo del todo, como en la referencia.
  if (datos.flechas !== false) flechasDesliza(g, ANCHO / 2, ALTO - 55)

  // Pastilla: 28 px por encima de las mayúsculas de la primera línea.
  if (datos.etiqueta && datos.conEtiqueta !== false) {
    const t = datos.etiqueta.toUpperCase()
    const fuente = `italic 900 40px ${TEXTO}`
    g.font = fuente
    const w = g.measureText(t).width + 40
    const h = 68
    const yTop = yUltima - (lineas.length - 1) * paso - cap - (lineas[0]?.some(w => w.caja) ? PAD_Y : 0) - 28 - h
    g.fillStyle = AMARILLO
    g.beginPath(); g.roundRect(ANCHO / 2 - w / 2, yTop, w, h, 10); g.fill()
    g.font = fuente
    const capE = g.measureText('H').actualBoundingBoxAscent
    texto(g, t, ANCHO / 2, yTop + h / 2 + capE / 2, fuente, '#0b0d12', 'center')
  }
  g.restore()
}
