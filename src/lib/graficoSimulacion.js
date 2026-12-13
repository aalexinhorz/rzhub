// Plantilla "Simulación del partido" (1080×1350, 4:5): el partido de Copa
// jugado 50.000 veces (src/lib/simuladorPartido.js). Arriba los escudos, en
// grande el % de veces que pasa el Real Zaragoza, debajo cómo acaba a 90'
// (gana / empate / pierde) y los resultados que más se repiten.

import { AMARILLO, TEXTO, TITULOS, ajustar, fondoAzul, hayImagen, imagen, logoRz, texto } from './graficosTexto'

export const ANCHO = 1080
export const ALTO = 1350
const M = 60
const pct = x => `${(x * 100).toFixed(1).replace('.', ',')}%`

function barra(g, x, y, w, h, frac, color) {
  g.fillStyle = 'rgba(255,255,255,0.1)'
  g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill()
  if (frac > 0) {
    g.fillStyle = color
    g.beginPath(); g.roundRect(x, y, Math.max(h, w * frac), h, h / 2); g.fill()
  }
}

export function dibujarSimulacion(g, datos, recursos) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.save()
  g.textBaseline = 'alphabetic'
  fondoAzul(g, ANCHO, ALTO)
  const r = datos.res
  const cx = ANCHO / 2

  logoRz(g, recursos.logo, M, 48, 170, true)
  texto(g, (datos.etiqueta || '').toUpperCase(), ANCHO - M, 96, `700 22px ${TEXTO}`, 'rgba(255,255,255,0.8)', 'right', '2px')

  // Título con la parte entre *asteriscos* en amarillo.
  const titulo = (datos.titulo || '').toUpperCase()
  const trozos = titulo.split('*').map((t, i) => ({ t, amarillo: i % 2 === 1 })).filter(x => x.t)
  const limpio = trozos.map(x => x.t).join('')
  const tt = ajustar(g, limpio, n => `700 ${n}px ${TITULOS}`, 150, ANCHO - 2 * M, 60)
  g.font = `700 ${tt}px ${TITULOS}`
  let x = cx - g.measureText(limpio).width / 2
  for (const tr of trozos) {
    texto(g, tr.t, x, 290, `700 ${tt}px ${TITULOS}`, tr.amarillo ? AMARILLO : '#ffffff')
    g.font = `700 ${tt}px ${TITULOS}`
    x += g.measureText(tr.t).width
  }
  if (datos.subtitulo) {
    const ts = ajustar(g, datos.subtitulo.toUpperCase(), n => `800 ${n}px ${TEXTO}`, 26, ANCHO - 2 * M, 14)
    texto(g, datos.subtitulo.toUpperCase(), cx, 340, `800 ${ts}px ${TEXTO}`, 'rgba(255,255,255,0.85)', 'center', '1px')
  }

  if (!r) { g.restore(); return }

  // Escudos y el % de que pase el Real Zaragoza en medio.
  const yE = 520
  if (hayImagen(recursos.escudoRz)) imagen(g, recursos.escudoRz, 190, yE, 170)
  if (hayImagen(recursos.escudoRival)) imagen(g, recursos.escudoRival, ANCHO - 190, yE, 170)
  texto(g, pct(r.pasa), cx, yE + 60, `700 210px ${TITULOS}`, AMARILLO, 'center')
  texto(g, 'PASA EL REAL ZARAGOZA', cx, yE + 108, `800 24px ${TEXTO}`, '#ffffff', 'center', '2px')

  // Cómo acaba a 90'.
  let y = 730
  texto(g, "A LOS 90 MINUTOS", M, y, `800 22px ${TEXTO}`, 'rgba(255,255,255,0.7)', 'left', '2px')
  y += 24
  const filas = [['Gana el Real Zaragoza', r.v, AMARILLO], ['Empate (prórroga)', r.e, '#9fb7e8'], [`Gana el ${datos.rival}`, r.d, '#ffffff']]
  for (const [et, v, col] of filas) {
    texto(g, et, M, y + 30, `600 26px ${TEXTO}`, '#ffffff')
    texto(g, pct(v), ANCHO - M, y + 30, `700 44px ${TITULOS}`, col, 'right')
    barra(g, M, y + 44, ANCHO - 2 * M, 14, v, col)
    y += 92
  }

  // Resultados más repetidos.
  y += 26
  texto(g, 'RESULTADOS MÁS REPETIDOS (90′)', M, y, `800 22px ${TEXTO}`, 'rgba(255,255,255,0.7)', 'left', '2px')
  y += 24
  const top = r.marcadores.slice(0, 5)
  const w = (ANCHO - 2 * M - 4 * 16) / 5
  top.forEach(({ m, p }, i) => {
    const bx = M + i * (w + 16)
    g.fillStyle = i === 0 ? AMARILLO : 'rgba(255,255,255,0.08)'
    g.beginPath(); g.roundRect(bx, y, w, 150, 14); g.fill()
    texto(g, m, bx + w / 2, y + 88, `700 72px ${TITULOS}`, i === 0 ? '#011947' : '#ffffff', 'center')
    texto(g, pct(p), bx + w / 2, y + 128, `800 22px ${TEXTO}`, i === 0 ? '#011947' : 'rgba(255,255,255,0.8)', 'center')
  })

  texto(g, datos.nota || '', cx, ALTO - 54, `500 19px ${TEXTO}`, 'rgba(255,255,255,0.6)', 'center')
  g.restore()
}
