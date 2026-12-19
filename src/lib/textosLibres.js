// Textos libres encima del gráfico: los escribes (con emojis del teclado del
// Mac: Ctrl+Cmd+Espacio) y los arrastras por el lienzo donde quieras.
// Cada texto: { texto, x, y, tam, color, familia, peso, sombra, giro,
// interlineado (% del tamaño), espaciado (px entre letras) }.
// x, y: el centro del texto, en píxeles del gráfico (1080 de ancho).

import { cssFuente } from './fuentesEditables'

export const TEXTO_LIBRE = { texto: 'Texto', x: 540, y: 560, tam: 80, color: '#ffffff', familia: 'Montserrat', peso: 800, sombra: true, giro: 0, interlineado: 112, espaciado: 0 }

// Fuente con los emojis de respaldo (Apple en el Mac, los de Windows o Google).
const fuente = t => cssFuente({ familia: t.familia, peso: t.peso }, t.tam).replace(', sans-serif', ', "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif')
const lineasDe = t => String(t.texto || '').split('\n')
const altoLinea = t => t.tam * (t.interlineado ?? 112) / 100
const esp = t => `${t.espaciado || 0}px`

let medidor = null
function caja(t) {
  if (!medidor && typeof document !== 'undefined') medidor = document.createElement('canvas').getContext('2d')
  if (!medidor) return { w: 0, h: 0 }
  medidor.font = fuente(t)
  if ('letterSpacing' in medidor) medidor.letterSpacing = esp(t)
  const w = Math.max(...lineasDe(t).map(l => medidor.measureText(l).width))
  return { w, h: lineasDe(t).length * altoLinea(t) }
}

export function dibujarTextosLibres(g, textos) {
  for (const t of textos || []) {
    if (!String(t.texto || '').trim()) continue
    const ls = lineasDe(t)
    g.save()
    g.translate(t.x, t.y)
    if (t.giro) g.rotate((t.giro * Math.PI) / 180)
    g.font = fuente(t)
    // El espaciado también se añade tras la última letra: se compensa para que quede centrado.
    if ('letterSpacing' in g) { g.letterSpacing = esp(t); g.translate((t.espaciado || 0) / 2, 0) }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = t.color || '#ffffff'
    if (t.sombra) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = t.tam * 0.18; g.shadowOffsetY = t.tam * 0.04 }
    const y0 = -((ls.length - 1) * altoLinea(t)) / 2
    ls.forEach((l, i) => g.fillText(l, 0, y0 + i * altoLinea(t)))
    g.restore()
  }
}

// El texto (el de más arriba) que hay bajo un punto, o -1.
export function textoEn(textos, p) {
  for (let i = (textos || []).length - 1; i >= 0; i--) {
    const t = textos[i]
    const { w, h } = caja(t)
    // Se deshace el giro para comprobar sobre la caja recta.
    const a = -((t.giro || 0) * Math.PI) / 180
    const dx = p.x - t.x, dy = p.y - t.y
    const x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a)
    if (Math.abs(x) <= w / 2 + 16 && Math.abs(y) <= h / 2 + 12) return i
  }
  return -1
}

// Envuelve los manejadores del lienzo: si pulsas sobre un texto, lo
// arrastras; si no, sigue lo de siempre (foto, círculo…).
let moviendo = null
export function arrastreConTextos(base, textos, mover) {
  if (!textos?.length) return base
  const k = e => 1080 / e.currentTarget.clientWidth
  return {
    onPointerDown: e => {
      const i = textoEn(textos, { x: e.nativeEvent.offsetX * k(e), y: e.nativeEvent.offsetY * k(e) })
      if (i < 0) { base.onPointerDown?.(e); return }
      e.currentTarget.setPointerCapture(e.pointerId)
      moviendo = { i, x: e.clientX, y: e.clientY, tx: textos[i].x, ty: textos[i].y }
    },
    onPointerMove: e => {
      if (!moviendo) { base.onPointerMove?.(e); return }
      mover(moviendo.i, { x: Math.round(moviendo.tx + (e.clientX - moviendo.x) * k(e)), y: Math.round(moviendo.ty + (e.clientY - moviendo.y) * k(e)) })
    },
    onPointerUp: e => { if (moviendo) moviendo = null; else base.onPointerUp?.(e) },
    onPointerCancel: e => { if (moviendo) moviendo = null; else base.onPointerCancel?.(e) },
  }
}
