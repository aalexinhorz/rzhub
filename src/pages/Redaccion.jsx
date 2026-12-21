import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import CuerpoArticulo from '../components/CuerpoArticulo'
import '../pages/NoticiaDetalle.css'
import { supabase } from '../hooks/useAuth'
import SEO from '../components/SEO'
import './Redaccion.css'

// Categorías que van unidas a un partido (salen en su Vestuario Blanquillo).
const CON_PARTIDO = ['Previa', 'Crónica']
const nombrePartido = p => (p.sede === 'local' ? `Real Zaragoza - ${p.rival}` : `${p.rival} - Real Zaragoza`)
const fechaPartido = p => new Date(p.kickoff).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' })

function generarSlug(titulo) {
  return titulo
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .substring(0, 80)
}

export default function Redaccion() {
  const { user, profile, loading } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const slugEditadoManualmente = useRef(false)
  const [noticias, setNoticias] = useState([])
  const [vista, setVista] = useState('lista')
  const [editando, setEditando] = useState(null)
  const [titulo, setTitulo] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [contenido, setContenido] = useState('')
  const [imagenUrl, setImagenUrl] = useState('')
  const [imagenFile, setImagenFile] = useState(null)
  const [imagenPreview, setImagenPreview] = useState('')
  const [subiendoImagen, setSubiendoImagen] = useState(false)
  const [categoria, setCategoria] = useState('Real Zaragoza')
  const [, setPublicada] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [slugPersonalizado, setSlugPersonalizado] = useState('')
  const [metaTitulo, setMetaTitulo] = useState('')
  const [metaDescripcion, setMetaDescripcion] = useState('')
  const [ogImagen, setOgImagen] = useState('')
  const [seoAbierto, setSeoAbierto] = useState(false)
  // Partido al que va unida una previa o una crónica (sale en su Vestuario Blanquillo).
  const [partidoId, setPartidoId] = useState('')
  const [partidos, setPartidos] = useState([])
  // Barra de formato del contenido (negrita, cita, subtítulo, imagen) y vista previa.
  const cuerpoRef = useRef(null)
  const imagenCuerpoRef = useRef(null)
  const [vistaPrevia, setVistaPrevia] = useState(false)
  const [subiendoCuerpo, setSubiendoCuerpo] = useState(false)

  useEffect(() => {
    if (loading) return
    if (!user) { navigate('/'); return }
    if (profile !== null && !profile.es_redactor) { navigate('/'); return }
  }, [user, profile, loading])

  useEffect(() => {
    if (user && profile?.es_redactor) fetchNoticias()
  }, [user, profile])

  useEffect(() => {
    if (!user || !profile?.es_redactor) return
    supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, kickoff, finalizado, goles_zaragoza, goles_rival').order('kickoff')
      .then(({ data }) => setPartidos(data || []))
  }, [user, profile])

  useEffect(() => {
    if (!editando && !slugEditadoManualmente.current) {
      setSlugPersonalizado(generarSlug(titulo))
    }
  }, [titulo])

  async function fetchNoticias() {
    const { data } = await supabase
      .from('noticias')
      .select('*')
      .eq('autor_id', user.id)
      .order('created_at', { ascending: false })
    setNoticias(data || [])
  }

  function nuevaNoticia() {
    setEditando(null)
    setTitulo('')
    setExcerpt('')
    setContenido('')
    setImagenUrl('')
    setImagenFile(null)
    setImagenPreview('')
    setCategoria('Real Zaragoza')
    setPublicada(false)
    setSlugPersonalizado('')
    setMetaTitulo('')
    setMetaDescripcion('')
    setOgImagen('')
    setSeoAbierto(false)
    setPartidoId('')
    slugEditadoManualmente.current = false
    setVista('editor')
  }

  function editarNoticia(noticia) {
    setEditando(noticia)
    setTitulo(noticia.titulo)
    setExcerpt(noticia.excerpt || '')
    setContenido(noticia.contenido || '')
    setImagenUrl(noticia.imagen_url || '')
    setImagenFile(null)
    setImagenPreview(noticia.imagen_url || '')
    setCategoria(noticia.categoria || 'Real Zaragoza')
    setPublicada(noticia.publicada || false)
    setSlugPersonalizado(noticia.slug || '')
    setMetaTitulo(noticia.meta_titulo || '')
    setMetaDescripcion(noticia.meta_descripcion || '')
    setOgImagen(noticia.og_imagen || '')
    setSeoAbierto(false)
    setPartidoId(noticia.porra_partido_id || '')
    slugEditadoManualmente.current = true
    setVista('editor')
  }

  function handleSlugManual(e) {
    slugEditadoManualmente.current = true
    setSlugPersonalizado(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''))
  }

  function handleImagenFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setImagenFile(file)
    setImagenPreview(URL.createObjectURL(file))
    setImagenUrl('')
  }

  async function subirImagen() {
    if (!imagenFile) return imagenUrl
    setSubiendoImagen(true)
    const ext = imagenFile.name.split('.').pop()
    const path = `${user.id}/${Date.now()}.${ext}`
    const { error } = await supabase.storage
      .from('noticias-imagenes')
      .upload(path, imagenFile, { upsert: true })
    if (error) {
      setMensaje('Error al subir imagen: ' + error.message)
      setSubiendoImagen(false)
      return null
    }
    const { data: urlData } = supabase.storage.from('noticias-imagenes').getPublicUrl(path)
    setSubiendoImagen(false)
    return urlData.publicUrl
  }

  // Pone **…** alrededor de lo seleccionado (o deja el cursor dentro).
  function envolver(marca) {
    const ta = cuerpoRef.current
    if (!ta) return
    const { selectionStart: a, selectionEnd: b } = ta
    const sel = contenido.slice(a, b) || 'texto'
    const nuevo = contenido.slice(0, a) + marca + sel + marca + contenido.slice(b)
    setContenido(nuevo)
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(a + marca.length, a + marca.length + sel.length) })
  }
  // Pone "> " o "## " al principio de la línea (o líneas) del cursor.
  function alInicio(prefijo) {
    const ta = cuerpoRef.current
    if (!ta) return
    const { selectionStart: a, selectionEnd: b } = ta
    const ini = contenido.lastIndexOf('\n', a - 1) + 1
    const trozo = contenido.slice(ini, b).split('\n').map(l => (l.startsWith(prefijo) ? l.slice(prefijo.length) : prefijo + l.replace(/^(> |## )/, ''))).join('\n')
    setContenido(contenido.slice(0, ini) + trozo + contenido.slice(b))
    requestAnimationFrame(() => ta.focus())
  }
  // Sube una imagen y la mete en su propia línea donde esté el cursor.
  async function imagenEnCuerpo(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setSubiendoCuerpo(true)
    const path = `${user.id}/cuerpo-${Date.now()}.${f.name.split('.').pop()}`
    const { error } = await supabase.storage.from('noticias-imagenes').upload(path, f, { upsert: true })
    setSubiendoCuerpo(false)
    if (error) { setMensaje('Error al subir imagen: ' + error.message); return }
    const url = supabase.storage.from('noticias-imagenes').getPublicUrl(path).data.publicUrl
    const pos = cuerpoRef.current?.selectionStart ?? contenido.length
    const linea = `\n\n![](${url})\n\n`
    setContenido((contenido.slice(0, pos) + linea + contenido.slice(pos)).replace(/\n{3,}/g, '\n\n'))
  }

  async function guardar(pub) {
    if (!titulo.trim()) { setMensaje('El título es obligatorio'); return }
    if (pub && CON_PARTIDO.includes(categoria) && !partidoId) { setMensaje(`Elige el partido de la ${categoria.toLowerCase()}: es obligatorio para que salga en su Vestuario Blanquillo`); return }
    setGuardando(true)
    setMensaje('')

    let urlFinal = imagenUrl
    if (imagenFile) {
      urlFinal = await subirImagen()
      if (!urlFinal) { setGuardando(false); return }
    }

    const slugFinal = slugPersonalizado.trim() || (editando?.slug || generarSlug(titulo) + '-' + Date.now())

    const datos = {
      titulo: titulo.trim(),
      slug: slugFinal,
      excerpt: excerpt.trim(),
      contenido: contenido.trim(),
      imagen_url: urlFinal,
      categoria: categoria.trim(),
      autor: profile?.username || profile?.name || user.email,
      autor_id: user.id,
      publicada: pub,
      meta_titulo: metaTitulo.trim() || titulo.trim(),
      meta_descripcion: metaDescripcion.trim() || excerpt.trim(),
      og_imagen: ogImagen.trim() || urlFinal,
      porra_partido_id: CON_PARTIDO.includes(categoria) && partidoId ? partidoId : null,
      updated_at: new Date().toISOString(),
    }

    let error
    if (editando) {
      const res = await supabase.from('noticias').update(datos).eq('id', editando.id)
      error = res.error
    } else {
      const res = await supabase.from('noticias').insert(datos)
      error = res.error
    }
    if (error) {
      setMensaje('Error al guardar: ' + error.message)
    } else {
      setMensaje(pub ? '✅ Noticia publicada' : '✅ Borrador guardado')
      await fetchNoticias()
      setTimeout(() => { setMensaje(''); setVista('lista') }, 1500)
    }
    setGuardando(false)
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar esta noticia?')) return
    await supabase.from('noticias').delete().eq('id', id)
    fetchNoticias()
  }

  // Al elegir Previa o Crónica sin partido, el que toca: el próximo o el último jugado.
  function cambiarCategoria(c) {
    setCategoria(c)
    if (!CON_PARTIDO.includes(c) || partidoId) return
    const ahora = Date.now()
    const proximo = partidos.find(p => !p.finalizado && Date.parse(p.kickoff) > ahora - 3 * 3600_000)
    const ultimo = [...partidos].reverse().find(p => p.finalizado)
    const elegido = c === 'Previa' ? proximo : ultimo
    if (elegido) setPartidoId(elegido.id)
  }

  if (loading || profile === null) return <div className="redac"><p className="redac-cargando">Cargando…</p></div>
  if (!profile.es_redactor) return null

  const categorias = ['Real Zaragoza', 'Mercado', 'Análisis', 'Opinión', 'Previa', 'Crónica']
  const metaTituloPreview = metaTitulo || titulo || 'Título del artículo'
  const metaDescPreview = metaDescripcion || excerpt || 'Descripción del artículo para motores de búsqueda.'
  const partidoDe = id => partidos.find(p => p.id === id)
  // En el selector: los 6 últimos jugados y los 4 siguientes.
  const ahora = Date.now()
  const jugados = partidos.filter(p => p.finalizado).slice(-6)
  const siguientes = partidos.filter(p => !p.finalizado && Date.parse(p.kickoff) > ahora - 3 * 3600_000).slice(0, 4)
  const opcionesPartido = [...siguientes, ...jugados.reverse()]
  if (partidoId && !opcionesPartido.some(p => p.id === partidoId) && partidoDe(partidoId)) opcionesPartido.push(partidoDe(partidoId))

  return (
    <div className="redac">
      <SEO title="Redacción | RZ Hub" description="Panel de redacción de RZ Hub." path="/redaccion" noindex />
      <div className="redac-contenedor">
        <header className="redac-cabecera">
          <div>
            <p className="redac-eyebrow">RZ Hub · Redacción</p>
            <h1 className="redac-titulo">{vista === 'lista' ? <>Tus <span>artículos</span></> : editando ? <>Editar <span>artículo</span></> : <>Nuevo <span>artículo</span></>}</h1>
          </div>
          {vista === 'lista'
            ? <button type="button" className="redac-boton" onClick={nuevaNoticia}>+ Nuevo artículo</button>
            : <button type="button" className="redac-boton redac-boton--sec" onClick={() => setVista('lista')}>← Volver</button>}
        </header>

        {vista === 'lista' && (
          noticias.length === 0 ? (
            <div className="redac-tarjeta redac-vacio">Aún no has escrito ningún artículo.</div>
          ) : (
            <ul className="redac-lista">
              {noticias.map(n => {
                const pt = n.porra_partido_id && partidoDe(n.porra_partido_id)
                return (
                  <li key={n.id} className="redac-tarjeta redac-item">
                    {n.imagen_url && <img src={n.imagen_url} alt="" className="redac-item__img" loading="lazy" />}
                    <div className="redac-item__texto">
                      <div className="redac-item__etiquetas">
                        <span className={`redac-pill ${n.publicada ? 'es-ok' : 'es-borrador'}`}>{n.publicada ? 'Publicado' : 'Borrador'}</span>
                        <span className="redac-pill">{n.categoria}</span>
                        {pt && <span className="redac-pill es-partido">⚽ {nombrePartido(pt)}</span>}
                      </div>
                      <p className="redac-item__titulo">{n.titulo}</p>
                      <p className="redac-item__fecha">{new Date(n.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </div>
                    <div className="redac-item__acciones">
                      {n.publicada && <a className="redac-mini" href={`/noticias/${n.slug}`} target="_blank" rel="noopener noreferrer">Ver</a>}
                      <button type="button" className="redac-mini" onClick={() => editarNoticia(n)}>Editar</button>
                      <button type="button" className="redac-mini es-peligro" onClick={() => eliminar(n.id)}>Eliminar</button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )
        )}

        {vista === 'editor' && (
          <div className="redac-editor">
            {mensaje && <div className={`redac-mensaje ${mensaje.includes('Error') || mensaje.includes('obligatorio') ? 'es-error' : ''}`}>{mensaje}</div>}

            <section className="redac-tarjeta">
              <label className="redac-campo">
                <span>Título *</span>
                <input className="redac-input redac-input--titulo" value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Titular del artículo" />
              </label>

              <div className="redac-fila">
                <label className="redac-campo">
                  <span>Categoría</span>
                  <select className="redac-input" value={categoria} onChange={e => cambiarCategoria(e.target.value)}>
                    {categorias.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                {CON_PARTIDO.includes(categoria) && (
                  <label className="redac-campo">
                    <span>Partido</span>
                    <select className="redac-input" value={partidoId} onChange={e => setPartidoId(e.target.value)}>
                      <option value="">— Sin partido —</option>
                      {opcionesPartido.map(p => <option key={p.id} value={p.id}>{nombrePartido(p)} · {fechaPartido(p)}{p.finalizado ? ` (${p.goles_zaragoza}-${p.goles_rival})` : ''}</option>)}
                    </select>
                  </label>
                )}
              </div>
              {CON_PARTIDO.includes(categoria) && <p className="redac-nota">{categoria === 'Previa' ? 'La previa sale arriba en la pestaña «Previa» del Vestuario Blanquillo de ese partido.' : 'La crónica sale en el Vestuario Blanquillo del partido jugado.'}</p>}

              <div className="redac-campo">
                <span>Imagen destacada</span>
                <div className="redac-fila redac-fila--imagen">
                  <button type="button" className="redac-boton redac-boton--sec" onClick={() => fileInputRef.current.click()}>📁 Subir imagen</button>
                  <input className="redac-input" value={imagenUrl} onChange={e => { setImagenUrl(e.target.value); setImagenFile(null); setImagenPreview(e.target.value) }} placeholder="…o pega una URL" />
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImagenFile} hidden />
                {imagenPreview && (
                  <div className="redac-imagen">
                    <img src={imagenPreview} alt="" onError={e => { e.target.style.display = 'none' }} />
                    <button type="button" onClick={() => { setImagenFile(null); setImagenUrl(''); setImagenPreview('') }} aria-label="Quitar imagen">✕</button>
                  </div>
                )}
              </div>

              <label className="redac-campo">
                <span>Entradilla</span>
                <textarea className="redac-input" value={excerpt} onChange={e => setExcerpt(e.target.value)} placeholder="Resumen corto que sale en la portada y en el Vestuario Blanquillo…" rows={3} />
              </label>

              <div className="redac-campo">
                <span>Contenido</span>
                <div className="redac-formato">
                  <button type="button" onClick={() => envolver('**')} title="Negrita: selecciona el texto y pulsa"><b>N</b> Negrita</button>
                  <button type="button" onClick={() => alInicio('> ')} title="Cita destacada (la línea entera)">❝ Cita</button>
                  <button type="button" onClick={() => alInicio('## ')} title="Subtítulo (la línea entera)">H Subtítulo</button>
                  <button type="button" onClick={() => imagenCuerpoRef.current.click()} disabled={subiendoCuerpo}>{subiendoCuerpo ? 'Subiendo…' : '🖼 Imagen'}</button>
                  <button type="button" className={vistaPrevia ? 'es-activo' : ''} onClick={() => setVistaPrevia(v => !v)}>👁 Vista previa</button>
                </div>
                <input ref={imagenCuerpoRef} type="file" accept="image/*" onChange={imagenEnCuerpo} hidden />
                {vistaPrevia
                  ? <div className="redac-previa"><CuerpoArticulo texto={contenido} /></div>
                  : <textarea ref={cuerpoRef} className="redac-input redac-input--cuerpo" value={contenido} onChange={e => setContenido(e.target.value)} placeholder="Escribe aquí el artículo completo…" rows={16} />}
                <p className="redac-nota">Deja una línea en blanco entre párrafos. Selecciona texto y pulsa <b>Negrita</b>; <b>Cita</b> y <b>Subtítulo</b> afectan a la línea donde está el cursor; <b>Imagen</b> la sube y la mete ahí (escribe un pie entre los corchetes si quieres: ![Foto: Real Zaragoza](…)).</p>
              </div>

              <div className="redac-acciones">
                <button type="button" className="redac-boton redac-boton--sec" onClick={() => guardar(false)} disabled={guardando || subiendoImagen}>Guardar borrador</button>
                <button type="button" className="redac-boton" onClick={() => guardar(true)} disabled={guardando || subiendoImagen}>{guardando || subiendoImagen ? 'Subiendo…' : 'Publicar'}</button>
              </div>
            </section>

            <section className="redac-tarjeta redac-seo">
              <button type="button" className="redac-seo__cabecera" onClick={() => setSeoAbierto(!seoAbierto)} aria-expanded={seoAbierto}>
                <span><b>SEO</b> · meta título, descripción, enlace y redes</span>
                <span className={`redac-seo__flecha${seoAbierto ? ' es-abierto' : ''}`}>▾</span>
              </button>
              {seoAbierto && (
                <div className="redac-seo__cuerpo">
                  <div className="redac-google">
                    <p className="redac-google__etiqueta">Así se verá en Google</p>
                    <p className="redac-google__titulo">{metaTituloPreview}</p>
                    <p className="redac-google__url">rzhub.es/noticias/{slugPersonalizado || generarSlug(titulo) || 'slug-del-articulo'}</p>
                    <p className="redac-google__desc">{metaDescPreview}</p>
                  </div>
                  <label className="redac-campo">
                    <span className="redac-campo__doble">Meta título <i className={metaTituloPreview.length > 60 ? 'es-largo' : ''}>{metaTituloPreview.length}/60</i></span>
                    <input className="redac-input" value={metaTitulo} onChange={e => setMetaTitulo(e.target.value)} placeholder={titulo || 'Meta título para Google…'} />
                    <small>Si lo dejas vacío, se usa el título. Mejor menos de 60 caracteres.</small>
                  </label>
                  <label className="redac-campo">
                    <span className="redac-campo__doble">Meta descripción <i className={metaDescPreview.length > 160 ? 'es-largo' : ''}>{metaDescPreview.length}/160</i></span>
                    <textarea className="redac-input" value={metaDescripcion} onChange={e => setMetaDescripcion(e.target.value)} placeholder={excerpt || 'Descripción para Google…'} rows={3} />
                    <small>Si la dejas vacía, se usa la entradilla. Mejor menos de 160 caracteres.</small>
                  </label>
                  <label className="redac-campo">
                    <span>Enlace del artículo</span>
                    <div className="redac-slug"><em>rzhub.es/noticias/</em><input value={slugPersonalizado} onChange={handleSlugManual} placeholder={generarSlug(titulo) || 'slug-del-articulo'} /></div>
                    <small>Sale solo del título. Solo letras, números y guiones.</small>
                  </label>
                  <label className="redac-campo">
                    <span>Imagen al compartir en redes</span>
                    <input className="redac-input" value={ogImagen} onChange={e => setOgImagen(e.target.value)} placeholder="Por defecto, la imagen destacada" />
                    {(ogImagen || imagenPreview) && <div className="redac-imagen redac-imagen--og"><img src={ogImagen || imagenPreview} alt="" onError={e => { e.target.style.display = 'none' }} /></div>}
                  </label>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
