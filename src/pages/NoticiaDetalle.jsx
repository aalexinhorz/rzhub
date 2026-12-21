import { useParams, useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import PorraCTA from '../components/PorraCTA'
import CuerpoArticulo from '../components/CuerpoArticulo'
import { palabras } from '../lib/articuloFormato'
import { ESCUDO_ZARAGOZA, getEscudo } from '../lib/escudos'
import { competicionCorta, fechaCorta, horaMadrid, nombresPartido, slugPartido } from '../lib/partidoSeo'
import SEO, { SITE_URL, DEFAULT_OG_IMAGE } from '../components/SEO'
import { supabase } from '../hooks/useAuth'
import './NoticiaDetalle.css'
import { noticiaLegible } from '../lib/noticiaTweet'

// Admite youtube.com/watch?v=ID, youtu.be/ID y youtube.com/embed/ID.
function youtubeId(url) {
  if (!url) return null
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/)
  return m ? m[1] : null
}

// Mismo mapa de colores que Noticias.jsx (mantenerlo alineado ahí es
// más importante que evitar la duplicación de este objeto pequeño).
const COLOR_CATEGORIA = {
  'Última Hora': 'var(--rz-red)',
  Mercado: 'var(--rz-yellow)',
  'Real Zaragoza': 'var(--rz-blue-light)',
  Análisis: '#8b5cf6',
  Opinión: '#14b8a6',
  Previa: '#f97316',
  Crónica: 'var(--rz-green)',
}
const colorCategoria = (cat) => COLOR_CATEGORIA[cat] || 'var(--rz-text-muted)'

const escudo = n => (n === 'Real Zaragoza' ? ESCUDO_ZARAGOZA : getEscudo(n))
const fechaHora = iso => `${new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'Europe/Madrid' })}, ${horaMadrid(iso)}`
const hoyMadrid = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
const cuandoLateral = iso => (new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' }) === hoyMadrid() ? horaMadrid(iso) : new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Madrid' }))

// Goles del Real Zaragoza y del rival para la tarjeta de la foto: los del
// resumen de Flashscore (stats_equipo_partido) o, si no hay, los de la porra.
function golesDe(partido, fs) {
  if (Array.isArray(fs) && fs.length) return [...fs].sort((a, b) => parseInt(a.minuto) - parseInt(b.minuto)).map(g => `${g.propia ? 'En propia' : (g.nombre || '').replace(/^(.*?) ([A-Z][^ ]*\.)$/, '$2 $1').replace(/^([A-Z])[^ ]*\. /, '')} ${g.minuto || ''}`.trim())
  return partido.goleadores || []
}

function Compartir({ url, titulo }) {
  const [copiado, setCopiado] = useState(false)
  const t = encodeURIComponent(titulo), u = encodeURIComponent(url)
  const redes = [
    ['X', `https://x.com/intent/post?text=${t}&url=${u}`, 'M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.3zM17.7 20h1.7L7.4 3.9H5.6z'],
    ['WhatsApp', `https://wa.me/?text=${t}%20${u}`, 'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.6-.1 1.2z'],
    ['Telegram', `https://t.me/share/url?url=${u}&text=${t}`, 'M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3z'],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`, 'M14 8h3V4h-3c-2.8 0-4 1.8-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8.5c0-.3.2-.5.5-.5z'],
  ]
  return (
    <div className="art-compartir">
      {redes.map(([n, href, d]) => (
        <a key={n} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Compartir en ${n}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></a>
      ))}
      <button type="button" aria-label="Copiar enlace" onClick={() => navigator.clipboard?.writeText(url).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 1500) })}>
        {copiado ? '✓' : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0zM8.5 19a4 4 0 0 1-2.8-6.8l2.1-2.1a1 1 0 1 1 1.4 1.4l-2.1 2.1a2 2 0 0 0 2.8 2.8l2.1-2.1a1 1 0 1 1 1.4 1.4l-2.1 2.1A4 4 0 0 1 8.5 19zm7.4-5.2a1 1 0 0 1-.7-1.7l2.1-2.1a2 2 0 0 0-2.8-2.8l-2.1 2.1a1 1 0 1 1-1.4-1.4l2.1-2.1a4 4 0 0 1 5.6 5.6l-2.1 2.1a1 1 0 0 1-.7.3z" /></svg>}
      </button>
    </div>
  )
}

export default function NoticiaDetalle() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [extra, setExtra] = useState({ autor: null, partido: null, goles: null, ultimas: [] })

  useEffect(() => {
    setLoading(true)
    supabase
      .from('noticias')
      .select('*')
      .eq('slug', slug)
      .eq('publicada', true)
      .single()
      .then(({ data }) => { setPost(data ? noticiaLegible(data) : null); setLoading(false) })
  }, [slug])

  // Autor (foto), partido unido (resultado y goles) y últimas noticias.
  useEffect(() => {
    if (!post) return
    let activo = true
    Promise.all([
      post.autor_id ? supabase.from('profiles').select('name, username, avatar_url').eq('id', post.autor_id).maybeSingle() : { data: null },
      post.porra_partido_id ? supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, kickoff, finalizado, goles_zaragoza, goles_rival, goleadores').eq('id', post.porra_partido_id).maybeSingle() : { data: null },
      post.porra_partido_id ? supabase.from('stats_equipo_partido').select('goleadores').eq('porra_partido_id', post.porra_partido_id).maybeSingle() : { data: null },
      supabase.from('noticias').select('titulo, slug, created_at').eq('publicada', true).neq('id', post.id).order('created_at', { ascending: false }).limit(8),
    ]).then(([a, p, g, u]) => { if (activo) setExtra({ autor: a.data, partido: p.data, goles: g.data?.goleadores || null, ultimas: (u.data || []).map(noticiaLegible) }) })
    return () => { activo = false }
  }, [post])

  if (loading) return (
    <div className="noticia-detalle__state">
      <p>Cargando noticia…</p>
    </div>
  )

  if (!post) return (
    <div className="noticia-detalle__state">
      <SEO title="Noticia no encontrada | RZ Hub" description="Esta noticia no existe o ya no está publicada." noindex />
      <p>No se encontró la noticia.</p>
      <button className="rz-btn rz-btn--primary" onClick={() => navigate('/noticias')}>Volver a noticias</button>
    </div>
  )

  const ytId = youtubeId(post.video_url)
  const p = extra.partido
  const nombres = p ? nombresPartido(p) : null
  const golesPartido = p ? golesDe(p, extra.goles) : []
  const minutos = Math.max(1, Math.round(palabras(post.contenido) / 200))

  return (
    <div className="noticia-detalle-page">
      <SEO
        title={`${post.meta_titulo || post.titulo} | RZ Hub`}
        description={post.meta_descripcion || post.excerpt || post.titulo}
        path={`/noticias/${post.slug}`}
        image={post.og_imagen || post.imagen_url || DEFAULT_OG_IMAGE}
        type="article"
        // Tweets importados: contenido de terceros, fuera del índice (ver scripts/prerender-seo.mjs).
        noindex={post.slug?.startsWith('tweet-')}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            headline: post.titulo,
            description: post.excerpt || undefined,
            image: post.og_imagen || post.imagen_url || undefined,
            datePublished: post.created_at,
            dateModified: post.updated_at || post.created_at,
            author: post.autor ? { '@type': 'Person', name: post.autor } : undefined,
            articleSection: post.categoria || undefined,
            mainEntityOfPage: `${SITE_URL}/noticias/${post.slug}`,
            publisher: { '@type': 'Organization', name: 'RZ Hub', logo: { '@type': 'ImageObject', url: DEFAULT_OG_IMAGE } },
          },
          // VideoObject: es el tipo de datos estructurados que de verdad
          // puede darle a esta página una miniatura de vídeo en Google
          // (a diferencia de, por ejemplo, meter aggregateRating en un
          // jugador, que Google ni siquiera soporta como rich result).
          ytId && {
            '@context': 'https://schema.org',
            '@type': 'VideoObject',
            name: post.titulo,
            description: post.excerpt || post.meta_descripcion || post.titulo,
            thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
            uploadDate: post.created_at,
            embedUrl: `https://www.youtube.com/embed/${ytId}`,
            contentUrl: post.video_url,
          },
        ].filter(Boolean)}
      />

      <div className="art">
        <button className="noticia-detalle__back" onClick={() => navigate(-1)}>← Volver</button>

        <header className={`art-cabecera${post.imagen_url ? '' : ' art-cabecera--sin-foto'}`}>
          <div className="art-cabecera__texto">
            <span className="noticia-detalle__tag" style={{ '--tag-color': colorCategoria(post.categoria) }}>{post.categoria || 'Real Zaragoza'}</span>
            <h1 className="art-titulo">{post.titulo}</h1>
            {post.excerpt && <p className="art-entradilla">{post.excerpt}</p>}
            <p className="art-etiquetas">#RealZaragoza{p ? ` #${p.rival.replace(/\s+/g, '')}` : ''}{post.categoria ? ` #${post.categoria.replace(/\s+/g, '')}` : ''}</p>
          </div>
          {post.imagen_url && (
            <div className="art-foto">
              <img src={post.imagen_url} alt="" />
              {p?.finalizado && (
                <div className="art-foto__resultado">
                  <img src={escudo(nombres.local)} alt={nombres.local} />
                  <b>{nombres.zaragozaLocal ? p.goles_zaragoza : p.goles_rival}</b>
                  <ul>{golesPartido.slice(0, 5).map((g, i) => <li key={i}>{g}</li>)}</ul>
                  <b>{nombres.zaragozaLocal ? p.goles_rival : p.goles_zaragoza}</b>
                  <img src={escudo(nombres.visitante)} alt={nombres.visitante} />
                </div>
              )}
            </div>
          )}
        </header>

        <div className="art-barra">
          <div className="art-autor">
            {extra.autor?.avatar_url ? <img src={extra.autor.avatar_url} alt="" /> : <span className="art-autor__inicial">{(post.autor || 'R')[0].toUpperCase()}</span>}
            <div>
              <b>{extra.autor?.name || post.autor || 'RZ Hub'}</b>
              <span>{fechaHora(post.created_at)} · {minutos} min de lectura</span>
            </div>
          </div>
          <Compartir url={`${SITE_URL}/noticias/${post.slug}`} titulo={post.titulo} />
        </div>

        <div className="art-columnas">
          <article className="art-principal">
            {p && (
              <div className="art-partido">
                <p className="art-partido__eyebrow">{post.categoria === 'Previa' ? 'Previa del partido' : 'Crónica del partido'}</p>
                <div className="art-partido__marcador">
                  <span className="art-partido__equipo"><img src={escudo(nombres.local)} alt="" />{nombres.local}</span>
                  <b>{p.finalizado ? `${nombres.zaragozaLocal ? p.goles_zaragoza : p.goles_rival}-${nombres.zaragozaLocal ? p.goles_rival : p.goles_zaragoza}` : horaMadrid(p.kickoff)}</b>
                  <span className="art-partido__equipo art-partido__equipo--visitante">{nombres.visitante}<img src={escudo(nombres.visitante)} alt="" /></span>
                </div>
                <p className="art-partido__datos">{competicionCorta(p)} · {fechaCorta(p.kickoff)}</p>
                <p className="art-partido__datos">{p.finalizado ? 'Onces, estadísticas, notas de la afición y todos los datos del partido en su ficha.' : 'Onces probables, clasificación, predicción y todos los datos del partido en su ficha.'}</p>
                <Link to={`/partido/${slugPartido(p)}`} className="art-partido__boton">Ver el Vestuario Blanquillo →</Link>
              </div>
            )}

            <CuerpoArticulo texto={post.contenido} />

            {ytId && (
              <div className="noticia-detalle__video">
                <iframe
                  src={`https://www.youtube.com/embed/${ytId}`}
                  title={post.titulo}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}

            {post.notas_partido_id && (
              <Link to={`/notas/${post.notas_partido_id}`} className="noticia-detalle__notas-cta">
                Puntúa a los jugadores en Las Notas →
              </Link>
            )}
          </article>

          {extra.ultimas.length > 0 && (
            <aside className="art-ultimas">
              <h2>Últimas noticias</h2>
              <ol>
                {extra.ultimas.map(n => (
                  <li key={n.slug}><time>{cuandoLateral(n.created_at)}</time><Link to={`/noticias/${n.slug}`}>{n.titulo}</Link></li>
                ))}
              </ol>
              <Link to="/noticias" className="art-ultimas__todas">Ver todas las noticias →</Link>
            </aside>
          )}
        </div>
      </div>
      <PorraCTA />
    </div>
  )
}
