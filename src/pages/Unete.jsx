import { useState } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { supabase } from '../hooks/useAuth'
import { AREAS, VIAS } from '../lib/unete'
import './Unete.css'

// "Únete a RZ Hub": quien quiera colaborar deja su nombre, cómo contactarle
// y en qué le gustaría ayudar. Se guarda en solicitudes_unete (solo la leen
// los redactores, en Gráficos → Solicitudes) y llega un aviso al móvil.

const QUE = [
  ['✍️', 'Redacción', 'Previas, crónicas, análisis y noticias del Real Zaragoza.'],
  ['📸', 'Fotografía', 'Fotos de partido para la web y las redes.'],
  ['🎨', 'Diseño y gráficos', 'Gráficos para redes con nuestras plantillas.'],
  ['🎬', 'Vídeo y redes', 'Reels, shorts y todo lo que mueva la comunidad.'],
  ['📊', 'Datos', 'Estadísticas, predicciones y herramientas.'],
]

const valido = (via, c) => {
  const v = c.trim()
  if (via === 'correo') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
  if (via === 'telefono') return v.replace(/[\s+()-]/g, '').length >= 9 && /^[\d\s+()-]+$/.test(v)
  return /^@?[\w.]{2,30}$/.test(v)
}

export default function Unete() {
  const [nombre, setNombre] = useState('')
  const [via, setVia] = useState('instagram')
  const [contacto, setContacto] = useState('')
  const [areas, setAreas] = useState([])
  const [mensaje, setMensaje] = useState('')
  const [trampa, setTrampa] = useState('') // campo oculto: solo lo rellenan los bots
  const [acepto, setAcepto] = useState(false)
  const [estado, setEstado] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const actual = VIAS.find(v => v.id === via)

  const alternar = a => setAreas(xs => (xs.includes(a) ? xs.filter(x => x !== a) : [...xs, a]))

  const enviar = async e => {
    e.preventDefault()
    if (!nombre.trim() || !contacto.trim()) { setEstado({ error: 'Pon tu nombre y cómo contactarte.' }); return }
    if (!valido(via, contacto)) { setEstado({ error: `Revisa tu ${actual.label === 'Correo' ? 'correo' : actual.label === 'Teléfono' ? 'teléfono' : `usuario de ${actual.label}`}.` }); return }
    if (!acepto) { setEstado({ error: 'Tienes que aceptar que guardemos tus datos para contactarte.' }); return }
    if (trampa) { setEstado({ ok: true }); return }
    setEnviando(true)
    setEstado(null)
    const limpio = via === 'x' || via === 'instagram' ? `@${contacto.trim().replace(/^@/, '')}` : contacto.trim()
    const { error } = await supabase.from('solicitudes_unete').insert({
      nombre: nombre.trim(), via, contacto: limpio, areas, mensaje: mensaje.trim() || null,
    })
    setEnviando(false)
    if (error) { console.error(error); setEstado({ error: 'No se ha podido enviar. Inténtalo de nuevo.' }); return }
    setEstado({ ok: true })
  }

  return (
    <div className="unete">
      <SEO
        title="Únete a RZ Hub | Colabora con nosotros"
        description="¿Escribes, haces fotos, diseñas o editas vídeo? Únete a RZ Hub, la web de aficionados del Real Zaragoza. Déjanos tu contacto y te escribimos."
        path="/unete"
      />
      <div className="unete-contenedor">
        <header className="unete-cabecera">
          <p className="unete-eyebrow">RZ Hub · Colabora con nosotros</p>
          <h1 className="unete-titulo">Únete a <span>RZ Hub</span></h1>
          <p className="unete-intro">RZ Hub lo hacemos aficionados del Real Zaragoza. Si quieres echar una mano escribiendo, haciendo fotos, diseñando o con lo que se te dé bien, déjanos tu contacto y te escribimos.</p>
        </header>

        <div className="unete-rejilla">
          <aside className="unete-tarjeta unete-que">
            <h2 className="unete-tarjeta__titulo">Qué puedes hacer</h2>
            <ul>
              {QUE.map(([icono, titulo, texto]) => (
                <li key={titulo}><span aria-hidden="true">{icono}</span><div><b>{titulo}</b><p>{texto}</p></div></li>
              ))}
            </ul>
          </aside>

          <div className="unete-cuerpo">
        {estado?.ok ? (
          <div className="unete-hecho unete-tarjeta" role="status">
            <span aria-hidden="true">💙💛</span>
            <h2>¡Recibido, {nombre.trim().split(' ')[0] || 'zaragocista'}!</h2>
            <p>Te escribiremos por {actual.label === 'Correo' ? 'correo' : actual.label === 'Teléfono' ? 'teléfono' : actual.label} lo antes posible.</p>
            <Link to="/" className="unete-boton">Volver a RZ Hub</Link>
          </div>
        ) : (
          <form className="unete-form unete-tarjeta" onSubmit={enviar} noValidate>
            <label className="unete-campo">
              <span>Nombre</span>
              <input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Tu nombre" maxLength={80} autoComplete="name" />
            </label>

            <fieldset className="unete-campo">
              <legend>¿Cómo prefieres que te contactemos?</legend>
              <div className="unete-vias" role="radiogroup">
                {VIAS.map(v => (
                  <button key={v.id} type="button" role="radio" aria-checked={via === v.id} className={via === v.id ? 'es-activa' : ''} onClick={() => { setVia(v.id); setContacto('') }}>
                    {v.label}
                  </button>
                ))}
              </div>
              <input
                type={actual.tipo} value={contacto} onChange={e => setContacto(e.target.value)} placeholder={actual.placeholder} maxLength={120}
                aria-label={`Tu ${actual.label}`} autoComplete={via === 'correo' ? 'email' : via === 'telefono' ? 'tel' : 'off'}
                inputMode={via === 'telefono' ? 'tel' : via === 'correo' ? 'email' : 'text'}
              />
            </fieldset>

            <fieldset className="unete-campo">
              <legend>¿En qué te gustaría ayudar? <em>(opcional)</em></legend>
              <div className="unete-areas">
                {AREAS.map(a => (
                  <button key={a} type="button" aria-pressed={areas.includes(a)} className={areas.includes(a) ? 'es-activa' : ''} onClick={() => alternar(a)}>{a}</button>
                ))}
              </div>
            </fieldset>

            <label className="unete-campo">
              <span>Cuéntanos algo de ti <em>(opcional)</em></span>
              <textarea value={mensaje} onChange={e => setMensaje(e.target.value)} rows={4} maxLength={1000} placeholder="Qué haces, enlaces a tu trabajo, de dónde eres…" />
            </label>

            <label className="unete-trampa" aria-hidden="true">
              Web<input tabIndex={-1} autoComplete="off" value={trampa} onChange={e => setTrampa(e.target.value)} />
            </label>

            <label className="unete-acepto">
              <input type="checkbox" checked={acepto} onChange={e => setAcepto(e.target.checked)} />
              <span>Acepto que RZ Hub guarde estos datos solo para contactarme sobre colaborar. Más info en la <Link to="/privacidad">política de privacidad</Link>.</span>
            </label>

            {estado?.error && <p className="unete-error" role="alert">{estado.error}</p>}
            <button type="submit" className="unete-boton" disabled={enviando}>{enviando ? 'Enviando…' : 'Quiero unirme'}</button>
          </form>
        )}
          </div>
        </div>
      </div>
    </div>
  )
}
