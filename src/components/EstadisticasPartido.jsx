import { useState } from 'react'
import './EstadisticasPartido.css'

// Pestaña "Estadísticas" del Vestuario Blanquillo: las de equipo de
// Flashscore (stats_equipo_partido.periodos, guardadas por
// scripts/flashscore-stats.mjs), del partido entero o de cada parte.
const PERIODOS = [['partido', 'Partido'], ['primera', '1.ª parte'], ['segunda', '2.ª parte']]

// "82% (364/444)" → 82; "1.07" → 1.07
const numero = v => {
  const m = String(v || '').match(/-?\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : 0
}
// En los decimales, coma: "1.07" → "1,07".
const bonito = v => String(v || '–').replace(/(\d)\.(\d)/g, '$1,$2')

function Fila({ s, zaragozaLocal }) {
  const [izq, der] = zaragozaLocal ? [s.rz, s.rival] : [s.rival, s.rz]
  const a = numero(izq), b = numero(der)
  const total = a + b
  const pctIzq = total ? (a / total) * 100 : 50
  return (
    <li className="ep-fila">
      <div className="ep-fila__valores">
        <span className={a > b ? 'es-mejor' : ''}>{bonito(izq)}</span>
        <span className="ep-fila__etiqueta">{s.etiqueta}</span>
        <span className={b > a ? 'es-mejor' : ''}>{bonito(der)}</span>
      </div>
      <div className="ep-barra" aria-hidden="true">
        <i className={zaragozaLocal ? 'es-rz' : 'es-rival'} style={{ width: `${total ? pctIzq : 0}%` }} />
        <i className={zaragozaLocal ? 'es-rival' : 'es-rz'} style={{ width: `${total ? 100 - pctIzq : 0}%` }} />
      </div>
    </li>
  )
}

export default function EstadisticasPartido({ periodos, local, visitante, zaragozaLocal, escudoLocal, escudoVisitante }) {
  const [periodo, setPeriodo] = useState('partido')
  const filas = periodos[periodo] || periodos.partido || []
  const secciones = []
  for (const s of filas) {
    let sec = secciones.find(x => x.nombre === s.seccion)
    if (!sec) secciones.push(sec = { nombre: s.seccion, filas: [] })
    sec.filas.push(s)
  }

  return (
    <div className="ep">
      <div className="ep-cabecera">
        <div className="ep-equipo">
          {escudoLocal && <img src={escudoLocal} alt="" width="32" height="32" />}
          <span>{local}</span>
        </div>
        <div className="ep-periodos" role="tablist">
          {PERIODOS.filter(([k]) => periodos[k]).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={periodo === k} className={periodo === k ? 'is-active' : ''} onClick={() => setPeriodo(k)}>{label}</button>
          ))}
        </div>
        <div className="ep-equipo ep-equipo--der">
          <span>{visitante}</span>
          {escudoVisitante && <img src={escudoVisitante} alt="" width="32" height="32" />}
        </div>
      </div>

      {secciones.map(sec => (
        <section key={sec.nombre} className="ep-seccion">
          <h3 className="mc-subtitulo">{sec.nombre}</h3>
          <ul>{sec.filas.map(s => <Fila key={s.etiqueta} s={s} zaragozaLocal={zaragozaLocal} />)}</ul>
        </section>
      ))}
      <p className="ep-fuente">Datos: Flashscore</p>
    </div>
  )
}
