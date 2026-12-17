// "Ideas de hoy": qué plantilla de Gráficos encaja ahora y por qué. Reglas a
// partir del momento (día después del partido, semana previa, semana sin
// partido) y de los datos (rachas, forma, casa/fuera, clasificación y
// jugadores que destacan). Puro: sin Supabase ni React.
//
// Cada idea: { plantilla, titulo, porque, dato, prioridad: 1 (hoy sí) | 2 (encaja) | 3 (si hay hueco), grupo }

import { STATS_JUGADOR, formatoValor, valorJugador } from './datosGraficos'
import { fechaMadrid } from './reglasPartido'

const H = 3600_000
const puntosDe = p => (p.goles_zaragoza > p.goles_rival ? 3 : p.goles_zaragoza === p.goles_rival ? 1 : 0)
const marcador = p => (p.sede === 'local' ? `Real Zaragoza ${p.goles_zaragoza}-${p.goles_rival} ${p.rival}` : `${p.rival} ${p.goles_rival}-${p.goles_zaragoza} Real Zaragoza`)
const n1 = v => String(Math.round(v * 10) / 10).replace('.', ',')


// ── Lo de siempre (la planificación de RZ Hub) ──
// El esquema de la semana según el partido (sacado de 433, OneFootball y
// Atlético Stats y de nuestro alcance real en Instagram: por la mañana, de
// 9:00 a 13:00, llegamos a 3-4 veces más gente que por la noche).
// - Día antes: la porra y la previa del rival, por la mañana.
// - Día del partido: Partido, Dónde verlo, El rival, onces probables, Cara a
//   cara y On Tour si es fuera, por la mañana; el once oficial cuando salga;
//   Final de partido al acabar.
// - Día después: Los datos del partido, Estadísticas y Las notas a las 9:00
//   (o esa misma noche) y el destacado a mediodía.
// - Dos días después: los datos de la jornada (clasificación y superordenador).
// - Viernes 19:32: Fin de semana.
// Lo que no es fijo lleva fijo: false (es la recomendación del esquema).
const diaMas = (ymd, n) => { const d = new Date(`${ymd}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const diasEntre = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5)
export function planDeHoy(partidos, ahora = Date.now()) {
  const hoy = fechaMadrid(ahora)
  const plan = []
  const add = (plantilla, titulo, nota, hora = '', fijo = true) => plan.push({ plantilla, titulo, nota, hora, fijo })
  const ordenados = [...partidos].sort((a, b) => a.kickoff.localeCompare(b.kickoff))
  const acabado = ordenados.filter(p => Date.parse(p.kickoff) + 2 * H < ahora).at(-1)
  const siguiente = ordenados.find(p => Date.parse(p.kickoff) > ahora - 2 * H)
  const diaAcabado = acabado && fechaMadrid(acabado.kickoff)
  // Día del partido (ya acabado) y el siguiente.
  if (acabado && (diaAcabado === hoy || diaMas(diaAcabado, 1) === hoy)) {
    const m = acabado.goles_zaragoza != null ? marcador(acabado) : acabado.rival
    const manana = diaMas(diaAcabado, 1) === hoy
    if (!manana) add('final-goleadores', 'Final de partido', m, 'Al acabar')
    add('portada-datos', 'Los datos del partido', 'Carrusel en Instagram (portada + fichas de los más destacados con «Estadísticas»); en X, por separado.', manana ? '9:00' : 'Esta noche o mañana a las 9:00')
    add('stats-partido', 'Estadísticas del partido', 'Posesión, remates, xG… del partido.', manana ? '9:00' : 'Esta noche o mañana a las 9:00')
    add('notas-partido', 'Las notas', 'Abre la votación de notas de la afición.', manana ? '9:00' : 'Esta noche o mañana a las 9:00')
    if (manana) add('dato', 'El destacado', `El mejor del partido (${m}) con sus cifras (como Iranzo o Pau Sans): «El dato», «Tres cifras» o un carrusel.`, '12:00-13:00', false)
  }
  // Dos días después: los datos de la jornada.
  if (acabado && !acabado.competicion && diaMas(diaAcabado, 2) === hoy) {
    add('clasificacion', 'Los datos de la jornada', 'Cómo queda la clasificación tras la jornada. Los datos y la tabla son lo que más alcance tiene.', '9:00', false)
    add('superordenador', 'El superordenador', 'Las opciones de ascenso y de acabar primeros, actualizadas.', '9:00 (en el mismo carrusel) o 12:00', false)
  }
  if (siguiente) {
    const dia = fechaMadrid(siguiente.kickoff)
    const rival = siguiente.rival
    if (diaMas(hoy, 1) === dia) {
      add('porra', 'La porra', `Real Zaragoza - ${rival}: que la gente pronostique.`, '9:00-10:00')
      add('previa', 'Previa del rival', `Cómo llega el ${rival}.`, '9:00-10:00')
    }
    if (hoy === dia && Date.parse(siguiente.kickoff) <= ahora) add('final-goleadores', 'Final de partido', 'Al acabar el partido.', 'Al acabar')
    if (hoy === dia && Date.parse(siguiente.kickoff) > ahora) {
      add('partido', 'Partido', 'Previa del día de partido, antes de que empiece.', 'Por la mañana')
      add('donde-ver', 'Dónde verlo', siguiente.tv || 'Canales del partido.', 'Por la mañana')
      add('rival', 'El rival', rival, 'Por la mañana')
      plan.push({ plantilla: null, enlace: '/lineup', titulo: 'Onces probables', nota: 'Los dos onces, desde el Lineup.', hora: 'Por la mañana', fijo: true })
      add('cara-a-cara', 'Cara a cara', `Real Zaragoza y ${rival}.`, 'Por la mañana')
      if (siguiente.sede === 'visitante') add('on-tour', 'On Tour', 'Jugamos fuera: el desplazamiento.', 'Por la mañana')
      plan.push({ plantilla: null, enlace: '/lineup', titulo: 'Once oficial', nota: 'En cuanto lo publique el club: con los cambios respecto al último once.', hora: '~1 h antes', fijo: true })
      add('final-goleadores', 'Final de partido', 'Al acabar el partido.', 'Al acabar')
    }
  }
  if (new Date(ahora).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'Europe/Madrid' }) === 'Fri') {
    add('finde', 'Fin de semana', 'Los partidos del primer equipo, el filial, el juvenil y el femenino.', '19:32')
  }
  return plan
}

// En qué punto de la semana estamos respecto a los partidos.
export function momentoSemana(partidos, ahora = Date.now()) {
  const hoy = fechaMadrid(ahora)
  const ordenados = [...partidos].sort((a, b) => a.kickoff.localeCompare(b.kickoff))
  const acabado = ordenados.filter(p => Date.parse(p.kickoff) + 2 * H < ahora).at(-1)
  const siguiente = ordenados.find(p => Date.parse(p.kickoff) > ahora - 2 * H)
  const faltan = siguiente ? diasEntre(hoy, fechaMadrid(siguiente.kickoff)) : null
  const desde = acabado ? diasEntre(fechaMadrid(acabado.kickoff), hoy) : null
  const rival = siguiente?.rival
  if (faltan === 0) return `Día de partido: ${rival}`
  if (faltan === 1) return `Día antes del partido: ${rival}`
  if (desde === 0) return 'Día de partido (ya jugado)'
  if (desde === 1) return 'Día después del partido'
  if (desde === 2 && !acabado.competicion) return 'Dos días después: los datos de la jornada'
  if (faltan === 2) return `Dos días antes del partido: ${rival}`
  return faltan != null ? `Entre semana: faltan ${faltan} días para el ${rival}` : 'Semana sin partido'
}

// Qué subir los días entre medias (uno o dos al día, de 9:00 a 13:00), por
// orden: noticia, lo que la gente necesita entender, una cita, el dato de la
// afición y, si no hay nada, nostalgia o un debate.
function menuEntreSemana(add, prioridad, aficion) {
  const g = 'Entre semana (9:00-13:00)'
  add(prioridad, g, 'noticia', '¿Hay noticia?', 'Lesión, fichaje, sanción, renovación o un dato oficial: «Noticia» o «Portada», por la mañana. Es lo primero si pasa algo.')
  add(prioridad, g, 'carrusel', 'Te lo explicamos', 'Algo que la gente no entiende o necesita (sanciones, entradas, cómo ir, horarios). Es nuestro formato más fuerte: «¿5 amarillas y sin sanción?» llegó a 6.894 personas.')
  add(3, g, 'cita', 'La frase de la semana', 'Lo mejor de la rueda de prensa o del vestuario: «Cita», rellenada desde las noticias de la web.')
  if (aficion?.notas?.length) {
    const [a, b] = aficion.notas
    add(3, g, 'duelo-cifras', 'El dato de la afición', 'Lo que solo tenemos nosotros: las notas de la afición (y si coinciden con los datos).', `${a.nombre}: ${n1(a.media)} de media en ${a.votos} votos${b ? ` · ${b.nombre}: ${n1(b.media)}` : ''}`)
  }
  if (aficion?.porra) add(3, g, 'dato', 'La porra en cifras', 'Cuánta gente juega y cuánto acierta: un dato curioso de la comunidad.', aficion.porra)
  add(3, g, 'portada', 'Debate o nostalgia', 'Si no hay nada: un debate para rellenar («El mejor lateral del Real Zaragoza del siglo XXI es ____») o «tal día como hoy». Lo que hace OneFootball.')
}

/**
 * @param partidos porra_partidos (id, rival, sede, jornada, competicion, kickoff, finalizado, abierto, hora_confirmada, tv, goles_zaragoza, goles_rival)
 * @param datos    useDatosGraficos() → { jugadores, filas, equipos }
 */
export function ideasDeHoy(partidos, datos, ahora = Date.now()) {
  const ideas = []
  const add = (prioridad, grupo, plantilla, titulo, porque, dato = '') => ideas.push({ prioridad, grupo, plantilla, titulo, porque, dato })
  const jugados = partidos.filter(p => p.finalizado && p.goles_zaragoza != null).sort((a, b) => a.kickoff.localeCompare(b.kickoff))
  const ultimo = jugados.at(-1) || null
  const proximo = partidos.filter(p => !p.finalizado && Date.parse(p.kickoff) > ahora - 2.5 * H).sort((a, b) => a.kickoff.localeCompare(b.kickoff))[0] || null
  const plan = planDeHoy(partidos, ahora)
  const momento = plan.filter(x => x.fijo).length ? 'partido' : 'libre'
  const semana = momentoSemana(partidos, ahora)

  // ── Datos del equipo ──
  const rz = datos?.equipos?.find(t => t.equipo === 'Real Zaragoza')
  const p2 = momento === 'libre' ? 1 : 2 // en un día libre, los datos suben
  if (rz) {
    const ligaEq = datos.equipos
    const puesto = (k) => [...ligaEq].sort((a, b) => (b.racha?.[k] ?? 0) - (a.racha?.[k] ?? 0)).findIndex(t => t.equipo === 'Real Zaragoza') + 1
    if (rz.racha?.invicto >= 5) add(p2, 'Rachas', 'racha', `${rz.racha.invicto} partidos sin perder`, '«Racha»: la columna de resultados con escudos, como la de Mourinho de 433.', `${rz.racha.invicto} partidos de liga sin perder`)
    if (rz.racha?.invicto >= 5) add(puesto('invicto') === 1 ? p2 : 3, 'Rachas', 'escudos-cifras', 'Racha sin perder', puesto('invicto') === 1 ? 'Es la mejor racha del grupo: «Escudos y cifras» con los 4 primeros.' : 'Racha larga, aunque hay quien la tiene mejor.', `${rz.racha.invicto} partidos sin perder (${puesto('invicto')}.º del grupo)`)
    if (rz.racha?.victorias >= 3) add(p2, 'Rachas', 'escudos-cifras', 'Victorias seguidas', '3 o más victorias seguidas ya es noticia.', `${rz.racha.victorias} victorias seguidas`)
    if (rz.racha?.cero >= 3) add(p2, 'Rachas', 'dato', 'Porterías a cero', 'Un dato defensivo en grande («El dato»), con foto del portero.', `${rz.racha.cero} partidos seguidos sin encajar`)
    if (rz.racha?.sinGanar >= 3) add(2, 'Rachas', 'ultimos-n', 'Mal momento', 'Cuando la racha es mala, «Últimos N» lo cuenta sin adornos.', `${rz.racha.sinGanar} partidos sin ganar`)
    if (rz.pos === 1) add(p2, 'Clasificación', 'clasificacion', 'Líderes', 'Ir primeros siempre da para un gráfico de la tabla.', `${rz.pts} puntos en ${rz.pj} partidos`)
    const gfPos = [...ligaEq].sort((a, b) => b.gf - a.gf).findIndex(t => t.equipo === 'Real Zaragoza') + 1
    const gcPos = [...ligaEq].sort((a, b) => a.gc - b.gc).findIndex(t => t.equipo === 'Real Zaragoza') + 1
    if (gfPos <= 3) add(3, 'Clasificación', 'barras', 'Goles a favor', `Somos el ${gfPos}.º equipo más goleador: «Barras» con el top 8.`, `${rz.gf} goles`)
    if (gcPos <= 2) add(3, 'Clasificación', 'barras', 'La mejor defensa', `Somos la ${gcPos}.ª defensa menos goleada: «Barras» de menor a mayor.`, `${rz.gc} goles encajados`)
    // Casa/fuera muy distintos o fuera muy bien.
    const ppgC = rz.casa?.pj ? rz.casa.pts / rz.casa.pj : 0
    const ppgF = rz.fuera?.pj ? rz.fuera.pts / rz.fuera.pj : 0
    if (rz.fuera?.pj >= 4 && ppgF >= 2) add(3, 'Clasificación', 'resultados-escudos', 'Fuera de casa', 'Fuera estamos sacando mucho: «Resultados» con los partidos de visitante.', `${rz.fuera.pts} de ${rz.fuera.pj * 3} puntos fuera`)
    if (rz.casa?.pj >= 4 && Math.abs(ppgC - ppgF) >= 0.8) add(3, 'Clasificación', 'comparativa', 'En casa y fuera', '«Comparativa» con los puntos en casa y fuera.', `${n1(ppgC)} pts/partido en casa · ${n1(ppgF)} fuera`)
  }
  // Forma: últimos 5 de liga.
  const liga5 = jugados.filter(p => !p.competicion).slice(-5)
  if (liga5.length === 5) {
    const pts = liga5.reduce((s, p) => s + puntosDe(p), 0)
    if (pts >= 12) add(p2, 'Forma', 'ultimos-n', 'Gran momento', '«Últimos N»: la racha en cuadraditos V/E/D se ve de un vistazo.', `${pts} de 15 puntos`)
    else if (pts <= 5) add(2, 'Forma', 'ultimos-n', 'Bache', '«Últimos N»: el mal momento en cuadraditos V/E/D.', `${pts} de 15 puntos`)
  }

  // ── Jugadores ──
  const js = (datos?.jugadores || []).filter(j => (j.aupa?.minutos ?? j.minutos) >= 360)
  const st = id => STATS_JUGADOR.find(s => s.id === id)
  const lider = (id, min = 1) => {
    const s = st(id)
    const orden = js.map(j => ({ j, v: valorJugador(j, s) })).filter(x => x.v != null && x.v >= min).sort((a, b) => b.v - a.v)
    return orden.length ? { ...orden[0], segundo: orden[1], s } : null
  }
  const goleador = lider('goles', 3)
  if (goleador) add(3, 'Jugadores', 'ranking-jugadores', 'Máximos goleadores', `${goleador.j.nombre} lidera la tabla de goleadores del equipo.`, `${goleador.v} goles`)
  if (goleador?.segundo && goleador.v - goleador.segundo.v <= 1) add(3, 'Jugadores', 'versus', `${goleador.j.nombre} vs ${goleador.segundo.j.nombre}`, 'Pelea por el pichichi del equipo: «Versus» con goles, xG y remates.', `${goleador.v} y ${goleador.segundo.v} goles`)
  // ¿Quién más…? Rankings de otras estadísticas cuando el primero saca ventaja.
  for (const [id, frase] of [['paseclave', 'pases clave'], ['recuperaciones', 'recuperaciones'], ['regates', 'regates completados'], ['xg', 'goles esperados (xG)']]) {
    const l = lider(id, 1)
    if (l?.segundo && l.v >= l.segundo.v * 1.25) add(3, 'Jugadores', 'ranking-jugadores', `¿Quién más ${frase}?`, `«Ranking de jugadores» rellenado con ${l.s.label.toLowerCase()}: ${l.j.nombre} saca ventaja.`, `${formatoValor(l.v, l.s)} (${l.segundo.j.nombre}: ${formatoValor(l.segundo.v, l.s)})`)
  }
  // Porteros: goles evitados.
  const evitados = lider('evitados', 0.5)
  if (evitados) add(2, 'Jugadores', 'dato', `${evitados.j.nombre} salva goles`, '«El dato»: goles evitados según el xG a puerta de los remates que ha parado.', `${formatoValor(evitados.v, evitados.s)} goles evitados`)
  // Quien destaca mucho sobre la media de su posición: radar.
  const radar = []
  for (const j of js) {
    if (!j.grupo || !j.minutosStats) continue
    const media = js.filter(x => x.grupo === j.grupo && x !== j)
    for (const id of ['xg90', 'remates90', 'recuperaciones90']) {
      const s = st(id)
      const v = valorJugador(j, s)
      const vals = media.map(x => valorJugador(x, s)).filter(x => x != null)
      const m = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
      if (v != null && m && v / m >= 1.8) radar.push({ j, s, v, m, r: v / m })
    }
  }
  radar.sort((a, b) => b.r - a.r)
  for (const x of radar.slice(0, 2)) add(3, 'Jugadores', 'radar', `Radar de ${x.j.nombre}`, `Destaca muchísimo sobre la media de su posición en ${x.s.label.toLowerCase()}.`, `${formatoValor(x.v, x.s)} vs ${formatoValor(x.m, x.s)} de media`)
  // Marcando en partidos seguidos.
  for (const j of js) {
    const filas = (datos.filas || []).filter(f => f.player_id === j.player_id && f.stats?.length).sort((a, b) => a.fecha.localeCompare(b.fecha))
    let seguidos = 0
    for (let i = filas.length - 1; i >= 0; i--) {
      const g = filas[i].stats.some(s => s.etiqueta === 'Gol' || s.etiqueta === 'Goles')
      if (!g) break
      seguidos++
    }
    if (seguidos >= 2) add(2, 'Jugadores', 'por-partido', `${j.nombre}, en racha`, '«Por partido» con sus goles en los últimos partidos.', `Marca en ${seguidos} partidos seguidos`)
  }

  // Los días sin nada fijo (o solo con lo de la jornada), el menú de entre semana.
  if (!plan.some(x => x.fijo && x.plantilla !== 'finde')) menuEntreSemana(add, momento === 'libre' ? 1 : 2, datos?.aficion)

  ideas.sort((a, b) => a.prioridad - b.prioridad)
  return { momento, semana, ultimo, proximo, plan, ideas }
}

/** Prompt para pedir más ideas (y los copys) a ChatGPT o a Claude. */
export function promptIdeas({ momento, ultimo, proximo, plan = [], ideas }, noticias, plantillas, hoy = new Date()) {
  const fecha = hoy.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' })
  const mom = momento === 'libre' ? 'hoy no toca ninguna publicación fija' : 'hoy hay publicaciones fijas de partido'
  const lineas = [
    `Eres el community manager de RZ Hub (rzhub.es), web de aficionados del Real Zaragoza (Primera Federación, Grupo 2, temporada 2026/27). Hoy es ${fecha} (${mom}).`,
    ultimo ? `Último partido: ${marcador(ultimo)}${ultimo.competicion ? ` (${ultimo.competicion})` : ` (jornada ${ultimo.jornada})`}.` : '',
    proximo ? `Próximo partido: ${proximo.sede === 'local' ? `Real Zaragoza - ${proximo.rival}` : `${proximo.rival} - Real Zaragoza`} el ${new Date(proximo.kickoff).toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })}${proximo.competicion ? ` (${proximo.competicion})` : ''}.` : '',
    '',
    'Actualidad de los últimos días (titulares):',
    ...noticias.slice(0, 15).map(n => `- ${n}`),
    '',
    'Lo que ya publicamos hoy sí o sí (no lo repitas en las propuestas):',
    ...(plan.length ? plan.map(x => `- ${x.titulo}${x.hora ? ` (${x.hora})` : ''}`) : ['- Nada fijo hoy.']),
    '',
    'Nuestro esquema de la semana: el día antes del partido, la porra y la previa del rival (9:00-10:00). El día del partido, por la mañana: Partido, Dónde verlo, El rival, onces probables, Cara a cara y On Tour si es fuera; el once oficial cuando salga (con los cambios respecto al último) y Final de partido al acabar. El día después, a las 9:00: Los datos del partido (carrusel con los destacados), Estadísticas y Las notas, y el destacado a mediodía. Dos días después: los datos de la jornada (clasificación y superordenador). Los viernes a las 19:32, Fin de semana. Entre medias, una o dos publicaciones al día según la actualidad: noticia, «Te lo explicamos», cita, dato de la afición o, si no hay nada, nostalgia o debate.',
    'Nuestro público: llegamos a 3-4 veces más gente de 9:00 a 13:00 que por la noche; el sábado es el peor día. Los carruseles llegan a 3 veces más que las imágenes sueltas y los reels a 10 veces más. Referencias: Atlético Stats (datos del club, textos largos con pregunta final), 433 (titular de impacto en negrita, cifras) y OneFootball (curiosidades, nostalgia, debates).',
    '',
    'Datos que nuestras reglas ven interesantes ahora:',
    ...ideas.map(i => `- [${i.plantilla}] ${i.titulo}${i.dato ? ` — ${i.dato}` : ''}: ${i.porque}`),
    '',
    'Plantillas de gráficos que tenemos (id: qué es):',
    ...plantillas.map(p => `- ${p.id}: ${p.label}. ${p.desc}`),
    '',
    'Tarea:',
    '1. Resume en 5-6 líneas la actualidad zaragocista de estos días.',
    '2. Propón las 5 publicaciones con más potencial de hacerse virales HOY, aparte de las fijas (sobre todo si hoy no toca nada fijo). Para cada una: qué plantilla usar (de la lista, por su id), con qué dato o enfoque, por qué funciona hoy y a qué hora publicarla.',
    '3. Escribe el copy de Instagram y el de X de cada una con nuestro estilo: título con un emoji y en negrita Unicode (𝗮𝘀𝗶), una lista corta con emojis y una pregunta final para generar comentarios. En Instagram, al final, exactamente 5 hashtags (#RealZaragoza, la competición y los 3 del tema que más se estén moviendo). En X, escribe #RealZaragoza cada vez que nombres al equipo (máximo 260 caracteres).',
    '4. Dime también qué NO publicaría hoy y por qué (lo que puede saturar o quedar mal).',
    'Antes de escribir, busca en internet la actualidad del Real Zaragoza de estos días. Escribe en español de España. Usa siempre «Real Zaragoza» (en X, #RealZaragoza), nunca «Zaragoza» solo.',
  ]
  return lineas.filter(l => l !== null).join('\n')
}
