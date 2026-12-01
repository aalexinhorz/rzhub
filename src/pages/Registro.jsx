import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import SEO from '../components/SEO'
import { cambiarContrasena, entrar, recordarContrasena, registrar, rutaVolver, USUARIO_VALIDO, usuarioLibre } from '../lib/cuentas'
import './Registro.css'

// /registro, /entrar y /nueva-contrasena (la del enlace del correo de
// "he olvidado mi contraseña"). Después de entrar vuelve a ?volver=<ruta>.

// De momento el registro es solo con Google (decisión del 1/12/2026). El de
// correo (y entrar con correo / recuperar contraseña) está hecho: poner
// true para volver a enseñarlo.
const REGISTRO_CON_CORREO = false

const VENTAJAS = [
  ['🏆', 'La Porra', 'Pronostica cada partido y pelea por la camiseta oficial del Real Zaragoza.'],
  ['⭐', 'Las notas', 'Puntúa a los jugadores después de cada partido y elige al jugador del mes.'],
  ['📋', 'La Pizarra', 'Monta jugadas con la plantilla, anímalas y descárgalas.'],
  ['🎮', 'Los juegos', 'Adivina el resultado de partidos históricos y compite en el ranking contra otros zaragocistas.'],
]

function Google({ volver, texto }) {
  const { signInWithGoogle } = useAuth()
  return (
    <button type="button" className="registro-google" onClick={() => signInWithGoogle(volver)}>
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
      {texto}
    </button>
  )
}

function Campo({ etiqueta, ayuda, ...props }) {
  return (
    <label className="registro-campo">
      <span>{etiqueta}</span>
      <input {...props} />
      {ayuda && <small className={ayuda.mal ? 'es-mal' : ayuda.bien ? 'es-bien' : ''}>{ayuda.texto}</small>}
    </label>
  )
}

function FormRegistro({ volver, onHecho }) {
  const [f, setF] = useState({ correo: '', usuario: '', contrasena: '' })
  const [estado, setEstado] = useState({ cargando: false, error: '' })
  const [comprobado, setComprobado] = useState({ usuario: '', libre: null })
  const libre = comprobado.usuario === f.usuario ? comprobado.libre : null
  const cambiar = c => setF(x => ({ ...x, ...c }))

  useEffect(() => {
    if (!USUARIO_VALIDO.test(f.usuario)) return
    let activo = true
    const t = setTimeout(() => usuarioLibre(f.usuario).then(l => { if (activo) setComprobado({ usuario: f.usuario, libre: l }) }), 400)
    return () => { activo = false; clearTimeout(t) }
  }, [f.usuario])

  const ayudaUsuario = !f.usuario ? { texto: 'Así te verán en la Porra, las notas y los rankings.' }
    : !USUARIO_VALIDO.test(f.usuario) ? { texto: 'De 3 a 20 letras, números, punto o guion bajo. Sin espacios.', mal: true }
    : libre === null ? { texto: 'Comprobando…' }
    : libre ? { texto: '✓ Está libre', bien: true } : { texto: 'Ese ya está cogido', mal: true }

  const enviar = async e => {
    e.preventDefault()
    setEstado({ cargando: true, error: '' })
    const r = await registrar(f)
    if (r.error) { setEstado({ cargando: false, error: r.error }); return }
    onHecho(r.sesion ? null : 'Te hemos mandado un correo para confirmar la cuenta.')
  }

  if (!REGISTRO_CON_CORREO) {
    return (
      <div className="registro-form">
        <Google volver={volver} texto="Registrarme con Google" />
        <p className="registro-legal">Al registrarte aceptas los <Link to="/terminos">términos</Link> y la <Link to="/privacidad">política de privacidad</Link>.</p>
      </div>
    )
  }

  return (
    <form className="registro-form" onSubmit={enviar}>
      <Google volver={volver} texto="Registrarme con Google" />
      <div className="registro-o"><span>o con tu correo</span></div>
      <Campo etiqueta="Correo" type="email" autoComplete="email" required value={f.correo} onChange={e => cambiar({ correo: e.target.value })} />
      <Campo etiqueta="Nombre de usuario" autoComplete="username" required maxLength={20} value={f.usuario} onChange={e => cambiar({ usuario: e.target.value.trim() })} ayuda={ayudaUsuario} />
      <Campo etiqueta="Contraseña" type="password" autoComplete="new-password" required minLength={6} value={f.contrasena} onChange={e => cambiar({ contrasena: e.target.value })} ayuda={{ texto: 'Mínimo 6 caracteres.' }} />
      {estado.error && <p className="registro-error">{estado.error}</p>}
      <button type="submit" className="registro-boton" disabled={estado.cargando || libre === false}>{estado.cargando ? 'Creando tu cuenta…' : 'Crear mi cuenta gratis'}</button>
      <p className="registro-legal">Al registrarte aceptas los <Link to="/terminos">términos</Link> y la <Link to="/privacidad">política de privacidad</Link>.</p>
    </form>
  )
}

function FormEntrar({ volver }) {
  const [f, setF] = useState({ correo: '', contrasena: '' })
  const [estado, setEstado] = useState({ cargando: false, error: '', aviso: '' })
  const [olvido, setOlvido] = useState(false)
  const cambiar = c => setF(x => ({ ...x, ...c }))

  const enviar = async e => {
    e.preventDefault()
    setEstado({ cargando: true, error: '', aviso: '' })
    const r = olvido ? await recordarContrasena(f.correo) : await entrar(f)
    if (r.error) { setEstado({ cargando: false, error: r.error, aviso: '' }); return }
    setEstado({ cargando: false, error: '', aviso: olvido ? 'Si hay una cuenta con ese correo, te llegará un enlace para poner una contraseña nueva. Mira también en spam.' : '' })
  }

  if (!REGISTRO_CON_CORREO) return <div className="registro-form"><Google volver={volver} texto="Entrar con Google" /></div>

  return (
    <form className="registro-form" onSubmit={enviar}>
      {!olvido && <><Google volver={volver} texto="Entrar con Google" /><div className="registro-o"><span>o con tu correo</span></div></>}
      <Campo etiqueta="Correo" type="email" autoComplete="email" required value={f.correo} onChange={e => cambiar({ correo: e.target.value })} />
      {!olvido && <Campo etiqueta="Contraseña" type="password" autoComplete="current-password" required value={f.contrasena} onChange={e => cambiar({ contrasena: e.target.value })} />}
      {estado.error && <p className="registro-error">{estado.error}</p>}
      {estado.aviso && <p className="registro-aviso">{estado.aviso}</p>}
      <button type="submit" className="registro-boton" disabled={estado.cargando}>{estado.cargando ? 'Un momento…' : olvido ? 'Mandarme el enlace' : 'Entrar'}</button>
      <button type="button" className="registro-enlace" onClick={() => { setOlvido(o => !o); setEstado({ cargando: false, error: '', aviso: '' }) }}>
        {olvido ? '← Volver a entrar' : '¿Has olvidado tu contraseña?'}
      </button>
    </form>
  )
}

function FormNueva() {
  const navigate = useNavigate()
  const [contrasena, setContrasena] = useState('')
  const [estado, setEstado] = useState({ cargando: false, error: '' })
  const enviar = async e => {
    e.preventDefault()
    setEstado({ cargando: true, error: '' })
    const r = await cambiarContrasena(contrasena)
    if (r.error) { setEstado({ cargando: false, error: r.error }); return }
    navigate('/', { replace: true })
  }
  return (
    <form className="registro-form" onSubmit={enviar}>
      <Campo etiqueta="Contraseña nueva" type="password" autoComplete="new-password" required minLength={6} value={contrasena} onChange={e => setContrasena(e.target.value)} ayuda={{ texto: 'Mínimo 6 caracteres.' }} />
      {estado.error && <p className="registro-error">{estado.error}</p>}
      <button type="submit" className="registro-boton" disabled={estado.cargando}>{estado.cargando ? 'Guardando…' : 'Guardar contraseña'}</button>
    </form>
  )
}

export default function Registro() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const modo = pathname === '/entrar' ? 'entrar' : pathname === '/nueva-contrasena' ? 'nueva' : 'registro'
  const volver = rutaVolver(search)
  const [aviso, setAviso] = useState('')
  const qs = volver !== '/' ? `?volver=${encodeURIComponent(volver)}` : ''

  // Ya dentro: de vuelta a donde estaba (salvo al poner contraseña nueva).
  useEffect(() => {
    if (!loading && user && modo !== 'nueva') navigate(volver, { replace: true })
  }, [loading, user, modo, volver, navigate])

  const titulos = { registro: ['Únete gratis', 'Crea tu cuenta'], entrar: ['Bienvenido de nuevo', 'Entra'], nueva: ['Tu cuenta', 'Contraseña nueva'] }
  const [eyebrow, titulo] = titulos[modo]

  return (
    <div className="registro-page">
      <SEO title={modo === 'entrar' ? 'Entrar | RZ Hub' : 'Crea tu cuenta gratis | RZ Hub'} description="Regístrate gratis en RZ Hub: juega la Porra del Real Zaragoza, pon notas a los jugadores, usa la Pizarra y los juegos." path={pathname} noindex />
      <div className="registro-contenedor">
        <section className="registro-tarjeta">
          <p className="registro-eyebrow">{eyebrow}</p>
          <h1 className="registro-titulo">{titulo}</h1>
          {aviso ? <p className="registro-aviso">{aviso}</p>
            : modo === 'registro' ? <FormRegistro volver={volver} onHecho={a => a && setAviso(a)} />
            : modo === 'entrar' ? <FormEntrar volver={volver} />
            : <FormNueva />}
          {modo === 'registro' && <p className="registro-cambiar">¿Ya tienes cuenta? <Link to={`/entrar${qs}`}>Entra</Link></p>}
          {modo === 'entrar' && <p className="registro-cambiar">¿Aún no tienes cuenta? <Link to={`/registro${qs}`}>Regístrate gratis</Link></p>}
        </section>
        {modo !== 'nueva' && (
          <aside className="registro-ventajas">
            <h2>Con tu cuenta de RZ Hub</h2>
            <ul>
              {VENTAJAS.map(([icono, t, d]) => (
                <li key={t}><span className="registro-ventajas__icono">{icono}</span><div><strong>{t}</strong><p>{d}</p></div></li>
              ))}
            </ul>
            <p className="registro-ventajas__pie">Gratis y hecho por zaragocistas.</p>
          </aside>
        )}
      </div>
    </div>
  )
}
