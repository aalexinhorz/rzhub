// Plantilla "Mapa de calor" (1080×1350, 4:5): arriba una frase y el título
// grande ("MAPA DE CALOR: SANS") con su subtítulo; debajo, a la izquierda, el
// campo vertical (atacando hacia arriba) con el mapa de calor y, a la
// derecha, la foto del jugador (recorte o foto, arrastrable).
// Los puntos vienen de SofaScore (tabla mapas_calor, x/y de 0 a 100: x a lo
// largo del campo desde la portería propia, y a lo ancho con la banda
// derecha en y≈0).

import { encajeEn } from './graficosComun'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, fondoAzul, hayImagen, logoRz, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const M = 48
// Campo de 68×105 a escala.
const CAMPO = { x: M, y: 352, w: 580, h: 896 }
export const ZONA_FOTO = { x: 560, y: 300, w: ANCHO - 560, h: 1000 }

const aPantalla = p => ({ x: (1 - p.y / 100) * CAMPO.w, y: (1 - p.x / 100) * CAMPO.h })

// Paleta del calor sobre la hierba: azul → verde → amarillo → naranja → rojo.
const PARADAS = [
  [0, [40, 90, 200, 0]], [0.08, [40, 90, 200, 150]], [0.3, [40, 200, 120, 190]],
  [0.55, [180, 230, 40, 210]], [0.72, [255, 213, 0, 225]], [0.88, [255, 130, 0, 235]], [1, [235, 50, 30, 240]],
]
function color(v) {
  for (let i = 1; i < PARADAS.length; i++) {
    const [t1, c1] = PARADAS[i]
    if (v <= t1) {
      const [t0, c0] = PARADAS[i - 1]
      const k = (v - t0) / (t1 - t0)
      return c0.map((c, j) => c + (c1[j] - c) * k)
    }
  }
  return PARADAS.at(-1)[1]
}

function capaCalor(puntos) {
  const c = document.createElement('canvas')
  c.width = CAMPO.w
  c.height = CAMPO.h
  const g = c.getContext('2d', { willReadFrequently: true })
  const r = 95
  for (const p of puntos) {
    const { x, y } = aPantalla(p)
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, 'rgba(0,0,0,0.12)')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const img = g.getImageData(0, 0, c.width, c.height)
  const d = img.data
  let max = 0
  for (let i = 3; i < d.length; i += 4) max = Math.max(max, d[i])
  if (!max) return c
  for (let i = 0; i < d.length; i += 4) {
    const [R, G, B, A] = color(d[i + 3] / max)
    d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = A
  }
  g.putImageData(img, 0, 0)
  return c
}

function hierba(g) {
  const { x, y, w, h } = CAMPO
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 ? '#3f9a45' : '#47a64d'
    g.fillRect(x, y + (i * h) / 12, w, h / 12)
  }
}

function lineas(g) {
  const pad = 18 // las líneas, un poco por dentro del césped
  const L = { x: CAMPO.x + pad, y: CAMPO.y + pad, w: CAMPO.w - 2 * pad, h: CAMPO.h - 2 * pad }
  const mm = L.w / 68 // píxeles por metro
  g.save()
  g.strokeStyle = 'rgba(255,255,255,0.9)'
  g.fillStyle = 'rgba(255,255,255,0.9)'
  g.lineWidth = 3
  g.strokeRect(L.x, L.y, L.w, L.h)
  g.beginPath(); g.moveTo(L.x, L.y + L.h / 2); g.lineTo(L.x + L.w, L.y + L.h / 2); g.stroke()
  g.beginPath(); g.arc(L.x + L.w / 2, L.y + L.h / 2, 9.15 * mm, 0, Math.PI * 2); g.stroke()
  g.beginPath(); g.arc(L.x + L.w / 2, L.y + L.h / 2, 4, 0, Math.PI * 2); g.fill()
  for (const arriba of [true, false]) {
    const yy = arriba ? L.y : L.y + L.h
    const s = arriba ? 1 : -1
    g.strokeRect(L.x + L.w / 2 - 20.16 * mm, arriba ? yy : yy - 16.5 * mm, 40.32 * mm, 16.5 * mm)
    g.strokeRect(L.x + L.w / 2 - 9.16 * mm, arriba ? yy : yy - 5.5 * mm, 18.32 * mm, 5.5 * mm)
    g.strokeRect(L.x + L.w / 2 - 3.66 * mm, arriba ? yy - 2.2 * mm : yy, 7.32 * mm, 2.2 * mm)
    g.beginPath(); g.arc(L.x + L.w / 2, yy + s * 11 * mm, 4, 0, Math.PI * 2); g.fill()
    g.beginPath()
    g.arc(L.x + L.w / 2, yy + s * 11 * mm, 9.15 * mm, arriba ? 0.2 * Math.PI : 1.2 * Math.PI, arriba ? 0.8 * Math.PI : 1.8 * Math.PI)
    g.stroke()
  }
  g.restore()
}

export function dibujarMapaCalor(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'

  fondoAzul(g, ANCHO, ALTO)

  // Foto del jugador a la derecha (mejor un recorte sin fondo).
  if (hayImagen(recursos.foto)) {
    const z = ZONA_FOTO
    const { zoom = 1, dx = 0, dy = 0 } = datos.ajusteFoto || {}
    const e = encajeEn(recursos.foto, z, zoom, dx, dy)
    g.save()
    g.beginPath(); g.rect(z.x, z.y, z.w, z.h); g.clip()
    g.drawImage(recursos.foto, e.x, e.y, e.w, e.h)
    g.restore()
    // Degradado abajo: la foto (PNG/WebP sin fondo) se funde con el azul.
    const d = g.createLinearGradient(0, 960, 0, z.y + z.h)
    d.addColorStop(0, 'rgba(0,39,114,0)')
    d.addColorStop(0.75, 'rgba(0,39,114,0.92)')
    d.addColorStop(1, 'rgb(0,39,115)')
    g.fillStyle = d
    g.fillRect(z.x, 960, z.w, z.y + z.h - 960)
    g.fillStyle = 'rgb(0,39,115)'
    g.fillRect(z.x, z.y + z.h - 1, z.w, ALTO - (z.y + z.h) + 1)
  }

  // Arriba: frase, logo, título (lo que va entre *asteriscos*, en amarillo)
  // y subtítulo.
  g.fillStyle = AMARILLO
  g.fillRect(M, 64, 40, 6)
  if (datos.frase) {
    const t = ajustar(g, datos.frase, n => `500 ${n}px ${TEXTO}`, 24, 700, 16)
    texto(g, datos.frase, M, 116, `500 ${t}px ${TEXTO}`, 'rgba(255,255,255,0.85)')
  }
  logoRz(g, recursos.logo, ANCHO - M - 190, 44, 190, true)

  const titulo = (datos.titulo ?? `MAPA DE CALOR: *${datos.nombre || ''}*`).toUpperCase()
  const trozos = titulo.split('*').map((t, i) => ({ t, amarillo: i % 2 === 1 })).filter(x => x.t)
  const limpio = trozos.map(x => x.t).join('')
  const tt = ajustar(g, limpio, n => `700 ${n}px ${TITULOS}`, 150, ANCHO - 2 * M, 70)
  let x = M
  for (const tr of trozos) {
    texto(g, tr.t, x, 252, `700 ${tt}px ${TITULOS}`, tr.amarillo ? AMARILLO : '#ffffff')
    g.font = `700 ${tt}px ${TITULOS}`
    x += g.measureText(tr.t).width
  }
  if (datos.subtitulo) {
    const sub = datos.subtitulo.toUpperCase()
    const ts = ajustar(g, sub, n => `800 ${n}px ${TEXTO}`, 30, ANCHO - 2 * M, 16)
    texto(g, sub, M, 300, `800 ${ts}px ${TEXTO}`, '#ffffff', 'left', '0.5px')
  }

  // Campo con el mapa de calor.
  g.save()
  g.shadowColor = 'rgba(0,0,0,0.35)'
  g.shadowBlur = 24
  g.fillStyle = '#47a64d'
  g.fillRect(CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h)
  g.restore()
  hierba(g)
  if (datos.puntos?.length) g.drawImage(capaCalor(datos.puntos), CAMPO.x, CAMPO.y)
  lineas(g)

  // Dirección del ataque: solo una flecha hacia arriba junto al campo.
  const ax = CAMPO.x + CAMPO.w + 34
  const abajo = CAMPO.y + CAMPO.h
  const y0 = abajo - 20, y1 = abajo - 380
  g.strokeStyle = AMARILLO
  g.fillStyle = AMARILLO
  g.lineWidth = 5
  g.lineCap = 'round'
  g.beginPath(); g.moveTo(ax, y0); g.lineTo(ax, y1 + 20); g.stroke()
  g.beginPath(); g.moveTo(ax - 15, y1 + 26); g.lineTo(ax, y1); g.lineTo(ax + 15, y1 + 26); g.closePath(); g.fill()

  // Minutos, abajo a la derecha sobre la foto.
  if (datos.minutos) {
    const x = ANCHO - M - 160
    g.fillStyle = AZUL_OSCURO
    g.fillRect(x, 1120, 160, 128)
    texto(g, String(datos.minutos), x + 80, 1210, `700 86px ${TITULOS}`, AMARILLO, 'center')
    texto(g, 'MINUTOS', x + 80, 1238, `800 16px ${TEXTO}`, '#ffffff', 'center', '2px')
  }

  texto(g, datos.fuente || 'Datos: SofaScore', ANCHO - M, 1300, `600 17px ${TEXTO}`, 'rgba(255,255,255,0.7)', 'right')
  g.restore()
}
