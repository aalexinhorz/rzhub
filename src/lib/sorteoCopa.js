// Equipos y reglas del sorteo de dieciseisavos de la Copa del Rey 2026-27
// (sorteo real: viernes 4/12/2026). Lo usan /sorteo-copa y la plantilla de Gráficos.
// - Los 4 de la Supercopa contra los 3 de Segunda RFEF y uno de Primera RFEF.
// - Los otros 7 de Primera RFEF contra 7 de los 9 de Primera; los 2 que quedan,
//   contra 2 de Segunda; los 6 de Segunda restantes, entre sí.
// - Partido único en el campo del de menor categoría (o del primero que sale).

export const CATEGORIAS = {
  super: { nombre: 'Supercopa', nivel: 1, equipos: ['Real Madrid', 'FC Barcelona', 'Atlético de Madrid', 'Real Sociedad'] },
  primera: { nombre: 'Primera', nivel: 1, equipos: ['Athletic Club', 'Real Betis', 'Deportivo Alavés', 'Villarreal', 'Deportivo de La Coruña', 'Sevilla', 'Osasuna', 'Málaga CF', 'Valencia CF'] },
  segunda: { nombre: 'Segunda', nivel: 2, equipos: ['Girona', 'Albacete BP', 'FC Andorra', 'Cádiz CF', 'CD Castellón', 'Sporting de Gijón', 'CD Tenerife', 'Granada CF'] },
  prfef: { nombre: 'Primera RFEF', nivel: 3, equipos: ['Real Zaragoza', 'Antequera CF', 'CE Europa', 'FC Cartagena', 'UE Sant Andreu', 'Zamora CF', 'CD Mirandés', 'CF Rayo Majadahonda'] },
  srfef: { nombre: 'Segunda RFEF', nivel: 4, equipos: ['CF Reus', 'Arosa SC', 'Real Ávila'] },
}
export const CAT_DE = Object.fromEntries(Object.entries(CATEGORIAS).flatMap(([c, d]) => d.equipos.map(e => [e, c])))
export const RZ = 'Real Zaragoza'

const barajar = a => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

// Cruce con el de menor categoría en casa (o el primero que sale, si son iguales).
function cruce(a, b, fase) {
  const na = CATEGORIAS[CAT_DE[a]].nivel, nb = CATEGORIAS[CAT_DE[b]].nivel
  return nb > na ? { local: b, visitante: a, fase } : { local: a, visitante: b, fase }
}

export function sortear() {
  const sup = barajar(CATEGORIAS.super.equipos)
  const prf = barajar(CATEGORIAS.prfef.equipos)
  const pri = barajar(CATEGORIAS.primera.equipos)
  const seg = barajar(CATEGORIAS.segunda.equipos)
  const rivalesSuper = barajar([...CATEGORIAS.srfef.equipos, prf[0]])
  return [
    ...sup.map((s, i) => cruce(s, rivalesSuper[i], 'Supercopa')),
    ...prf.slice(1).map((p, i) => cruce(pri[i], p, 'Primera')),
    cruce(pri[7], seg[0], 'Primera'), cruce(pri[8], seg[1], 'Primera'),
    cruce(seg[2], seg[3], 'Segunda'), cruce(seg[4], seg[5], 'Segunda'), cruce(seg[6], seg[7], 'Segunda'),
  ]
}

