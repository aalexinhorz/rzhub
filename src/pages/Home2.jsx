import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SEO, { SITE_URL, DEFAULT_OG_IMAGE } from '../components/SEO'
import useAuth from '../hooks/useAuth'
import HomeBanners from '../components/HomeBanners'
import HeroSection from '../components/HeroSection'
import ToolsSection from '../components/ToolsSection'
import NoticiasHome from '../components/NoticiasHome'
import CommunitySection from '../components/CommunitySection'
import EditorialSection from '../components/EditorialSection'
import CalendarSection from '../components/CalendarSection'
import DevlogSection from '../components/DevlogSection'
import Footer from '../components/Footer'
import VestuarioDestacado from '../components/home2/VestuarioDestacado'
import ZaragozleCard from '../components/home2/ZaragozleCard'
import PizarraMini from '../components/home2/PizarraMini'
import ClasificacionWidget from '../components/home2/ClasificacionWidget'
import VideosCanales from '../components/home2/VideosCanales'
import AccesosRapidos from '../components/home2/AccesosRapidos'
import FinDeSemana from '../components/home2/FinDeSemana'
import '../components/home2/Home2.css'

function FinalCTA() {
  const { user, signInWithGoogle } = useAuth()
  if (user) return null
  return (
    <section style={{
      background: "linear-gradient(180deg, rgba(4, 18, 46, .94) 0%, rgba(7, 35, 88, .90) 35%, rgba(10, 68, 145, .82) 65%, rgba(4, 18, 46, .95) 100%), url('/images/estadio-comunidad.webp') center center / cover no-repeat",
      padding: 'var(--space-20) 0',
      textAlign: 'center',
    }}>
      <div className="rz-container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
          <img src="/LOGO_RZHUB.webp" alt="RZ Hub" style={{ height: 40 }} />
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(40px, 8vw, 72px)', fontWeight: 700, letterSpacing: '0.02em', textTransform: 'uppercase', lineHeight: 0.95, marginBottom: 'var(--space-4)' }}>
          ¿Listo para vivir la<br />temporada como nunca?
        </h2>
        <p style={{ fontSize: 'var(--text-md)', color: 'rgba(255,255,255,0.60)', marginBottom: 'var(--space-8)' }}>
          Crea tu cuenta gratis y únete a cientos de zaragocistas.
        </p>
        <button onClick={signInWithGoogle} className="rz-btn rz-btn--primary rz-btn--lg">
          Regístrate gratis →
        </button>
      </div>
    </section>
  )
}

function CabeceraSeccion({ eyebrow, titulo, accion }) {
  return (
    <div className="h2-seccion__cabecera">
      <div>
        <p className="h2-seccion__eyebrow">{eyebrow}</p>
        <h2 className="h2-seccion__titulo">{titulo}</h2>
      </div>
      {accion}
    </div>
  )
}

const PESTANAS_JUEGA = [
  { id: 'h2-zaragozle', label: 'Zaragozle' },
  { id: 'h2-pizarra', label: 'Pizarra' },
  { id: 'h2-clasificacion', label: 'Clasificación' },
]

// En móvil las tres tarjetas van en un carrusel deslizable con pestañas
// arriba (en vez de apiladas, que alargaba muchísimo la página); en
// escritorio es una rejilla normal y las pestañas no se ven.
function JuegaCarrusel() {
  const pista = useRef(null)
  const [activa, setActiva] = useState(PESTANAS_JUEGA[0].id)

  function alDeslizar() {
    const el = pista.current
    if (!el) return
    const centro = el.scrollLeft + el.clientWidth / 2
    let mejor = PESTANAS_JUEGA[0].id
    let distancia = Infinity
    for (const { id } of PESTANAS_JUEGA) {
      const item = document.getElementById(id)
      if (!item) continue
      const d = Math.abs(item.offsetLeft + item.offsetWidth / 2 - centro)
      if (d < distancia) { distancia = d; mejor = id }
    }
    setActiva(mejor)
  }

  function ir(id) {
    const item = document.getElementById(id)
    if (item && pista.current) pista.current.scrollTo({ left: item.offsetLeft - pista.current.offsetLeft, behavior: 'smooth' })
    setActiva(id)
  }

  return (
    <>
      <div className="h2-chips" role="tablist" aria-label="Juega y sigue la liga">
        {PESTANAS_JUEGA.map(t => (
          <button key={t.id} type="button" role="tab" aria-selected={activa === t.id} className={`h2-chip${activa === t.id ? ' is-active' : ''}`} onClick={() => ir(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="h2-rejilla" ref={pista} onScroll={alDeslizar}>
        <div className="h2-rejilla__item" id="h2-zaragozle"><ZaragozleCard /></div>
        <div className="h2-rejilla__item" id="h2-pizarra"><PizarraMini /></div>
        <div className="h2-rejilla__item h2-rejilla__item--tabla" id="h2-clasificacion"><ClasificacionWidget /></div>
      </div>
    </>
  )
}

// Home principal ("/"), más interactiva: Vestuario Blanquillo como protagonista,
// portada con Lineup y Porra (sin cambios), juegos y clasificación, vídeos
// de los canales y, debajo, todo lo que ya tenía la home anterior.
export default function Home2() {
  const navigate = useNavigate()

  return (
    <div className="h2-pagina">
      <SEO
        title="RZ Hub | La plataforma fan del Real Zaragoza 26/27"
        description="Todo sobre el Real Zaragoza en un solo sitio: Vestuario Blanquillo, alineación, porra, clasificación de Primera Federación, Zaragozle, vídeos y noticias."
        keywords="Real Zaragoza, RZ Hub, Vestuario Blanquillo, porra Real Zaragoza, alineación Real Zaragoza, clasificación Primera Federación, notas Real Zaragoza, Zaragozle, La Romareda, 1ª RFEF"
        path="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'RZ Hub',
          alternateName: 'RZ Hub | Real Zaragoza',
          url: SITE_URL,
          description: 'La plataforma fan del Real Zaragoza: Vestuario Blanquillo, alineaciones, porra, clasificación, notas de la afición, noticias y comunidad zaragocista.',
          inLanguage: 'es-ES',
          publisher: { '@type': 'Organization', name: 'RZ Hub', logo: { '@type': 'ImageObject', url: DEFAULT_OG_IMAGE } },
        }}
      />

      <HomeBanners />

      <div className="h2-banda h2-banda--azul">
        <div className="h2-contenedor">
          <VestuarioDestacado />
          <AccesosRapidos />
        </div>
      </div>

      <HeroSection compacto />

      <FinDeSemana />

      <section className="h2-seccion">
        <div className="h2-contenedor">
          <CabeceraSeccion eyebrow="Cada día, algo nuevo" titulo="Juega y sigue la liga" />
          <JuegaCarrusel />
        </div>
      </section>

      <section className="h2-seccion h2-seccion--oscura" id="h2-videos">
        <div className="h2-contenedor">
          <CabeceraSeccion
            eyebrow="Previas, post partidos y directos"
            titulo="Vídeos zaragocistas"
            accion={<button type="button" className="h2-boton h2-boton--texto" onClick={() => navigate('/videos')}>Todos los vídeos →</button>}
          />
          <VideosCanales />
        </div>
      </section>

      <ToolsSection />

      <EditorialSection>
        <NoticiasHome />
        <CommunitySection />
        <CalendarSection />
      </EditorialSection>

      <FinalCTA />

      <DevlogSection />

      <Footer />
    </div>
  )
}
