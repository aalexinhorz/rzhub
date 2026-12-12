import { supabase } from '../../hooks/useAuth'
import { ESCUDO_ZARAGOZA, getEscudo } from '../escudos'

// Equipos jugables en Cabezones: el Real Zaragoza (tabla players) y los
// rivales con plantilla en rivales_plantilla. La página es neutral: se
// puede jugar con cualquiera contra cualquiera.

export const ID_ZARAGOZA = 'real-zaragoza'

// Equipaciones conocidas. patron: lisa | rayas (verticales, camiseta y
// secundario) | mitades. Las que no estén aquí salen del color del
// escudo (ver colorDeEscudo) hasta que alguien las confirme.
export const EQUIPACIONES = {
  'real-zaragoza': { camiseta: '#ffffff', secundario: '#1d4fbf', pantalon: '#1d4fbf', medias: '#ffffff', patron: 'lisa' },
  'sd-huesca': { camiseta: '#1b3c8f', secundario: '#8e1b2e', pantalon: '#1b3c8f', medias: '#1b3c8f', patron: 'rayas' },
  'fc-cartagena': { camiseta: '#ffffff', secundario: '#111111', pantalon: '#111111', medias: '#111111', patron: 'rayas' },
  'real-murcia': { camiseta: '#9b1b30', secundario: '#ffffff', pantalon: '#ffffff', medias: '#9b1b30', patron: 'lisa' },
  'hercules-cf': { camiseta: '#ffffff', secundario: '#1f4fa3', pantalon: '#1f4fa3', medias: '#1f4fa3', patron: 'rayas' },
  'atletico-madrileno': { camiseta: '#ffffff', secundario: '#c8102e', pantalon: '#1c2c5b', medias: '#c8102e', patron: 'rayas' },
  'real-madrid-castilla': { camiseta: '#ffffff', secundario: '#c9a227', pantalon: '#ffffff', medias: '#ffffff', patron: 'lisa' },
  'villarreal-b': { camiseta: '#ffd400', secundario: '#0f3e8a', pantalon: '#ffd400', medias: '#ffd400', patron: 'lisa' },
  'ad-alcorcon': { camiseta: '#f5c400', secundario: '#1e3a8a', pantalon: '#1e3a8a', medias: '#f5c400', patron: 'lisa' },
}

// Equipación de recambio si las dos camisetas se parecen demasiado.
const RESERVA = { camiseta: '#1c1f2b', secundario: '#ffc800', pantalon: '#1c1f2b', medias: '#1c1f2b', patron: 'lisa' }

// Nombres de estadio limpios (en rivales.estadio hay alguno con coletillas).
const ESTADIOS = {
  'real-zaragoza': 'Ibercaja Estadio',
  'antequera-cf': 'El Maulí',
  'ud-ibiza': 'Can Misses',
  'villarreal-b': 'Ciudad Deportiva del Villarreal',
  'atletico-madrileno': 'Centro Deportivo Alcalá de Henares',
  'real-murcia': 'Enrique Roca',
}

const DEFAULT_PHOTO = 'fallback-dark.png'

export async function cargarEquipos() {
  const [{ data: rivales }, { data: zaragoza }] = await Promise.all([
    supabase.from('rivales').select('id, nombre, estadio').order('nombre'),
    supabase.from('players').select('id, name, short_name, photo').eq('is_zaragoza', true).order('name'),
  ])
  const equipoZaragoza = {
    id: ID_ZARAGOZA,
    nombre: 'Real Zaragoza',
    escudo: ESCUDO_ZARAGOZA,
    estadio: ESTADIOS[ID_ZARAGOZA],
    jugadores: await conCaras((zaragoza || [])
      .filter(p => p.photo && !p.photo.includes(DEFAULT_PHOTO))
      .map(p => ({ id: `z${p.id}`, nombre: p.name, corto: p.short_name || nombreCorto(p.name), foto: p.photo }))),
  }
  const otros = (rivales || []).map(r => ({
    id: r.id,
    nombre: r.nombre,
    escudo: getEscudo(r.nombre),
    estadio: ESTADIOS[r.id] || (r.estadio || '').split(',')[0].replace(/\s*\(.*\)/, '').trim(),
    jugadores: null, // se cargan al elegir el equipo
  }))
  return [equipoZaragoza, ...otros]
}

export async function cargarJugadores(equipoId) {
  const { data } = await supabase.from('rivales_plantilla')
    .select('id, nombre, foto_url').eq('rival_id', equipoId).not('foto_url', 'is', null).order('nombre')
  return conCaras((data || []).map(j => ({ id: `r${j.id}`, nombre: j.nombre, corto: nombreCorto(j.nombre), foto: j.foto_url, externa: true })))
}

// Rasgos de dibujo de cada jugador (scripts/cabezones-caras.py), con las
// correcciones a mano aplicadas encima. Los que no tengan rasgos usan su foto.
export async function cargarCaras(ids) {
  if (!ids.length) return {}
  const { data } = await supabase.from('cabezones_caras').select('id, rasgos, correcciones').in('id', ids).not('rasgos', 'is', null)
  return Object.fromEntries((data || []).map(c => [c.id, { ...c.rasgos, ...(c.correcciones || {}) }]))
}

async function conCaras(jugadores) {
  const caras = await cargarCaras(jugadores.map(j => j.id))
  return jugadores.map(j => ({ ...j, cara: caras[j.id] || null }))
}

export function nombreCorto(nombre) {
  const partes = (nombre || '').trim().split(/\s+/)
  return partes.length > 1 ? partes.slice(1).join(' ') : partes[0]
}

export { colorDeEscudo } from '../colorEscudo'

const aHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')

export function hexARgb(hex) {
  const h = hex.replace('#', '')
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
}

export function oscurecer(hex, f = 0.6) {
  const [r, g, b] = hexARgb(hex)
  return aHex(r * f, g * f, b * f)
}

export function aclarar(hex, f = 0.35) {
  const [r, g, b] = hexARgb(hex)
  return aHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f)
}

function distancia(a, b) {
  const [r1, g1, b1] = hexARgb(a)
  const [r2, g2, b2] = hexARgb(b)
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2)
}

// Equipación final de un equipo; si se parece a la del otro, la de reserva.
export function equipacionDe(equipoId, colorEscudo, contra) {
  let kit = EQUIPACIONES[equipoId]
  if (!kit) {
    const c = colorEscudo || '#b3202c'
    kit = { camiseta: c, secundario: '#ffffff', pantalon: oscurecer(c, 0.55), medias: c, patron: 'lisa' }
  }
  if (contra && distancia(kit.camiseta, contra.camiseta) < 90 && distancia(kit.pantalon, contra.pantalon) < 140) {
    const alt = distancia(RESERVA.camiseta, contra.camiseta) < 90 ? { ...RESERVA, camiseta: '#c8102e', pantalon: '#7a0a1c', medias: '#c8102e' } : RESERVA
    return { ...alt, reserva: true }
  }
  return kit
}
