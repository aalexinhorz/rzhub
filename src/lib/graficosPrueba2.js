// Más réplicas para "Gráficos de prueba" (medidas sacadas de las
// referencias, a 1080 de ancho): Últimos N (cuadraditos), Final (marcador
// en caja), Tuit, Resultados en fila, Goles en total y Final con goleadores
// (3:4). El verde lima de las referencias pasa a nuestro amarillo.

import { imagen, partir } from './graficosTexto'
import { siluetaBlanca } from './graficosComun'
import { cssFuente } from './fuentesEditables'
import { AMARILLO, TEXTO, TITULOS, circuloDe, fondoLiso, fotoCirculo, fotoEn, lineaDestacada, logoArriba, rgbFondo, tamPorCap, texto, textoAjustado, veloVertical } from './graficosPrueba'

export const ANCHO = 1080
export const ALTO = 1350
export const ALTO_34 = 1440
export const zonaFoto = (alto = ALTO) => ({ x: 0, y: 0, w: ANCHO, h: alto })
const MONTSERRAT = '"Montserrat", Archivo, sans-serif'

// Logo de competición en blanco liso (como el de LaLiga en las referencias).
function logoBlanco(g, img, cx, cy, h) {
  const w = (h * img.naturalWidth) / img.naturalHeight
  g.drawImage(siluetaBlanca(img, Math.round(w * 2), Math.round(h * 2)), cx - w / 2, cy - h / 2, w, h)
  return w
}

// Foto, velo de abajo y logo: la base de todas.
function base(g, datos, recursos, alto = ALTO, desde = 0.42, hasta = 0.9) {
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.textBaseline = 'alphabetic'
  fondoLiso(g, ANCHO, alto, datos.fondo)
  fotoEn(g, recursos.foto, zonaFoto(alto), datos.ajusteFoto, datos.fondo)
  const o = Math.max(0, Math.min(100, datos.velo ?? 100)) / 100
  veloVertical(g, 0, ANCHO, alto * desde, alto * hasta, o, datos.fondo)
  logoArriba(g, recursos.logo, 46, 42, 64)
}

// Balón de línea (como el icono de gol de las referencias).
export function balon(g, cx, cy, r, color = '#ffffff') {
  g.save()
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = Math.max(1.5, r * 0.16)
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke()
  const p = r * 0.38
  g.beginPath()
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * 2 * Math.PI / 5
    const x = cx + Math.cos(a) * p, y = cy + Math.sin(a) * p
    if (i) g.lineTo(x, y); else g.moveTo(x, y)
  }
  g.closePath(); g.fill()
  g.lineWidth = Math.max(1, r * 0.12)
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * 2 * Math.PI / 5
    g.beginPath(); g.moveTo(cx + Math.cos(a) * p, cy + Math.sin(a) * p); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke()
  }
  g.restore()
}

// Insignia redonda del resultado: ✓ verde, – gris, ✕ roja.
export function insignia(g, cx, cy, r, res) {
  g.save()
  g.fillStyle = res === 'V' ? '#00a439' : res === 'D' ? '#d93a3d' : '#9a9a9a'
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.24; g.lineCap = 'round'; g.lineJoin = 'round'
  g.beginPath()
  if (res === 'V') { g.moveTo(cx - r * 0.42, cy + r * 0.02); g.lineTo(cx - r * 0.1, cy + r * 0.34); g.lineTo(cx + r * 0.46, cy - r * 0.3) }
  else if (res === 'D') { g.moveTo(cx - r * 0.34, cy - r * 0.34); g.lineTo(cx + r * 0.34, cy + r * 0.34); g.moveTo(cx + r * 0.34, cy - r * 0.34); g.lineTo(cx - r * 0.34, cy + r * 0.34) }
  else { g.moveTo(cx - r * 0.42, cy); g.lineTo(cx + r * 0.42, cy) }
  g.stroke()
  g.restore()
}

// "1 - 0" con los números pegados al guion; colores por lado.
function marcador(g, a, b, cx, y, fuente, colA, colB, hueco = 0.16, tam = 100) {
  g.font = fuente
  const partes = [[String(a), colA], ['-', '#ffffff'], [String(b), colB]]
  const anchos = partes.map(([t]) => g.measureText(t).width)
  const h = tam * hueco
  let x = cx - (anchos[0] + anchos[1] + anchos[2] + 2 * h) / 2
  partes.forEach(([t, c], k) => { texto(g, t, x, y, fuente, c, 'left'); x += anchos[k] + h })
}

// ── 1. Últimos N: escudo, "ÚLTIMOS *15* PARTIDOS", cuadraditos V/E/D y nota ──
const CUADRO = { V: ['#39b900', '#266807'], E: ['#939393', '#5f5f5f'], D: ['#d93a3d', '#8a1f22'] }
export function dibujarUltimosN(g, datos, recursos) {
  g.save()
  base(g, datos, recursos, ALTO, 0.4, 0.86)
  imagen(g, recursos.escudo, 540, 906, 190)
  if (datos.titulo) {
    const t = tamPorCap(g, 600, TEXTO, 34)
    lineaDestacada(g, datos.titulo.toUpperCase(), 540, 1065, `600 ${t}px ${TEXTO}`, `800 ${t}px ${TEXTO}`, '#ffffff', AMARILLO, '-1px')
  }
  // Hasta 20: una o dos filas de cuadrados grandes. Más (el año entero): tres
  // o cuatro filas de cuadrados más pequeños.
  const res = (datos.resultados || []).slice(0, 60)
  const n = res.length
  const nf = n > 45 ? 4 : n > 20 ? 3 : n > 8 ? 2 : 1
  const porFila = Math.ceil(n / nf)
  const filas = Array.from({ length: nf }, (_, f) => res.slice(f * porFila, (f + 1) * porFila))
  const grande = nf <= 2
  const paso = grande ? 81 : Math.min(66, Math.floor(1000 / porFila)), lado = grande ? 60 : Math.round(paso * 0.78)
  const tl = tamPorCap(g, 900, TEXTO, grande ? 25 : lado * 0.4)
  filas.forEach((fila, f) => {
    const cy = grande ? (filas.length === 1 ? 1160 : 1137 + f * 81) : 1180 - ((nf - 1) * paso) / 2 + f * paso
    const x0 = 540 - ((fila.length - 1) * paso) / 2
    fila.forEach((r, i) => {
      const cx = x0 + i * paso
      const [dentro, borde] = CUADRO[r] || CUADRO.E
      // Borde oscuro de 5 px con las esquinas apenas redondeadas y el
      // cuadrado de dentro con esquinas vivas, como la referencia.
      g.fillStyle = borde
      g.beginPath(); g.roundRect(cx - lado / 2, cy - lado / 2, lado, lado, 2); g.fill()
      g.fillStyle = dentro
      const b = grande ? 5 : 4
      g.fillRect(cx - lado / 2 + b, cy - lado / 2 + b, lado - 2 * b, lado - 2 * b)
      texto(g, r, cx, cy + (grande ? 12.5 : lado * 0.2), `900 ${tl}px ${TEXTO}`, '#ffffff', 'center')
    })
  })
  if (datos.nota) {
    const t = tamPorCap(g, 700, TEXTO, 19)
    textoAjustado(g, datos.nota.toUpperCase(), 540, 1310, 700, TEXTO, t, 900, '#ffffff', 'center', '-1px')
  }
  g.restore()
}

// Goles en dos columnas: el local a la izquierda (nombre, balón, minuto) y
// el visitante a la derecha (minuto, balón, nombre). "18' Pau Sans" -> partes.
// Tipo de suceso por la etiqueta al final: (p) penalti, (pp) en propia,
// (roja) expulsión, (lesión) lesión; sin etiqueta, gol.
const TIPOS = [[/\((p|pen|penalti)\.?\)/i, 'penalti'], [/\((pp|p\.p\.|propia)\)/i, 'propia'], [/\(roja\)|🟥/i, 'roja'], [/\(lesi[oó]n\)/i, 'lesion']]
const separaGol = l => {
  let t = String(l).trim(), tipo = 'gol'
  for (const [re, ti] of TIPOS) if (re.test(t)) { tipo = ti; t = t.replace(re, '').trim() }
  const m = t.match(/^(\d+(?:\+\d+)?'?)\s+(.*)$/)
  return m ? { min: m[1].includes("'") ? m[1] : `${m[1]}'`, nombre: m[2], tipo } : { min: '', nombre: t, tipo }
}

// Icono de cada suceso, centrado en (cx, cy): balón (gol), balón con «P»
// (penalti), balón rojo con «P.P.» (en propia), tarjeta roja y cruz roja (lesión).
export function iconoSuceso(g, tipo, cx, cy, r = 9) {
  if (tipo === 'roja') { g.fillStyle = '#e3262b'; g.fillRect(cx - r * 0.62, cy - r, r * 1.24, r * 2); return }
  if (tipo === 'lesion') {
    g.fillStyle = '#e3262b'
    g.fillRect(cx - r * 0.3, cy - r, r * 0.6, r * 2); g.fillRect(cx - r, cy - r * 0.3, r * 2, r * 0.6)
    return
  }
  balon(g, cx, cy, r, tipo === 'propia' ? '#e3262b' : '#ffffff')
  if (tipo === 'penalti') texto(g, 'P', cx + r * 0.75, cy - r * 0.15, `800 ${Math.round(r * 1.05)}px ${TEXTO}`, '#ffffff', 'left')
  if (tipo === 'propia') texto(g, 'P.P.', cx + r * 0.8, cy - r * 0.2, `800 ${Math.round(r * 0.95)}px ${TEXTO}`, '#ffffff', 'left')
}

// ── 2. Final: "FINAL DEL PARTIDO" sobre una caja con escudos, marcador y goles ──
export function dibujarFinalCaja(g, datos, recursos) {
  g.save()
  base(g, datos, recursos, ALTO, 0.42, 0.86)
  const x0 = 132, x1 = 956, y0 = 958, y1 = 1160
  g.fillStyle = datos.fondo === 'negro' ? 'rgba(18,20,16,0.88)' : `rgba(${rgbFondo(datos.fondo)},0.72)`
  g.fillRect(x0, y0, x1 - x0, y1 - y0)
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2
  g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 4); g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.3)'
  g.fillRect(374, y0, 2, y1 - y0); g.fillRect(714, y0, 2, y1 - y0)
  // Título sobre el borde de arriba (tapándolo), en Archivo Medium.
  const fondoCaja = datos.fondo === 'negro' ? 'rgba(18,20,16,1)' : `rgba(${rgbFondo(datos.fondo)},1)`
  if (datos.titulo) {
    const t = tamPorCap(g, 500, TEXTO, 16)
    g.font = `500 ${t}px ${TEXTO}`
    const w = g.measureText(datos.titulo.toUpperCase()).width
    g.fillStyle = fondoCaja
    g.fillRect(540 - w / 2 - 14, y0 - 3, w + 28, 6)
    texto(g, datos.titulo.toUpperCase(), 543, y0 + t / 2 - 1, `500 ${t}px ${TEXTO}`, '#ffffff', 'center', '1px')
  }
  // Logo de la competición sobre el borde de abajo (tapándolo).
  const lc = recursos.logoCompeticion
  if (lc?.naturalWidth) {
    const h = 74, w = (h * lc.naturalWidth) / lc.naturalHeight
    g.fillStyle = fondoCaja
    g.fillRect(545 - w / 2 - 14, y1 - 3, w + 28, 6)
    logoBlanco(g, lc, 545, y1, h)
  }
  imagen(g, recursos.escudoLocal, 254, 1059, 140)
  imagen(g, recursos.escudoVisitante, 836, 1059, 140)
  const tm = tamPorCap(g, 800, TEXTO, 88)
  marcador(g, datos.golesLocal, datos.golesVisitante, 545, 1103, `800 ${tm}px ${TEXTO}`, AMARILLO, AMARILLO, 0.18, tm)
  // Goles.
  const tg = tamPorCap(g, 700, TEXTO, 16)
  const fN = `700 ${tg}px ${TEXTO}`
  ;(datos.golesLocalLista || []).slice(0, 6).map(separaGol).forEach((x, i) => {
    const y = 1210 + i * 34
    texto(g, x.nombre.toUpperCase(), 376, y, fN, '#ffffff', 'right', '0.3px')
    balon(g, 409, y - tg / 2, 10)
    texto(g, x.min, 435, y, fN, AMARILLO, 'left')
  })
  ;(datos.golesVisitanteLista || []).slice(0, 6).map(separaGol).forEach((x, i) => {
    const y = 1210 + i * 34
    texto(g, x.min, 655, y, fN, AMARILLO, 'right')
    iconoSuceso(g, x.tipo, 678, y - tg / 2, 10)
    texto(g, x.nombre.toUpperCase(), 709, y, fN, '#ffffff', 'left', '0.3px')
  })
  g.restore()
}

// ── 3. Tuit: avatar redondo con bocadillo, icono de X, verificado, nombre, texto y fecha ──
function iconoX(g, x, y, lado) {
  g.save()
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5
  g.beginPath(); g.roundRect(x, y, lado, lado, 8); g.fill(); g.stroke()
  const m = lado * 0.26
  g.strokeStyle = '#ffffff'; g.lineWidth = lado * 0.07; g.lineCap = 'butt'
  g.beginPath(); g.moveTo(x + m, y + m); g.lineTo(x + lado - m, y + lado - m); g.stroke()
  g.lineWidth = lado * 0.05
  g.beginPath(); g.moveTo(x + lado - m, y + m); g.lineTo(x + m, y + lado - m); g.stroke()
  g.restore()
}
function verificado(g, cx, cy, r) {
  g.save()
  g.fillStyle = '#1d9bf0'
  g.beginPath()
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12
    const rr = i % 2 ? r * 0.86 : r
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr
    if (i) g.lineTo(x, y); else g.moveTo(x, y)
  }
  g.closePath(); g.fill()
  g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.2; g.lineCap = 'round'; g.lineJoin = 'round'
  g.beginPath(); g.moveTo(cx - r * 0.38, cy + r * 0.02); g.lineTo(cx - r * 0.08, cy + r * 0.3); g.lineTo(cx + r * 0.42, cy - r * 0.28); g.stroke()
  g.restore()
}
export function dibujarTuit(g, datos, recursos) {
  g.save()
  base(g, datos, recursos, ALTO, 0.5, 0.9)
  // Con más de 2 líneas de texto, todo el bloque sube para que quepa la fecha.
  g.font = `500 42px ${TEXTO}`
  const ls = partir(g, datos.texto || '', 1030 - 327).slice(0, 4)
  const dy = -Math.max(0, ls.length - 2) * 50
  g.translate(0, dy)
  // Bocadillo y avatar.
  g.fillStyle = AMARILLO
  g.beginPath(); g.moveTo(196, 1085); g.lineTo(243, 1032); g.lineTo(240, 1108); g.closePath(); g.fill()
  const cx = 165, cy = 1186, r = 115
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill()
  g.save()
  g.beginPath(); g.arc(cx, cy, r - 8, 0, Math.PI * 2); g.clip()
  g.fillStyle = '#ffffff'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r)
  const av = recursos.avatar
  if (av?.naturalWidth) {
    if (datos.avatarEscudo) imagen(g, av, cx, cy, (r - 8) * 1.3)
    else {
      const s = Math.max((2 * r) / av.naturalWidth, (2 * r) / av.naturalHeight)
      g.drawImage(av, cx - (av.naturalWidth * s) / 2, cy - (av.naturalHeight * s) / 2, av.naturalWidth * s, av.naturalHeight * s)
    }
  }
  g.restore()
  // Cabecera: X, verificado y nombre.
  let x = 327
  if (datos.red !== 'ninguna') { iconoX(g, x, 1064, 52); x += 52 + 33 }
  if (datos.verificado) { verificado(g, x + 22, 1089, 22); x += 44 + 12 }
  const tn = tamPorCap(g, 800, TEXTO, 31)
  textoAjustado(g, (datos.nombre || '').toUpperCase(), x, 1105, 800, TEXTO, tn, 1040 - x, '#ffffff', 'left', '-1px')
  // Texto del tuit.
  ls.forEach((l, i) => texto(g, l, 327, 1172 + i * 50, `500 42px ${TEXTO}`, '#ffffff', 'left'))
  if (datos.fecha) {
    const tf = tamPorCap(g, 700, TEXTO, 20)
    texto(g, datos.fecha, 330, 1172 + (ls.length - 1) * 50 + 58, `700 ${tf}px ${TEXTO}`, '#9a9a9a', 'left')
  }
  g.restore()
}

// ── 4. Resultados en fila: escudos del rival con su insignia y el marcador ──
export function dibujarFilaResultados(g, datos, recursos) {
  g.save()
  base(g, datos, recursos, ALTO, 0.45, 0.88)
  // Hasta 5 en una fila; de 6 a 10, en dos filas más pequeñas.
  const lista = (datos.partidos || []).slice(0, 10)
  const n = lista.length
  const filas = n > 5 ? [lista.slice(0, Math.ceil(n / 2)), lista.slice(Math.ceil(n / 2))] : [lista]
  const k = filas.length > 1 ? 0.68 : 1
  const paso = 209.5 * k
  const ts = tamPorCap(g, 800, TEXTO, 30 * k)
  let idx = 0
  filas.forEach((fila, f) => {
    const cy = filas.length > 1 ? 1000 + f * 165 : 1170
    const x0 = 540 - ((fila.length - 1) * paso) / 2
    fila.forEach((p, i) => {
      const cx = x0 + i * paso
      imagen(g, recursos.escudos?.[idx++], cx, cy, 140 * k)
      insignia(g, cx + 42 * k, cy + 44 * k, 29 * k, p.resultado)
      const rzLocal = p.local === 'Real Zaragoza'
      marcador(g, p.golesLocal, p.golesVisitante, cx, cy + 148 * k, `800 ${ts}px ${TEXTO}`, rzLocal ? AMARILLO : '#ffffff', rzLocal ? '#ffffff' : AMARILLO, 0.28, ts)
    })
  })
  g.restore()
}

// ── 5. Goles en total: escudo, "26-3" enorme, imagen a la derecha y los partidos abajo ──
export function dibujarGolesTotal(g, datos, recursos) {
  g.save()
  base(g, datos, recursos, ALTO, 0.42, 0.88)
  imagen(g, recursos.escudo, 190, 1052, 175)
  if (recursos.derecha?.naturalWidth) {
    if (datos.derechaBlanca) logoBlanco(g, recursos.derecha, 853, 1052, 160)
    else imagen(g, recursos.derecha, 853, 1052, 160)
  }
  // Cifra: los dos números y un cuadrado en medio, en Humane.
  const tam = tamPorCap(g, 700, TITULOS, 245)
  g.font = `700 ${tam}px ${TITULOS}`
  const a = String(datos.aFavor ?? ''), b = String(datos.enContra ?? '')
  const wa = g.measureText(a).width, wb = g.measureText(b).width
  const guion = 40, hueco = 14
  const total = wa + wb + guion + 2 * hueco
  const maxW = 470
  const k = total > maxW ? maxW / total : 1
  g.save()
  g.translate(507, 1164); g.scale(k, k)
  let x = -total / 2
  texto(g, a, x, 0, `700 ${tam}px ${TITULOS}`, AMARILLO, 'left'); x += wa + hueco
  g.fillStyle = AMARILLO; g.fillRect(x, -245 * 0.55, guion, 34); x += guion + hueco
  texto(g, b, x, 0, `700 ${tam}px ${TITULOS}`, AMARILLO, 'left')
  g.restore()
  // Partidos abajo: escudo 5-2 escudo | …
  const ps = (datos.partidos || []).slice(0, 6)
  if (ps.length) {
    const ts = tamPorCap(g, 800, TEXTO, 22)
    const f = `800 ${ts}px ${TEXTO}`
    g.font = f
    const mini = 38, sep = 22
    const anchoP = p => mini + 10 + g.measureText(`${p.golesLocal}-${p.golesVisitante}`).width + 10 + mini
    const total2 = ps.reduce((s, p) => s + anchoP(p), 0) + (ps.length - 1) * (sep * 2 + 6)
    const k2 = total2 > 980 ? 980 / total2 : 1
    g.save(); g.translate(540, 0); g.scale(k2, 1)
    let x2 = -total2 / 2
    const cy = 1256
    ps.forEach((p, i) => {
      if (i) { g.fillStyle = AMARILLO; g.fillRect(x2 + sep, cy - 15, 4, 30); x2 += sep * 2 + 6 }
      imagen(g, recursos.escudosMini?.[i]?.[0], x2 + mini / 2, cy, mini); x2 += mini + 10
      const t = `${p.golesLocal}-${p.golesVisitante}`
      texto(g, t, x2, cy + ts / 2, f, AMARILLO, 'left'); x2 += g.measureText(t).width + 10
      imagen(g, recursos.escudosMini?.[i]?.[1], x2 + mini / 2, cy, mini); x2 += mini
    })
    g.restore()
  }
  g.restore()
}

// ── 6. Final con goleadores (3:4): marco blanco abierto, logo de la competición arriba, escudos, marcador y goles ──
export function dibujarFinalGoleadores(g, datos, recursos) {
  g.save()
  base(g, datos, recursos, ALTO_34, 0.4, 0.82)
  if (datos.circulo) fotoCirculo(g, recursos.fotoCirculo, datos.ajusteCirculo, circuloDe(datos))
  // Cuantos más sucesos (goles, rojas, lesiones), más sube todo: el borde de
  // arriba del marco sube 40 px por fila (1 fila: 1121; 7 filas: 881).
  const loc = (datos.golesLocalLista || []).slice(0, 9).map(separaGol)
  const vis = (datos.golesVisitanteLista || []).slice(0, 9).map(separaGol)
  const filas = Math.max(1, loc.length, vis.length)
  const L = 65, R = 1015, T = 1161 - 40 * filas, rad = 18
  // Logo de la competición en el hueco de arriba del marco.
  let hx0 = 540, hx1 = 540
  const lc = recursos.logoCompeticion
  if (lc?.naturalWidth) {
    const h = 84, w = (h * lc.naturalWidth) / lc.naturalHeight
    hx0 = 540 - w / 2 - 24; hx1 = 540 + w / 2 + 24
    logoBlanco(g, lc, 540, T, h)
  }
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2
  g.beginPath()
  g.moveTo(L, ALTO_34 + 5); g.lineTo(L, T + rad); g.arcTo(L, T, L + rad, T, rad); g.lineTo(hx0, T)
  g.moveTo(hx1, T); g.lineTo(R - rad, T); g.arcTo(R, T, R, T + rad, rad); g.lineTo(R, ALTO_34 + 5)
  g.stroke()
  imagen(g, recursos.escudoLocal, 222, T + 122, 152)
  imagen(g, recursos.escudoVisitante, 858, T + 122, 152)
  const tm = tamPorCap(g, 800, MONTSERRAT, 115)
  marcador(g, datos.golesLocal, datos.golesVisitante, 540, T + 184, `800 ${tm}px ${MONTSERRAT}`, '#ffffff', '#ffffff', 0.16, tm)
  const tg = tamPorCap(g, 700, TEXTO, 17)
  const fN = `800 ${tg}px ${TEXTO}`, fM = `700 ${tg}px ${TEXTO}`
  // Pastilla amarilla con la fecha arriba a la derecha (variante «Final con
  // fecha»): borde derecho en 1040, arriba en 40, 38 de alto.
  if (datos.fecha) {
    const tf = tamPorCap(g, 700, MONTSERRAT, 12.5)
    const f = `700 ${tf}px ${MONTSERRAT}`
    g.font = f
    if ('letterSpacing' in g) g.letterSpacing = '0.5px'
    const w = g.measureText(datos.fecha).width + 32
    if ('letterSpacing' in g) g.letterSpacing = '0px'
    g.fillStyle = AMARILLO
    g.beginPath(); g.roundRect(1040 - w, 40, w, 38, 19); g.fill()
    texto(g, datos.fecha, 1040 - w / 2, 59 + 6.25, f, '#0b0d12', 'center', '0.5px')
  }
  const y0 = T + 257
  loc.forEach((x, i) => {
    const y = y0 + i * 38
    iconoSuceso(g, x.tipo, 150, y - tg / 2, 9)
    texto(g, x.min, 188, y, fM, '#ffffff', 'left')
    texto(g, x.nombre.toUpperCase(), 523, y, fN, '#ffffff', 'right', '-1px')
  })
  vis.forEach((x, i) => {
    const y = y0 + i * 38
    texto(g, x.nombre.toUpperCase(), 557, y, fN, '#ffffff', 'left', '-1px')
    texto(g, x.min, 905, y, fM, '#ffffff', 'right')
    iconoSuceso(g, x.tipo, 932, y - tg / 2, 9)
  })
  g.restore()
}

// ── 7. Dato del partido (3:4): marco blanco cerrado con el logo de la
// competición arriba, los dos escudos y en medio la cifra enorme con su
// etiqueta (xG, posesión…). Medidas de la referencia (433). ──
export const TIPO_DATO_PARTIDO = {
  familia: 'Montserrat', peso: 800, pesoAlt: 600, tamano: 0, interlineado: 100, espaciado: -1,
  mayusculas: true, cursiva: false, color: '#ffffff', colorDestacado: AMARILLO,
}
export function dibujarDatoPartido(g, datos, recursos) {
  g.save()
  base(g, datos, recursos, ALTO_34, 0.5, 0.92)
  const L = 65, R = 1015, T = 1108, B = 1383, rad = 18
  let hx0 = 540, hx1 = 540
  const lc = recursos.logoCompeticion
  if (lc?.naturalWidth) {
    const h = 80, w = (h * lc.naturalWidth) / lc.naturalHeight
    hx0 = 540 - w / 2 - 24; hx1 = 540 + w / 2 + 24
    logoBlanco(g, lc, 540, T - 10, h)
  }
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2
  g.beginPath()
  g.moveTo(hx0, T); g.lineTo(L + rad, T); g.arcTo(L, T, L, T + rad, rad); g.lineTo(L, B - rad); g.arcTo(L, B, L + rad, B, rad)
  g.lineTo(R - rad, B); g.arcTo(R, B, R, B - rad, rad); g.lineTo(R, T + rad); g.arcTo(R, T, R - rad, T, rad); g.lineTo(hx1, T)
  g.stroke()
  imagen(g, recursos.escudoLocal, 226, 1245, 152)
  imagen(g, recursos.escudoVisitante, 866, 1240, 152)
  const tipo = { ...TIPO_DATO_PARTIDO, ...(datos.tipo || {}) }
  const k = tipo.tamano ? tipo.tamano / 100 : 1
  const fam = `"${tipo.familia}", sans-serif`
  const esp = `${tipo.espaciado || 0}px`
  const may = t => (tipo.mayusculas ? String(t).toUpperCase() : String(t))
  // Cifra: mayúsculas de ~102 px, que no pase de 430 de ancho (entre los escudos).
  let tv = tamPorCap(g, tipo.peso, fam, 102) * k
  g.font = cssFuente(tipo, tv)
  if ('letterSpacing' in g) g.letterSpacing = esp
  const wv = g.measureText(String(datos.valor ?? '')).width
  if ('letterSpacing' in g) g.letterSpacing = '0px'
  if (wv > 430) tv = (tv * 430) / wv
  texto(g, String(datos.valor ?? ''), 545, 1285, cssFuente(tipo, tv), tipo.color, 'center', esp)
  if (datos.etiqueta) {
    const te = tamPorCap(g, tipo.peso, fam, 27) * k
    textoAjustado(g, may(datos.etiqueta), 545, 1338, tipo.peso, fam, te, 420, tipo.color, 'center', esp)
  }
  g.restore()
}
