// Imagen 1080×1350 con los 16 cruces del simulador del sorteo de Copa
// (/sorteo-copa). El cruce del Real Zaragoza va arriba, en grande y en amarillo.
import { cargarImagen, contextoGrafico, ESCALA, escudoDe, urlParaCanvas } from './graficosComun'
import { fetchEscudoFallback } from './escudos'
import { cargarFuentes } from './graficoStats'
import { ALTO_STORIES, avisoEnlace } from './graficoPorra'
export { ALTO_STORIES }

export const ANCHO = 1080
export const ALTO = 1350
const AMARILLO = '#ffc800'
const FONDO = '#03101f'

// Los que en /escudos tienen tilde en el archivo (no cargan en el canvas) o no salen por su nombre.
export const ESCUDOS_SORTEO = {
  'CD Mirandés': '/escudos/mirandes.webp', 'Granada CF': '/escudos/granada.webp',
  'Cádiz CF': '/escudos/cadiz.webp', 'Deportivo de La Coruña': '/escudos/Depor.webp',
}

async function escudo(nombre) {
  const local = ESCUDOS_SORTEO[nombre] || escudoDe(nombre)
  if (local) return cargarImagen(encodeURI(local))
  const url = await fetchEscudoFallback(nombre)
  return url ? cargarImagen(urlParaCanvas(url), { cors: true }) : null
}

function imagen(g, img, cx, cy, tam) {
  if (!img) {
    g.fillStyle = 'rgba(255,255,255,0.12)'
    g.beginPath(); g.arc(cx, cy, tam / 2.4, 0, Math.PI * 2); g.fill()
    return
  }
  const k = Math.min(tam / img.width, tam / img.height)
  g.drawImage(img, cx - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k)
}

function texto(g, t, x, y, { tam = 24, peso = 700, color = '#fff', alinear = 'left', fuente = 'Archivo', max } = {}) {
  g.font = `${peso} ${tam}px ${fuente}`
  g.fillStyle = color
  g.textAlign = alinear
  g.textBaseline = 'middle'
  let s = t
  if (max) while (g.measureText(s).width > max && s.length > 3) s = s.slice(0, -2).trimEnd() + '…'
  g.fillText(s, x, y)
}

function caja(g, x, y, w, h, r, color) {
  g.fillStyle = color
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill()
}

// cruces: [{ local, visitante }], el del Real Zaragoza incluido.
export const TEXTOS_SORTEO = { etiqueta: 'COPA DEL REY · DIECISEISAVOS', titulo: 'MI SORTEO', cta: 'Haz tu sorteo en rzhub.es/sorteo-copa' }

// Carga el logo y los escudos de los equipos de los cruces: { logo, esc: { nombre: img } }.
export async function cargarRecursosSorteo(cruces) {
  const nombres = [...new Set(cruces.flatMap(x => [x.local, x.visitante]))]
  const [logo, ...imgs] = await Promise.all([cargarImagen('/LOGO_RZHUB.webp'), ...nombres.map(escudo)])
  return { logo, esc: Object.fromEntries(nombres.map((n, i) => [n, imgs[i]])) }
}

export async function generarImagenSorteo(cruces, textos) {
  await cargarFuentes()
  const c = document.createElement('canvas')
  c.width = ANCHO * ESCALA
  c.height = ALTO * ESCALA
  dibujarSorteo(contextoGrafico(c), cruces, await cargarRecursosSorteo(cruces), textos)
  return c
}

export function dibujarSorteo(g, cruces, { logo, esc = {} }, textos = {}) {
  const { etiqueta, titulo, cta } = { ...TEXTOS_SORTEO, ...textos }

  const grad = g.createLinearGradient(0, 0, 0, ALTO)
  grad.addColorStop(0, '#0b2a6b'); grad.addColorStop(1, FONDO)
  g.fillStyle = grad; g.fillRect(0, 0, ANCHO, ALTO)

  imagen(g, logo, ANCHO - 110, 70, 90)
  texto(g, etiqueta, 60, 62, { tam: 24, color: AMARILLO })
  texto(g, titulo.toUpperCase(), 56, 140, { tam: 130, fuente: 'Humane', max: ANCHO - 260 })

  // El del Real Zaragoza, destacado.
  const rz = cruces.find(x => x.local === 'Real Zaragoza' || x.visitante === 'Real Zaragoza')
  const resto = cruces.filter(x => x !== rz)
  caja(g, 60, 210, ANCHO - 120, 200, 24, 'rgba(255,200,0,0.14)')
  g.strokeStyle = AMARILLO; g.lineWidth = 3
  g.beginPath(); g.roundRect(60, 210, ANCHO - 120, 200, 24); g.stroke()
  if (rz) {
    imagen(g, esc[rz.local], 170, 290, 110)
    imagen(g, esc[rz.visitante], ANCHO - 170, 290, 110)
    texto(g, 'VS', ANCHO / 2, 290, { tam: 90, fuente: 'Humane', color: AMARILLO, alinear: 'center' })
    texto(g, rz.local, 170, 375, { tam: 26, alinear: 'center', max: 300 })
    texto(g, rz.visitante, ANCHO - 170, 375, { tam: 26, alinear: 'center', max: 300 })
  }

  // Los otros 15, en dos columnas.
  const y0 = 450, alto = 98, colW = (ANCHO - 120 - 20) / 2
  resto.forEach((x, i) => {
    const col = i < 8 ? 0 : 1
    const fila = col ? i - 8 : i
    const bx = 60 + col * (colW + 20), by = y0 + fila * alto
    caja(g, bx, by, colW, alto - 12, 14, 'rgba(255,255,255,0.06)')
    const cy = by + (alto - 12) / 2
    imagen(g, esc[x.local], bx + 34, cy, 44)
    imagen(g, esc[x.visitante], bx + colW - 34, cy, 44)
    texto(g, x.local, bx + 66, cy - 15, { tam: 19, max: colW - 140 })
    texto(g, x.visitante, bx + colW - 66, cy + 15, { tam: 19, alinear: 'right', max: colW - 140, color: '#d6e0f2' })
  })

  if (cta) texto(g, cta, ANCHO / 2, ALTO - 50, { tam: 26, color: AMARILLO, alinear: 'center', max: ANCHO - 120 })
}

// ── Anuncio del simulador (plantilla "Sorteo de Copa" de Gráficos) ──
// "¿Contra quién nos toca?": el Real Zaragoza contra una interrogación, los
// equipos de Primera que le pueden tocar y una pastilla que manda a la página.
export const TEXTOS_PROMO = {
  etiqueta: 'COPA DEL REY · DIECISEISAVOS',
  titulo: '¿Contra quién | nos toca?',
  rotuloRivales: 'Nos puede tocar cualquiera de estos',
  cta: 'Simula el sorteo',
  url: 'rzhub.es/sorteo-copa',
  nota: 'Sorteo oficial: hoy a las 13:00',
  avisoEnlace: 'Simula el sorteo aquí',
}

export async function cargarRecursosPromo(rivales) {
  const [logo, logoCopa, rz, ...imgs] = await Promise.all([
    cargarImagen('/LOGO_RZHUB.webp'), cargarImagen('/escudos/competiciones/copa-del-rey-blanco.svg'),
    escudo('Real Zaragoza'), ...rivales.map(escudo),
  ])
  return { logo, logoCopa, rz, rivales: imgs }
}

// Posiciones en post (1080×1350) y en stories (1080×1920, con el hueco del
// sticker de enlace de Buffer en Y_STICKER y el aviso encima).
const POST = { alto: ALTO, cab: 86, t1: 225, t2: 350, vs: 590, rotulo: 790, filas: 870, tamRival: 84, paso: 108, cta: 1085, nota: 1270 }
const STORIES = { alto: ALTO_STORIES, cab: 250, t1: 400, t2: 525, vs: 745, rotulo: 905, filas: 975, tamRival: 74, paso: 92, cta: 1420, nota: 1610 }

export function dibujarPromoSorteoStories(g, recursos, textos = {}) {
  dibujarPromoSorteo(g, recursos, textos, STORIES)
}

export function dibujarPromoSorteo(g, { logo, logoCopa, rz, rivales = [] }, textos = {}, L = POST) {
  const t = { ...TEXTOS_PROMO, ...textos }
  const ALTO = L.alto
  const grad = g.createLinearGradient(0, 0, 0, ALTO)
  grad.addColorStop(0, '#0b2a6b'); grad.addColorStop(0.55, '#061a3d'); grad.addColorStop(1, FONDO)
  g.fillStyle = grad; g.fillRect(0, 0, ANCHO, ALTO)
  // Halo amarillo detrás del cruce.
  const halo = g.createRadialGradient(ANCHO / 2, L.vs - 30, 40, ANCHO / 2, L.vs - 30, 520)
  halo.addColorStop(0, 'rgba(255,200,0,0.22)'); halo.addColorStop(1, 'rgba(255,200,0,0)')
  g.fillStyle = halo; g.fillRect(0, 0, ANCHO, ALTO)

  imagen(g, logoCopa, 100, L.cab, 96)
  imagen(g, logo, ANCHO - 110, L.cab, 90)
  texto(g, t.etiqueta, ANCHO / 2, L.cab, { tam: 24, color: AMARILLO, alinear: 'center', max: ANCHO - 400 })

  const [l1, l2 = ''] = t.titulo.split('|').map(x => x.trim().toUpperCase())
  texto(g, l1, ANCHO / 2, L.t1, { tam: 150, fuente: 'Humane', alinear: 'center', max: ANCHO - 100 })
  texto(g, l2, ANCHO / 2, L.t2, { tam: 150, fuente: 'Humane', color: AMARILLO, alinear: 'center', max: ANCHO - 100 })

  // Real Zaragoza vs ?
  imagen(g, rz, 300, L.vs, 250)
  texto(g, 'VS', ANCHO / 2, L.vs, { tam: 110, fuente: 'Humane', color: 'rgba(255,255,255,0.7)', alinear: 'center' })
  g.fillStyle = 'rgba(255,200,0,0.12)'; g.strokeStyle = AMARILLO; g.lineWidth = 5
  g.setLineDash([16, 12])
  g.beginPath(); g.arc(780, L.vs, 125, 0, Math.PI * 2); g.fill(); g.stroke()
  g.setLineDash([])
  texto(g, '?', 780, L.vs + 10, { tam: 230, fuente: 'Humane', color: AMARILLO, alinear: 'center' })

  // Los posibles rivales.
  texto(g, t.rotuloRivales.toUpperCase(), ANCHO / 2, L.rotulo, { tam: 22, color: '#a9bcdc', alinear: 'center', max: ANCHO - 120 })
  const porFila = Math.ceil(rivales.length / 2), tam = L.tamRival, hueco = 18
  rivales.forEach((img, i) => {
    const fila = i < porFila ? 0 : 1
    const n = fila ? rivales.length - porFila : porFila
    const k = fila ? i - porFila : i
    const x0 = ANCHO / 2 - (n * tam + (n - 1) * hueco) / 2
    const cx = x0 + k * (tam + hueco) + tam / 2, cy = L.filas + fila * L.paso
    g.fillStyle = 'rgba(255,255,255,0.07)'
    g.beginPath(); g.arc(cx, cy, tam / 2 + 6, 0, Math.PI * 2); g.fill()
    imagen(g, img, cx, cy, tam - 18)
  })

  // Pastilla grande.
  const w = 760, h = 120, x = (ANCHO - w) / 2, y = L.cta
  g.shadowColor = 'rgba(255,200,0,0.45)'; g.shadowBlur = 40
  caja(g, x, y, w, h, h / 2, AMARILLO)
  g.shadowBlur = 0
  texto(g, `🎱 ${t.cta}`.toUpperCase(), ANCHO / 2, y + 44, { tam: 44, peso: 800, color: FONDO, alinear: 'center', max: w - 60 })
  texto(g, t.url, ANCHO / 2, y + 90, { tam: 26, peso: 700, color: FONDO, alinear: 'center', max: w - 60 })
  if (L === STORIES) avisoEnlace(g, (t.avisoEnlace || 'Simula el sorteo aquí').toUpperCase())
  if (t.nota) texto(g, t.nota, ANCHO / 2, L.nota, { tam: 24, peso: 600, color: '#d6e0f2', alinear: 'center', max: ANCHO - 120 })
}
