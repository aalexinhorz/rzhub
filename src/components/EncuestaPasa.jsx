import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../hooks/useAuth'
import './EncuestaPasa.css'

// Encuesta de un clic, sin registro: "¿Pasa el Real Zaragoza?" en las
// eliminatorias de Copa. Un voto por navegador (localStorage); el recuento
// sale de la función encuesta_resultado.
const clave = id => `encuesta_pasa_${id}`
const leer = id => { try { return localStorage.getItem(clave(id)) } catch { return null } }

export default function EncuestaPasa({ partidoId, rival }) {
  const [voto, setVoto] = useState(() => leer(partidoId))
  const [res, setRes] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const cargar = () => supabase.rpc('encuesta_resultado', { pid: partidoId }).then(({ data }) => {
    const r = data?.[0]; if (r) setRes({ si: Number(r.si), no: Number(r.no) })
  })
  useEffect(() => { if (voto) cargar() }, [voto, partidoId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function votar(v) {
    if (enviando || voto) return
    setEnviando(true)
    const { error } = await supabase.from('encuesta_votos').insert({ partido_id: partidoId, voto: v })
    setEnviando(false)
    if (error) return
    try { localStorage.setItem(clave(partidoId), v) } catch { /* sin almacenamiento */ }
    setVoto(v)
  }

  const total = res ? res.si + res.no : 0
  const pct = n => (total ? Math.round((n / total) * 100) : 0)

  return (
    <section className="encuesta-pasa" aria-label="Encuesta">
      <p className="encuesta-pasa__ante">Encuesta · un clic, sin registro</p>
      <h3 className="encuesta-pasa__pregunta">¿Elimina el Real Zaragoza al {rival}?</h3>
      {!voto ? (
        <div className="encuesta-pasa__botones">
          <button type="button" disabled={enviando} onClick={() => votar('si')}>Sí, pasamos</button>
          <button type="button" disabled={enviando} onClick={() => votar('no')}>No, pasa el {rival}</button>
        </div>
      ) : (
        <div className="encuesta-pasa__resultado">
          {[['si', 'Pasa el Real Zaragoza'], ['no', `Pasa el ${rival}`]].map(([k, txt]) => (
            <div key={k} className={`encuesta-pasa__barra${voto === k ? ' is-mio' : ''}`}>
              <span className="encuesta-pasa__relleno" style={{ width: `${res ? pct(res[k]) : 0}%` }} />
              <span className="encuesta-pasa__txt">{txt}{voto === k ? ' · tu voto' : ''}</span>
              <span className="encuesta-pasa__pct">{res ? `${pct(res[k])} %` : '…'}</span>
            </div>
          ))}
          <p className="encuesta-pasa__total">{total ? `${total} ${total === 1 ? 'voto' : 'votos'}` : ''} · <Link to="/porra">¿Y el resultado exacto? Hazlo en la Porra →</Link></p>
        </div>
      )}
    </section>
  )
}
