// Imagen para compartir el partido que te ha salido en /simulacion/:rival
// (1080×1350). Es el "Final de partido" de Gráficos en su versión de
// escudos, con la etiqueta de quién pasa, "MI SIMULACIÓN" arriba y la
// invitación a simular el tuyo.

import { ANCHO, ALTO, dibujarGraficoResultado } from './graficoResultado'
import { AMARILLO, AZUL_OSCURO, TEXTO, TITULOS, texto } from './graficosTexto'

export { ANCHO, ALTO }

// Un jugador por línea con todos sus minutos: "Anthony Gordon 15', 21'".
const goleadores = goles => {
  const por = new Map()
  for (const e of goles) por.set(e.jugador, [...(por.get(e.jugador) || []), e.minuto])
  return [...por].map(([j, ms]) => `${j} ${ms.join(', ')}`).join('\n')
}

export function dibujarMiSimulacion(g, d, recursos) {
  const rz = d.golesRz, ri = d.golesRival
  const etiqueta = d.pasaRz ? ['PASA EL REAL ZARAGOZA', AMARILLO, AZUL_OSCURO] : [`PASA EL ${d.rival.toUpperCase()}`, '#e5383b', '#ffffff']
  const detalle = d.penaltis ? `Penaltis: ${d.penaltis}` : d.prorroga ? 'Tras la prórroga' : 'Simulación de RZ Hub'
  dibujarGraficoResultado(g, {
    diseno: 'escudos', local: 'Real Zaragoza', visitante: d.rival, golesLocal: rz, golesVisitante: ri,
    goleadoresLocal: goleadores(d.golesListaRz), goleadoresVisitante: goleadores(d.golesListaRival),
    etiqueta, competicion: 'Copa del Rey · Mi simulación', detalle,
  }, { logo: recursos.logo, escudoLocal: recursos.escudoRz, escudoVisitante: recursos.escudoRival, logoCompeticion: recursos.logoCompeticion })

  g.save()
  g.textBaseline = 'alphabetic'
  texto(g, 'MI SIMULACIÓN', ANCHO / 2, 330, `700 150px ${TITULOS}`, '#ffffff', 'center', '1px')
  // Invitación, encima del pie.
  texto(g, '¿Y A TI QUÉ TE SALE?', ANCHO / 2, 1164, `700 64px ${TITULOS}`, AMARILLO, 'center', '1px')
  texto(g, `Juega el tuyo en rzhub.es/simulacion/${d.slug}`, ANCHO / 2, 1200, `600 22px ${TEXTO}`, '#ffffff', 'center')
  g.restore()
}

