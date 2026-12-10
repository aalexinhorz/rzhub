import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SEO, { SITE_URL } from '../components/SEO'
import Footer from '../components/Footer'
import { supabase } from '../hooks/useAuth'
import { DURACION_PARTIDO_MS } from '../lib/reglasPartido'
import { ESCUDO_ZARAGOZA, useEscudo } from '../lib/escudos'
import { slugPartido, nombresPartido, fechaLarga, horaMadrid, competicionCorta } from '../lib/partidoSeo'
import { preguntasProximoPartido, seoDondeVer } from '../lib/seoPaginas'
import './DondeVer.css'

// /donde-ver → el próximo partido; /donde-ver/:slug → un partido concreto.
// Responde rápido a lo que más se busca: canal, hora y estadio.
export default function DondeVer() {
  const { slug } = useParams()
  const [estado, setEstado] = useState({ cargando: true })

  useEffect(() => {
    let activo = true
    Promise.all([
      supabase.from('porra_partidos').select('rival, sede, kickoff, jornada, competicion, tv, finalizado').not('kickoff', 'is', null).order('kickoff'),
      supabase.from('rivales').select('nombre, estadio'),
    ]).then(([{ data: ps }, { data: rs }]) => {
      if (!activo) return
      const lista = ps || []
      const p = slug
        ? lista.find(x => slugPartido(x) === slug)
        : lista.find(x => new Date(x.kickoff).getTime() > Date.now() - DURACION_PARTIDO_MS)
      const estadio = (rs || []).find(r => r.nombre === p?.rival)?.estadio
      setEstado({ cargando: false, p, estadio })
    })
    return () => { activo = false }
  }, [slug])

  const { cargando, p, estadio } = estado
  const escudoRival = useEscudo(p?.rival)
  if (cargando) return <div className="donde-ver" />
  if (!p) return (
    <div className="donde-ver"><SEO title="Partido no encontrado | RZ Hub" description="No hemos encontrado este partido." noindex />
      <p className="donde-ver__vacio">No hemos encontrado este partido. <Link to="/calendario">Ver el calendario</Link></p></div>
  )

  const { local, visitante, zaragozaLocal } = nombresPartido(p)
  const seo = seoDondeVer(p)
  const preguntas = preguntasProximoPartido(p, estadio)
  const ruta = `/donde-ver/${slugPartido(p)}`
  const escudoL = zaragozaLocal ? ESCUDO_ZARAGOZA : escudoRival
  const escudoV = zaragozaLocal ? escudoRival : ESCUDO_ZARAGOZA

  return (
    <div className="donde-ver">
      <SEO title={seo.title} description={seo.description} keywords={seo.keywords} path={ruta}
        jsonLd={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: preguntas.map(x => ({ '@type': 'Question', name: x.pregunta, acceptedAnswer: { '@type': 'Answer', text: x.respuesta } })) }} />
      <main className="donde-ver__cont">
        <p className="donde-ver__ante">{competicionCorta(p)}</p>
        <h1 className="donde-ver__h1">Dónde ver el {local} - {visitante}</h1>
        <div className="donde-ver__equipos">
          {escudoL && <img src={escudoL} alt="" />}<span>vs</span>{escudoV && <img src={escudoV} alt="" />}
        </div>
        <div className="donde-ver__datos">
          <div><span>Canal</span><strong>{p.tv || 'Por confirmar'}</strong></div>
          <div><span>Hora</span><strong>{horaMadrid(p.kickoff)}</strong></div>
          <div><span>Día</span><strong>{fechaLarga(p.kickoff)}</strong></div>
        </div>
        {preguntas.map(x => (
          <section key={x.pregunta} className="donde-ver__faq"><h2>{x.pregunta}</h2><p>{x.respuesta}</p></section>
        ))}
        <div className="donde-ver__ctas">
          <Link to={`/partido/${slugPartido(p)}`} className="donde-ver__cta">Previa, once probable e historial →</Link>
          {!p.finalizado && <Link to="/porra" className="donde-ver__cta donde-ver__cta--sec">Haz tu pronóstico en la Porra</Link>}
          <Link to="/avisos" className="donde-ver__cta donde-ver__cta--sec">Activa los avisos del partido</Link>
        </div>
        <p className="donde-ver__nota">Horario peninsular. Lo actualizamos si cambia la hora o el canal. <a href={`${SITE_URL}/calendario`}>Calendario completo del Real Zaragoza</a>.</p>
      </main>
      <Footer />
    </div>
  )
}
