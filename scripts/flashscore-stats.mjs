import { execFileSync } from 'node:child_process'
// Saca de Flashscore las estadísticas individuales de cada jugador del Real
// Zaragoza en cada partido oficial (la ficha que se abre al pulsar un jugador
// en las alineaciones) y las guarda en la tabla stats_jugador_partido. La
// plantilla "Estadísticas" de Gráficos las lee de ahí.
//
// Flashscore es una web que se pinta en el navegador: no hay datos en el
// HTML, así que se usa un navegador real (Playwright), a ritmo normal y sin
// tocar cabeceras.
//
// Uso:
//   PLAYWRIGHT_DIR=<carpeta con node_modules/playwright> [CHROME_PATH=<chromium>] \
//   node --env-file=.env.local scripts/flashscore-stats.mjs [--ultimos N] [--forzar] [--mid <id>]
//
//   sin opciones   los partidos oficiales cerrados (desde DESDE) que aún no estén guardados
//   --ultimos N    solo los N últimos partidos
//   --forzar       vuelve a sacarlos aunque ya estén
//   --mid <id>     solo ese partido (el ?mid= de su enlace de Flashscore)
//   --porra <id>   con --mid: ese partido de la porra (lo usa GitHub Actions tras cerrar)
//   --desde <fecha> desde esa fecha en vez de DESDE (para rellenar partidos antiguos)
//   --solo-equipo  solo las estadísticas de equipo (posesión, remates…), sin las de cada jugador
//   --auto         para la tarea programada (cada 5 min): el partido que empezó
//                  hace entre 1h35 y 8 h, en cuanto Flashscore lo da por
//                  FINALIZADO (sin esperar a la porra); y otra vez una hora
//                  después para coger las notas definitivas. Si no hay partido
//                  en esa franja, sale sin abrir el navegador.

import { createRequire } from 'node:module'
import { createClient } from '@supabase/supabase-js'

const CALENDARIO = 'https://aupazaragoza.com/assets/data/calendario_rz_2026_27.json'
// Primer partido con estadísticas guardadas (no se sacan los anteriores).
const DESDE = process.argv.includes('--desde') ? process.argv[process.argv.indexOf('--desde') + 1] : '2026-11-21'
const args = process.argv.slice(2)
const opcion = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null }
const ultimos = Number(opcion('--ultimos') || 0)
const soloMid = opcion('--mid')
const soloPorra = opcion('--porra') // con --mid: ese partido de la porra y ese id de Flashscore, sin mirar aupazaragoza
const forzar = args.includes('--forzar')
const auto = args.includes('--auto')
const soloEquipo = args.includes('--solo-equipo')
const MIN = 60_000

if (!process.env.VITE_SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
  console.error('Faltan VITE_SUPABASE_URL / SUPABASE_SERVICE_KEY: ejecuta con --env-file=.env.local')
  process.exit(1)
}
let playwright
try {
  playwright = createRequire(`${(process.env.PLAYWRIGHT_DIR || process.cwd()).replace(/\/$/, '')}/package.json`)('playwright')
} catch {
  console.error('No encuentro Playwright: pon PLAYWRIGHT_DIR=<carpeta que tenga node_modules/playwright>')
  process.exit(1)
}
const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)

// De paso, en la tarea programada: los totales de la temporada (goles,
// asistencias, tarjetas…) de AupaZaragoza, como mucho cada 3 h
// (scripts/estadisticas-aupa.mjs; AupaZaragoza bloquea a Supabase).
if (auto) {
  const { data: ult } = await supabase.from('estadisticas_jugadores').select('actualizado_at').order('actualizado_at', { ascending: false }).limit(1)
  if (!ult?.[0] || Date.now() - new Date(ult[0].actualizado_at) > 3 * 3600_000) {
    try { execFileSync(process.execPath, ['--env-file=.env.local', 'scripts/estadisticas-aupa.mjs'], { stdio: 'inherit' }) } catch { /* lo intenta la próxima vez */ }
  }
}

const sinTildes = t => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

// "Sangalli M." → Marco Sangalli; "Pena A." → Anartz Peña; "Tachi" → Tachi.
function jugadorDe(nombreFs, jugadores) {
  const m = nombreFs.match(/^(.+?)(?:\s+([A-ZÁÉÍÓÚÑ])\.(?:\s*[A-ZÁÉÍÓÚÑ]\.)*)?$/)
  const apellido = sinTildes(m?.[1] || nombreFs)
  const inicial = sinTildes(m?.[2] || '')
  const candidatos = jugadores.filter(j => {
    const partes = sinTildes(j.name).split(/\s+/)
    const corto = sinTildes(j.short_name)
    return partes.includes(apellido) || corto === apellido || sinTildes(j.name) === apellido
  })
  if (candidatos.length <= 1) return candidatos[0] || null
  return candidatos.find(j => sinTildes(j.name).startsWith(inicial)) || null
}

// 1. Partidos oficiales ya cerrados en la porra, desde DESDE (no se sacan los
//    de antes: el usuario lo quiere de aquí en adelante). El id de Flashscore
//    lo publica aupazaragoza en su calendario (campo flashscore_id).
// Con --mid no hace falta que la porra esté cerrada (el marcador sale entonces del calendario de aupazaragoza).
let consulta = supabase.from('porra_partidos').select('id, fecha, kickoff, rival, sede, goles_zaragoza, goles_rival').gte('fecha', DESDE).order('fecha', { ascending: false })
if (soloPorra) consulta = consulta.eq('id', soloPorra)
else if (auto) {
  const ahora = Date.now()
  consulta = consulta.gte('kickoff', new Date(ahora - 8 * 60 * MIN).toISOString()).lte('kickoff', new Date(ahora - 95 * MIN).toISOString())
} else if (!soloMid) consulta = consulta.eq('finalizado', true)
const { data: oficiales } = await consulta
if (auto && !oficiales?.length) process.exit(0) // ningún partido acabando: ni se abre el navegador
const { data: jugadores } = await supabase.from('players').select('id, name, short_name').or('is_zaragoza.eq.true,is_cantera.eq.true')
const { data: filasAlias } = await supabase.from('jugadores_alias').select('alias, player_id')
const alias = Object.fromEntries((filasAlias || []).map(f => [sinTildes(f.alias), Number(f.player_id)]))
const { data: guardados } = await supabase.from('stats_jugador_partido').select('porra_partido_id, actualizado')
const yaGuardados = new Set((guardados || []).map(g => g.porra_partido_id))
const ultimaVez = {}
for (const g of guardados || []) ultimaVez[g.porra_partido_id] = Math.max(ultimaVez[g.porra_partido_id] || 0, Date.parse(g.actualizado))
const calendario = await fetch(CALENDARIO).then(r => r.json()).catch(() => [])

let partidos = (oficiales || []).map(o => {
  const entrada = (Array.isArray(calendario) ? calendario : []).find(e => e.fecha === o.fecha && /zaragoza/i.test(`${e.local} ${e.visitante}`))
  const local = o.sede === 'local'
  const oficial = o.goles_zaragoza == null && entrada?.goles_local != null
    ? { ...o, goles_zaragoza: local ? entrada.goles_local : entrada.goles_visitante, goles_rival: local ? entrada.goles_visitante : entrada.goles_local }
    : o
  return { oficial, fecha: o.fecha, mid: (soloPorra && soloMid) || entrada?.flashscore_id || null, zaragozaFuera: !local }
})
const sinId = partidos.filter(p => !p.mid)
if (sinId.length) console.log(`Sin id de Flashscore en aupazaragoza: ${sinId.map(p => `${p.fecha} ${p.oficial.rival}`).join(', ')}`)
partidos = partidos.filter(p => p.mid)
if (soloMid) partidos = partidos.filter(p => p.mid === soloMid)
if (auto) {
  // Sin guardar: a por él. Guardado: una sola vez más, pasada una hora
  // (cuando la última vez fue antes de las 3 h desde el saque).
  partidos = partidos.filter(p => {
    const u = ultimaVez[p.oficial.id]
    if (!u) return true
    return Date.now() - u >= 60 * MIN && u < Date.parse(p.oficial.kickoff) + 180 * MIN
  })
} else if (!forzar) partidos = partidos.filter(p => !yaGuardados.has(p.oficial.id))
if (ultimos) partidos = partidos.slice(0, ultimos)
if (auto && !partidos.length) process.exit(0)
console.log(`${new Date().toISOString()} · ${partidos.length} partido(s) por sacar`)

const navegador = await playwright.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const pagina = await navegador.newPage({ viewport: { width: 1300, height: 1000 }, locale: 'es-ES' })
const pasarAvisos = async () => {
  const aviso = pagina.getByText('SOY MAYOR DE 18', { exact: false }).first()
  if (await aviso.count()) { await aviso.click().catch(() => {}); await pagina.waitForTimeout(600) }
}


// Estadísticas de equipo (pestaña ESTADÍSTICAS: partido, 1.ª y 2.ª parte) →
// stats_equipo_partido.periodos = { partido|primera|segunda: [{ seccion,
// etiqueta, rz, rival }] }, ya con el lado del Real Zaragoza.
const PERIODOS = { partido: 'general', primera: '1er-tiempo', segunda: '2o-tiempo' }
async function sacarEquipo(base, p) {
  const periodos = {}
  for (const [clave, ruta] of Object.entries(PERIODOS)) {
    await pagina.goto(base.replace(/\/\?mid=/, `/resumen/estadisticas/${ruta}/?mid=`), { waitUntil: 'networkidle' }).catch(() => {})
    await pasarAvisos()
    await pagina.locator('[data-testid="wcl-statistics"]').first().waitFor({ timeout: 15000 }).catch(() => {})
    const filas = await pagina.evaluate(() => {
      const limpio = el => (el?.innerText || '').replace(/\s+/g, ' ').trim()
      const out = []
      document.querySelectorAll('[data-testid="wcl-statistics"]').forEach(f => {
        const seccion = limpio(f.closest('.section')?.querySelector('.sectionHeader')) || 'Principales'
        const fila = f.querySelector('[class*="labelRow"]')
        if (!fila) return
        out.push({
          seccion, etiqueta: limpio(fila.querySelector('[data-testid="wcl-simple-text-01"]')),
          local: limpio(fila.children[0]), visitante: limpio(fila.querySelector('[class*="awayValue"]')),
        })
      })
      return out
    })
    // El visitante viene al revés en las de porcentaje: "(306/379) 81%" → "81% (306/379)".
    const orden = v => v.replace(/^(\(\d+\/\d+\))\s*(\d+%)$/, '$2 $1')
    if (filas.length) periodos[clave] = filas.filter(f => f.etiqueta).map(f => ({ ...f, local: orden(f.local), visitante: orden(f.visitante) })).map(({ seccion, etiqueta, local, visitante }) => ({
      seccion: seccion.charAt(0) + seccion.slice(1).toLowerCase(), etiqueta,
      rz: p.zaragozaFuera ? visitante : local, rival: p.zaragozaFuera ? local : visitante,
    }))
  }
  if (!periodos.partido) { console.log(`  sin estadísticas de equipo: ${p.fecha} ${p.oficial.rival}`); return }
  const { error } = await supabase.from('stats_equipo_partido').upsert({
    porra_partido_id: p.oficial.id, flashscore_mid: p.mid, fecha: p.fecha, rival: p.oficial.rival, sede: p.oficial.sede,
    goles_zaragoza: p.oficial.goles_zaragoza, goles_rival: p.oficial.goles_rival, periodos, actualizado: new Date().toISOString(),
  }, { onConflict: 'porra_partido_id' })
  console.log(error ? `  error guardando las de equipo: ${error.message}` : `  equipo: ${periodos.partido.length} estadísticas (${Object.keys(periodos).join(', ')})`)
}

const sinCasar = new Set()
for (const p of partidos) {
  // /partido/<mid>/ redirige a la ficha del partido con su enlace completo.
  await pagina.goto(`https://www.flashscore.es/partido/${p.mid}/`, { waitUntil: 'domcontentloaded' })
  const base = pagina.url()
  // ¿Ha terminado? (en --auto no se guarda nada a medias). Y el marcador, por
  // si la porra aún no está cerrada.
  await pasarAvisos()
  await pagina.locator('[class*="detailScore__wrapper"]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const estado = await pagina.evaluate(() => ({
    fin: /FINALIZADO|DESPUÉS DE PRÓRROGA|DESPUÉS DE PENALTIS/i.test(document.querySelector('[class*="detailScore__status"], [class*="fixedHeaderDuel__detailStatus"]')?.innerText || ''),
    marcador: (document.querySelector('[class*="detailScore__wrapper"]')?.innerText || '').replace(/\s/g, ''),
  }))
  if (auto && !estado.fin) { console.log(`${p.fecha} ${p.oficial.rival}: aún no ha terminado`); continue }
  const m = estado.marcador.match(/^(\d+)-(\d+)$/)
  if (p.oficial.goles_zaragoza == null && m) {
    const [gl, gv] = [Number(m[1]), Number(m[2])]
    p.oficial = { ...p.oficial, goles_zaragoza: p.zaragozaFuera ? gv : gl, goles_rival: p.zaragozaFuera ? gl : gv }
  }
  await sacarEquipo(base, p)
  // Goles y asistencias del Real Zaragoza: no están en la ficha del jugador,
  // salen del resumen (cada gol cambia el marcador y lleva la asistencia
  // entre paréntesis; los de penalti, "(Penalti)" sin enlace).
  await pagina.goto(base.replace(/\/\?mid=/, '/resumen/?mid='), { waitUntil: 'networkidle' })
  await pasarAvisos()
  await pagina.locator('.smv__participantRow').first().waitFor({ timeout: 15000 }).catch(() => {})
  let goles = await pagina.evaluate(lado => {
    const out = []
    document.querySelectorAll(`.smv__participantRow.smv__${lado}Participant`).forEach(fila => {
      if (!fila.querySelector('[class*="incidentHomeScore"], [class*="incidentAwayScore"]')) return
      // En propia (con el icono o con el texto "(Propia)"): no cuenta para nadie del equipo.
      if (fila.querySelector('[data-testid*="own"]') || /propia|own goal/i.test(fila.innerText)) { out.push({ propia: true, minuto: (fila.querySelector('.smv__timeBox')?.innerText || '').trim() || null }); return }
      const autor = fila.querySelector('.smv__playerName')?.innerText.trim()
      const asistente = fila.querySelector('.smv__assist a')?.innerText.trim() || null
      const minuto = (fila.querySelector('.smv__timeBox')?.innerText || '').trim() || null
      const penalti = /penalti/i.test(fila.innerText)
      if (autor) out.push({ autor, asistente, minuto, penalti })
    })
    return out
  }, p.zaragozaFuera ? 'away' : 'home')
  // Los goles del partido, también para Gráficos (goles y asistencias por
  // competición, aunque Flashscore no tenga fichas de los jugadores).
  const idDe = n => (n ? (alias[sinTildes(n)] ?? jugadorDe(n, jugadores || [])?.id ?? null) : null)
  {
    const { error } = await supabase.from('stats_equipo_partido').update({
      goleadores: [
        ...goles.filter(g => !g.propia).map(g => ({ nombre: g.autor, player_id: idDe(g.autor), minuto: g.minuto, penalti: g.penalti, asistente: g.asistente, asistente_id: idDe(g.asistente) })),
        ...goles.filter(g => g.propia).map(g => ({ nombre: 'En propia puerta', propia: true, player_id: null, minuto: g.minuto })),
      ],
    }).eq('porra_partido_id', p.oficial.id)
    console.log(error ? `  error guardando los goles: ${error.message}` : `  goles: ${goles.map(g => `${g.propia ? 'en propia' : g.autor}${g.minuto ? ` ${g.minuto}` : ''}`).join(', ') || 'ninguno'}`)
  }
  if (soloEquipo) { console.log(`OK ${p.fecha} ${p.oficial.rival}`); continue }


  goles = goles.filter(g => !g.propia)
  const contar = campo => goles.reduce((m, g) => (g[campo] ? { ...m, [g[campo]]: (m[g[campo]] || 0) + 1 } : m), {})
  const golesDe = contar('autor')
  const asistDe = contar('asistente')

  const url = base.replace(/\/\?mid=/, '/resumen/alineaciones/?mid=')
  await pagina.goto(url, { waitUntil: 'networkidle' })
  await pasarAvisos()
  const lado = p.zaragozaFuera ? 'right' : 'left'
  const lista = pagina.locator(`[data-testid="wcl-lineupsParticipantGeneral-${lado}"]`)
  await lista.first().waitFor({ timeout: 20000 }).catch(() => {})
  const n = await lista.count()
  const filasGuardar = []
  let sinFichaSeguidos = 0
  for (let i = 0; i < n; i++) {
    // Partidos sin estadísticas individuales en Flashscore (eliminatorias de
    // Copa con equipos pequeños): si los 3 primeros no tienen ficha, no se
    // pierde tiempo con el resto.
    if (sinFichaSeguidos >= 3 && !filasGuardar.length) { console.log('  sin estadísticas individuales en Flashscore'); break }
    // Si un clic ha sacado de la página (jugador sin ficha que enlaza a su perfil), se vuelve.
    if (!pagina.url().includes('/alineaciones/')) {
      await pagina.goto(url, { waitUntil: 'networkidle' })
      await pasarAvisos()
      await lista.first().waitFor({ timeout: 20000 }).catch(() => {})
    }
    const fila = lista.nth(i)
    const textoFila = await fila.innerText({ timeout: 8000 }).then(t => t.split('\n').map(x => x.trim()).filter(Boolean)).catch(() => null)
    if (!textoFila) continue
    await fila.scrollIntoViewIfNeeded().catch(() => {})
    // El aviso de edad puede salir a mitad de la lista y tapar el clic (así
    // se perdió a Rubo contra el Castilla): se quita antes de cada jugador y,
    // si el clic normal no llega, se pulsa por código.
    await pasarAvisos()
    await fila.click({ timeout: 5000 }).catch(async () => {
      await pasarAvisos()
      await fila.evaluate(el => (el.querySelector('a,button,[role=button]') || el).click()).catch(() => {})
    })
    const leerFicha = espera => pagina.waitForFunction(() => {
      const d = [...document.querySelectorAll('[data-testid="wcl-dialog"]')].find(x => x.querySelector('[data-testid="wcl-scores-heading-02"]'))
      if (!d) return null
      const nombre = d.querySelector('[data-testid="wcl-scores-heading-02"]')?.innerText.trim()
      const posicion = d.querySelector('[data-testid="wcl-scores-heading-02"]')?.parentElement?.querySelector('[data-testid="wcl-simple-text-01"]')?.innerText.trim() || null
      const minutos = Number(d.querySelector('[class*="fp-minutesPlayed"]')?.innerText.trim()) || 0
      const rating = Number(d.querySelector('[data-testid="wcl-badgeRating"] span')?.innerText.trim()) || null
      // Secciones (h5) y, debajo, pares etiqueta / valor.
      const stats = []
      let seccion = null
      const nodos = d.querySelectorAll('[data-testid="wcl-scores-heading-05"], [data-testid="wcl-simple-text-01"]')
      let etiqueta = null
      for (const el of nodos) {
        if (el.matches('[data-testid="wcl-scores-heading-05"]')) { seccion = el.innerText.trim(); etiqueta = null; continue }
        if (!seccion) continue
        const negrita = /wcl-bold/.test(el.className)
        if (!negrita) etiqueta = el.innerText.trim()
        else if (etiqueta) { stats.push({ seccion, etiqueta, valor: el.innerText.trim() }); etiqueta = null }
      }
      // Las de la portería (porteros) van antes de los h5 en algunas fichas: ya caen en su sección.
      const cerrar = d.querySelector('[data-testid="wcl-dialogCloseButton"]')
      return { nombre, posicion, minutos, rating, stats, hayCerrar: !!cerrar }
    }, null, { timeout: espera }).then(h => h.jsonValue()).catch(() => null)
    let ficha = await leerFicha(6000)
    // Segundo intento: quitar el aviso y pulsar por código.
    if (!ficha) {
      await pasarAvisos()
      await fila.evaluate(el => (el.querySelector('a,button,[role=button]') || el).click()).catch(() => {})
      ficha = await leerFicha(8000)
    }
    if (ficha) {
      await pagina.locator('[data-testid="wcl-dialogCloseButton"]').first().click().catch(() => {})
      await pagina.waitForTimeout(400)
    }
    if (!ficha?.nombre || !ficha.minutos) {
      if (!ficha?.nombre) { console.log(`  sin ficha: ${textoFila.join(' ')}`); sinFichaSeguidos++ }
      continue
    }
    const porAlias = alias[sinTildes(ficha.nombre)]
    const jugador = porAlias ? { id: porAlias } : jugadorDe(ficha.nombre, jugadores || [])
    if (!jugador) sinCasar.add(ficha.nombre)
    filasGuardar.push({
      flashscore_mid: p.mid, porra_partido_id: p.oficial.id, fecha: p.fecha, rival: p.oficial.rival, sede: p.oficial.sede,
      goles_zaragoza: p.oficial.goles_zaragoza, goles_rival: p.oficial.goles_rival,
      player_id: jugador?.id ?? null, nombre_flashscore: ficha.nombre,
      dorsal: Number(textoFila[0]) || null, posicion: ficha.posicion, minutos: ficha.minutos, rating: ficha.rating,
      stats: [
        ...(golesDe[ficha.nombre] ? [{ seccion: 'Partido', etiqueta: golesDe[ficha.nombre] === 1 ? 'Gol' : 'Goles', valor: String(golesDe[ficha.nombre]) }] : []),
        ...(asistDe[ficha.nombre] ? [{ seccion: 'Partido', etiqueta: asistDe[ficha.nombre] === 1 ? 'Asistencia' : 'Asistencias', valor: String(asistDe[ficha.nombre]) }] : []),
        ...ficha.stats.filter(s => s.valor && s.valor !== '–'),
      ],
      actualizado: new Date().toISOString(),
    })
  }
  if (filasGuardar.length) {
    const { error } = await supabase.from('stats_jugador_partido').upsert(filasGuardar, { onConflict: 'flashscore_mid,nombre_flashscore' })
    if (error) { console.error(`Error guardando ${p.fecha} ${p.oficial.rival}:`, error.message); continue }
  }
  console.log(`OK ${p.fecha} ${p.oficial.rival}: ${filasGuardar.length} jugadores`)
  await pagina.waitForTimeout(1500)
}
await navegador.close()
if (sinCasar.size) console.log(`Sin casar con la plantilla (se guardan con su nombre de Flashscore): ${[...sinCasar].join(', ')}`)
