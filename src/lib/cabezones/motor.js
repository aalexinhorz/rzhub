// Motor de Cabezones: física, IA del rival, súper chut y efectos. Sin
// React ni dibujo: dibujo.js pinta el estado y la página (Cabezones.jsx)
// pasa las teclas/botones y escucha los eventos.
//
// Todo va en un campo lógico de ANCHO×ALTO. El jugador "local" (el que
// controla la persona) sale por la izquierda y ataca a la derecha.

import { dibujarEscena, prepararFondo } from './dibujo.js'

export const ANCHO = 1000
export const ALTO = 560
export const DURACION_PARTIDO = 60

export const SUELO = 472
export const FONDO_PORTERIA = 78
export const LARGUERO_Y = SUELO - 185
export const R_BALON = 19
export const R_CABEZA = 50
export const R_CUERPO = 26
export const R_BOTA = 15
export const PIERNA = 30
export const TORSO = 38
export const ALTURA_JUGADOR = PIERNA + TORSO + R_CABEZA * 2 - 12
export const DURACION_CHUTE = 0.2

const GRAVEDAD = 1700
const GRAVEDAD_BALON = 0.8
const VELOCIDAD = 370
const IMPULSO_SALTO = 760
const PAUSA_GOL = 2.3
const PREPARADOS = 0.8
const CARGA_POR_SEGUNDO = 1 / 14
const CARGA_POR_TOQUE = 0.05
const DURACION_CARGADO = 3
const DURACION_ATURDIDO = 1.4

// Nivel del rival: velocidad, cada cuánto "piensa" (reflejos), ganas de
// saltar, acierto al chutar, fuerza del chut y cuántas veces tira en
// vaselina, y hasta dónde sale a buscar el balón (persigue: fracción
// del campo contrario en la que no entra). Ajustado simulando cientos de
// partidos contra bots.
export const DIFICULTADES = {
  facil: { label: 'Fácil', velocidad: 0.55, reflejos: 0.4, salto: 0.2, chute: 0.35, potencia: 0.7, globo: 0.15, poder: 0.2, persigue: 0.42 },
  normal: { label: 'Normal', velocidad: 0.88, reflejos: 0.13, salto: 0.6, chute: 0.85, potencia: 0.9, globo: 0.55, poder: 0.8, persigue: 0.2 },
  dificil: { label: 'Difícil', velocidad: 1.02, reflejos: 0.05, salto: 0.8, chute: 1, potencia: 1, globo: 0.75, poder: 1, persigue: 0 },
}

export const centroCabeza = p => ({ x: p.x, y: p.y - ALTURA_JUGADOR + R_CABEZA })
export const centroCuerpo = p => ({ x: p.x, y: p.y - PIERNA - TORSO / 2 })

export function anguloPierna(p) {
  if (p.chute > 0) {
    const t = 1 - p.chute / DURACION_CHUTE
    return 120 - t * 160
  }
  return 78
}

export function centroBota(p) {
  const rad = anguloPierna(p) * Math.PI / 180
  return { x: p.x + p.dir * Math.cos(rad) * PIERNA, y: p.y - PIERNA + Math.sin(rad) * PIERNA }
}

function nuevoJugador(lado, poder = 0) {
  const izq = lado === 'local'
  return {
    lado, x: izq ? ANCHO * 0.25 : ANCHO * 0.75, y: SUELO, vx: 0, vy: 0, xPrev: 0, yPrev: SUELO,
    dir: izq ? 1 : -1, enSuelo: true, chute: 0, chuteGolpeado: false,
    poder, cargado: 0, aturdido: 0, zancada: 0, celebra: 0,
  }
}

function rebotarEnCirculo(b, c, r, vx, vy, elasticidad) {
  const dx = b.x - c.x
  const dy = b.y - c.y
  const dist = Math.hypot(dx, dy)
  const min = r + R_BALON
  if (dist >= min || dist === 0) return false
  const nx = dx / dist
  const ny = dy / dist
  b.x = c.x + nx * min
  b.y = c.y + ny * min
  const rvx = b.vx - vx
  const rvy = b.vy - vy
  const vn = rvx * nx + rvy * ny
  if (vn < 0) {
    b.vx -= (1 + elasticidad) * vn * nx
    b.vy -= (1 + elasticidad) * vn * ny
  }
  return true
}

function rebotarEnLarguero(b, x1, x2) {
  const cx = Math.max(x1, Math.min(x2, b.x))
  const dx = b.x - cx
  const dy = b.y - LARGUERO_Y
  const dist = Math.hypot(dx, dy)
  const min = R_BALON + 5
  if (dist >= min || dist === 0) return false
  const nx = dx / dist
  const ny = dy / dist
  b.x = cx + nx * min
  b.y = LARGUERO_Y + ny * min
  const vn = b.vx * nx + b.vy * ny
  if (vn < 0) {
    b.vx -= 1.6 * vn * nx
    b.vy -= 1.6 * vn * ny
  }
  return true
}

export function crearMotor({ canvas, recursos, dificultad = 'normal', onMarcador, onTiempo, onFin, onSonido, sinDibujo = false }) {
  const ctx = sinDibujo ? null : canvas.getContext('2d')
  const nivel = DIFICULTADES[dificultad] || DIFICULTADES.normal
  const entrada = { izq: false, der: false, salto: false, chute: false, poder: false }
  // Pulsaciones guardadas hasta que el juego las lee: un toque más
  // rápido que un paso de física no se pierde.
  const pulsos = { salto: false, chute: false, poder: false }
  let chutePrevio = false
  let poderPrevio = false

  const estado = {
    local: nuevoJugador('local'),
    rival: nuevoJugador('rival'),
    balon: { x: ANCHO / 2, y: 40, vx: 0, vy: 0, rot: 0, superT: 0, superDe: null },
    goles: { local: 0, rival: 0 },
    tiempo: DURACION_PARTIDO,
    fase: 'preparados', // preparados | juego | gol | fin | pausa
    faseT: PREPARADOS,
    ultimoGol: null,
    ultimoToque: null,
    ia: { decision: 0, objetivoX: ANCHO * 0.75, saltar: false, chutar: false, bloqueo: false, globo: false },
    fasePrevPausa: null,
    fx: { particulas: [], estela: [], temblor: 0, flash: 0, camaraLenta: 0, banner: null },
    reloj: 0,
  }

  let fondo = null
  let raf = 0
  let ultimo = 0
  let acumulado = 0
  let segundoEmitido = DURACION_PARTIDO

  function sacar() {
    estado.local = nuevoJugador('local', estado.local.poder)
    estado.rival = nuevoJugador('rival', estado.rival.poder)
    estado.balon = { x: ANCHO / 2, y: 40, vx: 0, vy: 0, rot: 0, superT: 0, superDe: null }
    estado.fx.estela = []
    estado.fase = 'preparados'
    estado.faseT = PREPARADOS
    estado.fx.banner = { texto: '¡YA!', t: 0, dur: PREPARADOS + 0.3, color: '#ffffff' }
  }

  // ---------- Efectos ----------
  function chispas(x, y, n, colores, fuerza = 260, tam = 4, vida = 0.45) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const v = fuerza * (0.4 + Math.random() * 0.8)
      estado.fx.particulas.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, vida, max: vida,
        color: colores[i % colores.length], tam: tam * (0.6 + Math.random() * 0.8), tipo: 'chispa',
      })
    }
  }

  function confeti(colores) {
    for (let i = 0; i < 140; i++) {
      estado.fx.particulas.push({
        x: Math.random() * ANCHO, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 120, vy: 120 + Math.random() * 160,
        vida: 2.6, max: 2.6, color: colores[i % colores.length], tam: 5 + Math.random() * 5,
        tipo: 'confeti', giro: Math.random() * 6, vgiro: (Math.random() - 0.5) * 12,
      })
    }
  }

  function polvo(x) {
    for (let i = 0; i < 6; i++) {
      estado.fx.particulas.push({
        x: x + (Math.random() - 0.5) * 30, y: SUELO, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 60,
        vida: 0.4, max: 0.4, color: 'rgba(230,240,220,0.7)', tam: 5 + Math.random() * 4, tipo: 'polvo',
      })
    }
  }

  function actualizarFx(dt) {
    const fx = estado.fx
    fx.temblor = Math.max(0, fx.temblor - dt * 2.5)
    fx.flash = Math.max(0, fx.flash - dt * 3)
    if (fx.banner) { fx.banner.t += dt; if (fx.banner.t > fx.banner.dur) fx.banner = null }
    for (const p of fx.particulas) {
      p.vida -= dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.tipo === 'confeti') { p.vx += Math.sin(p.vida * 5 + p.giro) * 30 * dt; p.giro += p.vgiro * dt }
      else if (p.tipo === 'fuego') { p.vy -= 120 * dt; p.tam *= 1 - dt * 1.5 }
      else p.vy += 600 * dt
    }
    fx.particulas = fx.particulas.filter(p => p.vida > 0)
    const b = estado.balon
    const rapido = Math.hypot(b.vx, b.vy) > 720 || b.superT > 0
    if (rapido) fx.estela.push({ x: b.x, y: b.y, vida: 0.22, fuego: b.superT > 0 })
    for (const e of fx.estela) e.vida -= dt
    fx.estela = fx.estela.filter(e => e.vida > 0).slice(-24)
    if (b.superT > 0 && Math.random() < 0.9) {
      fx.particulas.push({
        x: b.x - Math.sign(b.vx) * 10, y: b.y + (Math.random() - 0.5) * 16, vx: -b.vx * 0.15, vy: (Math.random() - 0.5) * 60,
        vida: 0.35, max: 0.35, color: Math.random() < 0.5 ? '#ffc800' : '#ff6a00', tam: 10 + Math.random() * 8, tipo: 'fuego',
      })
    }
  }

  // ---------- Jugadores ----------
  function moverJugador(p, mando, dt) {
    const quieto = p.aturdido > 0 || estado.fase === 'preparados'
    if (p.aturdido > 0) p.aturdido = Math.max(0, p.aturdido - dt)
    const vel = VELOCIDAD * (mando.factor || 1)
    p.vx = quieto ? 0 : (mando.der ? vel : 0) - (mando.izq ? vel : 0)
    if (!quieto && mando.salto && p.enSuelo) {
      p.vy = -IMPULSO_SALTO
      p.enSuelo = false
      onSonido?.('salto')
    }
    if (!quieto && mando.chute && p.chute <= 0) {
      p.chute = DURACION_CHUTE
      p.chuteGolpeado = false
      onSonido?.('chute')
    }
    if (!quieto && mando.poder && p.poder >= 1 && p.cargado <= 0) {
      p.poder = 0
      p.cargado = DURACION_CARGADO
      onSonido?.('carga')
      chispas(p.x, p.y - ALTURA_JUGADOR / 2, 18, ['#ffc800', '#ffffff', '#ff8a00'], 220, 5, 0.5)
    }
    if (p.chute > 0) p.chute = Math.max(0, p.chute - dt)
    if (p.cargado > 0) p.cargado = Math.max(0, p.cargado - dt)
    if (estado.fase === 'juego' && p.cargado <= 0) p.poder = Math.min(1, p.poder + CARGA_POR_SEGUNDO * dt)

    p.xPrev = p.x
    p.yPrev = p.y
    p.vy += GRAVEDAD * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.zancada += Math.abs(p.vx) * dt

    const estabaEnAire = !p.enSuelo
    p.enSuelo = false
    if (p.y >= SUELO) {
      if (estabaEnAire && p.vy > 500) polvo(p.x)
      p.y = SUELO; p.vy = 0; p.enSuelo = true
    }
    p.x = Math.max(R_CABEZA, Math.min(ANCHO - R_CABEZA, p.x))

    // Porterías: se entra por debajo del larguero, no se atraviesa, y
    // encima se resbala hacia el campo.
    const dentro = x => x < FONDO_PORTERIA + 16 || x > ANCHO - FONDO_PORTERIA - 16
    if (dentro(p.x)) {
      const veniaPorEncima = p.yPrev <= LARGUERO_Y + 1
      const cabezaArriba = p.y - ALTURA_JUGADOR
      if (veniaPorEncima && p.y >= LARGUERO_Y && dentro(p.xPrev)) {
        p.y = LARGUERO_Y; p.vy = 0; p.enSuelo = true
        p.x += (p.x < ANCHO / 2 ? 1 : -1) * 180 * dt
      } else if (!veniaPorEncima && cabezaArriba < LARGUERO_Y + 6) {
        if (!dentro(p.xPrev)) p.x = p.xPrev
        else { p.y = LARGUERO_Y + 6 + ALTURA_JUGADOR; if (p.vy < 0) p.vy = 0 }
      } else if (veniaPorEncima && !dentro(p.xPrev) && p.y > LARGUERO_Y) {
        p.x = p.xPrev
      }
    }
  }

  function separarJugadores() {
    const a = estado.local
    const b = estado.rival
    const dx = b.x - a.x
    const min = R_CABEZA * 1.75
    if (Math.abs(dx) >= min || Math.abs(a.y - b.y) >= ALTURA_JUGADOR * 0.85) return
    const empuje = (min - Math.abs(dx)) / 2
    const s = dx >= 0 ? 1 : -1
    a.x -= s * empuje
    b.x += s * empuje
  }

  // ---------- IA del rival ----------
  function pensarRival(dt) {
    const ia = estado.ia
    const r = estado.rival
    const l = estado.local
    const b = estado.balon
    ia.decision -= dt
    if (ia.decision <= 0) {
      ia.decision = nivel.reflejos
      const prevX = b.x + b.vx * 0.25
      const balonDetras = prevX > r.x + 10
      // Se coloca a la derecha del balón para chutarlo hacia la portería
      // contraria; si se le ha colado por detrás, corre a taparlo.
      ia.objetivoX = balonDetras ? prevX + 58 : prevX + 36
      // Si el otro va a por el balón y llega antes, espera entre el
      // balón y su portería para tapar el chut.
      const llegaAntes = Math.abs(prevX - 38 - l.x) / VELOCIDAD < Math.abs(prevX + 36 - r.x) / (VELOCIDAD * nivel.velocidad) - 0.05
      if (llegaAntes && !balonDetras && l.x < prevX && l.vx > 60) {
        ia.objetivoX = Math.min(ANCHO - FONDO_PORTERIA - 36, prevX + 200)
      }
      // En los niveles bajos no sale a presionar hasta el área contraria.
      if (prevX < ANCHO * nivel.persigue) ia.objetivoX = Math.max(ia.objetivoX, ANCHO * (nivel.persigue + 0.18))
      if (prevX > ANCHO * 0.85 && b.y > LARGUERO_Y) ia.objetivoX = Math.min(ANCHO - 50, prevX + 24)
      if (b.vx > 300 && b.x > r.x - 70) ia.objetivoX = Math.max(prevX + 48, ANCHO - FONDO_PORTERIA - 48)
      ia.bloqueo = Math.random() < nivel.salto
      ia.globo = l.x < b.x && b.x - l.x < 380 && Math.random() < nivel.globo

      const cabeza = centroCabeza(r)
      const cayendoDelante = b.x < r.x + 24 && r.x - b.x < 100 && b.vy > -60
      ia.saltar = cayendoDelante && b.y < cabeza.y - 12 && b.y > cabeza.y - 230 && Math.random() < nivel.salto
      if (balonDetras && b.x - r.x < 110 && b.y > SUELO - 100) ia.saltar = true
      const delante = b.x < r.x + 14 && b.x > r.x - 100
      ia.chutar = delante && b.y > r.y - 110 && Math.random() < nivel.chute
      ia.poder = r.poder >= 1 && delante && Math.random() < nivel.poder
    }
    let tapar = false
    if (ia.bloqueo && b.vx > 150 && r.enSuelo) {
      const t = (r.x - 24 - b.x) / b.vx
      if (t > 0 && t < 0.3) {
        const yLlega = b.y + b.vy * t + 0.5 * GRAVEDAD * GRAVEDAD_BALON * t * t
        const cabezaY = centroCabeza(r).y
        tapar = yLlega < cabezaY + 12 && yLlega > cabezaY - 200
      }
    }
    const diff = ia.objetivoX - r.x
    const pegadoDetras = b.x > r.x && b.x - r.x < 90 && b.y > SUELO - 70 && r.y > SUELO - 80
    return {
      izq: diff < -10,
      der: diff > 10 && !pegadoDetras,
      salto: ia.saltar || tapar,
      chute: ia.chutar || r.cargado > 0 && Math.abs(b.x - r.x) < 110,
      poder: ia.poder,
      factor: nivel.velocidad,
    }
  }

  // ---------- Balón ----------
  function contactos(p) {
    const b = estado.balon
    const quien = p.lado

    // Súper chut del rival que le pilla: aturdido.
    if (b.superT > 0 && b.superDe !== quien && p.aturdido <= 0) {
      const c = centroCabeza(p)
      const cu = centroCuerpo(p)
      if (Math.hypot(b.x - c.x, b.y - c.y) < R_CABEZA + R_BALON || Math.hypot(b.x - cu.x, b.y - cu.y) < R_CUERPO + R_BALON) {
        p.aturdido = DURACION_ATURDIDO
        p.vy = -300
        b.vx *= -0.3
        b.superT = 0
        estado.fx.temblor = 1
        chispas(c.x, c.y, 26, ['#ffffff', '#ffc800'], 360, 6, 0.6)
        onSonido?.('golpe')
        return
      }
    }
    if (p.aturdido > 0) return

    const bota = centroBota(p)
    if (p.chute > 0 && !p.chuteGolpeado && Math.hypot(b.x - bota.x, b.y - bota.y) < R_BOTA + R_BALON + 10) {
      p.chuteGolpeado = true
      estado.ultimoToque = quien
      p.poder = Math.min(1, p.poder + CARGA_POR_TOQUE)
      b.x = bota.x + p.dir * (R_BOTA + R_BALON)
      if (p.cargado > 0) {
        // Súper chut: recto, sin gravedad un momento y en llamas.
        p.cargado = 0
        b.vx = p.dir * 1300
        b.vy = -60
        b.superT = 0.75
        b.superDe = quien
        estado.fx.temblor = 1.2
        estado.fx.flash = 0.6
        chispas(b.x, b.y, 30, ['#ffc800', '#ff6a00', '#ffffff'], 420, 6, 0.5)
        onSonido?.('super')
        return
      }
      const alto = b.y < p.y - 70
      const potencia = quien === 'rival' ? nivel.potencia : 1
      if (quien === 'rival' && estado.ia.globo && !alto) {
        // Vaselina calculada para caer en la portería contraria.
        const distancia = b.x - FONDO_PORTERIA * 0.5
        b.vx = -Math.min(900, Math.max(300, distancia / 1.12)) * (0.92 + Math.random() * 0.16)
        b.vy = -720
      } else {
        b.vx = (p.dir * (alto ? 640 : 700) + p.vx * 0.25) * potencia
        b.vy = (alto ? -240 : -430) * potencia
      }
      estado.fx.temblor = Math.max(estado.fx.temblor, 0.25)
      chispas(b.x, b.y, 8, ['#ffffff', '#cfe3ff'], 220, 3.5, 0.3)
      onSonido?.('golpe')
      return
    }
    const c = centroCabeza(p)
    if (rebotarEnCirculo(b, c, R_CABEZA, p.vx, p.vy, 0.5)) {
      estado.ultimoToque = quien
      p.poder = Math.min(1, p.poder + CARGA_POR_TOQUE * 0.5)
      if (p.vy < -150) { b.vy -= 180; b.vx += p.dir * 200; chispas(b.x, b.y, 5, ['#ffffff'], 180, 3, 0.25) }
      if (b.superT > 0 && b.superDe !== quien) b.superT = 0
      onSonido?.('toque')
    }
    if (rebotarEnCirculo(b, centroCuerpo(p), R_CUERPO, p.vx, p.vy, 0.3)) estado.ultimoToque = quien
    if (rebotarEnCirculo(b, bota, R_BOTA, p.vx, p.vy, 0.5)) estado.ultimoToque = quien
  }

  function moverBalon(dt) {
    const b = estado.balon
    if (b.superT > 0) {
      b.superT = Math.max(0, b.superT - dt)
    } else {
      b.vy += GRAVEDAD * GRAVEDAD_BALON * dt
      b.vx *= Math.pow(0.8, dt)
    }
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.rot += (b.vx * dt) / R_BALON

    if (b.y + R_BALON > SUELO) {
      b.y = SUELO - R_BALON
      b.vy = Math.abs(b.vy) < 90 ? 0 : -b.vy * 0.68
      b.vx *= Math.pow(0.3, dt)
    }
    if (b.y - R_BALON < 0) { b.y = R_BALON; b.vy = Math.abs(b.vy) * 0.6 }
    if (b.x - R_BALON < 0) { b.x = R_BALON; b.vx = Math.abs(b.vx) * 0.4; b.superT = 0 }
    if (b.x + R_BALON > ANCHO) { b.x = ANCHO - R_BALON; b.vx = -Math.abs(b.vx) * 0.4; b.superT = 0 }
    const max = b.superT > 0 ? 1400 : 1050
    const v = Math.hypot(b.vx, b.vy)
    if (v > max) { b.vx *= max / v; b.vy *= max / v }

    if (rebotarEnLarguero(b, 0, FONDO_PORTERIA) || rebotarEnLarguero(b, ANCHO - FONDO_PORTERIA, ANCHO)) {
      b.superT = 0
      onSonido?.('palo')
      chispas(b.x, b.y, 6, ['#ffffff'], 200, 3, 0.25)
    }
    const sobreTecho = b.y < LARGUERO_Y && b.y > LARGUERO_Y - R_BALON - 12
    if (sobreTecho && (b.x < FONDO_PORTERIA + 6 || b.x > ANCHO - FONDO_PORTERIA - 6)) {
      b.vx += (b.x < ANCHO / 2 ? 1 : -1) * 1200 * dt
    }
  }

  function comprobarGol() {
    const b = estado.balon
    if (b.y < LARGUERO_Y + R_BALON * 0.5) return
    if (b.x + R_BALON < FONDO_PORTERIA) marcar('rival')
    else if (b.x - R_BALON > ANCHO - FONDO_PORTERIA) marcar('local')
  }

  function marcar(quien) {
    estado.goles[quien] += 1
    estado.ultimoGol = quien
    estado.fase = 'gol'
    estado.faseT = PAUSA_GOL
    estado[quien].celebra = PAUSA_GOL
    estado.balon.superT = 0
    const fx = estado.fx
    fx.camaraLenta = 0.7
    fx.temblor = 1.4
    fx.flash = 0.8
    const kit = recursos[quien]?.kit
    confeti(kit ? [kit.camiseta, kit.secundario, '#ffc800', '#ffffff'] : ['#ffc800', '#ffffff'])
    fx.banner = { texto: '¡GOL!', t: 0, dur: PAUSA_GOL, color: '#ffc800', equipo: quien }
    onMarcador?.({ ...estado.goles }, quien, estado.ultimoToque)
    onSonido?.('gol')
  }

  // ---------- Bucle ----------
  function actualizar(dt) {
    estado.reloj += dt
    actualizarFx(dt)
    if (estado.fase === 'pausa' || estado.fase === 'fin') return

    if (estado.fase === 'gol') {
      estado.faseT -= dt
      moverBalon(dt)
      for (const p of [estado.local, estado.rival]) {
        p.celebra = Math.max(0, p.celebra - dt)
        p.vy += GRAVEDAD * dt
        p.y = Math.min(SUELO, p.y + p.vy * dt)
        if (p.y >= SUELO) { p.vy = 0; p.enSuelo = true }
        // El que marca da saltitos de alegría.
        if (p.lado === estado.ultimoGol && p.enSuelo && p.celebra > 0.3) { p.vy = -420; p.enSuelo = false }
      }
      if (estado.faseT <= 0) sacar()
      return
    }

    if (estado.fase === 'preparados') {
      estado.faseT -= dt
      moverJugador(estado.local, {}, dt)
      moverJugador(estado.rival, {}, dt)
      if (estado.faseT <= 0) { estado.fase = 'juego'; onSonido?.('silbato') }
      return
    }

    estado.tiempo = Math.max(0, estado.tiempo - dt)
    const seg = Math.ceil(estado.tiempo)
    if (seg !== segundoEmitido) { segundoEmitido = seg; onTiempo?.(seg) }
    if (estado.tiempo <= 0) {
      estado.fase = 'fin'
      onSonido?.('final')
      onFin?.({ ...estado.goles })
      return
    }

    const chuteNuevo = pulsos.chute || (entrada.chute && !chutePrevio)
    chutePrevio = entrada.chute
    const poderNuevo = pulsos.poder || (entrada.poder && !poderPrevio)
    poderPrevio = entrada.poder
    const salto = entrada.salto || pulsos.salto
    pulsos.chute = pulsos.poder = pulsos.salto = false
    moverJugador(estado.local, { izq: entrada.izq, der: entrada.der, salto, chute: chuteNuevo, poder: poderNuevo }, dt)
    moverJugador(estado.rival, pensarRival(dt), dt)
    separarJugadores()
    moverBalon(dt)
    contactos(estado.local)
    contactos(estado.rival)
    comprobarGol()
  }

  // Física a paso fijo (120 por segundo): en un móvil lento el partido
  // no va a cámara lenta y el balón rápido no atraviesa nada.
  const PASO = 1 / 120
  function bucle(t) {
    let real = Math.min(0.1, Math.max(0, (t - ultimo) / 1000))
    ultimo = t
    // Cámara lenta del gol: corre en tiempo real, frena el juego.
    if (estado.fx.camaraLenta > 0) {
      estado.fx.camaraLenta = Math.max(0, estado.fx.camaraLenta - real)
      real *= 0.3
    }
    acumulado += real
    while (acumulado >= PASO) { actualizar(PASO); acumulado -= PASO }
    if (ctx) {
      const escala = canvas.width / ANCHO
      if (!fondo) fondo = prepararFondo(recursos)
      dibujarEscena(ctx, escala, estado, recursos, fondo)
    }
    raf = requestAnimationFrame(bucle)
  }

  sacar()

  return {
    entrada,
    estado,
    pulsar(accion) {
      if (accion in pulsos) pulsos[accion] = true
      entrada[accion] = true
    },
    iniciar() {
      cancelAnimationFrame(raf)
      ultimo = performance.now()
      acumulado = 0
      raf = requestAnimationFrame(bucle)
    },
    // Para tests/simulaciones: avanza el juego sin requestAnimationFrame.
    avanzar(segundos) { for (let s = 0; s < segundos; s += PASO) actualizar(PASO) },
    pausar(pausa) {
      if (pausa && estado.fase !== 'fin' && estado.fase !== 'pausa') {
        estado.fasePrevPausa = estado.fase
        estado.fase = 'pausa'
      } else if (!pausa && estado.fase === 'pausa') {
        estado.fase = estado.fasePrevPausa || 'juego'
        ultimo = performance.now()
      }
      return estado.fase === 'pausa'
    },
    get pausado() { return estado.fase === 'pausa' },
    redibujarFondo() { fondo = null },
    destruir() { cancelAnimationFrame(raf) },
  }
}
