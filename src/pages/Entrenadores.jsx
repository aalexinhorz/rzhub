import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import Footer from '../components/Footer'
import { supabase } from '../hooks/useAuth'
import { escudoDe } from '../lib/graficosComun'
import './Entrenadores.css'

// Fuentes: fechas de cada etapa sacadas de Wikipedia
// (es.wikipedia.org/wiki/Anexo:Entrenadores_del_Real_Zaragoza, wikitext
// crudo vía action=raw); partidos/victorias/empates/derrotas sacados de
// Transfermarkt (historial del personal del club + "stationen" de cada
// entrenador en vista extendida, que sí desglosa G/E/P por etapa) y
// cruzados contra el número de partidos de ambas fuentes en cada caso
// para confirmar que coinciden. Las fotos son las mismas de Transfermarkt,
// descargadas y alojadas aquí en vez de enlazarlas en caliente.
// El entrenador actual (actual: true) se calcula en directo con los
// partidos jugados de la porra desde su llegada.
const ENTRENADORES = [
  { id: 'ibai-gomez', nombre: 'Ibai Gómez', foto: '/images/entrenadores/ibai-gomez.webp', desde: '2026-06-04', hasta: null, actual: true, pj: 0, pg: 0, pe: 0, pp: 0 },
  { id: 'david-navarro-2', nombre: 'David Navarro', etapa: '2.ª etapa', foto: null, desde: '2026-03-03', hasta: '2026-06-03', pj: 14, pg: 3, pe: 3, pp: 8 },
  { id: 'ruben-selles', nombre: 'Rubén Sellés', foto: '/images/entrenadores/ruben-selles.webp', desde: '2025-10-21', hasta: '2026-03-02', pj: 20, pg: 5, pe: 6, pp: 9 },
  { id: 'emilio-larraz', nombre: 'Emilio Larraz', etapa: 'interino', foto: '/images/entrenadores/emilio-larraz.webp', desde: '2025-10-13', hasta: '2025-10-20', pj: 1, pg: 0, pe: 0, pp: 1 },
  { id: 'gabi', nombre: 'Gabi Fernández', foto: '/images/entrenadores/gabi.webp', desde: '2025-03-18', hasta: '2025-10-12', pj: 20, pg: 5, pe: 6, pp: 9 },
  { id: 'miguel-angel-ramirez', nombre: 'Miguel Ángel Ramírez', foto: '/images/entrenadores/miguel-angel-ramirez.webp', desde: '2024-12-27', hasta: '2025-03-17', pj: 10, pg: 1, pe: 4, pp: 5 },
  { id: 'david-navarro-1', nombre: 'David Navarro', etapa: '1.ª etapa · interino', foto: null, desde: '2024-12-19', hasta: '2024-12-26', pj: 1, pg: 1, pe: 0, pp: 0 },
  { id: 'victor-fernandez-4', nombre: 'Víctor Fernández', etapa: '4.ª etapa', foto: '/images/entrenadores/victor-fernandez.webp', desde: '2024-03-12', hasta: '2024-12-18', pj: 34, pg: 11, pe: 10, pp: 13 },
  { id: 'julio-velazquez', nombre: 'Julio Velázquez', foto: '/images/entrenadores/julio-velazquez.webp', desde: '2023-11-21', hasta: '2024-03-11', pj: 14, pg: 3, pe: 6, pp: 5 },
  { id: 'fran-escriba', nombre: 'Fran Escribá', foto: '/images/entrenadores/fran-escriba.webp', desde: '2022-11-07', hasta: '2023-11-20', pj: 45, pg: 14, pe: 17, pp: 14 },
  { id: 'juan-carlos-carcedo', nombre: 'Juan Carlos Carcedo', foto: '/images/entrenadores/juan-carlos-carcedo.webp', desde: '2022-07-01', hasta: '2022-11-06', pj: 15, pg: 4, pe: 4, pp: 7 },
  { id: 'juan-ignacio-martinez', nombre: 'Juan Ignacio Martínez', foto: '/images/entrenadores/juan-ignacio-martinez.webp', desde: '2020-12-15', hasta: '2022-06-30', pj: 71, pg: 25, pe: 27, pp: 19 },
  { id: 'ivan-martinez', nombre: 'Iván Martínez', etapa: 'interino', foto: '/images/entrenadores/ivan-martinez.webp', desde: '2020-11-09', hasta: '2020-12-13', pj: 8, pg: 1, pe: 0, pp: 7 },
  { id: 'ruben-baraja', nombre: 'Rubén Baraja', foto: '/images/entrenadores/ruben-baraja.webp', desde: '2020-08-19', hasta: '2020-11-09', pj: 10, pg: 2, pe: 4, pp: 4 },
  { id: 'victor-fernandez-3', nombre: 'Víctor Fernández', etapa: '3.ª etapa', foto: '/images/entrenadores/victor-fernandez.webp', desde: '2018-12-17', hasta: '2020-08-18', pj: 72, pg: 31, pe: 17, pp: 24 },
  { id: 'lucas-alcaraz', nombre: 'Lucas Alcaraz', foto: '/images/entrenadores/lucas-alcaraz.webp', desde: '2018-10-22', hasta: '2018-12-17', pj: 8, pg: 1, pe: 2, pp: 5 },
  { id: 'imanol-idiakez', nombre: 'Imanol Idiakez', foto: '/images/entrenadores/imanol-idiakez.webp', desde: '2018-06-18', hasta: '2018-10-21', pj: 12, pg: 3, pe: 5, pp: 4 },
  { id: 'natxo-gonzalez', nombre: 'Natxo González', foto: '/images/entrenadores/natxo-gonzalez.webp', desde: '2017-06-14', hasta: '2018-06-11', pj: 48, pg: 22, pe: 12, pp: 14 },
  { id: 'cesar-lainez', nombre: 'César Láinez', foto: null, desde: '2017-03-20', hasta: '2017-06-09', pj: 12, pg: 3, pe: 6, pp: 3 },
  { id: 'raul-agne', nombre: 'Raúl Agné', foto: null, desde: '2016-10-25', hasta: '2017-03-19', pj: 19, pg: 6, pe: 4, pp: 9 },
  { id: 'luis-milla', nombre: 'Luis Milla', foto: '/images/entrenadores/luis-milla.webp', desde: '2016-06-16', hasta: '2016-10-23', pj: 12, pg: 3, pe: 4, pp: 5 },
  { id: 'lluis-carreras', nombre: 'Lluís Carreras', foto: '/images/entrenadores/lluis-carreras.webp', desde: '2015-12-27', hasta: '2016-06-06', pj: 24, pg: 10, pe: 7, pp: 7 },
  { id: 'ranko-popovic', nombre: 'Ranko Popović', foto: '/images/entrenadores/ranko-popovic.webp', desde: '2014-11-24', hasta: '2015-12-21', pj: 51, pg: 19, pe: 17, pp: 15 },
  { id: 'victor-munoz', nombre: 'Víctor Muñoz', etapa: '2.ª etapa', foto: null, desde: '2014-03-19', hasta: '2014-11-24', pj: 27, pg: 8, pe: 10, pp: 9 },
  { id: 'paco-herrera', nombre: 'Paco Herrera', foto: '/images/entrenadores/paco-herrera.webp', desde: '2013-06-20', hasta: '2014-03-17', pj: 31, pg: 10, pe: 9, pp: 12 },
]

const fecha = iso => new Date(`${iso}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
const hoyIso = () => new Date().toISOString().slice(0, 10)
const dias = e => Math.max(1, Math.round((Date.parse(`${e.hasta || hoyIso()}T00:00:00`) - Date.parse(`${e.desde}T00:00:00`)) / 864e5))
const duracion = e => {
  const d = dias(e)
  if (d < 60) return `${d} días`
  const m = Math.round(d / 30.4)
  return m < 24 ? `${m} meses` : `${(d / 365).toFixed(1).replace('.', ',')} años`
}
const pctV = e => (e.pj ? Math.round((e.pg / e.pj) * 100) : 0)
const iniciales = n => n.split(' ').map(p => p[0]).slice(0, 2).join('')

// Los números de Ibai, en directo: todos los partidos jugados desde su llegada.
function useActual(desde) {
  const [r, setR] = useState(null)
  useEffect(() => {
    supabase.from('porra_partidos').select('rival, sede, competicion, kickoff, goles_zaragoza, goles_rival')
      .eq('finalizado', true).gte('kickoff', desde).order('kickoff')
      .then(({ data }) => setR((data || []).filter(p => p.goles_zaragoza != null)))
  }, [desde])
  return r
}

function Foto({ e, clase }) {
  return e.foto
    ? <img className={clase} src={e.foto} alt="" loading="lazy" />
    : <span className={`${clase} ent-foto--vacia`}>{iniciales(e.nombre)}</span>
}

function Barra({ e }) {
  if (!e.pj) return null
  return (
    <div className="ent-barra" aria-label={`${e.pg} victorias, ${e.pe} empates y ${e.pp} derrotas`}>
      <i className="ent-barra__v" style={{ width: `${(e.pg / e.pj) * 100}%` }} />
      <i className="ent-barra__e" style={{ width: `${(e.pe / e.pj) * 100}%` }} />
      <i className="ent-barra__d" style={{ width: `${(e.pp / e.pj) * 100}%` }} />
    </div>
  )
}

export default function Entrenadores() {
  const base = ENTRENADORES.find(e => e.actual)
  const partidos = useActual(base.desde)
  const [orden, setOrden] = useState('recientes')
  const [sinInterinos, setSinInterinos] = useState(false)

  // Ibai con los datos en directo.
  const lista = useMemo(() => ENTRENADORES.map(e => {
    if (!e.actual || !partidos) return e
    const pg = partidos.filter(p => p.goles_zaragoza > p.goles_rival).length
    const pe = partidos.filter(p => p.goles_zaragoza === p.goles_rival).length
    return { ...e, pj: partidos.length, pg, pe, pp: partidos.length - pg - pe }
  }), [partidos])
  const actual = lista.find(e => e.actual)
  const liga = (partidos || []).filter(p => !p.competicion)
  const ptsLiga = liga.reduce((s, p) => s + (p.goles_zaragoza > p.goles_rival ? 3 : p.goles_zaragoza === p.goles_rival ? 1 : 0), 0)
  let invicto = 0
  for (let i = liga.length - 1; i >= 0 && liga[i].goles_zaragoza >= liga[i].goles_rival; i--) invicto++
  const ultimos = (partidos || []).slice(-5)

  // Récords desde 2013 (por persona, sumando sus etapas; % con 10+ partidos).
  const porPersona = useMemo(() => {
    const m = {}
    for (const e of lista) {
      const p = (m[e.nombre] ||= { nombre: e.nombre, foto: e.foto, pj: 0, pg: 0, pe: 0, pp: 0, etapas: 0 })
      p.pj += e.pj; p.pg += e.pg; p.pe += e.pe; p.pp += e.pp; p.etapas++; p.foto ||= e.foto
    }
    return Object.values(m)
  }, [lista])
  const max = (arr, f) => arr.reduce((a, b) => (f(b) > f(a) ? b : a))
  const titulares = lista.filter(e => !/interino/.test(e.etapa || ''))
  const records = [
    { titulo: 'Más partidos', e: max(porPersona, p => p.pj), valor: p => `${p.pj}`, sub: p => (p.etapas > 1 ? `en ${p.etapas} etapas` : 'partidos') },
    { titulo: 'Mejor % de victorias', e: max(porPersona.filter(p => p.pj >= 10), p => p.pg / p.pj), valor: p => `${Math.round((p.pg / p.pj) * 100)}%`, sub: p => `${p.pg} de ${p.pj} partidos` },
    { titulo: 'Más victorias', e: max(porPersona, p => p.pg), valor: p => `${p.pg}`, sub: () => 'victorias' },
    { titulo: 'Etapa más larga', e: max(titulares, dias), valor: e => duracion(e), sub: e => `${fecha(e.desde)} – ${e.hasta ? fecha(e.hasta) : 'hoy'}` },
  ]

  const visibles = lista
    .filter(e => !sinInterinos || !/interino/.test(e.etapa || ''))
    .sort((a, b) => (orden === 'victorias' ? pctV(b) - pctV(a) || b.pj - a.pj : orden === 'partidos' ? b.pj - a.pj : b.desde.localeCompare(a.desde)))
  const totalPartidos = lista.reduce((s, e) => s + e.pj, 0)
  const distintos = new Set(lista.map(e => e.nombre)).size

  return (
    <div className="ent-page">
      <SEO
        title="Entrenadores del Real Zaragoza desde 2013 | RZ Hub"
        description="Todos los entrenadores del Real Zaragoza desde 2013 hasta hoy: fechas en el cargo, etapas, récords y balance de victorias, empates y derrotas de cada uno."
        path="/entrenadores"
        keywords="entrenadores Real Zaragoza, historia entrenadores Real Zaragoza, banquillo Real Zaragoza, Paco Herrera, Víctor Fernández Real Zaragoza, Ibai Gómez entrenador"
      />
      <div className="ent-contenedor">
        <header className="ent-cabecera">
          <p className="ent-eyebrow">Historia del banquillo</p>
          <h1 className="ent-titulo">Entrenadores</h1>
          <p className="ent-intro">{distintos} entrenadores y {lista.length} etapas en el banquillo del Real Zaragoza desde el descenso de 2013: {totalPartidos} partidos dirigidos.</p>
        </header>

        {/* El actual, en grande y con los datos en directo. */}
        <section className="ent-actual" aria-label="Entrenador actual">
          <Foto e={actual} clase="ent-actual__foto" />
          <div className="ent-actual__cuerpo">
            <span className="ent-pastilla">En el banquillo</span>
            <h2 className="ent-actual__nombre">{actual.nombre}</h2>
            <p className="ent-actual__desde">Desde el {fecha(actual.desde)} · {duracion(actual)}</p>
            <div className="ent-actual__datos">
              <div className="ent-dato"><b>{actual.pj}</b><span>partidos</span></div>
              <div className="ent-dato ent-dato--v"><b>{actual.pg}</b><span>victorias</span></div>
              <div className="ent-dato"><b>{actual.pe}</b><span>empates</span></div>
              <div className="ent-dato ent-dato--d"><b>{actual.pp}</b><span>derrotas</span></div>
              <div className="ent-dato ent-dato--grande"><b>{pctV(actual)}%</b><span>de victorias</span></div>
            </div>
            <Barra e={actual} />
            {partidos && (
              <p className="ent-actual__extra">
                En liga: <b>{ptsLiga} puntos</b> en {liga.length} jornadas ({liga.length ? (ptsLiga / liga.length).toFixed(2).replace('.', ',') : '0'} por partido)
                {invicto >= 3 ? <> · <b>{invicto} jornadas sin perder</b></> : null}
              </p>
            )}
            {ultimos.length > 0 && (
              <div className="ent-ultimos" aria-label="Últimos partidos">
                <span>Últimos partidos</span>
                {ultimos.map((p, i) => {
                  const r = p.goles_zaragoza > p.goles_rival ? 'v' : p.goles_zaragoza < p.goles_rival ? 'd' : 'e'
                  const esc = escudoDe(p.rival)
                  return (
                    <span key={i} className={`ent-ultimo ent-ultimo--${r}`} title={`${p.sede === 'local' ? 'vs' : 'en'} ${p.rival}`}>
                      {esc && <img src={esc} alt="" />}
                      {p.goles_zaragoza}-{p.goles_rival}
                    </span>
                  )
                })}
              </div>
            )}
            <Link className="ent-enlace" to="/microobjetivos">Sus microobjetivos de la temporada →</Link>
          </div>
        </section>

        {/* Récords. */}
        <section className="ent-seccion">
          <h2 className="ent-seccion__titulo">Récords desde 2013</h2>
          <div className="ent-records">
            {records.map(r => (
              <article key={r.titulo} className="ent-record">
                <Foto e={r.e} clase="ent-record__foto" />
                <div>
                  <span className="ent-record__titulo">{r.titulo}</span>
                  <b className="ent-record__valor">{r.valor(r.e)}</b>
                  <span className="ent-record__nombre">{r.e.nombre}</span>
                  <span className="ent-record__sub">{r.sub(r.e)}</span>
                </div>
              </article>
            ))}
          </div>
          <p className="ent-nota">Récords sumando todas las etapas de cada entrenador; el porcentaje, con 10 partidos o más.</p>
        </section>

        {/* Todas las etapas. */}
        <section className="ent-seccion">
          <div className="ent-filtros">
            <h2 className="ent-seccion__titulo">Todas las etapas</h2>
            <div className="ent-chips" role="tablist" aria-label="Ordenar">
              {[['recientes', 'Recientes'], ['victorias', '% victorias'], ['partidos', 'Partidos']].map(([k, t]) => (
                <button key={k} type="button" role="tab" aria-selected={orden === k} className={orden === k ? 'is-activo' : ''} onClick={() => setOrden(k)}>{t}</button>
              ))}
              <label className="ent-check"><input type="checkbox" checked={sinInterinos} onChange={e => setSinInterinos(e.target.checked)} /> Sin interinos</label>
            </div>
          </div>
          <ol className="ent-lista">
            {visibles.map(e => (
              <li key={e.id} className={`ent-fila${e.actual ? ' is-actual' : ''}`}>
                <Foto e={e} clase="ent-fila__foto" />
                <div className="ent-fila__nombre">
                  <b>{e.nombre}</b>
                  <span>{e.etapa ? `${e.etapa} · ` : ''}{fecha(e.desde)} – {e.hasta ? fecha(e.hasta) : 'hoy'} · {duracion(e)}</span>
                </div>
                <div className="ent-fila__balance">
                  <span className="ent-fila__nums"><b>{e.pj}</b> PJ <i className="v">{e.pg}</i> <i className="e">{e.pe}</i> <i className="d">{e.pp}</i></span>
                  <Barra e={e} />
                </div>
                <b className="ent-fila__pct">{pctV(e)}%</b>
              </li>
            ))}
          </ol>
          <p className="ent-nota">Fechas: Wikipedia. Partidos: Transfermarkt (todas las competiciones). Los de {actual.nombre}, en directo con los resultados de RZ Hub.</p>
        </section>

        <nav className="ent-enlaces" aria-label="Más">
          <Link to="/microobjetivos">Microobjetivos</Link>
          <Link to="/clasificacion">Clasificación</Link>
          <Link to="/prediccion">El superordenador</Link>
          <Link to="/estadisticas">Estadísticas</Link>
        </nav>
      </div>
      <Footer />
    </div>
  )
}
