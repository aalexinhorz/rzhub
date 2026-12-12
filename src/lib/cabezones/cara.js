// Cara de dibujo animado de un jugador, pintada en canvas a partir de los
// rasgos sacados de su foto (scripts/cabezones-caras.py): silueta de la
// cabeza, del pelo y de la barba, y posición de ojos, nariz y boca.
// Coordenadas de los rasgos: origen entre los ojos, unidad = distancia
// entre los ojos.

const CONTORNO = '#0b1530'

function hexARgb(hex) {
  const h = hex.replace('#', '')
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
}

function mezclar(hex, factor, hacia = 0) {
  const [r, g, b] = hexARgb(hex)
  const f = v => Math.round(v + (hacia - v) * factor)
  return `rgb(${f(r)},${f(g)},${f(b)})`
}

const luminancia = hex => {
  const [r, g, b] = hexARgb(hex)
  return 0.299 * r + 0.587 * g + 0.114 * b
}

// Traza una forma cerrada suavizada (curvas por los puntos medios).
function forma(g, pts, s) {
  if (!pts?.length) return
  const P = pts.map(([x, y]) => [x * s, y * s])
  const n = P.length
  const medio = i => [(P[i][0] + P[(i + 1) % n][0]) / 2, (P[i][1] + P[(i + 1) % n][1]) / 2]
  const m0 = medio(n - 1)
  g.moveTo(m0[0], m0[1])
  for (let i = 0; i < n; i++) {
    const m = medio(i)
    g.quadraticCurveTo(P[i][0], P[i][1], m[0], m[1])
  }
  g.closePath()
}

function cajaDe(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }
}

// Barba de dibujo según el tipo detectado: sombra (de varios días),
// perilla o completa. Se dibuja ya recortada por la silueta de la cabeza.
function dibujarBarba(g, cara, s, caja) {
  const u = s
  const [bD, bI] = cara.boca
  const [, ny] = cara.nariz
  const izq = Math.min(bD[0], bI[0])
  const der = Math.max(bD[0], bI[0])
  const yBoca = (bD[1] + bI[1]) / 2
  const fondo = caja.y1 + 0.2
  g.save()
  g.fillStyle = cara.barbaColor
  g.beginPath()
  if (cara.barba === 'perilla') {
    const ancho = (der - izq) * 0.42
    const cx = (izq + der) / 2
    g.moveTo((cx - ancho) * u, (yBoca + 0.16) * u)
    g.quadraticCurveTo(cx * u, (yBoca + 0.1) * u, (cx + ancho) * u, (yBoca + 0.16) * u)
    g.lineTo((cx + ancho * 0.8) * u, fondo * u)
    g.lineTo((cx - ancho * 0.8) * u, fondo * u)
    g.closePath()
    g.globalAlpha = 0.95
  } else {
    // De patilla a patilla por la mandíbula, subiendo en diagonal desde
    // la mejilla hasta las comisuras.
    const lado = Math.max(Math.abs(caja.x0), Math.abs(caja.x1)) + 0.2
    g.moveTo(-lado * u, (ny - 0.05) * u)
    g.lineTo((izq - 0.32) * u, (ny + 0.05) * u)
    g.quadraticCurveTo((izq - 0.12) * u, (yBoca - 0.05) * u, (izq - 0.02) * u, (yBoca + 0.12) * u)
    g.quadraticCurveTo(((izq + der) / 2) * u, (yBoca + 0.28) * u, (der + 0.02) * u, (yBoca + 0.12) * u)
    g.quadraticCurveTo((der + 0.12) * u, (yBoca - 0.05) * u, (der + 0.32) * u, (ny + 0.05) * u)
    g.lineTo(lado * u, (ny - 0.05) * u)
    g.lineTo(lado * u, fondo * u)
    g.lineTo(-lado * u, fondo * u)
    g.closePath()
    g.globalAlpha = cara.barba === 'sombra' ? 0.3 : 0.92
  }
  g.fill()
  g.restore()
}

// Dibuja la cara centrada en (cx, cy) cabiendo en un círculo de radio r.
export function dibujarCara(g, cara, cx, cy, r, opciones = {}) {
  const cabeza = cara.cabeza?.[0]
  if (!cabeza) return false
  const caja = cajaDe([...cabeza, ...(cara.peloFormas || []).flat()])
  const s = (r * 2) / Math.max(caja.w, caja.h * 0.92)
  const espejo = opciones.espejo ? -1 : 1

  g.save()
  g.translate(cx, cy)
  g.scale(espejo, 1)
  g.translate(-(caja.x0 + caja.w / 2) * s, -(caja.y0 + caja.h / 2) * s)
  g.lineJoin = 'round'
  g.lineCap = 'round'

  // Cabeza.
  g.beginPath()
  forma(g, cabeza, s)
  g.fillStyle = cara.piel
  g.fill()
  g.save()
  g.clip()
  // Sombra lateral para dar volumen.
  const vol = g.createLinearGradient(caja.x0 * s, 0, caja.x1 * s, 0)
  vol.addColorStop(0, 'rgba(255,255,255,0.12)')
  vol.addColorStop(0.55, 'rgba(0,0,0,0)')
  vol.addColorStop(1, 'rgba(60,20,0,0.22)')
  g.fillStyle = vol
  g.fillRect(caja.x0 * s - 5, caja.y0 * s - 5, caja.w * s + 10, caja.h * s + 10)

  // Barba (recortada por la cabeza).
  if (cara.barba && cara.barba !== 'nada') dibujarBarba(g, cara, s, caja)
  g.restore()
  g.strokeStyle = CONTORNO
  g.lineWidth = Math.max(2, r * 0.07)
  g.beginPath()
  forma(g, cabeza, s)
  g.stroke()

  // Ojos, cejas, nariz y boca (antes que el pelo, que puede taparlos).
  const u = s
  const [oD, oI] = cara.ojos
  const colorCeja = luminancia(cara.pelo) > 140 ? mezclar(cara.pelo, 0.45) : mezclar(cara.pelo, 0.25)
  for (const [ox, oy] of [oD, oI]) {
    const x = ox * u
    const y = oy * u
    // Ceja.
    g.strokeStyle = colorCeja
    g.lineWidth = 0.13 * u
    g.beginPath()
    g.moveTo(x - 0.26 * u, y - 0.26 * u)
    g.quadraticCurveTo(x, y - 0.42 * u, x + 0.26 * u, y - 0.3 * u)
    g.stroke()
    // Ojo grande de dibujo.
    g.fillStyle = '#ffffff'
    g.strokeStyle = CONTORNO
    g.lineWidth = Math.max(1.5, 0.045 * u)
    g.beginPath()
    g.ellipse(x, y, 0.21 * u, 0.24 * u, 0, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    g.fillStyle = '#3a2416'
    g.beginPath()
    g.arc(x + 0.03 * u, y + 0.03 * u, 0.12 * u, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#0b0b0b'
    g.beginPath()
    g.arc(x + 0.03 * u, y + 0.03 * u, 0.065 * u, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.arc(x + 0.075 * u, y - 0.03 * u, 0.04 * u, 0, Math.PI * 2)
    g.fill()
  }

  // Nariz.
  const [nx, ny] = cara.nariz
  g.strokeStyle = mezclar(cara.piel, 0.35)
  g.lineWidth = 0.06 * u
  g.beginPath()
  g.moveTo(nx * u - 0.05 * u, ny * u - 0.3 * u)
  g.quadraticCurveTo(nx * u - 0.16 * u, ny * u + 0.02 * u, nx * u - 0.02 * u, ny * u + 0.06 * u)
  g.quadraticCurveTo(nx * u + 0.08 * u, ny * u + 0.09 * u, nx * u + 0.13 * u, ny * u + 0.02 * u)
  g.stroke()

  // Bigote, encima de la barba y debajo de la boca.
  if (cara.bigote) {
    const [mD, mI] = cara.boca
    const [nx2, ny2] = cara.nariz
    const ybase = Math.min(mD[1], mI[1]) * u
    g.fillStyle = cara.barbaColor
    g.strokeStyle = CONTORNO
    g.lineWidth = Math.max(1.2, 0.035 * u)
    g.beginPath()
    g.moveTo(mD[0] * u - 0.06 * u, ybase + 0.02 * u)
    g.quadraticCurveTo(mD[0] * u, ny2 * u + 0.12 * u, nx2 * u, ny2 * u + 0.14 * u)
    g.quadraticCurveTo(mI[0] * u, ny2 * u + 0.12 * u, mI[0] * u + 0.06 * u, ybase + 0.02 * u)
    g.quadraticCurveTo(nx2 * u, ybase - 0.08 * u, mD[0] * u - 0.06 * u, ybase + 0.02 * u)
    g.closePath()
    g.fill()
    g.stroke()
  }

  // Boca.
  const [bD, bI] = cara.boca
  const x0 = bD[0] * u, y0 = bD[1] * u, x1 = bI[0] * u, y1 = bI[1] * u
  const mx = (x0 + x1) / 2
  const my = (y0 + y1) / 2
  g.strokeStyle = CONTORNO
  g.lineWidth = Math.max(1.5, 0.06 * u)
  if (cara.dientes) {
    g.beginPath()
    g.moveTo(x0, y0)
    g.quadraticCurveTo(mx, my - 0.05 * u, x1, y1)
    g.quadraticCurveTo(mx, my + 0.42 * u, x0, y0)
    g.closePath()
    g.fillStyle = '#7a1f22'
    g.fill()
    g.save()
    g.clip()
    g.fillStyle = '#ffffff'
    g.fillRect(x0 - 2, my - 0.1 * u, x1 - x0 + 4, 0.16 * u)
    g.restore()
    g.stroke()
  } else {
    g.beginPath()
    g.moveTo(x0, y0)
    g.quadraticCurveTo(mx, my + 0.16 * u, x1, y1)
    g.stroke()
  }

  // Pelo encima de todo, con contorno y brillos.
  if (cara.peloFormas?.length) {
    g.beginPath()
    for (const p of cara.peloFormas) forma(g, p, s)
    g.fillStyle = cara.pelo
    g.fill()
    g.save()
    g.clip()
    const brillo = luminancia(cara.pelo) > 140 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)'
    g.strokeStyle = brillo
    g.lineWidth = 0.08 * u
    const hy = Math.min(...cara.peloFormas.flat().map(p => p[1]))
    for (let i = -2; i <= 2; i++) {
      g.beginPath()
      g.moveTo((i * 0.35 - 0.15) * u, (hy + 0.25) * u)
      g.quadraticCurveTo((i * 0.35) * u, (hy + 0.05) * u, (i * 0.35 + 0.2) * u, (hy + 0.18) * u)
      g.stroke()
    }
    g.restore()
    g.strokeStyle = CONTORNO
    g.lineWidth = Math.max(2, r * 0.06)
    g.beginPath()
    for (const p of cara.peloFormas) forma(g, p, s)
    g.stroke()
  }
  g.restore()
  return true
}
