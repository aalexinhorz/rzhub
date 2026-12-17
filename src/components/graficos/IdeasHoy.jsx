import { useEffect, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { useDatosGraficos } from '../../lib/datosGraficos'
import { ideasDeHoy, promptIdeas } from '../../lib/ideasGraficos'
import { PLANTILLAS } from '../../lib/plantillasGraficos'
import './IdeasHoy.css'

// "Ideas de hoy": qué plantilla encaja ahora y por qué (reglas de
// src/lib/ideasGraficos.js), con un botón para abrirla y otro para pedir
// más ideas y los copys a ChatGPT o a Claude (gratis, con tu cuenta).
const PRIORIDAD = { 1: 'Hoy sí', 2: 'Encaja', 3: 'Si hay hueco' }
const MOMENTO = { partido: 'Hoy toca lo de siempre', libre: 'Hoy no toca nada fijo' }
// "Ya lo he subido": la idea no vuelve a salir en 21 días (en este navegador).
const CLAVE_SUBIDAS = 'rzhub_ideas_subidas'
const DIAS_OCULTA = 21
const claveIdea = i => `${i.plantilla}|${i.titulo}`
function leerSubidas() {
  try { return JSON.parse(localStorage.getItem(CLAVE_SUBIDAS) || '{}') } catch { return {} }
}

// Todas las filas de una consulta (Supabase da como mucho 1000 por petición).
async function todas(consulta) {
  const out = []
  for (let desde = 0; desde < 50000; desde += 1000) {
    const { data } = await consulta().range(desde, desde + 999)
    out.push(...(data || []))
    if (!data || data.length < 1000) break
  }
  return { data: out }
}

// Lo que solo tenemos nosotros: notas medias de la afición (de quien tiene
// 40 votos o más) y cuánto acierta la porra en el último partido.
function datosAficion(notas, jugadores, pred, partidos) {
  const nombre = Object.fromEntries(jugadores.map(j => [j.id, j.short_name || j.name]))
  const por = {}
  for (const x of notas) if (nombre[x.player_id]) (por[x.player_id] ||= []).push(x.puntuacion)
  const medias = Object.entries(por).filter(([, l]) => l.length >= 40)
    .map(([id, l]) => ({ nombre: nombre[id], media: l.reduce((a, b) => a + b, 0) / l.length, votos: l.length }))
    .sort((a, b) => b.media - a.media)
  const ultimo = partidos.filter(x => x.finalizado && x.goles_zaragoza != null).sort((a, b) => a.kickoff.localeCompare(b.kickoff)).at(-1)
  let porra = ''
  if (ultimo) {
    const del = pred.filter(x => x.partido_id === ultimo.id)
    const exactos = del.filter(x => x.goles_zaragoza === ultimo.goles_zaragoza && x.goles_rival === ultimo.goles_rival).length
    const victoria = del.filter(x => x.goles_zaragoza > x.goles_rival).length
    if (del.length) porra = `Contra el ${ultimo.rival}: ${del.length} porristas, el ${Math.round(100 * victoria / del.length)} % daba victoria y ${exactos} clavaron el ${ultimo.goles_zaragoza}-${ultimo.goles_rival}. ${new Set(pred.map(x => x.user_id)).size} porristas en la temporada.`
  }
  return { notas: medias.slice(0, 2), porra }
}

export default function IdeasHoy({ abrir }) {
  const datos = useDatosGraficos()
  const [partidos, setPartidos] = useState(null)
  const [noticias, setNoticias] = useState([])
  const [aviso, setAviso] = useState('')
  const [subidas, setSubidas] = useState(leerSubidas)
  const [verOcultas, setVerOcultas] = useState(false)
  const [ahora] = useState(() => Date.now()) // la hora de abrir la pantalla
  const [aficion, setAficion] = useState(null)

  useEffect(() => {
    const hace4 = new Date(Date.now() - 4 * 86400_000).toISOString()
    Promise.all([
      supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, kickoff, finalizado, abierto, hora_confirmada, tv, goles_zaragoza, goles_rival').order('kickoff'),
      supabase.from('noticias').select('titulo').eq('publicada', true).gte('created_at', hace4).order('created_at', { ascending: false }).limit(25),
      todas(() => supabase.from('notas').select('player_id, puntuacion').order('id')),
      supabase.from('players').select('id, short_name, name').eq('is_zaragoza', true),
      todas(() => supabase.from('porra_predicciones').select('user_id, partido_id, goles_zaragoza, goles_rival').order('id')),
    ]).then(([{ data: p }, { data: n }, { data: notas }, { data: jugadores }, { data: pred }]) => {
      setPartidos(p || [])
      setNoticias((n || []).map(x => x.titulo.replace(/\s+/g, ' ').trim()))
      setAficion(datosAficion(notas || [], jugadores || [], pred || [], p || []))
    })
  }, [])

  if (!datos || !partidos) return <p className="ideas-cargando">Mirando los datos…</p>
  // Las ideas miran siempre la liga (aunque en Gráficos se haya elegido otra competición).
  const r = ideasDeHoy(partidos, { ...datos, jugadores: datos.porComp.liga, aficion }, ahora)
  const label = id => PLANTILLAS.find(p => p.id === id)?.label || id

  const pedir = async destino => {
    const prompt = promptIdeas(r, noticias, PLANTILLAS)
    try { await navigator.clipboard.writeText(prompt) } catch { /* sin permiso: se abre igual */ }
    const base = destino === 'claude' ? 'https://claude.ai/new?q=' : 'https://chatgpt.com/?q='
    // Si el prompt es muy largo para el enlace, se abre vacío y se pega.
    const url = prompt.length < 6000 ? base + encodeURIComponent(prompt) : base.replace(/\?q=$/, '')
    window.open(url, '_blank', 'noopener')
    setAviso(prompt.length < 6000 ? 'Abierto con el prompt ya escrito (también está copiado).' : 'Prompt copiado: pégalo en el chat que se ha abierto.')
  }

  const marcar = i => {
    const n = { ...subidas, [claveIdea(i)]: ahora }
    setSubidas(n)
    try { localStorage.setItem(CLAVE_SUBIDAS, JSON.stringify(n)) } catch { /* sin almacenamiento */ }
  }
  const oculta = i => subidas[claveIdea(i)] && ahora - subidas[claveIdea(i)] < DIAS_OCULTA * 86400_000
  const visibles = r.ideas.filter(i => verOcultas || !oculta(i))
  const nOcultas = r.ideas.filter(oculta).length
  const grupos = [...new Set(visibles.map(i => i.grupo))]
  return (
    <div className="ideas">
      <div className="ideas-cabecera">
        <span className={`ideas-momento${r.momento === 'libre' ? ' es-libre' : ''}`}>{MOMENTO[r.momento]} · {r.semana}</span>
        <div className="ideas-botones">
          <button type="button" onClick={() => pedir('chatgpt')}>💬 Pedir ideas y copys a ChatGPT</button>
          <button type="button" onClick={() => pedir('claude')}>✳️ Pedírselo a Claude</button>
        </div>
        {aviso && <p className="ideas-aviso">{aviso}</p>}
      </div>
      <section className="ideas-grupo">
        <h2>Lo de hoy</h2>
        {r.plan.length ? (
          <ol className="ideas-plan">
            {r.plan.map((x, k) => (
              <li key={k}>
                {x.hora && <span className="ideas-hora">{x.hora}</span>}
                <div><b>{x.titulo}{!x.fijo && <em className="ideas-recomendado"> · recomendado</em>}</b><span>{x.nota}</span></div>
                {x.plantilla ? <button type="button" className="ideas-abrir" onClick={() => abrir(x.plantilla)}>Abrir →</button>
                  : <a className="ideas-abrir" href={x.enlace}>Abrir →</a>}
              </li>
            ))}
          </ol>
        ) : <p className="ideas-libre">Hoy no hay nada fijo (ni partido, ni día antes, ni después, ni viernes). Abajo tienes el menú de entre semana y las ideas con los datos que más destacan ahora.</p>}
      </section>
      {nOcultas > 0 && <label className="ideas-ocultas"><input type="checkbox" checked={verOcultas} onChange={e => setVerOcultas(e.target.checked)} /> Ver también las {nOcultas} que ya has subido (se ocultan {DIAS_OCULTA} días)</label>}
      {!visibles.length && <p className="ideas-cargando">No veo nada especial en los datos: buen día para «El dato» o un carrusel pidiendo ideas a ChatGPT.</p>}
      {grupos.map(g => (
        <section key={g} className="ideas-grupo">
          <h2>{g}</h2>
          <div className="ideas-lista">
            {visibles.filter(i => i.grupo === g).map((i, k) => (
              <article key={k} className={`ideas-idea es-p${i.prioridad}`}>
                <button type="button" className="ideas-mini" onClick={() => abrir(i.plantilla)} aria-label={`Abrir ${label(i.plantilla)}`}>
                  <img src={`/graficos/${i.plantilla}.webp`} alt="" loading="lazy" width="108" height="135" />
                </button>
                <div className="ideas-texto">
                  <span className="ideas-prioridad">{PRIORIDAD[i.prioridad]} · {label(i.plantilla)}</span>
                  <h3>{i.titulo}</h3>
                  {i.dato && <p className="ideas-dato">{i.dato}</p>}
                  <p>{i.porque}</p>
                  <div className="ideas-acciones">
                    <button type="button" className="ideas-abrir" onClick={() => abrir(i.plantilla)}>Abrir plantilla →</button>
                    {!oculta(i) && <button type="button" className="ideas-abrir ideas-subida" onClick={() => marcar(i)}>✓ Ya lo he subido</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
      <p className="ideas-nota">«Lo de hoy» sigue el esquema de la semana (día antes, día de partido, día después, datos de la jornada y viernes); lo marcado como «recomendado» no es fijo. Lo que no tenga hora, mejor de 9:00 a 13:00: por la mañana llegamos a 3-4 veces más gente que por la noche, los carruseles a 3 veces más que las imágenes sueltas y los reels a 10 veces más. Para el resumen de la actualidad y los copys, usa los botones de arriba.</p>
    </div>
  )
}
