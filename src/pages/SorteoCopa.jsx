import { useEffect, useMemo, useRef, useState } from 'react'
import SEO from '../components/SEO'
import Footer from '../components/Footer'
import { useEscudo } from '../lib/escudos'
import { compartirCanvas, descargarCanvas } from '../lib/graficosComun'
import { ESCUDOS_SORTEO, generarImagenSorteo } from '../lib/graficoSorteoCopa'
import { CAT_DE, CATEGORIAS, RZ, sortear } from '../lib/sorteoCopa'
import './SorteoCopa.css'

// Simulador del sorteo de dieciseisavos de la Copa del Rey 2026-27
// (sorteo real: viernes 4/12/2026, 13:00, Las Rozas; partidos del 15 al 17/12).
// Reglas publicadas por la RFEF y la prensa:
// - Los 4 de la Supercopa juegan contra los 3 de Segunda RFEF y contra uno de
//   los 8 de Primera RFEF.
// - Los otros 7 de Primera RFEF contra 7 de los 9 de Primera; los 2 de
//   Primera que quedan, contra 2 de Segunda; los 6 de Segunda restantes, entre sí.
// - Partido único en el campo del de menor categoría; si son de la misma, en
//   el del primero que sale del bombo.

// Probabilidad de cada rival para un equipo (simulando muchos sorteos).
function probabilidades(equipo, n = 20000) {
  const cuenta = {}
  for (let i = 0; i < n; i++) {
    const c = sortear().find(x => x.local === equipo || x.visitante === equipo)
    const rival = c.local === equipo ? c.visitante : c.local
    const k = `${rival}|${c.local === equipo ? 'casa' : 'fuera'}`
    cuenta[k] = (cuenta[k] || 0) + 1
  }
  return Object.entries(cuenta).map(([k, v]) => { const [rival, sede] = k.split('|'); return { rival, sede, p: v / n } })
    .sort((a, b) => b.p - a.p || a.rival.localeCompare(b.rival))
}

function Escudo({ equipo, grande }) {
  const web = useEscudo(ESCUDOS_SORTEO[equipo] ? null : equipo)
  const src = ESCUDOS_SORTEO[equipo] || web
  const cls = `sorteo-escudo${grande ? ' sorteo-escudo--grande' : ''}`
  return src ? <img src={src} alt="" className={cls} loading="lazy" /> : <span className={`${cls} sorteo-escudo--vacio`}>{equipo[0]}</span>
}

function Cruce({ c, visible, destacado }) {
  return (
    <li className={`sorteo-cruce${visible ? ' es-visible' : ''}${destacado ? ' es-rz' : ''}`}>
      <span className="sorteo-cruce__equipo"><Escudo equipo={c.local} /><b>{c.local}</b></span>
      <span className="sorteo-cruce__vs">vs</span>
      <span className="sorteo-cruce__equipo sorteo-cruce__equipo--fuera"><b>{c.visitante}</b><Escudo equipo={c.visitante} /></span>
      <span className="sorteo-cruce__cat">{CATEGORIAS[CAT_DE[c.local]].nombre} · {CATEGORIAS[CAT_DE[c.visitante]].nombre}</span>
    </li>
  )
}

const pct = p => (p < 0.001 ? '<0,1 %' : `${(p * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`)

export default function SorteoCopa() {
  const [cruces, setCruces] = useState(null)
  const [visibles, setVisibles] = useState(0)
  const [equipo, setEquipo] = useState(RZ)
  const temporizador = useRef(null)

  const simular = rapido => {
    clearInterval(temporizador.current)
    const nuevos = sortear()
    // El cruce del Real Zaragoza, al final para darle emoción.
    const i = nuevos.findIndex(c => c.local === RZ || c.visitante === RZ)
    const orden = [...nuevos.filter((_, k) => k !== i), nuevos[i]]
    setCruces(orden)
    if (rapido) { setVisibles(orden.length); return }
    setVisibles(0)
    temporizador.current = setInterval(() => setVisibles(v => {
      if (v + 1 >= orden.length) clearInterval(temporizador.current)
      return v + 1
    }), 450)
  }
  useEffect(() => () => clearInterval(temporizador.current), [])

  const probs = useMemo(() => probabilidades(equipo), [equipo])
  const cruceRZ = cruces?.[cruces.length - 1]
  const rivalRZ = cruceRZ && (cruceRZ.local === RZ ? cruceRZ.visitante : cruceRZ.local)
  const terminado = cruces && visibles >= cruces.length
  const [generando, setGenerando] = useState(false)
  const imagen = async compartir => {
    setGenerando(true)
    const c = await generarImagenSorteo(cruces)
    const nombre = 'rzhub-sorteo-copa.jpg'
    await (compartir ? compartirCanvas(c, nombre) : descargarCanvas(c, nombre))
    setGenerando(false)
  }

  return (
    <div className="sorteo-page">
      <SEO title="Simulador del sorteo de la Copa del Rey | RZ Hub" description="Simula el sorteo de dieciseisavos de la Copa del Rey 2026-27 y descubre los posibles rivales del Real Zaragoza y de los 32 equipos, con sus probabilidades." path="/sorteo-copa" />
      <div className="sorteo-contenedor">
        <header className="sorteo-cabecera">
          <p className="sorteo-eyebrow">Copa del Rey · Dieciseisavos</p>
          <h1 className="sorteo-titulo">Simula el <span>sorteo</span></h1>
          <p className="sorteo-intro">32 equipos, 16 cruces a partido único del 15 al 17 de diciembre. Pulsa el botón y mira contra quién le toca al Real Zaragoza.</p>
        </header>

        <section className="sorteo-mando">
          <button type="button" className="sorteo-boton boton-dorado" onClick={() => simular(false)}>🎱 {cruces ? 'Volver a sortear' : 'Sortear'}</button>
          {cruces && !terminado && <button type="button" className="sorteo-boton sorteo-boton--ghost" onClick={() => setVisibles(cruces.length)}>Ver todo</button>}
        </section>

        {terminado && rivalRZ && (
          <section className="sorteo-rz">
            <p className="sorteo-eyebrow">El Real Zaragoza juega contra</p>
            <div className="sorteo-rz__cruce">
              <Escudo equipo={cruceRZ.local} grande /><span>{cruceRZ.local}</span>
              <em>vs</em>
              <span>{cruceRZ.visitante}</span><Escudo equipo={cruceRZ.visitante} grande />
            </div>
            <p className="sorteo-rz__nota">{cruceRZ.local === RZ ? '🏟️ En casa, en el Ibercaja Estadio' : '✈️ Fuera de casa'} · {CATEGORIAS[CAT_DE[rivalRZ]].nombre}</p>
            <div className="sorteo-mando sorteo-mando--centro">
              <button type="button" className="sorteo-boton boton-dorado" disabled={generando} onClick={() => imagen(true)}>📸 {generando ? 'Preparando…' : 'Compartir imagen'}</button>
              <button type="button" className="sorteo-boton sorteo-boton--ghost" disabled={generando} onClick={() => imagen(false)}>Descargar</button>
            </div>
          </section>
        )}

        {cruces && (
          <section className="sorteo-tarjeta">
            <h2 className="sorteo-tarjeta__titulo">Los 16 cruces</h2>
            <ol className="sorteo-cruces">
              {cruces.map((c, i) => <Cruce key={`${c.local}-${c.visitante}`} c={c} visible={i < visibles} destacado={c === cruceRZ} />)}
            </ol>
          </section>
        )}

        <section className="sorteo-tarjeta">
          <h2 className="sorteo-tarjeta__titulo">Posibles rivales</h2>
          <label className="sorteo-select">Equipo
            <select value={equipo} onChange={e => setEquipo(e.target.value)}>
              {Object.entries(CATEGORIAS).map(([k, d]) => (
                <optgroup key={k} label={d.nombre}>{d.equipos.map(e => <option key={e}>{e}</option>)}</optgroup>
              ))}
            </select>
          </label>
          <ul className="sorteo-probs">
            {probs.map(r => (
              <li key={`${r.rival}-${r.sede}`}>
                <Escudo equipo={r.rival} />
                <span className="sorteo-probs__nombre">{r.rival}<small>{CATEGORIAS[CAT_DE[r.rival]].nombre} · {r.sede === 'casa' ? 'en casa' : 'fuera'}</small></span>
                <span className="sorteo-probs__barra"><i style={{ width: `${Math.max(2, r.p * 100 / probs[0].p)}%` }} /></span>
                <b>{pct(r.p)}</b>
              </li>
            ))}
          </ul>
          <p className="sorteo-nota">Probabilidades calculadas simulando 20.000 sorteos con las reglas de la RFEF.</p>
        </section>

        <section className="sorteo-tarjeta">
          <h2 className="sorteo-tarjeta__titulo">Los bombos</h2>
          <div className="sorteo-bombos">
            {Object.entries(CATEGORIAS).map(([k, d]) => (
              <div key={k} className="sorteo-bombo">
                <h3>{d.nombre} <small>{d.equipos.length}</small></h3>
                <ul>{d.equipos.map(e => <li key={e} className={e === RZ ? 'es-rz' : ''}><Escudo equipo={e} />{e}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="sorteo-tarjeta">
          <h2 className="sorteo-tarjeta__titulo">Así funciona el sorteo</h2>
          <ul className="sorteo-reglas">
            <li>🏆 Los cuatro de la Supercopa se cruzan con los tres de Segunda RFEF y con uno de Primera RFEF.</li>
            <li>⚔️ Los otros siete de Primera RFEF, contra equipos de Primera. Los dos de Primera que sobran, contra dos de Segunda.</li>
            <li>🔁 Los seis de Segunda que quedan se enfrentan entre sí. No hay ningún Primera contra Primera.</li>
            <li>🏟️ Partido único en el campo del equipo de menor categoría. Si son de la misma, juega en casa el primero que sale del bombo.</li>
            <li>📅 Sorteo: viernes 4 de diciembre a las 13:00. Partidos: del 15 al 17 de diciembre.</li>
          </ul>
        </section>
      </div>
      <Footer />
    </div>
  )
}
