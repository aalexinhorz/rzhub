import { useState } from 'react'
import { ESPERADOS, simular, simularUno } from '../lib/simuladorPartido'
import './SimuladorPartido.css'

// Simulador del partido de Copa (Vestuario Blanquillo, pestaña Previa):
// 50.000 partidos con el método de Monte Carlo y un botón para jugar uno.
const N = 50000
const pct = x => `${(x * 100).toFixed(1).replace('.', ',')} %`

export default function SimuladorPartido({ rival }) {
  const params = ESPERADOS[rival]
  const [res, setRes] = useState(null)
  const [uno, setUno] = useState(null)
  const [calculando, setCalculando] = useState(false)
  if (!params) return null

  const lanzar = () => {
    setCalculando(true)
    // Un respiro para que se pinte el "Simulando…" antes del cálculo.
    setTimeout(() => { setRes(simular(params, N)); setCalculando(false) }, 30)
  }

  const textoUno = r => {
    if (r.fase === '90') return `${r.rz}-${r.rival}`
    if (r.fase === 'prorroga') return `${r.prorroga.rz}-${r.prorroga.rival} en la prórroga`
    return `${r.prorroga.rz}-${r.prorroga.rival} y penaltis`
  }

  return (
    <section className="sim-partido">
      <h3 className="sim-partido__titulo">🎲 Simulador del partido</h3>
      <p className="sim-partido__intro">
        Jugamos el Real Zaragoza - {rival} <b>{N.toLocaleString('es-ES')} veces</b> con el método de Monte Carlo: goles al azar según lo que esperamos que marque cada equipo, prórroga si hay empate y, si sigue igual, penaltis.
      </p>

      <div className="sim-partido__botones">
        <button type="button" className="sim-partido__boton" onClick={lanzar} disabled={calculando}>
          {calculando ? 'Simulando…' : res ? 'Volver a simular' : `Simular ${N.toLocaleString('es-ES')} partidos`}
        </button>
        <button type="button" className="sim-partido__boton sim-partido__boton--sec" onClick={() => setUno(simularUno(params))}>Jugar uno</button>
      </div>

      {uno && (
        <p className={`sim-partido__uno${uno.pasaRz ? ' es-pasa' : ''}`}>
          Real Zaragoza <b>{textoUno(uno)}</b> {rival} · {uno.pasaRz ? '¡El Real Zaragoza pasa! 🦁' : `Pasa el ${rival}`}
        </p>
      )}

      {res && (
        <>
          <div className="sim-partido__pasa">
            <span className="sim-partido__pasa-num">{pct(res.pasa)}</span>
            <span>de las veces <b>el Real Zaragoza pasa</b> a la siguiente ronda</span>
          </div>

          <div className="sim-partido__cifras">
            <div><b>{pct(res.v)}</b><span>Gana en 90'</span></div>
            <div><b>{pct(res.e)}</b><span>Empate en 90'</span></div>
            <div><b>{pct(res.d)}</b><span>Pierde en 90'</span></div>
            <div><b>{pct(res.prorroga)}</b><span>Hay prórroga</span></div>
            <div><b>{pct(res.penaltis)}</b><span>Hay penaltis</span></div>
            <div><b>{res.golesRz.toFixed(2).replace('.', ',')} - {res.golesRival.toFixed(2).replace('.', ',')}</b><span>Goles de media</span></div>
          </div>

          <h4 className="sim-partido__sub">Resultados más repetidos (90')</h4>
          <ul className="sim-partido__marcadores">
            {res.marcadores.map(({ m, p }) => (
              <li key={m}>
                <span className="sim-partido__marcador">{m}</span>
                <span className="sim-partido__barra"><i style={{ width: `${(p / res.marcadores[0].p) * 100}%` }} /></span>
                <span className="sim-partido__pct">{pct(p)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="sim-partido__nota">
        Goles esperados: Real Zaragoza {String(params.rz).replace('.', ',')} y {rival} {String(params.rival).replace('.', ',')}. Salen del consenso de los pronósticos, que ya tienen en cuenta la forma de los dos equipos, las bajas, las rotaciones y el Ibercaja Estadio lleno. Es un juego: el fútbol no entiende de simulaciones.
      </p>
    </section>
  )
}
