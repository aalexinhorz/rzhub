// "Únete al equipo" para redes (1080×1350): anima a colaborar con RZ Hub y
// manda a rzhub.es/unete. Sin foto: pastilla, título enorme, una frase y lo
// que se puede hacer en tarjetas, con el botón para apuntarse.

import { encajeEn } from './graficosComun'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, creditoVertical, fondoAzul, hayImagen, partir, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const M = 60
export const ZONA_FOTO = { x: 0, y: 0, w: 1080, h: 1350 }
// Formato historia (9:16): todo baja y abajo queda un hueco para el sticker
// de enlace de Instagram, con "Apúntate aquí" y una flecha encima.
export const ALTO_STORY = 1920
export const altoDe = formato => (formato === 'story' ? ALTO_STORY : ALTO)
export const zonaFotoDe = formato => ({ ...ZONA_FOTO, h: altoDe(formato) })
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'

export const PAPELES = [
  ['✍️', 'Redacción', 'Previas, crónicas y noticias'],
  ['📸', 'Fotografía', 'Fotos de partido'],
  ['🎬', 'Vídeo', 'Reels, shorts y directos'],
  ['💡', 'Lo que se te dé bien', 'Cuéntanos tu idea'],
]

// Una línea con trozos entre *asteriscos* en amarillo, centrada.
function lineaMixta(g, linea, y, tam) {
  const trozos = linea.split('*').map((t, i) => [t, i % 2 === 1])
  const plano = trozos.map(t => t[0]).join('')
  g.font = `700 ${tam}px ${TITULOS}`
  let x = ANCHO / 2 - g.measureText(plano).width / 2
  for (const [t, amarillo] of trozos) {
    texto(g, t, x, y, `700 ${tam}px ${TITULOS}`, amarillo ? AMARILLO : '#ffffff')
    g.font = `700 ${tam}px ${TITULOS}`
    x += g.measureText(t).width
  }
}

/**
 * datos: { pastilla, titulo ("ÚNETE AL\n*EQUIPO*"), texto, boton, pie, ajusteFoto, credito, velo (opacidad 0-100), formato ('post' | 'story'), llamada (story) }
 * recursos: { logo, foto (opcional, de fondo bajo un velo azul) }
 */
export function dibujarGraficoUnete(g, datos, recursos) {
  const story = datos.formato === 'story'
  const ALTO = altoDe(datos.formato)
  const DY = story ? 160 : 0 // todo más abajo en la historia (zona segura de arriba)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoAzul(g, ANCHO, ALTO)
  // Foto de fondo (opcional) con un velo azul para que se lea todo.
  if (hayImagen(recursos.foto)) {
    const { zoom = 1, dx = 0, dy = 0 } = datos.ajusteFoto || {}
    const e = encajeEn(recursos.foto, zonaFotoDe(datos.formato), zoom, dx, dy)
    g.drawImage(recursos.foto, e.x, e.y, e.w, e.h)
    const velo = g.createLinearGradient(0, 0, 0, ALTO)
    // Opacidad del velo (0-100, por defecto 75): algo menos arriba y más abajo.
    const o = Math.max(0, Math.min(100, datos.velo ?? 75)) / 100
    velo.addColorStop(0, `rgba(1,25,71,${o * 0.75})`)
    velo.addColorStop(0.45, `rgba(1,25,71,${o})`)
    velo.addColorStop(1, `rgba(1,25,71,${Math.min(1, o * 1.25)})`)
    g.fillStyle = velo
    g.fillRect(0, 0, ANCHO, ALTO)
  }
  const brillo = g.createRadialGradient(ANCHO / 2, 380 + DY, 0, ANCHO / 2, 380 + DY, 620)
  brillo.addColorStop(0, 'rgba(0,69,191,0.6)')
  brillo.addColorStop(1, 'rgba(0,69,191,0)')
  g.fillStyle = brillo
  g.fillRect(0, 0, ANCHO, ALTO)

  const logo = recursos.logo
  if (hayImagen(logo)) {
    const w = 150
    g.drawImage(logo, ANCHO / 2 - w / 2, 52 + DY, w, (w * logo.naturalHeight) / logo.naturalWidth)
  }

  // Pastilla amarilla.
  if (datos.pastilla) {
    const t = datos.pastilla.toUpperCase()
    g.font = `800 22px ${TEXTO}`
    if ('letterSpacing' in g) g.letterSpacing = '3px'
    const w = g.measureText(t).width + 56
    if ('letterSpacing' in g) g.letterSpacing = '0px'
    g.fillStyle = AMARILLO
    g.beginPath(); g.roundRect(ANCHO / 2 - w / 2, 168 + DY, w, 50, 25); g.fill()
    texto(g, t, ANCHO / 2 + 1.5, 201 + DY, `800 22px ${TEXTO}`, AZUL_OSCURO, 'center', '3px')
  }

  // Título: una o dos líneas; lo que va entre *asteriscos*, en amarillo.
  const lineas = (datos.titulo || '').toUpperCase().split('\n').filter(Boolean).slice(0, 2)
  const tam = Math.min(...lineas.map(l => ajustar(g, l.replace(/\*/g, ''), s => `700 ${s}px ${TITULOS}`, story ? 176 : 196, ANCHO - 2 * M, 90)))
  // La primera línea, con hueco arriba para la tilde (Ú) bajo la pastilla.
  const yTitulo = 268 + DY + tam * 0.86
  lineas.forEach((l, i) => lineaMixta(g, l, yTitulo + i * tam * 0.84, tam))

  // Frase, bajo la última línea del título (con sitio para la cola de la Q).
  let y = yTitulo + (lineas.length - 1) * tam * 0.84 + 82
  if (datos.texto) {
    const tf = story ? 32 : 30
    g.font = `500 ${tf}px ${TEXTO}`
    for (const l of partir(g, datos.texto, ANCHO - 2 * M - 80).slice(0, 3)) {
      texto(g, l, ANCHO / 2, y, `500 ${tf}px ${TEXTO}`, 'rgba(255,255,255,0.88)', 'center')
      y += tf * 1.33
    }
  }

  // Tarjetas: 2 columnas × 2 filas.
  const cols = 2, hueco = 18
  const wT = (ANCHO - 2 * M - hueco * (cols - 1)) / cols
  const hT = story ? 158 : 170
  const yT = story ? y + 30 : Math.max(y + 24, 790)
  PAPELES.forEach(([emoji, nombre, desc], i) => {
    const x = M + (i % cols) * (wT + hueco)
    const yy = yT + Math.floor(i / cols) * (hT + hueco)
    g.fillStyle = 'rgba(255,255,255,0.07)'
    g.strokeStyle = 'rgba(255,255,255,0.14)'
    g.lineWidth = 1.5
    g.beginPath(); g.roundRect(x, yy, wT, hT, 20); g.fill(); g.stroke()
    const k = hT / 170 // en la historia, todo un poco más grande
    texto(g, emoji, x + wT / 2, yy + 62 * k, `${Math.round(44 * k)}px ${EMOJI}`, '#ffffff', 'center')
    const tn = ajustar(g, nombre, s => `800 ${s}px ${TEXTO}`, Math.round(27 * k), wT - 24, 18)
    texto(g, nombre, x + wT / 2, yy + 110 * k, `800 ${tn}px ${TEXTO}`, '#ffffff', 'center')
    const td = ajustar(g, desc, s => `500 ${s}px ${TEXTO}`, Math.round(19 * k), wT - 24, 14)
    texto(g, desc, x + wT / 2, yy + 141 * k, `500 ${td}px ${TEXTO}`, 'rgba(255,255,255,0.65)', 'center')
  })

  const yB = yT + Math.ceil(PAPELES.length / cols) * (hT + hueco) + 16
  if (story) {
    // Pie, "Apúntate aquí" y una flecha hacia el hueco del sticker de enlace.
    let ys = yB + 30
    if (datos.pie) { texto(g, datos.pie, ANCHO / 2, ys, `500 23px ${TEXTO}`, 'rgba(255,255,255,0.7)', 'center'); ys += 120 }
    const llamada = (datos.llamada || '').toUpperCase()
    if (llamada) {
      const tl = ajustar(g, llamada, n => `700 ${n}px ${TITULOS}`, 96, ANCHO - 2 * M, 60)
      texto(g, llamada, ANCHO / 2, ys, `700 ${tl}px ${TITULOS}`, AMARILLO, 'center')
      ys += 22
    }
    // Flecha hacia abajo.
    g.save()
    g.strokeStyle = AMARILLO; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(ANCHO / 2, ys); g.lineTo(ANCHO / 2, ys + 48)
    g.moveTo(ANCHO / 2 - 22, ys + 27); g.lineTo(ANCHO / 2, ys + 50); g.lineTo(ANCHO / 2 + 22, ys + 27)
    g.stroke()
    g.restore()
    // Debajo queda libre para el sticker de enlace de Instagram (por encima
    // de la barra de respuesta, que tapa los últimos ~230 px).
  } else {
    if (datos.boton) {
      const tb = ajustar(g, datos.boton, s => `800 ${s}px ${TEXTO}`, 36, ANCHO - 2 * M - 120, 22)
      g.font = `800 ${tb}px ${TEXTO}`
      const w = Math.min(ANCHO - 2 * M, g.measureText(datos.boton).width + 110)
      g.fillStyle = AMARILLO
      g.beginPath(); g.roundRect(ANCHO / 2 - w / 2, yB, w, 86, 43); g.fill()
      texto(g, datos.boton, ANCHO / 2, yB + 43 + tb * 0.36, `800 ${tb}px ${TEXTO}`, AZUL_OSCURO, 'center')
    }
    if (datos.pie) texto(g, datos.pie, ANCHO / 2, Math.min(ALTO - 36, yB + 136), `500 21px ${TEXTO}`, 'rgba(255,255,255,0.6)', 'center')
  }
  creditoVertical(g, datos.credito, ANCHO - 24, ALTO - (story ? 260 : 30))
  g.restore()
}
