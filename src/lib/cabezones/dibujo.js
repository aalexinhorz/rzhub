// Dibujo de Cabezones en canvas 2D: estadio (pre-renderizado una vez),
// muñecos animados con la foto del jugador como cabeza, balón, efectos y
// rótulos. Solo lee el estado del motor; no cambia nada.

import {
  ANCHO, ALTO, SUELO, FONDO_PORTERIA, LARGUERO_Y, R_BALON, R_CABEZA, PIERNA, TORSO,
  ALTURA_JUGADOR, centroCabeza, anguloPierna,
} from './motor.js'
import { dibujarCara } from './cara.js'

const FUENTE = 'Archivo, system-ui, sans-serif'
const LINEA_FONDO = 356 // línea de banda lejana del césped
const CONTORNO = '#0b1530'

// ---------- Estadio ----------
export function prepararFondo(recursos) {
  const c = document.createElement('canvas')
  c.width = ANCHO
  c.height = ALTO
  const g = c.getContext('2d')
  const kit = recursos.local?.kit || { camiseta: '#ffffff', secundario: '#1d4fbf' }
  dibujarGradas(g, kit)
  dibujarCesped(g)
  for (const izq of [true, false]) dibujarPorteriaFondo(g, izq)
  return c
}

function azarConSemilla(semilla) {
  let s = semilla
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
}

function dibujarGradas(g, kit) {
  const azar = azarConSemilla(11)

  // Cielo nocturno y techo con focos.
  const cielo = g.createLinearGradient(0, 0, 0, 120)
  cielo.addColorStop(0, '#071433')
  cielo.addColorStop(1, '#14306a')
  g.fillStyle = cielo
  g.fillRect(0, 0, ANCHO, 140)
  g.fillStyle = '#1b2333'
  g.beginPath()
  g.moveTo(0, 0); g.lineTo(ANCHO, 0); g.lineTo(ANCHO, 34); g.lineTo(0, 34)
  g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.08)'
  g.lineWidth = 1
  for (let x = 0; x < ANCHO; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 13, 34); g.lineTo(x + 26, 0); g.stroke() }
  for (const fx of [150, 380, 620, 850]) {
    const halo = g.createRadialGradient(fx, 30, 2, fx, 30, 150)
    halo.addColorStop(0, 'rgba(255,255,235,0.55)')
    halo.addColorStop(1, 'rgba(255,255,235,0)')
    g.fillStyle = halo
    g.fillRect(fx - 150, 0, 300, 200)
    g.fillStyle = '#fffbe6'
    for (let i = 0; i < 5; i++) g.fillRect(fx - 30 + i * 12, 24, 9, 8)
  }

  // Dos anillos de grada con público con los colores del equipo local.
  const colores = [kit.camiseta, kit.camiseta, kit.secundario, kit.secundario, '#ffffff', '#d7dbe4', '#2b3445', '#ffc800']
  const anillo = (y0, y1, tam, sep) => {
    const grada = g.createLinearGradient(0, y0, 0, y1)
    grada.addColorStop(0, '#16223c')
    grada.addColorStop(1, '#22304f')
    g.fillStyle = grada
    g.fillRect(0, y0, ANCHO, y1 - y0)
    for (let y = y0 + tam; y < y1 - 2; y += sep) {
      g.fillStyle = 'rgba(0,0,0,0.18)'
      g.fillRect(0, y + tam * 0.9, ANCHO, 2)
      for (let x = (y % 2) * sep * 0.5; x < ANCHO; x += sep * 0.92) {
        if (azar() < 0.07) continue
        const col = colores[Math.floor(azar() * colores.length)]
        const px = x + azar() * 3
        // Cuerpo + cabeza de cada aficionado.
        g.fillStyle = col
        g.fillRect(px - tam * 0.55, y, tam * 1.1, tam * 0.95)
        g.fillStyle = azar() < 0.5 ? '#e0b48f' : '#8d5a3b'
        g.beginPath()
        g.arc(px, y - tam * 0.2, tam * 0.42, 0, Math.PI * 2)
        g.fill()
        // Alguno con los brazos arriba.
        if (azar() < 0.08) {
          g.fillStyle = col
          g.fillRect(px - tam * 0.7, y - tam * 0.9, tam * 0.25, tam * 0.8)
          g.fillRect(px + tam * 0.45, y - tam * 0.9, tam * 0.25, tam * 0.8)
        }
      }
    }
    // Banderas y pancartas.
    for (let i = 0; i < 5; i++) {
      const bx = 60 + i * 200 + azar() * 60
      const by = y0 + 10 + azar() * (y1 - y0 - 40)
      const w = 50 + azar() * 40
      g.fillStyle = i % 2 ? kit.camiseta : kit.secundario
      g.fillRect(bx, by, w, 16)
      g.fillStyle = i % 2 ? kit.secundario : kit.camiseta
      g.fillRect(bx, by + 6, w, 4)
    }
  }
  anillo(40, 168, 7, 10)
  g.fillStyle = '#0d1424'
  g.fillRect(0, 168, ANCHO, 16)
  g.fillStyle = 'rgba(255,200,0,0.75)'
  g.font = `700 10px ${FUENTE}`
  g.textBaseline = 'middle'
  for (let x = 20; x < ANCHO; x += 160) g.fillText('RZHUB.ES', x, 176)
  anillo(184, 318, 9, 13)

  // Vallas LED.
  g.fillStyle = '#05080f'
  g.fillRect(0, 318, ANCHO, 38)
  const lemas = [['RZHUB.ES', '#ffc800'], ['CABEZONES', '#ffffff'], ['¡A POR ELLOS!', '#ffc800'], ['FÚTBOL Y AFICIÓN', '#ffffff']]
  let x = 0
  let k = 0
  while (x < ANCHO) {
    const ancho = 230
    const fondoValla = g.createLinearGradient(0, 322, 0, 352)
    fondoValla.addColorStop(0, k % 2 ? '#0d2a6b' : '#122f78')
    fondoValla.addColorStop(1, '#081a45')
    g.fillStyle = fondoValla
    g.fillRect(x + 2, 322, ancho - 4, 30)
    const [texto, color] = lemas[k % lemas.length]
    g.fillStyle = color
    g.font = `900 italic 18px ${FUENTE}`
    g.textAlign = 'center'
    g.fillText(texto, x + ancho / 2, 338)
    x += ancho
    k++
  }
  g.textAlign = 'start'
}

function dibujarCesped(g) {
  // Franjas de corte en perspectiva (convergen hacia el fondo).
  const fuga = (xBase, y) => ANCHO / 2 + (xBase - ANCHO / 2) * (0.8 + 0.2 * (y - LINEA_FONDO) / (ALTO - LINEA_FONDO))
  const franjas = 12
  const anchoF = ANCHO * 1.3 / franjas
  for (let i = 0; i < franjas; i++) {
    const x0 = -ANCHO * 0.15 + i * anchoF
    const x1 = x0 + anchoF
    g.fillStyle = i % 2 ? '#3f9a3a' : '#4aa843'
    g.beginPath()
    g.moveTo(fuga(x0, LINEA_FONDO), LINEA_FONDO)
    g.lineTo(fuga(x1, LINEA_FONDO), LINEA_FONDO)
    g.lineTo(fuga(x1, ALTO), ALTO)
    g.lineTo(fuga(x0, ALTO), ALTO)
    g.fill()
  }
  // Sombra de la grada sobre el césped y brillo cercano.
  const sombra = g.createLinearGradient(0, LINEA_FONDO, 0, LINEA_FONDO + 70)
  sombra.addColorStop(0, 'rgba(0,20,0,0.35)')
  sombra.addColorStop(1, 'rgba(0,20,0,0)')
  g.fillStyle = sombra
  g.fillRect(0, LINEA_FONDO, ANCHO, 70)
  const brillo = g.createLinearGradient(0, 470, 0, ALTO)
  brillo.addColorStop(0, 'rgba(255,255,255,0)')
  brillo.addColorStop(1, 'rgba(255,255,255,0.07)')
  g.fillStyle = brillo
  g.fillRect(0, 470, ANCHO, ALTO - 470)

  // Líneas.
  g.strokeStyle = 'rgba(255,255,255,0.88)'
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(0, LINEA_FONDO + 2); g.lineTo(ANCHO, LINEA_FONDO + 2)
  g.moveTo(ANCHO / 2, LINEA_FONDO + 2); g.lineTo(ANCHO / 2, ALTO)
  g.stroke()
  g.beginPath()
  g.ellipse(ANCHO / 2, 452, 120, 46, 0, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.9)'
  g.beginPath(); g.ellipse(ANCHO / 2, 452, 5, 2.5, 0, 0, Math.PI * 2); g.fill()
  for (const izq of [true, false]) {
    const s = izq ? 1 : -1
    const b = izq ? 0 : ANCHO
    g.beginPath()
    // Área grande y pequeña en perspectiva.
    g.moveTo(b, 372); g.lineTo(b + s * 170, 372); g.lineTo(b + s * 215, 548); g.lineTo(b, 548)
    g.moveTo(b, 392); g.lineTo(b + s * 92, 392); g.lineTo(b + s * 112, 516); g.lineTo(b, 516)
    g.stroke()
    g.beginPath()
    g.ellipse(b + s * 150, 455, 4, 2, 0, 0, Math.PI * 2)
    g.fill()
  }
}

function dibujarPorteriaFondo(g, izq) {
  // Red: cara de atrás y techo, por detrás de los jugadores.
  const x0 = izq ? 0 : ANCHO - FONDO_PORTERIA
  const x1 = izq ? FONDO_PORTERIA : ANCHO
  const fondoX = izq ? x0 : x1
  const atrasY = LARGUERO_Y - 26
  g.save()
  g.beginPath()
  g.moveTo(fondoX, atrasY)
  g.lineTo(izq ? x1 - 16 : x0 + 16, atrasY)
  g.lineTo(izq ? x1 : x0, LARGUERO_Y)
  g.lineTo(izq ? x1 : x0, SUELO)
  g.lineTo(fondoX, SUELO - 10)
  g.closePath()
  g.fillStyle = 'rgba(255,255,255,0.12)'
  g.fill()
  g.clip()
  g.strokeStyle = 'rgba(255,255,255,0.45)'
  g.lineWidth = 1.2
  g.beginPath()
  for (let d = -300; d < 300; d += 12) {
    g.moveTo(x0 + d, atrasY); g.lineTo(x0 + d + 200, atrasY + 200)
    g.moveTo(x0 + d + 200, atrasY); g.lineTo(x0 + d, atrasY + 200)
  }
  g.stroke()
  g.restore()
  // Palo trasero.
  g.strokeStyle = 'rgba(220,226,235,0.9)'
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(fondoX, atrasY); g.lineTo(fondoX, SUELO - 10)
  g.stroke()
}

function dibujarPorteriaDelante(g) {
  for (const izq of [true, false]) {
    const poste = izq ? FONDO_PORTERIA : ANCHO - FONDO_PORTERIA
    const s = izq ? -1 : 1
    // Lateral de la red (de poste delantero a la esquina de atrás).
    g.strokeStyle = 'rgba(255,255,255,0.35)'
    g.lineWidth = 1
    g.beginPath()
    for (let i = 1; i < 6; i++) {
      const t = i / 6
      g.moveTo(poste, LARGUERO_Y + t * (SUELO - LARGUERO_Y))
      g.lineTo(poste + s * 16, LARGUERO_Y - 26 + t * (SUELO - 10 - LARGUERO_Y + 26))
    }
    g.stroke()
    // Palo y larguero con volumen.
    g.fillStyle = 'rgba(0,0,0,0.25)'
    g.fillRect(poste - 3, SUELO - 4, 10, 6)
    const palo = g.createLinearGradient(poste - 4, 0, poste + 4, 0)
    palo.addColorStop(0, '#d9dee7')
    palo.addColorStop(0.5, '#ffffff')
    palo.addColorStop(1, '#b8c0cc')
    g.fillStyle = palo
    g.fillRect(poste - 4, LARGUERO_Y - 4, 8, SUELO - LARGUERO_Y + 4)
    g.fillStyle = '#f4f6fa'
    g.fillRect(izq ? 0 : ANCHO - FONDO_PORTERIA, LARGUERO_Y - 4, FONDO_PORTERIA, 8)
    g.strokeStyle = 'rgba(0,0,0,0.15)'
    g.lineWidth = 1
    g.strokeRect(izq ? 0 : ANCHO - FONDO_PORTERIA, LARGUERO_Y - 4, FONDO_PORTERIA, 8)
  }
}

// ---------- Escena ----------
export function dibujarEscena(ctx, escala, estado, recursos, fondo) {
  const { fx } = estado
  const tx = fx.temblor > 0 ? (Math.random() - 0.5) * fx.temblor * 14 : 0
  const ty = fx.temblor > 0 ? (Math.random() - 0.5) * fx.temblor * 10 : 0
  ctx.setTransform(escala, 0, 0, escala, tx * escala, ty * escala)
  ctx.drawImage(fondo, 0, 0)

  const { local, rival, balon } = estado
  sombra(ctx, local.x, 40, 1)
  sombra(ctx, rival.x, 40, 1)
  sombra(ctx, balon.x, 18, Math.max(0.25, 1 - (SUELO - balon.y) / 380))

  dibujarEstela(ctx, fx.estela)
  dibujarJugador(ctx, rival, recursos.rival, estado, false)
  dibujarJugador(ctx, local, recursos.local, estado, true)
  dibujarBalon(ctx, balon, estado.reloj)
  dibujarPorteriaDelante(ctx)
  dibujarParticulas(ctx, fx.particulas)

  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${fx.flash * 0.35})`
    ctx.fillRect(-20, -20, ANCHO + 40, ALTO + 40)
  }
  if (fx.banner) dibujarBanner(ctx, fx.banner, recursos)
  if (estado.fase === 'pausa') {
    ctx.fillStyle = 'rgba(3,16,31,0.6)'
    ctx.fillRect(-20, -20, ANCHO + 40, ALTO + 40)
    rotulo(ctx, 'PAUSA', ANCHO / 2, ALTO * 0.42, 90, '#ffffff', 1, 0)
  }
}

function sombra(g, x, r, opacidad) {
  g.fillStyle = `rgba(0,0,0,${0.3 * opacidad})`
  g.beginPath()
  g.ellipse(x, SUELO + 3, r * (0.6 + 0.4 * opacidad), r * 0.22, 0, 0, Math.PI * 2)
  g.fill()
}

function redondeado(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

// ---------- Muñeco ----------
function dibujarJugador(g, p, rec, estado, esTuyo) {
  const kit = rec.kit
  const enAire = !p.enSuelo
  const corriendo = Math.abs(p.vx) > 20 && !enAire
  const fase = p.zancada / 24
  const celebrando = estado.fase === 'gol' && estado.ultimoGol === p.lado
  const triste = estado.fase === 'gol' && estado.ultimoGol && estado.ultimoGol !== p.lado

  g.save()
  g.translate(p.x, p.y)
  g.scale(p.dir, 1)

  // Aura del súper chut cargado.
  if (p.cargado > 0) {
    const pulso = 0.75 + Math.sin(estado.reloj * 14) * 0.25
    const aura = g.createRadialGradient(0, -ALTURA_JUGADOR / 2, 10, 0, -ALTURA_JUGADOR / 2, 120)
    aura.addColorStop(0, `rgba(255,200,0,${0.45 * pulso})`)
    aura.addColorStop(0.6, `rgba(255,106,0,${0.22 * pulso})`)
    aura.addColorStop(1, 'rgba(255,106,0,0)')
    g.fillStyle = aura
    g.fillRect(-130, -ALTURA_JUGADOR - 70, 260, ALTURA_JUGADOR + 90)
  }

  // Piernas: ángulo en grados desde la cadera (90 = recta hacia abajo,
  // menos de 90 = hacia delante).
  let angAtras = 92
  let angDelante = 84
  if (enAire) { angAtras = 125; angDelante = 55 }
  else if (corriendo) { angAtras = 90 + Math.sin(fase) * 32; angDelante = 90 - Math.sin(fase) * 32 }
  if (p.chute > 0) angDelante = anguloPierna(p)
  if (p.aturdido > 0) { angAtras = 100; angDelante = 80 }
  const cadera = -PIERNA
  pierna(g, -6, cadera, angAtras, kit, true)

  // Brazo de atrás.
  const hombroY = -PIERNA - TORSO + 9
  let brazoAtras = 100 + (corriendo ? Math.sin(fase) * 35 : 0)
  let brazoDelante = 80 - (corriendo ? Math.sin(fase) * 35 : 0)
  if (enAire) { brazoAtras = 200; brazoDelante = -20 }
  if (celebrando) { brazoAtras = 240 + Math.sin(estado.reloj * 12) * 15; brazoDelante = -60 - Math.sin(estado.reloj * 12) * 15 }
  if (triste) { brazoAtras = 95; brazoDelante = 85 }
  brazo(g, -14, hombroY, brazoAtras, kit, true)

  // Pantalón y camiseta.
  g.fillStyle = kit.pantalon
  redondeado(g, -21, -PIERNA - 8, 42, 16, 6)
  g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.25)'
  g.lineWidth = 1.5
  g.stroke()
  camiseta(g, kit, rec.escudo)

  pierna(g, 6, cadera, angDelante, kit, false)
  brazo(g, 14, hombroY, brazoDelante, kit, false)
  g.restore()

  // Cabeza (sin espejo: las fotos se ven derechas).
  const c = centroCabeza(p)
  let bote = corriendo ? Math.abs(Math.sin(fase)) * -3 : 0
  let giro = 0
  if (p.aturdido > 0) giro = Math.sin(estado.reloj * 16) * 0.25
  if (triste) { giro = -0.12 * p.dir; bote = 4 }
  cabeza(g, c.x, c.y + bote, giro, rec, p.dir)

  if (p.aturdido > 0) estrellas(g, c.x, c.y - R_CABEZA - 6, estado.reloj)
  if (esTuyo && estado.fase !== 'gol') {
    // Marca de "eres tú".
    const y = c.y - R_CABEZA - 18 + Math.sin(estado.reloj * 5) * 3
    g.fillStyle = '#ffc800'
    g.strokeStyle = CONTORNO
    g.lineWidth = 2.5
    g.beginPath()
    g.moveTo(c.x - 10, y - 10); g.lineTo(c.x + 10, y - 10); g.lineTo(c.x, y + 2)
    g.closePath()
    g.fill()
    g.stroke()
  }
}

function pierna(g, x, y, ang, kit, atras) {
  const rad = ang * Math.PI / 180
  const pieX = x + Math.cos(rad) * PIERNA
  const pieY = y + Math.sin(rad) * PIERNA
  g.lineCap = 'round'
  g.strokeStyle = CONTORNO
  g.lineWidth = 15
  g.beginPath(); g.moveTo(x, y); g.lineTo(pieX, pieY); g.stroke()
  g.strokeStyle = atras ? sombreado(kit.medias) : kit.medias
  g.lineWidth = 11
  g.beginPath(); g.moveTo(x, y); g.lineTo(pieX, pieY); g.stroke()
  // Bota alargada hacia delante.
  g.save()
  g.translate(pieX, pieY)
  g.rotate(rad - Math.PI / 2)
  g.fillStyle = atras ? '#1a1d24' : '#22262f'
  g.strokeStyle = CONTORNO
  g.lineWidth = 2
  g.beginPath()
  g.ellipse(4, 2, 13, 8, 0, 0, Math.PI * 2)
  g.fill()
  g.stroke()
  g.fillStyle = '#ffc800'
  g.fillRect(-2, -1, 8, 2)
  g.restore()
}

function brazo(g, x, y, ang, kit, atras) {
  const rad = ang * Math.PI / 180
  const largo = 26
  const mx = x + Math.cos(rad) * largo
  const my = y + Math.sin(rad) * largo
  g.lineCap = 'round'
  g.strokeStyle = CONTORNO
  g.lineWidth = 12
  g.beginPath(); g.moveTo(x, y); g.lineTo(mx, my); g.stroke()
  g.strokeStyle = atras ? sombreado(kit.camiseta) : kit.camiseta
  g.lineWidth = 8.5
  g.beginPath(); g.moveTo(x, y); g.lineTo(mx, my); g.stroke()
  // Guante.
  g.fillStyle = kit.secundario
  g.strokeStyle = CONTORNO
  g.lineWidth = 2
  g.beginPath(); g.arc(mx, my, 6, 0, Math.PI * 2); g.fill(); g.stroke()
}

function camiseta(g, kit, escudo) {
  const arriba = -PIERNA - TORSO
  const abajo = -PIERNA + 2
  g.save()
  g.beginPath()
  g.moveTo(-23, arriba + 6)
  g.quadraticCurveTo(0, arriba - 4, 23, arriba + 6)
  g.lineTo(21, abajo)
  g.lineTo(-21, abajo)
  g.closePath()
  g.fillStyle = kit.camiseta
  g.fill()
  g.clip()
  if (kit.patron === 'rayas') {
    g.fillStyle = kit.secundario
    for (let x = -21; x < 24; x += 12) g.fillRect(x, arriba - 6, 6, TORSO + 12)
  } else if (kit.patron === 'mitades') {
    g.fillStyle = kit.secundario
    g.fillRect(0, arriba - 6, 30, TORSO + 12)
  }
  // Sombra lateral para dar volumen.
  const vol = g.createLinearGradient(-23, 0, 23, 0)
  vol.addColorStop(0, 'rgba(0,0,0,0.18)')
  vol.addColorStop(0.45, 'rgba(0,0,0,0)')
  vol.addColorStop(1, 'rgba(255,255,255,0.08)')
  g.fillStyle = vol
  g.fillRect(-24, arriba - 6, 48, TORSO + 12)
  g.restore()
  g.strokeStyle = CONTORNO
  g.lineWidth = 2.5
  g.beginPath()
  g.moveTo(-23, arriba + 6)
  g.quadraticCurveTo(0, arriba - 4, 23, arriba + 6)
  g.lineTo(21, abajo)
  g.lineTo(-21, abajo)
  g.closePath()
  g.stroke()
  // Cuello y escudo.
  g.strokeStyle = kit.patron === 'lisa' ? kit.secundario : '#ffffff'
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(-7, arriba + 1); g.lineTo(0, arriba + 8); g.lineTo(7, arriba + 1)
  g.stroke()
  if (escudo?.complete && escudo.naturalWidth) {
    g.drawImage(escudo, 4, arriba + 11, 12, 12)
  }
}

function sombreado(hex) {
  const h = hex.replace('#', '')
  const [r, gg, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) * 0.78)
  return `rgb(${r | 0},${gg | 0},${b | 0})`
}

function cabeza(g, x, y, giro, rec, dir) {
  // Cara de dibujo (rasgos sacados de su foto); si no hay, la foto.
  if (rec.cara) {
    g.save()
    g.translate(x, y)
    g.rotate(giro)
    g.fillStyle = 'rgba(0,0,0,0.18)'
    g.beginPath(); g.ellipse(0, R_CABEZA - 2, R_CABEZA * 0.55, 8, 0, 0, Math.PI * 2); g.fill()
    const ok = dibujarCara(g, rec.cara, 0, 0, R_CABEZA * 1.08, { espejo: dir < 0 })
    g.restore()
    if (ok) return
  }
  g.save()
  g.translate(x, y)
  g.rotate(giro)
  // Sombra suave bajo la cabeza sobre la camiseta.
  g.fillStyle = 'rgba(0,0,0,0.18)'
  g.beginPath(); g.ellipse(0, R_CABEZA - 4, R_CABEZA * 0.55, 8, 0, 0, Math.PI * 2); g.fill()

  g.beginPath()
  g.arc(0, 0, R_CABEZA, 0, Math.PI * 2)
  const fondo = g.createRadialGradient(-12, -16, 6, 0, 0, R_CABEZA)
  fondo.addColorStop(0, '#ffffff')
  fondo.addColorStop(1, rec.fondoCabeza)
  g.fillStyle = fondo
  g.fill()
  g.save()
  g.clip()
  const foto = rec.foto
  if (foto?.complete && foto.naturalWidth) {
    const lado = Math.min(foto.naturalWidth, foto.naturalHeight)
    const sx = (foto.naturalWidth - lado) / 2
    const d = R_CABEZA * 2.08
    if (dir < 0) g.scale(-1, 1)
    g.drawImage(foto, sx, 0, lado, lado, -d / 2, -d / 2 + 4, d, d)
  } else {
    g.fillStyle = CONTORNO
    g.font = `900 34px ${FUENTE}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(rec.iniciales, 0, 2)
  }
  g.restore()
  // Contorno de dibujo animado y brillo.
  g.strokeStyle = CONTORNO
  g.lineWidth = 4.5
  g.beginPath(); g.arc(0, 0, R_CABEZA, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = rec.kit.camiseta === '#ffffff' ? rec.kit.secundario : rec.kit.camiseta
  g.lineWidth = 3
  g.beginPath(); g.arc(0, 0, R_CABEZA - 3.5, Math.PI * 0.15, Math.PI * 0.85); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,0.55)'
  g.lineWidth = 3
  g.beginPath(); g.arc(0, 0, R_CABEZA - 7, Math.PI * 1.15, Math.PI * 1.45); g.stroke()
  g.restore()
}

function estrellas(g, x, y, reloj) {
  for (let i = 0; i < 3; i++) {
    const a = reloj * 6 + (i * Math.PI * 2) / 3
    const sx = x + Math.cos(a) * 34
    const sy = y + Math.sin(a) * 9
    estrella(g, sx, sy, 8, '#ffc800')
  }
}

function estrella(g, x, y, r, color) {
  g.fillStyle = color
  g.strokeStyle = CONTORNO
  g.lineWidth = 1.5
  g.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    if (i) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
    else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  g.closePath()
  g.fill()
  g.stroke()
}

// ---------- Balón y efectos ----------
function dibujarEstela(g, estela) {
  for (const e of estela) {
    const a = e.vida / 0.22
    g.fillStyle = e.fuego ? `rgba(255,140,0,${a * 0.55})` : `rgba(200,225,255,${a * 0.45})`
    g.beginPath()
    g.arc(e.x, e.y, R_BALON * (0.4 + a * 0.6), 0, Math.PI * 2)
    g.fill()
  }
}

function dibujarBalon(g, b, reloj) {
  if (b.superT > 0) {
    const halo = g.createRadialGradient(b.x, b.y, 4, b.x, b.y, 46)
    halo.addColorStop(0, 'rgba(255,230,120,0.9)')
    halo.addColorStop(1, 'rgba(255,90,0,0)')
    g.fillStyle = halo
    g.beginPath(); g.arc(b.x, b.y, 46 + Math.sin(reloj * 30) * 4, 0, Math.PI * 2); g.fill()
  }
  g.save()
  g.translate(b.x, b.y)
  g.beginPath()
  g.arc(0, 0, R_BALON, 0, Math.PI * 2)
  g.fillStyle = '#ffffff'
  g.fill()
  g.save()
  g.clip()
  g.rotate(b.rot)
  g.fillStyle = '#18233a'
  pentagono(g, 0, 0, 7.5)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2
    pentagono(g, Math.cos(a) * 17, Math.sin(a) * 17, 6)
  }
  g.restore()
  const luz = g.createRadialGradient(-6, -7, 2, 0, 0, R_BALON)
  luz.addColorStop(0, 'rgba(255,255,255,0.5)')
  luz.addColorStop(0.6, 'rgba(255,255,255,0)')
  luz.addColorStop(1, 'rgba(0,0,0,0.28)')
  g.fillStyle = luz
  g.beginPath(); g.arc(0, 0, R_BALON, 0, Math.PI * 2); g.fill()
  g.strokeStyle = CONTORNO
  g.lineWidth = 2
  g.stroke()
  g.restore()
}

function pentagono(g, cx, cy, r) {
  g.beginPath()
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    if (i) g.lineTo(x, y)
    else g.moveTo(x, y)
  }
  g.closePath()
  g.fill()
}

function dibujarParticulas(g, particulas) {
  for (const p of particulas) {
    const a = Math.max(0, p.vida / p.max)
    g.globalAlpha = p.tipo === 'confeti' ? Math.min(1, a * 3) : a
    g.fillStyle = p.color
    if (p.tipo === 'confeti') {
      g.save()
      g.translate(p.x, p.y)
      g.rotate(p.giro)
      g.fillRect(-p.tam / 2, -p.tam / 4, p.tam, p.tam / 2)
      g.restore()
    } else {
      g.beginPath()
      g.arc(p.x, p.y, p.tam * (p.tipo === 'polvo' ? 1 + (1 - a) : 0.5 + a * 0.5), 0, Math.PI * 2)
      g.fill()
    }
  }
  g.globalAlpha = 1
}

// ---------- Rótulos ----------
function dibujarBanner(g, banner, recursos) {
  const t = banner.t
  const entrada = Math.min(1, t / 0.28)
  // Rebote: crece de más y vuelve.
  const escala = entrada < 1 ? 0.3 + entrada * 0.95 : 1.25 - Math.min(0.25, (t - 0.28) * 1.2)
  const salida = Math.max(0, Math.min(1, (banner.dur - t) / 0.3))
  if (banner.texto === '¡GOL!') {
    const kit = recursos[banner.equipo]?.kit
    g.save()
    g.globalAlpha = salida
    g.translate(ANCHO / 2, 200)
    g.rotate(-0.06)
    // Rayos de fondo girando.
    g.save()
    g.rotate(t * 0.8)
    g.fillStyle = 'rgba(255,200,0,0.16)'
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6)
      g.beginPath(); g.moveTo(0, 0); g.lineTo(600, -40); g.lineTo(600, 40); g.closePath(); g.fill()
    }
    g.restore()
    // Cinta con los colores del equipo que marca.
    g.fillStyle = kit?.camiseta === '#ffffff' ? kit.secundario : (kit?.camiseta || '#1d4fbf')
    g.globalAlpha = 0.92 * salida
    g.fillRect(-ANCHO, -46 * entrada, ANCHO * 2, 92 * entrada)
    g.fillStyle = '#ffc800'
    g.fillRect(-ANCHO, -46 * entrada - 6, ANCHO * 2, 6)
    g.fillRect(-ANCHO, 46 * entrada, ANCHO * 2, 6)
    g.globalAlpha = salida
    g.restore()
    rotulo(g, '¡GOL!', ANCHO / 2, 200, 150, '#ffc800', escala, -0.06, salida)
  } else {
    rotulo(g, banner.texto, ANCHO / 2, 210, 110, banner.color, escala, -0.04, salida)
  }
}

function rotulo(g, texto, x, y, tam, color, escala, giro, alfa = 1) {
  g.save()
  g.globalAlpha = alfa
  g.translate(x, y)
  g.rotate(giro)
  g.scale(escala, escala)
  g.font = `italic 900 ${tam}px ${FUENTE}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  // Sombra desplazada, contorno grueso y relleno degradado.
  g.lineWidth = tam * 0.18
  g.strokeStyle = CONTORNO
  g.strokeText(texto, 5, 8)
  g.fillStyle = CONTORNO
  g.fillText(texto, 5, 8)
  g.strokeText(texto, 0, 0)
  const relleno = g.createLinearGradient(0, -tam * 0.45, 0, tam * 0.45)
  if (color === '#ffffff') {
    relleno.addColorStop(0, '#ffffff')
    relleno.addColorStop(1, '#c9d6ee')
  } else {
    relleno.addColorStop(0, '#fff6b0')
    relleno.addColorStop(0.45, '#ffd400')
    relleno.addColorStop(1, '#ff9500')
  }
  g.fillStyle = relleno
  g.fillText(texto, 0, 0)
  g.restore()
}

export { estrella }
