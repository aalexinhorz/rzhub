// Mapas de calor de los jugadores del Real Zaragoza en un partido, desde
// SofaScore → tabla mapas_calor (puntos x/y de 0 a 100; los dibuja la
// plantilla "Mapa de calor" de Gráficos con el estilo de RZ Hub).
//
// SofaScore se pinta en el navegador, así que se abre la página del partido
// con un navegador real (Playwright, el mismo que usa flashscore-stats.mjs),
// se acepta el aviso de edad y se piden los mapas de uno en uno, con pausa.
//
// Uso:
//   PLAYWRIGHT_DIR=~/.rzhub-flashscore CHROME_PATH=<chromium> \
//   node --env-file=.env.local scripts/sofascore-mapas-calor.mjs <enlace del partido en SofaScore>
import { createRequire } from 'node:module'
import { createClient } from '@supabase/supabase-js'

const enlace = process.argv[2]
const eventId = enlace?.match(/id:(\d+)/)?.[1]
if (!eventId) { console.error('Pasa el enlace del partido de SofaScore (con #id:…)'); process.exit(1) }

const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
const playwright = createRequire(`${(process.env.PLAYWRIGHT_DIR || process.cwd()).replace(/\/$/, '')}/package.json`)('playwright')
const RZ = 'Real Zaragoza'
const sinTildes = t => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

const navegador = await playwright.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const pagina = await navegador.newPage({ viewport: { width: 1300, height: 1000 }, locale: 'es-ES' })
const api = {}
pagina.on('response', async r => {
  const u = r.url()
  if (u.endsWith(`/api/v1/event/${eventId}`) || u.endsWith(`/api/v1/event/${eventId}/lineups`)) { try { api[u.endsWith('lineups') ? 'lineups' : 'event'] = await r.json() } catch { /* nada */ } }
})
await pagina.goto(enlace, { waitUntil: 'domcontentloaded' })
// Aviso "Confirma tu edad" (contenido de apuestas): tapa la página.
const edad = pagina.getByText('18 años o más').last()
if (await edad.waitFor({ timeout: 20000 }).then(() => true).catch(() => false)) {
  await edad.click()
  await pagina.getByRole('button', { name: 'Confirmar' }).click().catch(() => {})
}
await pagina.waitForTimeout(3000)
if (!api.event || !api.lineups) { console.error('No han cargado el partido o las alineaciones'); await navegador.close(); process.exit(1) }

const ev = api.event.event
const somosLocal = ev.homeTeam.name === RZ
const lado = somosLocal ? 'home' : 'away'
const rival = somosLocal ? ev.awayTeam.name : ev.homeTeam.name
const gf = somosLocal ? ev.homeScore?.current : ev.awayScore?.current
const gc = somosLocal ? ev.awayScore?.current : ev.homeScore?.current
const fecha = new Date(ev.startTimestamp * 1000).toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })

const { data: plantilla } = await sb.from('players').select('id, name, short_name').or('is_zaragoza.eq.true,is_cantera.eq.true')
const { data: filasAlias } = await sb.from('jugadores_alias').select('alias, player_id')
const porNombre = new Map()
for (const p of plantilla || []) for (const n of [p.name, p.short_name]) if (n) porNombre.set(sinTildes(n), p.id)
for (const a of filasAlias || []) porNombre.set(sinTildes(a.alias), Number(a.player_id))
const casar = j => {
  const n = sinTildes(j.name)
  if (porNombre.has(n)) return porNombre.get(n)
  const ap = n.split(' ').at(-1)
  const c = (plantilla || []).filter(p => sinTildes(p.name).split(' ').includes(ap))
  return c.length === 1 ? c[0].id : null
}

const jugados = api.lineups[lado].players.filter(p => p.statistics?.minutesPlayed > 0)
const filas = [], sinMapa = [], sinCasar = []
for (const p of jugados) {
  const puntos = await pagina.evaluate(async url => {
    const r = await fetch(url)
    return r.ok ? (await r.json()).heatmap : null
  }, `/api/v1/event/${eventId}/player/${p.player.id}/heatmap`)
  await pagina.waitForTimeout(1500)
  if (!puntos?.length) { sinMapa.push(p.player.name); continue }
  const player_id = casar(p.player)
  if (!player_id) sinCasar.push(p.player.name)
  filas.push({
    sofascore_event_id: Number(eventId), sofascore_player_id: p.player.id, player_id,
    nombre: p.player.name, fecha, rival, sede: somosLocal ? 'local' : 'visitante', goles_zaragoza: gf, goles_rival: gc,
    minutos: p.statistics.minutesPlayed, rating: p.statistics.rating ?? null,
    puntos, actualizado: new Date().toISOString(),
  })
}
await navegador.close()

const { error } = await sb.from('mapas_calor').upsert(filas, { onConflict: 'sofascore_event_id,sofascore_player_id' })
if (error) { console.error(error.message); process.exit(1) }
console.log(`${fecha} ${somosLocal ? `${RZ} ${gf}-${gc} ${rival}` : `${rival} ${gc}-${gf} ${RZ}`}: ${filas.length} mapas guardados`)
if (sinMapa.length) console.log(`Sin mapa en SofaScore: ${sinMapa.join(', ')}`)
if (sinCasar.length) console.log(`Sin casar con la plantilla (se guardan con su nombre): ${sinCasar.join(', ')}`)
