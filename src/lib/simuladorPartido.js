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
  'FC Barcelona': { rz: 0.725, rival: 3.01, penaltisRz: 0.5 },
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
