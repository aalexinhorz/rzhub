// Simulador Monte Carlo de un partido de Copa a partido único: goles de
// cada equipo con una Poisson (goles esperados por equipo), prórroga si hay
// empate (un tercio de los goles esperados) y penaltis si sigue el empate.
//
// Goles esperados por rival: los que reproducen las probabilidades del
// mercado de apuestas a 90' (cuotas sin el margen de la casa), que ya
// recogen forma, bajas, rotaciones y el factor campo. Penaltis al 50 %.
// FC Barcelona (cuotas 13/12/2026: 16,00 / 8,50 / 1,15 → 6,0 % / 11,2 % /
// 82,8 %): sin Lamine Yamal (lesionado) y con rotaciones de Flick; el Real
// Zaragoza, líder de su grupo y 15 partidos sin perder, con el Ibercaja
// Estadio lleno (20.103).
export const ESPERADOS = {
  'FC Barcelona': {
    rz: 0.725, rival: 3.01, penaltisRz: 0.5, rivalId: 'fc-barcelona',
    // Bajas (13/12/2026): no salen como goleadores en "Jugar uno".
    bajas: ['Lamine Yamal', 'Andreas Christensen', 'Xavi Espart', 'Frenkie de Jong', 'Hamza Abdelkarim', 'Roony Bardghji'],
  },
}

// Poisson por el método de Knuth.
function poisson(lambda, azar) {
  const L = Math.exp(-lambda)
  let k = 0, p = 1
  do { k++; p *= azar() } while (p > L)
  return k - 1
}

export function simularUno({ rz, rival, penaltisRz = 0.5 }, azar = Math.random) {
  const g = { rz: poisson(rz, azar), rival: poisson(rival, azar) }
  if (g.rz !== g.rival) return { ...g, fase: '90', pasaRz: g.rz > g.rival }
  const pr = { rz: g.rz + poisson(rz / 3, azar), rival: g.rival + poisson(rival / 3, azar) }
  if (pr.rz !== pr.rival) return { ...g, prorroga: pr, fase: 'prorroga', pasaRz: pr.rz > pr.rival }
  return { ...g, prorroga: pr, fase: 'penaltis', pasaRz: azar() < penaltisRz }
}

export function simular(params, n = 50000, azar = Math.random) {
  let pasa = 0, v = 0, e = 0, d = 0, prorroga = 0, penaltis = 0, golesRz = 0, golesRival = 0
  const marcadores = {}
  for (let i = 0; i < n; i++) {
    const r = simularUno(params, azar)
    if (r.pasaRz) pasa++
    if (r.rz > r.rival) v++; else if (r.rz === r.rival) e++; else d++
    if (r.fase === 'prorroga') prorroga++
    if (r.fase === 'penaltis') { prorroga++; penaltis++ }
    golesRz += r.rz
    golesRival += r.rival
    const m = `${r.rz}-${r.rival}`
    marcadores[m] = (marcadores[m] || 0) + 1
  }
  return {
    n, pasa: pasa / n, v: v / n, e: e / n, d: d / n, prorroga: prorroga / n, penaltis: penaltis / n,
    golesRz: golesRz / n, golesRival: golesRival / n,
    marcadores: Object.entries(marcadores).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([m, c]) => ({ m, p: c / n })),
  }
}

// ---------- "Jugar uno": el partido contado minuto a minuto ----------

const elegir = (lista, azar) => {
  const total = lista.reduce((t, x) => t + x.peso, 0)
  let r = azar() * total
  for (const x of lista) { r -= x.peso; if (r <= 0) return x }
  return lista.at(-1)
}

// Minuto "de reloj" (1…90, 91…120) y cómo se escribe (45+2', 90+3'…).
function minutos(n, desde, hasta, alargue, azar) {
  return Array.from({ length: n }, () => {
    const largo = hasta - desde + 1 + alargue
    return desde + Math.floor(azar() * largo)
  }).sort((a, b) => a - b)
}
export const textoMinuto = (m, fase) => {
  if (fase === 'primera' && m > 45) return `45+${m - 45}'`
  if (fase === 'segunda' && m > 90) return `90+${m - 90}'`
  if (fase === 'pr1' && m > 105) return `105+${m - 105}'`
  if (fase === 'pr2' && m > 120) return `120+${m - 120}'`
  return `${m}'`
}

/**
 * Un partido completo con sus eventos ordenados por "minuto de reloj":
 * goles (con goleador), tarjetas amarillas, descanso, final, prórroga y
 * tanda de penaltis. jugadores = { rz: [{nombre, peso}], rival: [...] }.
 */
export function partidoNarrado(params, jugadores, azar = Math.random) {
  const r = simularUno(params, azar)
  const ev = []
  const goles = (lado, n, fase, desde, hasta, alargue) => {
    for (const m of minutos(n, desde, hasta, alargue, azar)) {
      const j = jugadores[lado].length ? elegir(jugadores[lado], azar).nombre : (lado === 'rz' ? 'Real Zaragoza' : 'Rival')
      ev.push({ tipo: 'gol', lado, m, fase, jugador: j, minuto: textoMinuto(m, fase) })
    }
  }
  // Reparte los goles de los 90' entre las dos partes.
  const reparte = n => { let a = 0; for (let i = 0; i < n; i++) if (azar() < 0.45) a++; return [a, n - a] }
  const [rz1, rz2] = reparte(r.rz), [ri1, ri2] = reparte(r.rival)
  const alargue1 = 1 + Math.floor(azar() * 3), alargue2 = 2 + Math.floor(azar() * 5)
  goles('rz', rz1, 'primera', 1, 45, alargue1); goles('rival', ri1, 'primera', 1, 45, alargue1)
  goles('rz', rz2, 'segunda', 46, 90, alargue2); goles('rival', ri2, 'segunda', 46, 90, alargue2)
  // Tarjetas: unas 4 por partido.
  const nTarjetas = 2 + Math.floor(azar() * 5)
  for (let i = 0; i < nTarjetas; i++) {
    const lado = azar() < 0.55 ? 'rz' : 'rival'
    const m = 5 + Math.floor(azar() * 88)
    const j = jugadores[lado].length ? jugadores[lado][Math.floor(azar() * jugadores[lado].length)].nombre : ''
    ev.push({ tipo: 'amarilla', lado, m, fase: m <= 45 ? 'primera' : 'segunda', jugador: j, minuto: `${m}'` })
  }
  ev.push({ tipo: 'descanso', m: 45 + alargue1 + 0.5, fase: 'primera' })
  ev.push({ tipo: 'final90', m: 90 + alargue2 + 0.5, fase: 'segunda' })
  let fin = 90 + alargue2 + 0.5
  if (r.prorroga) {
    const dRz = r.prorroga.rz - r.rz, dRi = r.prorroga.rival - r.rival
    const [p1rz, p2rz] = reparte(dRz), [p1ri, p2ri] = reparte(dRi)
    goles('rz', p1rz, 'pr1', 91, 105, 0); goles('rival', p1ri, 'pr1', 91, 105, 0)
    ev.push({ tipo: 'descansoPr', m: 105.5, fase: 'pr1' })
    goles('rz', p2rz, 'pr2', 106, 120, 2); goles('rival', p2ri, 'pr2', 106, 120, 2)
    // En la línea de tiempo, la prórroga va después del descuento del 90.
    for (const e of ev) if (e.fase === 'pr1' || e.fase === 'pr2') e.m += alargue2 + 1
    fin = 120 + alargue2 + 4
    ev.push({ tipo: 'final120', m: fin, fase: 'pr2' })
  }
  ev.sort((a, b) => a.m - b.m)

  // Tanda de penaltis: 5 por equipo y muerte súbita; el ganador es el que dice r.
  let tanda = null
  if (r.fase === 'penaltis') {
    const tiradores = lado => {
      const l = [...jugadores[lado]].sort((a, b) => b.peso - a.peso).map(j => j.nombre)
      return l.length ? l : [lado === 'rz' ? 'Real Zaragoza' : 'Rival']
    }
    const tRz = tiradores('rz'), tRi = tiradores('rival')
    for (let intento = 0; intento < 200; intento++) {
      const lanz = []
      let gRz = 0, gRi = 0, ronda = 0
      while (true) {
        const marcaRz = azar() < 0.76, marcaRi = azar() < 0.76
        lanz.push({ lado: 'rz', jugador: tRz[ronda % tRz.length], gol: marcaRz }); if (marcaRz) gRz++
        // Si ya está decidido en las 5 primeras, no se tira el resto.
        const quedanRz = Math.max(0, 4 - ronda), quedanRi = Math.max(0, 5 - ronda)
        if (ronda < 5 && (gRz > gRi + quedanRi || gRi > gRz + quedanRz)) break
        lanz.push({ lado: 'rival', jugador: tRi[ronda % tRi.length], gol: marcaRi }); if (marcaRi) gRi++
        ronda++
        if (ronda < 5 && (gRz > gRi + (5 - ronda) || gRi > gRz + (5 - ronda))) break
        if (ronda >= 5 && gRz !== gRi) break
      }
      if ((gRz > gRi) === r.pasaRz) { tanda = { lanz, rz: gRz, rival: gRi }; break }
    }
  }
  return { ...r, eventos: ev, tanda, alargue1, alargue2, fin }
}
