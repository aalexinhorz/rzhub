import { Link, useLocation } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import '../pages/Registro.css'

// Muro para lo que es solo de usuarios registrados (Pizarra, juegos): la
// página se ve detrás, borrosa, y encima la invitación a registrarse. Se
// pinta igual en el HTML para Google (el contenido sigue ahí).
function useRutaRegistro(modo = 'registro') {
  const { pathname, search } = useLocation()
  return `/${modo}?volver=${encodeURIComponent(pathname + search)}`
}

export default function SoloRegistrados({ icono = '🔒', titulo, texto }) {
  const { user, loading } = useAuth()
  const registro = useRutaRegistro()
  const entrar = useRutaRegistro('entrar')
  if (loading || user) return null
  return (
    <div className="muro" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="muro__tarjeta">
        <span className="muro__icono" aria-hidden="true">{icono}</span>
        <h2>{titulo}</h2>
        <p>{texto}</p>
        <Link to={registro} className="registro-boton">Crear mi cuenta gratis</Link>
        <span className="muro__entrar">¿Ya tienes cuenta? <Link to={entrar}>Entra</Link></span>
      </div>
    </div>
  )
}

// Invitación sin bloquear (al acabar el Zaragozle).
export function InvitacionRegistro({ titulo, texto }) {
  const { user, loading } = useAuth()
  const registro = useRutaRegistro()
  if (loading || user) return null
  return (
    <div className="invitacion-registro">
      <strong>{titulo}</strong>
      <p>{texto}</p>
      <Link to={registro} className="registro-boton">Crear mi cuenta gratis</Link>
    </div>
  )
}
