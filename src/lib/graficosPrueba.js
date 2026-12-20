// Piezas comunes de las plantillas de "Gráficos de prueba" (las réplicas
// de referencias): fondo y velos (azul RZ Hub o negro), logo, fotos por
// zona, tamaños por altura de mayúscula y textos con *destacados*.

import { encajeEn } from './graficosComun'
import { AMARILLO, TEXTO, TITULOS, hayImagen, texto } from './graficosTexto'

export { AMARILLO, TEXTO, TITULOS, hayImagen, texto }

// Color del velo según el fondo elegido.
const RGB = { azul: '10,40,130', negro: '12,13,18' }
export const rgbFondo = fondo => RGB[fondo] || RGB.azul

export function fondoLiso(g, ancho, alto, fondo) {
  g.fillStyle = fondo === 'negro' ? '#0c0d12' : '#0a2a7c'
  g.fillRect(0, 0, ancho, alto)
}

// Velo vertical suave (sin corte) de y0 (transparente) a y1 (opaco).
export function veloVertical(g, x, w, y0, y1, o, fondo, hastaAbajo = true) {
  const c = rgbFondo(fondo)
  const gr = g.createLinearGradient(0, y0, 0, y1)
  gr.addColorStop(0, `rgba(${c},0)`)
  gr.addColorStop(0.2, `rgba(${c},${0.12 * o})`)
  gr.addColorStop(0.42, `rgba(${c},${0.45 * o})`)
  gr.addColorStop(0.68, `rgba(${c},${0.85 * o})`)
  gr.addColorStop(1, `rgba(${c},${o})`)
  g.fillStyle = gr
  // Hasta abajo, el mismo degradado (pasado y1 se queda en su último color):
  // así no queda una raya donde se juntarían dos rellenos.
  g.fillRect(x, y0, w, hastaAbajo ? 4000 : y1 - y0)
}

// Velo horizontal suave: de x0 (transparente) a x1 (opaco), dentro de la franja.
export function veloHorizontal(g, x0, x1, y, h, o, fondo) {
  const c = rgbFondo(fondo)
  const gr = g.createLinearGradient(x0, 0, x1, 0)
  gr.addColorStop(0, `rgba(${c},0)`)
  gr.addColorStop(0.35, `rgba(${c},${0.35 * o})`)
  gr.addColorStop(0.7, `rgba(${c},${0.75 * o})`)
  gr.addColorStop(1, `rgba(${c},${0.9 * o})`)
  g.fillStyle = gr
  g.fillRect(0, y, 1080, h) // fuera de x0-x1 el degradado se queda en sus extremos
}

// Foto encajada (cover) en una zona, recortada a ella.
export function fotoEn(g, foto, zona, ajuste, fondo) {
  g.save()
  g.beginPath(); g.rect(zona.x, zona.y, zona.w, zona.h); g.clip()
  g.fillStyle = fondo === 'negro' ? '#15161c' : '#0b2a6b'
  g.fillRect(zona.x, zona.y, zona.w, zona.h)
  if (hayImagen(foto)) {
    const { zoom = 1, dx = 0, dy = 0 } = ajuste || {}
    const e = encajeEn(foto, zona, zoom, dx, dy)
    g.drawImage(foto, e.x, e.y, e.w, e.h)
  }
  g.restore()
}

// Logo de RZ Hub arriba a la izquierda, con algo de sombra.
export function logoArriba(g, logo, x = 48, y = 44, h = 64) {
  if (!hayImagen(logo)) return
  g.save()
  g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 16
  g.drawImage(logo, x, y, (h * logo.naturalWidth) / logo.naturalHeight, h)
  g.restore()
}

// Tamaño de letra con el que las mayúsculas miden `cap` px.
export function tamPorCap(g, peso, familia, cap) {
  g.font = `${peso} 100px ${familia}`
  return Math.round((cap / g.measureText('H').actualBoundingBoxAscent) * 100)
}

// Texto que se reduce si no cabe en `ancho`.
export function textoAjustado(g, t, x, y, peso, familia, tam, ancho, color, alinear = 'center', espaciado = '0px') {
  g.font = `${peso} ${tam}px ${familia}`
  const w = g.measureText(t).width
  const t2 = w > ancho ? Math.floor(tam * ancho / w) : tam
  texto(g, t, x, y, `${peso} ${t2}px ${familia}`, color, alinear, espaciado)
  return t2
}

// "In *30* games" -> trozos con su marca.
export const trozos = t => String(t || '').split('*').map((p, i) => ({ t: p, destacado: i % 2 === 1 })).filter(p => p.t)

// Una línea con trozos destacados, centrada en cx.
// maxW (opcional): si la línea es más ancha, se reduce entera hasta caber.
export function lineaDestacada(g, t, cx, y, fuente, fuenteDestacada, color, colorDestacado, espaciado = '0px', maxW = 0) {
  const ps = trozos(t)
  const anchos = ps.map(p => { g.font = p.destacado ? fuenteDestacada : fuente; if ('letterSpacing' in g) g.letterSpacing = espaciado; const a = g.measureText(p.t).width; if ('letterSpacing' in g) g.letterSpacing = '0px'; return a })
  const total = anchos.reduce((s, a) => s + a, 0)
  const k = maxW && total > maxW ? maxW / total : 1
  g.save()
  g.translate(cx, y); g.scale(k, k)
  let x = -total / 2
  ps.forEach((p, i) => { texto(g, p.t, x, 0, p.destacado ? fuenteDestacada : fuente, p.destacado ? colorDestacado : color, 'left', espaciado); x += anchos[i] })
  g.restore()
}

// Crédito de la foto en vertical, pegado al borde derecho.
export function creditoLateral(g, credito, x = 1052, y = 600) {
  if (!credito) return
  g.save()
  g.translate(x, y)
  g.rotate(-Math.PI / 2)
  texto(g, `FOTO: ${credito.toUpperCase()}`, 0, 0, `600 14px ${TEXTO}`, 'rgba(255,255,255,0.75)', 'left', '1px')
  g.restore()
}

// Une los manejadores de arrastre de varias fotos (cada uno mira su zona).
export function unirArrastres(...hs) {
  const out = {}
  for (const ev of ['onPointerDown', 'onPointerMove', 'onPointerUp', 'onPointerCancel']) out[ev] = e => hs.forEach(h => h[ev]?.(e))
  return out
}

// Foto en un círculo con borde blanco (como el jugador destacado de 433),
// arriba a la derecha. zona: el cuadrado que lo contiene (para encuadrar y arrastrar).
export const CIRCULO = { cx: 822, cy: 330, r: 235 }
export const zonaCirculo = (c = CIRCULO) => ({ x: c.cx - c.r, y: c.cy - c.r, w: 2 * c.r, h: 2 * c.r })
export function fotoCirculo(g, foto, ajuste, c = CIRCULO) {
  if (!hayImagen(foto)) return
  const z = zonaCirculo(c)
  g.save()
  g.beginPath(); g.arc(c.cx, c.cy, c.r, 0, Math.PI * 2); g.clip()
  const { zoom = 1, dx = 0, dy = 0 } = ajuste || {}
  const e = encajeEn(foto, z, zoom, dx, dy)
  g.drawImage(foto, e.x, e.y, e.w, e.h)
  g.restore()
  g.save()
  g.strokeStyle = '#ffffff'; g.lineWidth = 5
  g.beginPath(); g.arc(c.cx, c.cy, c.r, 0, Math.PI * 2); g.stroke()
  g.restore()
}

// Dónde está el círculo: el de serie o el que se haya movido.
export const circuloDe = datos => ({ ...CIRCULO, ...(datos?.circuloPos || {}) })

// Une el arrastre de la foto de fondo y la del círculo: al pulsar dentro del
// círculo empieza solo la del círculo (o, con «mover», el propio círculo);
// fuera, la de fondo. Al mover y soltar se avisa a todos (cada uno solo se
// mueve si lo arrastras); así no hace falta recordar nada entre pintadas.
let moviendo = null // { x, y, cx, cy } al empezar a mover el círculo
export function arrastreConCirculo(fondo, circulo, c = CIRCULO, mover = null) {
  const punto = e => { const k = 1080 / e.currentTarget.clientWidth; return { x: e.nativeEvent.offsetX * k, y: e.nativeEvent.offsetY * k } }
  const dentro = e => { const p = punto(e); return Math.hypot(p.x - c.cx, p.y - c.cy) <= c.r }
  const ambos = ev => e => { fondo[ev]?.(e); circulo?.[ev]?.(e) }
  return {
    onPointerDown: e => {
      if (mover && dentro(e)) { e.currentTarget.setPointerCapture(e.pointerId); moviendo = { x: e.clientX, y: e.clientY, cx: c.cx, cy: c.cy }; return }
      ;(circulo && dentro(e) ? circulo : fondo).onPointerDown?.(e)
    },
    onPointerMove: e => {
      if (moviendo && mover) {
        const k = 1080 / e.currentTarget.clientWidth
        mover({ cx: Math.round(moviendo.cx + (e.clientX - moviendo.x) * k), cy: Math.round(moviendo.cy + (e.clientY - moviendo.y) * k) })
        return
      }
      ambos('onPointerMove')(e)
    },
    onPointerUp: e => { moviendo = null; ambos('onPointerUp')(e) },
    onPointerCancel: e => { moviendo = null; ambos('onPointerCancel')(e) },
  }
}
