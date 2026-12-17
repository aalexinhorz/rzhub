// "Racha" (1080×1440, 3:4): foto a toda página y, a la derecha, una columna
// de filas con los últimos partidos: escudo local, marcador y escudo
// visitante. Cada fila del color del resultado (o toda verde / azul), con el
// centro oscuro y los lados brillantes, como la referencia (sin sombra).

import { imagen } from './graficosTexto'
import { COLOR_RESULTADO } from './graficoResultadosEscudos'
import { fondoLiso, fotoEn, logoArriba, tamPorCap, texto, veloHorizontal } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1440
export const ZONA_FOTO = { x: 0, y: 0, w: ANCHO, h: ALTO }
const PX = 535, PW = 470, ARRIBA = 132, ABAJO = 1328
export const FUENTE_MARCADOR = '"Montserrat", Archivo, sans-serif'
const COLORES = { verde: '#00c736', azul: '#0a4fd1' }

// "#1fae5b" -> [r, g, b]
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const por = (c, k) => c.map(v => Math.min(255, v * k))

// Los cinco colores de una fila: centro oscuro (detrás del marcador), lado
// izquierdo brillante (más claro arriba) y lado derecho brillante (más claro
// abajo). Los verdes son los de la referencia, medidos píxel a píxel.
const VERDE = { centro: rgb('#176927'), izqArriba: rgb('#00da39'), izqAbajo: rgb('#00b230'), derArriba: rgb('#17b033'), derAbajo: rgb('#11da3a') }
function tonosDe(hex) {
  if (hex === COLORES.verde) return VERDE
  const c = rgb(hex)
  return { centro: por(c, 0.5), izqArriba: por(c, 1.05), izqAbajo: por(c, 0.86), derArriba: por(c, 0.84), derAbajo: por(c, 1.05) }
}

// Fondo de una fila (470×h), pintado punto a punto y guardado por color.
const cacheFilas = new Map()
function fondoFila(hex, h) {
  const clave = `${hex}|${Math.round(h)}`
  if (cacheFilas.has(clave)) return cacheFilas.get(clave)
  const W = PW * 2, Hh = Math.round(h * 2)
  const c = document.createElement('canvas')
  c.width = W; c.height = Hh
  const g = c.getContext('2d')
  const img = g.createImageData(W, Hh)
  const t = tonosDe(hex)
  for (let y = 0; y < Hh; y++) {
    const v = y / (Hh - 1)
    const izq = t.izqArriba.map((a, k) => a + (t.izqAbajo[k] - a) * v)
    const der = t.derArriba.map((a, k) => a + (t.derAbajo[k] - a) * v)
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1)
      const wl = u < 0.45 ? 1 - u / 0.45 : 0
      const wr = u > 0.68 ? Math.pow((u - 0.68) / 0.32, 1.3) : 0
      const i = (y * W + x) * 4
      for (let k = 0; k < 3; k++) img.data[i + k] = t.centro[k] * (1 - wl - wr) + izq[k] * wl + der[k] * wr
      img.data[i + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  cacheFilas.set(clave, c)
  return c
}

/**
 * datos: { partidos: [{ local, visitante, golesLocal, golesVisitante, resultado: 'V'|'E'|'D' }],
 *          colores ('resultado' | 'verde' | 'azul'), fondo, velo, credito, ajusteFoto }
 * recursos: { foto, logo, escudos: [[imgLocal, imgVisitante], …] }
 */
export function dibujarRacha(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, ALTO, datos.fondo)
  fotoEn(g, recursos.foto, ZONA_FOTO, datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 60)) / 100
  veloHorizontal(g, 250, 1080, 0, ALTO, o, datos.fondo)
  logoArriba(g, recursos.logo, 40, 34, 64)

  const lista = (datos.partidos || []).slice(0, 10)
  const n = lista.length
  if (n) {
    const h = Math.min(150, (ABAJO - ARRIBA) / Math.max(n, 1))
    const y0 = n >= 8 ? ARRIBA : ARRIBA + ((ABAJO - ARRIBA) - h * n) / 2
    g.save()
    g.beginPath(); g.roundRect(PX, y0, PW, h * n, 12); g.clip()
    const tamMarcador = tamPorCap(g, 800, FUENTE_MARCADOR, 52 * Math.min(1, h / 120))
    lista.forEach((p, i) => {
      const y = y0 + i * h
      const hex = datos.colores === 'verde' ? COLORES.verde : datos.colores === 'azul' ? COLORES.azul : (p.resultado === 'V' ? COLORES.verde : COLOR_RESULTADO[p.resultado] || COLOR_RESULTADO.E)
      // Filas pegadas, sin rendijas: bordes en píxel entero.
      const ya = Math.round(y), yb = Math.round(y + h)
      g.drawImage(fondoFila(hex, h), PX, ya, PW, yb - ya)
      // Línea de separación con la fila de arriba, como en la referencia:
      // ~3 px gris verdoso (se ve sobre todo en el centro oscuro, casi nada en
      // el borde izquierdo) y una sombra fina debajo.
      if (i) {
        const linea = g.createLinearGradient(PX, 0, PX + PW, 0)
        linea.addColorStop(0, 'rgba(62,92,68,0.15)')
        linea.addColorStop(0.25, 'rgba(62,92,68,0.75)')
        linea.addColorStop(0.55, 'rgba(62,92,68,0.95)')
        linea.addColorStop(1, 'rgba(40,70,48,0.8)')
        g.fillStyle = linea
        g.fillRect(PX, ya - 1.5, PW, 3)
        g.fillStyle = 'rgba(0,30,8,0.28)'
        g.fillRect(PX, ya + 1.5, PW, 1.5)
      }
      const cy = y + h / 2
      const lado = Math.min(74, h * 0.62)
      imagen(g, recursos.escudos?.[i]?.[0], 608, cy, lado)
      imagen(g, recursos.escudos?.[i]?.[1], 930, cy, lado)
      const fuente = `800 ${tamMarcador}px ${FUENTE_MARCADOR}`
      g.font = fuente
      const cap = g.measureText('0').actualBoundingBoxAscent
      // "1 - 0" con los números pegados al guion, como la referencia.
      const partes = [String(p.golesLocal), '-', String(p.golesVisitante)]
      const anchos = partes.map(t => g.measureText(t).width)
      const hueco = tamMarcador * 0.16
      let xx = 770 - (anchos[0] + anchos[1] + anchos[2] + 2 * hueco) / 2
      partes.forEach((t, k) => { texto(g, t, xx, cy + cap / 2, fuente, '#ffffff', 'left'); xx += anchos[k] + hueco })
    })
    g.restore()
  }
  if (datos.credito) {
    g.save()
    g.translate(30, ALTO - 40); g.rotate(-Math.PI / 2)
    texto(g, `FOTO: ${datos.credito.toUpperCase()}`, 0, 0, '600 14px Archivo, sans-serif', 'rgba(255,255,255,0.75)', 'left', '1px')
    g.restore()
  }
  g.restore()
}
