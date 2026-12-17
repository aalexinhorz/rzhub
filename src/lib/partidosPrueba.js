// Partidos jugados del Real Zaragoza para las plantillas de "Gráficos de
// prueba": marcador local-visitante, resultado y los goles del Real Zaragoza
// con su minuto (de Flashscore; los del rival no se guardan).
import { useEffect, useState } from 'react'
import { supabase } from '../hooks/useAuth'
import { cargarImagen, escudoDe } from './graficosComun'

export const RZ = 'Real Zaragoza'

export function usePartidosJugados() {
  const [lista, setLista] = useState([])
  useEffect(() => {
    Promise.all([
      supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, kickoff, goles_zaragoza, goles_rival, goleadores').eq('finalizado', true).order('kickoff', { ascending: false }).limit(60),
      supabase.from('stats_equipo_partido').select('porra_partido_id, goleadores, periodos'),
      supabase.from('players').select('id, name, short_name'),
    ]).then(([{ data: ps }, { data: st }, { data: js }]) => {
      const nombre = Object.fromEntries((js || []).map(j => [j.id, j.name || j.short_name]))
      const goles = Object.fromEntries((st || []).map(s => [s.porra_partido_id, s.goleadores || []]))
      const stats = Object.fromEntries((st || []).map(s => [s.porra_partido_id, s.periodos?.partido || []]))
      setLista((ps || []).filter(p => p.goles_zaragoza != null).map(p => {
        const casa = p.sede === 'local'
        const fs = goles[p.id] || []
        const rz = fs.length
          ? fs.map(g => `${g.minuto || ''} ${nombre[g.player_id] || g.nombre}${g.penalti ? ' (p)' : ''}`.trim())
          : (p.goleadores || []).map(n => n)
        return {
          id: p.id, rival: p.rival, kickoff: p.kickoff, jornada: p.jornada, competicion: p.competicion,
          local: casa ? RZ : p.rival, visitante: casa ? p.rival : RZ,
          golesLocal: casa ? p.goles_zaragoza : p.goles_rival, golesVisitante: casa ? p.goles_rival : p.goles_zaragoza,
          gz: p.goles_zaragoza, gr: p.goles_rival, casa,
          resultado: p.goles_zaragoza > p.goles_rival ? 'V' : p.goles_zaragoza < p.goles_rival ? 'D' : 'E',
          golesRZ: rz,
          stats: stats[p.id] || [], // [{ etiqueta, rz, rival, seccion }] de Flashscore
          etiqueta: `${p.competicion ? 'Copa' : `J${p.jornada}`} · ${casa ? `${RZ} ${p.goles_zaragoza}-${p.goles_rival} ${p.rival}` : `${p.rival} ${p.goles_rival}-${p.goles_zaragoza} ${RZ}`}`,
        }
      }))
    })
  }, [])
  return lista
}

// Imágenes de los escudos de una lista de equipos (por nombre), en el mismo orden.
export function useEscudos(nombres) {
  const clave = nombres.join('|')
  const [r, setR] = useState({ clave: '', lista: [] })
  useEffect(() => {
    let activo = true
    Promise.all(clave.split('|').map(n => (n ? cargarImagen(encodeURI(escudoDe(n) || '')) : null)))
      .then(lista => { if (activo) setR({ clave, lista }) })
    return () => { activo = false }
  }, [clave])
  return r.clave === clave ? r.lista : []
}

// "Gimnàstic de Tarragona" -> "Gimnàstic"; "CD Teruel" -> "Teruel".
const CORTOS = { 'Real Madrid Castilla': 'RM Castilla', 'Atlético Madrileño': 'At. Madrileño', 'CF Rayo Majadahonda': 'Majadahonda', 'Rayo Majadahonda': 'Majadahonda' }
export function nombreCorto(n) {
  if (n === RZ) return RZ
  if (CORTOS[n]) return CORTOS[n]
  const sin = n.replace(/"/g, '').replace(/\b(CF|CD|UD|SD|AD|CE|FC|UE|SAD|Club|de Fútbol)\b\.?/g, '').replace(/\s+/g, ' ').trim()
  return sin.replace(/^(Juventud de|Real) /, m => (m === 'Real ' ? 'Real ' : '')).split(' de ')[0].trim()
}

