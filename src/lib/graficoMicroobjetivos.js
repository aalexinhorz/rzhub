// "Microobjetivos" para redes (1080×1350, 4:5), estilo RZ Hub: los 9 bloques
// de 4 partidos de Ibai Gómez en una cuadrícula (puntos, meta, resultados y
// estado) y las cifras del colchón.
// Los datos salen de resumen() (src/lib/microobjetivos.js).

import { dibujarIcono } from './graficosIconos'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, ajustar, fondoAzul, logoRz, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const M = 60
const VERDE = '#1fbf6a'
const ROJO = '#e5383b'
const COLOR_RES = { v: VERDE, e: AMARILLO, d: ROJO }
const signo = n => (n > 0 ? `+${n}` : `${n}`)

// Pastilla amarilla arriba a la derecha con el texto en negro (editable).
function etiquetaArriba(g, t) {
  if (!t) return
  const txt = t.toUpperCase()
  const f = tam => `900 ${tam}px ${TEXTO}`
  const tam = ajustar(g, txt, f, 20, 560, 13)
  g.font = f(tam)
  if ('letterSpacing' in g) g.letterSpacing = '1.5px'
  const w = g.measureText(txt).width + 40
  if ('letterSpacing' in g) g.letterSpacing = '0px'
  caja(g, ANCHO - M - w, 56, w, 46, 23, AMARILLO)
  texto(g, txt, ANCHO - M - w / 2, 79 + tam * 0.36, f(tam), '#0b0d12', 'center', '1.5px')
}

function caja(g, x, y, w, h, r, relleno, borde, grosor = 2) {
  g.beginPath(); g.roundRect(x, y, w, h, r)
  if (relleno) { g.fillStyle = relleno; g.fill() }
  if (borde) { g.strokeStyle = borde; g.lineWidth = grosor; g.stroke() }
}

function cifra(g, x, y, w, valor, etiqueta, destacada) {
  caja(g, x, y, w, 118, 16, destacada ? 'rgba(255,213,0,0.12)' : 'rgba(255,255,255,0.06)', destacada ? 'rgba(255,213,0,0.6)' : 'rgba(255,255,255,0.12)')
  texto(g, valor, x + 24, y + 82, `700 86px ${TITULOS}`, destacada ? AMARILLO : '#ffffff')
  g.font = `700 86px ${TITULOS}`
  const wv = g.measureText(valor).width
  const f = tam => `700 ${tam}px ${TEXTO}`
  const tam = ajustar(g, etiqueta.toUpperCase(), f, 18, w - wv - 60, 12)
  texto(g, etiqueta.toUpperCase(), x + 24 + wv + 16, y + 70, f(tam), 'rgba(255,255,255,0.75)', 'left', '1px')
}

function bloque(g, b, x, y, w, h, actual, escudos = {}) {
  const estado = b.pendientes === 0 ? (b.puntos >= b.meta ? 'ok' : 'ko') : actual ? 'vivo' : b.puntos >= b.meta ? 'ok' : 'pend'
  const borde = { ok: 'rgba(31,191,106,0.7)', ko: 'rgba(229,56,59,0.75)', vivo: AMARILLO, pend: 'rgba(255,255,255,0.12)' }[estado]
  caja(g, x, y, w, h, 18, actual ? 'rgba(255,213,0,0.10)' : 'rgba(255,255,255,0.05)', borde, actual ? 4 : 2)
  texto(g, `BLOQUE ${b.n}`, x + 20, y + 40, `800 22px ${TEXTO}`, '#ffffff', 'left', '1px')
  texto(g, `J${b.jornadas[0]}–J${b.jornadas[3]}`, x + 20, y + 64, `500 17px ${TEXTO}`, 'rgba(255,255,255,0.55)')
  // Etiqueta de estado
  const pill = { ok: ['✓', VERDE, AZUL_OSCURO], ko: ['✗', ROJO, '#ffffff'], vivo: ['AHORA', AMARILLO, AZUL_OSCURO], pend: null }[estado]
  if (pill) {
    g.font = `900 15px ${TEXTO}`
    const pw = Math.max(34, g.measureText(pill[0]).width + 22)
    caja(g, x + w - 20 - pw, y + 20, pw, 30, 15, pill[1])
    texto(g, pill[0], x + w - 20 - pw / 2, y + 41, `900 15px ${TEXTO}`, pill[2], 'center', '1px')
  }
  // Puntos / 12 y meta
  const jugados = b.partidos.some(p => p.res)
  texto(g, jugados ? String(b.puntos) : '–', x + 20, y + 142, `700 82px ${TITULOS}`, estado === 'pend' ? 'rgba(255,255,255,0.45)' : '#ffffff')
  g.font = `700 82px ${TITULOS}`
  const wp = g.measureText(jugados ? String(b.puntos) : '–').width
  texto(g, '/ 12', x + 28 + wp, y + 140, `700 22px ${TEXTO}`, 'rgba(255,255,255,0.5)')
  texto(g, `META ${b.meta}`, x + w - 20, y + 140, `900 18px ${TEXTO}`, AMARILLO, 'right', '1px')
  // Barra con la marca de la meta
  const bx = x + 20, bw = w - 40, by = y + 156
  caja(g, bx, by, bw, 10, 5, 'rgba(255,255,255,0.1)')
  if (b.puntos) caja(g, bx, by, (bw * b.puntos) / 12, 10, 5, estado === 'ko' ? ROJO : AMARILLO)
  g.fillStyle = '#ffffff'; g.fillRect(bx + (bw * b.meta) / 12 - 1.5, by - 5, 3, 20)
  // Con sitio (tarjeta alta): los 4 partidos en lista; si no, solo los marcadores.
  if (h >= 330) {
    const y1 = y + 196, rh = (h - 196 - 18) / 4
    b.partidos.forEach((p, i) => {
      const ry = y1 + i * rh, mid = ry + rh / 2
      if (i) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 20, ry, w - 40, 1) }
      texto(g, `J${p.jornada}`, x + 20, mid + 7, `800 18px ${TEXTO}`, 'rgba(255,255,255,0.5)')
      dibujarIcono(g, p.local ? 'casa' : 'avion', x + 70, mid - 10, 20, 'rgba(255,255,255,0.7)', 2.2)
      imagenEn(g, escudos[p.rival], x + 118, mid, 32)
      const fr = t => `800 ${t}px ${TEXTO}`
      const nombre = cortoEq(p.rival).toUpperCase()
      const tr = ajustar(g, nombre, fr, 22, w - 40 - 90 - 150, 13)
      texto(g, nombre, x + 144, mid + 8, fr(tr), '#ffffff')
      const pw = 90, px = x + w - 20 - pw
      if (p.res) {
        caja(g, px, mid - 18, pw, 36, 8, COLOR_RES[p.res])
        texto(g, p.marcador, px + pw / 2, mid + 7, `900 19px ${TEXTO}`, p.res === 'd' ? '#ffffff' : AZUL_OSCURO, 'center')
      } else {
        caja(g, px, mid - 18, pw, 36, 8, null, 'rgba(255,255,255,0.3)', 1.5)
        texto(g, 'POR JUGAR', px + pw / 2, mid + 5, `800 12px ${TEXTO}`, 'rgba(255,255,255,0.65)', 'center', '1px')
      }
    })
    return
  }
  const cw = (w - 40 - 3 * 8) / 4
  b.partidos.forEach((p, i) => {
    const cx = x + 20 + i * (cw + 8), cy = y + h - 46
    if (p.res) {
      caja(g, cx, cy, cw, 30, 7, COLOR_RES[p.res])
      texto(g, p.marcador, cx + cw / 2, cy + 21, `800 16px ${TEXTO}`, p.res === 'd' ? '#ffffff' : AZUL_OSCURO, 'center')
    } else {
      caja(g, cx, cy, cw, 30, 7, null, 'rgba(255,255,255,0.25)', 1.5)
      texto(g, `J${p.jornada}`, cx + cw / 2, cy + 21, `700 14px ${TEXTO}`, 'rgba(255,255,255,0.5)', 'center')
    }
  })
}

/**
 * datos: { r (resumen), titulo, pie }
 * recursos: { logo }
 */
export function dibujarGraficoMicroobjetivos(g, datos, recursos) {
  fondoAzul(g, ANCHO, ALTO)
  const r = datos.r
  logoRz(g, recursos.logo, M, 46, 170)
  etiquetaArriba(g, datos.etiqueta)

  // Título en dos colores: "Los bloques | de Ibai" → blanco | amarillo
  const [t1, t2 = ''] = String(datos.titulo || '').toUpperCase().split('|').map(s => s.trim())
  const f = tam => `700 ${tam}px ${TITULOS}`
  const tam = ajustar(g, `${t1} ${t2}`, f, 150, ANCHO - 2 * M, 70)
  g.font = f(tam)
  texto(g, t1, M, 250, f(tam), '#ffffff')
  if (t2) texto(g, t2, M + g.measureText(`${t1} `).width, 250, f(tam), AMARILLO)

  if (!r) return
  const cerrados = r.bloques.filter(b => !b.final && b.pendientes === 0)
  const cw = (ANCHO - 2 * M - 2 * 16) / 3
  cifra(g, M, 290, cw, signo(r.colchonReal), 'Colchón', true)
  cifra(g, M + cw + 16, 290, cw, String(r.puntos), `Puntos · ${r.jugados} PJ`)
  cifra(g, M + 2 * (cw + 16), 290, cw, `${cerrados.filter(b => b.puntos >= b.meta).length}/${cerrados.length}`, 'Bloques cumplidos')

  // Cuadrícula con los bloques elegidos (todos si no se elige ninguno):
  // 2 → 2 columnas, 3 → 3, 4 → 2 × 2, 5-6 → 3 × 2, 7-9 → 3 × 3.
  const elegidos = r.bloques.filter(b => !b.final && (!datos.seleccion?.length || datos.seleccion.includes(b.n)))
  const n = elegidos.length
  const cols = n === 2 || n === 4 ? 2 : Math.min(3, n)
  const filas = Math.ceil(n / cols)
  const gx = 16, gy = 16, w = (ANCHO - 2 * M - (cols - 1) * gx) / cols
  const disponible = ALTO - 100 - 432
  const h = Math.min(n <= 4 ? 620 : 300, (disponible - (filas - 1) * gy) / filas)
  const y0 = 432 + Math.max(0, (disponible - (filas * h + (filas - 1) * gy)) / 2)
  elegidos.forEach((b, i) => {
    bloque(g, b, M + (i % cols) * (w + gx), y0 + Math.floor(i / cols) * (h + gy), w, h, r.actual?.n === b.n, recursos.escudos)
  })

  if (datos.pie) texto(g, datos.pie, ANCHO / 2, ALTO - 34, `600 22px ${TEXTO}`, 'rgba(255,255,255,0.75)', 'center', '1px')
}

const CORTOS = { 'Real Madrid Castilla': 'Castilla', 'Villarreal CF "B"': 'Villarreal B', 'Juventud de Torremolinos CF': 'Torremolinos', 'Gimnàstic de Tarragona': 'Nàstic', 'Hércules de Alicante CF': 'Hércules', 'CF Rayo Majadahonda': 'Rayo Majadahonda' }
const cortoEq = n => CORTOS[n] || (n || '').replace(/^(CF|CD|UD|AD|UE|CE|SD|FC)\s+|\s+(CF|FC)$/g, '').trim()
const fechaCorta = f => (f ? new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '').toUpperCase() : '')

function imagenEn(g, img, cx, cy, caja) {
  if (!img?.complete || !img.naturalWidth) return
  const s = Math.min(caja / img.naturalWidth, caja / img.naturalHeight)
  g.drawImage(img, cx - img.naturalWidth * s / 2, cy - img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s)
}

/**
 * Un solo bloque en grande.
 * datos: { r (resumen), bloque (n), pie }
 * recursos: { logo, escudos: { nombre: img } }
 */
export function dibujarBloqueSolo(g, datos, recursos) {
  fondoAzul(g, ANCHO, ALTO)
  const r = datos.r
  logoRz(g, recursos.logo, M, 46, 170)
  etiquetaArriba(g, datos.etiqueta)
  if (!r) return
  const b = r.bloques.find(x => x.n === Number(datos.bloque)) || r.actual || r.bloques[0]
  const actual = r.actual?.n === b.n
  const estado = b.pendientes === 0 ? (b.puntos >= b.meta ? 'ok' : 'ko') : actual ? 'vivo' : b.puntos >= b.meta ? 'ok' : 'pend'

  // Cabecera: BLOQUE N + jornadas + estado
  texto(g, `BLOQUE ${b.n}`, M, 290, `700 190px ${TITULOS}`, '#ffffff')
  g.font = `700 190px ${TITULOS}`
  const wt = g.measureText(`BLOQUE ${b.n}`).width
  texto(g, `J${b.jornadas[0]}–J${b.jornadas[3]}`, M + wt + 24, 220, `800 30px ${TEXTO}`, 'rgba(255,255,255,0.6)', 'left', '1px')
  const pill = { ok: ['CUMPLIDO ✓', VERDE, AZUL_OSCURO], ko: ['NO CUMPLIDO', ROJO, '#ffffff'], vivo: ['EN JUEGO', AMARILLO, AZUL_OSCURO], pend: ['POR JUGAR', 'rgba(255,255,255,0.15)', '#ffffff'] }[estado]
  g.font = `900 22px ${TEXTO}`
  const pw = g.measureText(pill[0]).width + 36
  caja(g, M + wt + 24, 240, pw, 44, 22, pill[1])
  texto(g, pill[0], M + wt + 24 + pw / 2, 270, `900 22px ${TEXTO}`, pill[2], 'center', '1px')

  // Marcador del bloque y barra con la meta
  const jugados = b.partidos.some(p => p.res)
  texto(g, jugados ? String(b.puntos) : '0', M, 470, `700 190px ${TITULOS}`, estado === 'ko' ? ROJO : AMARILLO)
  g.font = `700 190px ${TITULOS}`
  const wp = g.measureText(jugados ? String(b.puntos) : '0').width
  texto(g, '/ 12 PUNTOS', M + wp + 20, 466, `800 34px ${TEXTO}`, 'rgba(255,255,255,0.7)', 'left', '1px')
  texto(g, `META ${b.meta}`, ANCHO - M, 466, `900 40px ${TEXTO}`, '#ffffff', 'right', '1px')
  const bx = M, bw = ANCHO - 2 * M, by = 500
  caja(g, bx, by, bw, 22, 11, 'rgba(255,255,255,0.1)')
  if (b.puntos) caja(g, bx, by, (bw * b.puntos) / 12, 22, 11, estado === 'ko' ? ROJO : AMARILLO)
  g.fillStyle = '#ffffff'; g.fillRect(bx + (bw * b.meta) / 12 - 3, by - 10, 6, 42)

  // Los 4 partidos
  const h = 120, gap = 16, y0 = 568
  b.partidos.forEach((p, i) => {
    const y = y0 + i * (h + gap)
    caja(g, M, y, ANCHO - 2 * M, h, 18, 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.1)')
    texto(g, `J${p.jornada}`, M + 30, y + 54, `800 26px ${TEXTO}`, 'rgba(255,255,255,0.55)')
    texto(g, fechaCorta(p.fecha), M + 30, y + 86, `600 18px ${TEXTO}`, 'rgba(255,255,255,0.4)')
    imagenEn(g, recursos.escudos?.[p.rival], M + 170, y + h / 2, 72)
    const fr = t => `800 ${t}px ${TEXTO}`
    const tr = ajustar(g, cortoEq(p.rival).toUpperCase(), fr, 36, 420, 22)
    texto(g, cortoEq(p.rival).toUpperCase(), M + 230, y + 58, fr(tr), '#ffffff')
    dibujarIcono(g, p.local ? 'casa' : 'avion', M + 230, y + 72, 24, 'rgba(255,255,255,0.75)', 2.2)
    texto(g, p.local ? 'En casa' : 'Fuera', M + 262, y + 92, `600 22px ${TEXTO}`, 'rgba(255,255,255,0.65)')
    const rx = ANCHO - M - 30 - 150
    if (p.res) {
      caja(g, rx, y + 30, 150, 60, 12, COLOR_RES[p.res])
      texto(g, p.marcador, rx + 75, y + 72, `900 34px ${TEXTO}`, p.res === 'd' ? '#ffffff' : AZUL_OSCURO, 'center')
    } else {
      caja(g, rx, y + 30, 150, 60, 12, null, 'rgba(255,255,255,0.35)', 2)
      texto(g, 'POR JUGAR', rx + 75, y + 68, `800 20px ${TEXTO}`, 'rgba(255,255,255,0.7)', 'center', '1px')
    }
  })

  texto(g, `Colchón acumulado: ${signo(r.colchonReal)}`, M, ALTO - 34, `800 22px ${TEXTO}`, '#ffffff', 'left', '1px')
  if (datos.pie) texto(g, datos.pie, ANCHO - M, ALTO - 34, `600 20px ${TEXTO}`, 'rgba(255,255,255,0.7)', 'right')
}
