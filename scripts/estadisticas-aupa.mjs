// Estadísticas de la plantilla (PJ, minutos, goles, asistencias, tarjetas)
// desde AupaZaragoza → tabla estadisticas_jugadores.
// Era la edge function fetch-estadisticas-jugadores, pero desde el 11/11/2026
// AupaZaragoza devuelve 403 a las IPs de Supabase; desde este ordenador sí
// carga, así que se lanza desde aquí.
// La lanza scripts/flashscore-stats.mjs --auto (tarea de launchd de cada 5 min)
// como mucho cada 3 h. A mano: node --env-file=.env.local scripts/estadisticas-aupa.mjs
import { createClient } from '@supabase/supabase-js'

const URL = 'https://aupazaragoza.com/articulo/estadisticas-real-zaragoza-26-27'
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)

const decode = s => s.replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
const sinAcentos = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
// "Rubén Díez 'Jamelli'" → "diez": sin mote y con el último apellido.
function apellido(crudo) {
  const palabras = decode(crudo).replace(/['’“”][^'’“”]*['’“”]/g, '').trim().split(/\s+/).filter(Boolean)
  return sinAcentos(palabras.at(-1) || '').toLowerCase()
}
// AupaZaragoza pone a algunos solo por el mote.
const ALIAS = { jamelli: 'diez' }
const num = v => { const n = parseInt(v || '0', 10); return Number.isNaN(n) ? 0 : n }

const res = await fetch(URL, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RZHubBot/1.0)' }, signal: AbortSignal.timeout(20000) })
if (!res.ok) { console.error(new Date().toISOString(), `HTTP ${res.status}`); process.exit(1) }
const filas = (await res.text()).match(/<tr class="stats-row"([^>]*)>/g) || []
if (!filas.length) { console.error(new Date().toISOString(), 'sin filas .stats-row (¿cambió la página?)'); process.exit(1) }

const { data: jugadores } = await sb.from('players').select('id, name').eq('is_zaragoza', true)
const porApellido = new Map(jugadores.map(j => [apellido(j.name), j.id]))

const guardar = [], sinCasar = []
for (const f of filas) {
  const a = Object.fromEntries([...f.matchAll(/data-([a-z_]+)="([^"]*)"/g)].map(m => [m[1], m[2]]))
  const id = porApellido.get(ALIAS[apellido(a.name || '')] || apellido(a.name || ''))
  if (!id) { sinCasar.push(a.name); continue }
  guardar.push({
    player_id: id, dorsal: a.dorsal ? num(a.dorsal) : null,
    partidos_jugados: num(a.pj), titular: num(a.pt), minutos: num(a.min),
    goles: num(a.goles), asistencias: num(a.asist),
    amarillas: num(a.amarillas), doble_amarilla: num(a.doble_am), rojas: num(a.rojas),
    fuente: 'aupazaragoza', actualizado_at: new Date().toISOString(),
  })
}
const { error } = await sb.from('estadisticas_jugadores').upsert(guardar, { onConflict: 'player_id' })
if (error) { console.error(new Date().toISOString(), error.message); process.exit(1) }
console.log(new Date().toISOString(), `leídas ${filas.length}, guardadas ${guardar.length}, sin casar: ${sinCasar.join(', ') || '—'}`)
