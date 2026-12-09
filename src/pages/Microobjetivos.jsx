import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../hooks/useAuth'
import SEO from '../components/SEO'
import Footer from '../components/Footer'
import { useEscudo } from '../lib/escudos'
import { BLOQUES, JORNADAS, PUNTOS, RZ, metaDe, necesita, partidoRZ, resumen } from '../lib/microobjetivos'
import './Microobjetivos.css'

// /microobjetivos: la temporada en bloques de 4 partidos con la meta de
// puntos de Ibai Gómez, calculada con los resultados reales de liga y con un
// simulador para los partidos que faltan (se guarda en este navegador).

const CLAVE_SIM = 'rzhub_microobjetivos_sim'
const leerSim = () => { try { return JSON.parse(localStorage.getItem(CLAVE_SIM)) || {} } catch { return {} } }
const LETRA = { v: 'V', e: 'E', d: 'D' }
const ESTADO = {
  cumplido: { txt: 'Cumplido', cls: 'ok' },
  asegurado: { txt: 'Meta asegurada', cls: 'ok' },
  fallado: { txt: 'No cumplido', cls: 'ko' },
  'en-juego': { txt: 'En juego', cls: 'vivo' },
  pendiente: { txt: 'Por jugar', cls: '' },
  jugado: { txt: 'Jugado', cls: '' },
}
const corto = n => (n || '').replace(/ CF$| FC$|^CF |^UD |^CD |^SD |^AD |^CE |^UE | de Alicante| de Tarragona/g, '').replace('Villarreal CF "B"', 'Villarreal B').replace('Juventud de Torremolinos', 'Torremolinos')
const signo = n => (n > 0 ? `+${n}` : `${n}`)

function Escudo({ equipo, grande }) {
  const src = useEscudo(equipo)
  return src ? <img src={src} alt="" className={`mo-escudo${grande ? ' mo-escudo--grande' : ''}`} loading="lazy" /> : <span className="mo-escudo mo-escudo--vacio" />
}

function Partido({ p, onSim }) {
  const res = p.res || p.sim
  return (
    <li className={`mo-partido${res ? ` es-${res}` : ''}${p.sim ? ' es-sim' : ''}`}>
      <span className="mo-partido__j">J{p.jornada}</span>
      <Escudo equipo={p.rival} />
      <span className="mo-partido__rival"><span className="mo-partido__sede" title={p.local ? 'En casa' : 'Fuera'} aria-label={p.local ? 'En casa' : 'Fuera'}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={p.local ? 'M3.5 11 12 4l8.5 7 M5.5 9.5V20h13V9.5 M10 20v-5.5h4V20' : 'M10.5 13.5 3 11l1.5-1.5 9 .5 3.5-3.5a2 2 0 0 1 3 3L16.5 13l.5 9-1.5 1.5-2.5-7.5-3 3V21l-1.5 1-1.5-3.5L3.5 17l1-1.5h2.5Z'} /></svg></span>{corto(p.rival) || '—'}</span>
      {p.res ? (
        <span className={`mo-partido__res es-${p.res}`}>{p.marcador}</span>
      ) : (
        <span className="mo-sim" role="group" aria-label={`Simular J${p.jornada}`}>
          {['v', 'e', 'd'].map(r => (
            <button key={r} type="button" className={`mo-sim__b es-${r}${p.sim === r ? ' es-on' : ''}`} onClick={() => onSim(p.jornada, p.sim === r ? null : r)} aria-pressed={p.sim === r}>{LETRA[r]}</button>
          ))}
        </span>
      )}
    </li>
  )
}

function Bloque({ b, onSim, actual }) {
  const pct = b.meta ? Math.min(100, (b.conSim / 12) * 100) : 0
  const est = ESTADO[b.estado]
  const conSimDistinto = b.conSim !== b.puntos
  return (
    <article className={`mo-bloque${actual ? ' es-actual' : ''} es-${est.cls || 'nada'}`}>
      <header className="mo-bloque__cab">
        <div>
          <h3>{b.final ? 'Final' : `Bloque ${b.n}`}</h3>
          <small>J{b.jornadas[0]}–J{b.jornadas[b.jornadas.length - 1]}</small>
        </div>
        <span className={`mo-estado mo-estado--${est.cls}`}>{actual && b.estado === 'en-juego' ? 'Ahora' : est.txt}</span>
      </header>
      {!b.final && (
        <div className="mo-bloque__marcador">
          <b>{b.puntos}</b><span>/ 12</span>
          {conSimDistinto && <em title="Con tu simulación">→ {b.conSim}</em>}
          <small>Meta {b.meta}</small>
        </div>
      )}
      {!b.final && (
        <div className="mo-barra" aria-hidden="true">
          <i className="mo-barra__real" style={{ width: `${(b.puntos / 12) * 100}%` }} />
          {conSimDistinto && <i className="mo-barra__sim" style={{ width: `${pct}%` }} />}
          <span className="mo-barra__meta" style={{ left: `${(b.meta / 12) * 100}%` }} />
        </div>
      )}
      <ul className="mo-partidos">{b.partidos.map(p => <Partido key={p.jornada} p={p} onSim={onSim} />)}</ul>
      {!b.final && b.cerrado && <p className="mo-bloque__pie">{b.conSim - b.meta >= 0 ? '✅' : '❌'} {signo(b.conSim - b.meta)} sobre la meta · colchón {signo(b.colchonTras)}</p>}
      {b.final && <p className="mo-bloque__pie">Las dos últimas jornadas quedan fuera de los bloques.</p>}
    </article>
  )
}

// Puntos acumulados reales (y simulados) frente al ritmo que marcan las metas.
function Grafica({ bloques }) {
  const W = 720, H = 300, P = { l: 40, r: 16, t: 16, b: 30 }
  const x = j => P.l + (j / JORNADAS) * (W - P.l - P.r)
  const y = v => H - P.b - (v / 90) * (H - P.t - P.b)
  const partidos = bloques.flatMap(b => b.partidos)
  let acu = 0, real = [[0, 0]], sim = []
  for (const p of partidos) {
    if (p.res) { acu += PUNTOS[p.res]; real.push([p.jornada, acu]) }
    else if (p.sim) { if (!sim.length) sim.push([p.jornada - 1, acu]); acu += PUNTOS[p.sim]; sim.push([p.jornada, acu]) }
    else break
  }
  let m = 0
  const meta = [[0, 0]]
  for (let n = 1; n <= BLOQUES; n++) { m += metaDe(n); meta.push([n * 4, m]) }
  const linea = pts => pts.map(([j, v], i) => `${i ? 'L' : 'M'}${x(j).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const ultimo = real[real.length - 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mo-grafica" role="img" aria-label="Puntos acumulados del Real Zaragoza frente a la meta de los microobjetivos">
      {[0, 20, 40, 60, 80].map(v => <g key={v}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="mo-grafica__rejilla" /><text x={P.l - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
      {[4, 8, 12, 16, 20, 24, 28, 32, 36].map(j => <text key={j} x={x(j)} y={H - 10} textAnchor="middle">J{j}</text>)}
      <path d={linea(meta)} className="mo-grafica__meta" />
      {sim.length > 1 && <path d={linea(sim)} className="mo-grafica__sim" />}
      <path d={linea(real)} className="mo-grafica__real" />
      {ultimo && <circle cx={x(ultimo[0])} cy={y(ultimo[1])} r="5" className="mo-grafica__punto" />}
    </svg>
  )
}

export default function Microobjetivos() {
  const [partidos, setPartidos] = useState(null)
  const [sim, setSim] = useState(leerSim)

  useEffect(() => {
    supabase.from('liga_calendario').select('jornada, fecha, equipo_local, equipo_visitante, goles_local, goles_visitante')
      .or(`equipo_local.eq."${RZ}",equipo_visitante.eq."${RZ}"`).order('jornada')
      .then(({ data }) => setPartidos((data || []).map(partidoRZ)))
  }, [])
  useEffect(() => { try { localStorage.setItem(CLAVE_SIM, JSON.stringify(sim)) } catch { /* sin almacenamiento */ } }, [sim])

  const r = useMemo(() => (partidos ? resumen(partidos, sim) : null), [partidos, sim])
  const simular = (j, v) => setSim(s => { const n = { ...s }; if (v) n[j] = v; else delete n[j]; return n })
  // Baja al bloque en juego y hace parpadear los botones V/E/D.
  const irASimular = () => {
    const el = document.querySelector('.mo-bloque.es-actual') || document.querySelector('.mo-bloques')
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    document.querySelector('.mo-bloques')?.classList.add('es-resaltar')
    setTimeout(() => document.querySelector('.mo-bloques')?.classList.remove('es-resaltar'), 2600)
  }
  const haySim = Object.keys(sim).some(j => partidos?.find(p => p.jornada === Number(j) && !p.res))
  const nec = r && necesita(r.actual)

  return (
    <div className="mo-page">
      <SEO title="Microobjetivos del Real Zaragoza: bloques de 4 partidos de Ibai Gómez | RZ Hub"
        description="Sigue en directo los microobjetivos de Ibai Gómez: la temporada del Real Zaragoza en bloques de 4 partidos con su meta de puntos, el colchón acumulado y un simulador de lo que queda."
        path="/microobjetivos" />
      <div className="mo-contenedor">
        <header className="mo-cabecera">
          <p className="mo-eyebrow">Real Zaragoza · Temporada 2026/27</p>
          <h1 className="mo-titulo">Los <span>microobjetivos</span> de Ibai</h1>
          <p className="mo-intro">Ibai Gómez divide la liga en bloques de 4 partidos con una meta de puntos en cada uno: <b>7 de 12</b> en los tres primeros y <b>8 de 12</b> desde el cuarto. Las dos últimas jornadas, aparte. Se actualiza sola con cada resultado.</p>
        </header>

        {!r ? <p className="mo-cargando">Cargando resultados…</p> : (
          <>
            <section className="mo-cifras">
              <div className={`mo-cifra mo-cifra--grande${r.colchonReal >= 0 ? ' es-pos' : ' es-neg'}`}>
                <b>{signo(r.colchonReal)}</b><span>Colchón sobre las metas</span>
              </div>
              <div className="mo-cifra"><b>{r.puntos}</b><span>Puntos en {r.jugados} partidos</span></div>
              <div className="mo-cifra"><b>{r.bloques.filter(b => !b.final && b.pendientes === 0 && b.puntos >= b.meta).length}/{r.bloques.filter(b => !b.final && b.pendientes === 0).length}</b><span>Bloques cumplidos</span></div>
              <div className="mo-cifra"><b>{r.proyeccion}</b><span>Puntos al final a este ritmo</span></div>
            </section>

            {r.actual && (
              <section className="mo-actual">
                <div className="mo-actual__texto">
                  <p className="mo-eyebrow">Bloque {r.actual.n} · ahora</p>
                  <h2>{r.actual.puntos} de {r.actual.meta} puntos</h2>
                  <p className="mo-actual__nec">{nec?.texto}{nec?.faltan > 0 && r.actual.pendientes ? ` en ${r.actual.pendientes === 1 ? 'el partido que queda' : `los ${r.actual.pendientes} partidos que quedan`}` : ''}.</p>
                  {r.actual.partidos.filter(p => !p.res).slice(0, 1).map(p => (
                    <p key={p.jornada} className="mo-actual__prox"><Escudo equipo={p.local ? RZ : p.rival} /> {p.local ? RZ : corto(p.rival)} - {p.local ? corto(p.rival) : RZ} <Escudo equipo={p.local ? p.rival : RZ} /></p>
                  ))}
                </div>
                <div className="mo-actual__dots">
                  {r.actual.partidos.map(p => <span key={p.jornada} className={`mo-dot es-${p.res || 'pend'}`} title={`J${p.jornada} ${corto(p.rival)}`}>{p.res ? `+${PUNTOS[p.res]}` : '?'}</span>)}
                </div>
              </section>
            )}

            <section className="mo-tarjeta">
              <h2 className="mo-tarjeta__titulo">Puntos acumulados vs. la meta</h2>
              <Grafica bloques={r.bloques} />
              <p className="mo-leyenda"><span className="l-real" /> Real Zaragoza <span className="l-meta" /> Ritmo de las metas {haySim && <><span className="l-sim" /> Tu simulación</>}</p>
            </section>

            <section className="mo-simulador">
              <div>
                <h2 className="mo-tarjeta__titulo">🎮 Simula lo que queda</h2>
                <p>Marca <b className="t-v">V</b>, <b className="t-e">E</b> o <b className="t-d">D</b> en los partidos que faltan y mira cómo quedan los bloques.</p>
              </div>
              <div className="mo-simulador__botones">
                <button type="button" className="mo-simulador__ir" onClick={irASimular}>🎮 Simula lo que queda ↓</button>
                {haySim && <button type="button" onClick={() => setSim({})}>Borrar</button>}
              </div>
              {haySim && (
                <p className="mo-simulador__res">Con tu simulación, el Real Zaragoza acabaría con <b>{r.totalConSim} puntos</b>{r.sinDecidir ? ` (y ${r.sinDecidir} partidos sin marcar)` : ''}.</p>
              )}
            </section>

            <section className="mo-bloques">
              {r.bloques.map(b => <Bloque key={b.n} b={b} onSim={simular} actual={r.actual?.n === b.n} />)}
            </section>

            <section className="mo-tarjeta">
              <h2 className="mo-tarjeta__titulo">Cómo funciona</h2>
              <ul className="mo-reglas">
                <li>🧩 <b>Bloques de 4 partidos:</b> el rendimiento se mide cada cuatro jornadas, no solo a largo plazo.</li>
                <li>📈 <b>De 7 a 8 puntos:</b> la meta empezó en 7 de 12 y subió a 8 de 12 por la evolución del juego, los resultados de los rivales y para ganar margen.</li>
                <li>🏁 <b>Final de temporada:</b> las jornadas 37 y 38 quedan fuera de los bloques.</li>
                <li>💰 <b>Colchón:</b> lo que el equipo lleva por encima (o por debajo) de la meta en los bloques ya cerrados.</li>
              </ul>
            </section>
          </>
        )}
      </div>
      <Footer />
    </div>
  )
}
