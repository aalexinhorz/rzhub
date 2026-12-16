// "Estadísticas del partido" para redes (1080×1350, sin foto): logo de la
// competición, título, los dos escudos con el marcador y las estadísticas
// de equipo elegidas (de stats_equipo_partido) con su barra partida.

import { casilla } from './graficoRival'
import { AMARILLO, TEXTO, TITULOS, ajustar, fondoAzul, imagen, logoRz, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const M = 70

// "82% (272/333)" → "82%"; "1.07" → "1,07".
export const valorCorto = v => String(v ?? '–').replace(/\s*\(.*\)\s*/, '').replace(/(\d)\.(\d)/g, '$1,$2').trim() || '–'
const numero = v => { const m = String(v || '').match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : 0 }

/**
 * datos: { titulo, local, visitante, golesLocal, golesVisitante, zaragozaLocal, pie,
 *          filas: [{ etiqueta, local, visitante }] }
 * recursos: { logo, escudoLocal, escudoVisitante, logoCompeticion }
 */
export function dibujarGraficoStatsPartido(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoAzul(g, ANCHO, ALTO)
  // Brillo suave arriba, como en el resto de plantillas de partido.
  const brillo = g.createRadialGradient(ANCHO / 2, 0, 0, ANCHO / 2, 0, 700)
  brillo.addColorStop(0, 'rgba(0,69,191,0.55)')
  brillo.addColorStop(1, 'rgba(0,69,191,0)')
  g.fillStyle = brillo
  g.fillRect(0, 0, ANCHO, 700)

  imagen(g, recursos.logoCompeticion, ANCHO / 2, 70, 80)

  // Título: lo que va entre *asteriscos*, en amarillo (por defecto, todo).
  const titulo = (datos.titulo || '').toUpperCase()
  if (titulo) {
    const trozos = titulo.includes('*') ? titulo.split('*').map((t, i) => [t, i % 2 === 1]) : [[titulo, true]]
    const plano = trozos.map(t => t[0]).join('')
    const t = ajustar(g, plano, x => `700 ${x}px ${TITULOS}`, 150, ANCHO - 2 * M, 70)
    g.font = `700 ${t}px ${TITULOS}`
    let x = ANCHO / 2 - g.measureText(plano).width / 2
    for (const [trozo, amarillo] of trozos) {
      texto(g, trozo, x, 262, `700 ${t}px ${TITULOS}`, amarillo ? AMARILLO : '#ffffff')
      g.font = `700 ${t}px ${TITULOS}`
      x += g.measureText(trozo).width
    }
  }

  // Escudos y marcador.
  const lado = 132
  const yEsc = 300
  casilla(g, recursos.escudoLocal, M, yEsc, lado, datos.zaragozaLocal)
  casilla(g, recursos.escudoVisitante, ANCHO - M - lado, yEsc, lado, !datos.zaragozaLocal)
  const marcador = `${datos.golesLocal ?? '-'}  -  ${datos.golesVisitante ?? '-'}`
  texto(g, marcador, ANCHO / 2, yEsc + lado / 2 + 58, `700 168px ${TITULOS}`, '#ffffff', 'center')
  const nombre = (n, x, alinear) => {
    const t = ajustar(g, n.toUpperCase(), s => `800 ${s}px ${TEXTO}`, 20, 250, 13)
    texto(g, n.toUpperCase(), x, yEsc + lado + 36, `800 ${t}px ${TEXTO}`, '#ffffff', alinear, '0px')
  }
  nombre(datos.local || '', M, 'left')
  nombre(datos.visitante || '', ANCHO - M, 'right')

  // Filas.
  const filas = (datos.filas || []).slice(0, 10)
  const arriba = 520
  const abajo = 1190
  const alto = filas.length ? (abajo - arriba) / filas.length : 0
  const colorLocal = datos.zaragozaLocal ? AMARILLO : '#ffffff'
  const colorVisitante = datos.zaragozaLocal ? '#ffffff' : AMARILLO
  const tamValor = Math.min(70, alto * 0.62)
  filas.forEach((f, i) => {
    const y = arriba + i * alto
    const a = numero(f.local), b = numero(f.visitante)
    const base = y + alto * 0.52
    texto(g, valorCorto(f.local), M, base, `700 ${tamValor}px ${TITULOS}`, a >= b ? '#ffffff' : 'rgba(255,255,255,0.55)', 'left')
    texto(g, valorCorto(f.visitante), ANCHO - M, base, `700 ${tamValor}px ${TITULOS}`, b >= a ? '#ffffff' : 'rgba(255,255,255,0.55)', 'right')
    const tEt = ajustar(g, f.etiqueta.toUpperCase(), s => `700 ${s}px ${TEXTO}`, 21, ANCHO - 2 * M - 300, 14)
    texto(g, f.etiqueta.toUpperCase(), ANCHO / 2, base - tamValor * 0.22, `700 ${tEt}px ${TEXTO}`, 'rgba(255,255,255,0.85)', 'center', '1.5px')
    // Barra partida (proporción de cada equipo), con un hueco en medio.
    const yb = base + 16
    const ancho = ANCHO - 2 * M
    const total = a + b
    const pa = total ? a / total : 0.5
    const hueco = 6
    const wa = Math.max(0, (ancho - hueco) * pa)
    const wb = Math.max(0, ancho - hueco - wa)
    g.fillStyle = 'rgba(255,255,255,0.1)'
    g.beginPath(); g.roundRect(M, yb, ancho, 10, 5); g.fill()
    if (total) {
      if (wa > 0) { g.fillStyle = colorLocal; g.beginPath(); g.roundRect(M, yb, wa, 10, 5); g.fill() }
      if (wb > 0) { g.fillStyle = colorVisitante; g.beginPath(); g.roundRect(M + wa + hueco, yb, wb, 10, 5); g.fill() }
    }
  })

  if (datos.pie) texto(g, datos.pie, ANCHO / 2, 1222, `500 17px ${TEXTO}`, 'rgba(255,255,255,0.55)', 'center', '0.5px')
  if (recursos.logo) logoRz(g, recursos.logo, ANCHO / 2 - 70, 1250, 140)
  g.restore()
}
