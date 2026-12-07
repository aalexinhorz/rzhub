import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { EVENTO_AVISOS, estadoAvisos } from '../lib/avisosPush'
import './CampanaAvisos.css'

export function useEstadoAvisos() {
  const [estado, setEstado] = useState(null)
  useEffect(() => {
    const leer = () => estadoAvisos().then(setEstado)
    leer()
    window.addEventListener(EVENTO_AVISOS, leer)
    return () => window.removeEventListener(EVENTO_AVISOS, leer)
  }, [])
  return estado
}

// Campana de la barra de arriba (en todas las páginas): lleva a /avisos y
// tiene un punto amarillo mientras no tengas los avisos activados.
export default function CampanaAvisos({ className = '' }) {
  const estado = useEstadoAvisos()
  if (!estado || estado === 'sin-soporte') return null
  const activo = estado === 'activo'
  return (
    <Link to="/avisos" className={`campana-avisos ${className}`} aria-label={activo ? 'Avisos activados' : 'Activar avisos'} title={activo ? 'Avisos activados' : 'Activa los avisos'}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {!activo && <span className="campana-avisos__punto" />}
    </Link>
  )
}

// Aviso emergente abajo: una vez cada 14 días, a los 25 s, nunca si ya están
// activados ni en /avisos o la redacción.
const CLAVE = 'rzhub_aviso_push_visto'
const DIAS = 14
export function AvisoPushEmergente() {
  const estado = useEstadoAvisos()
  const { pathname } = useLocation()
  const [ver, setVer] = useState(false)
  const excluida = pathname.startsWith('/avisos') || pathname.startsWith('/redaccion') || pathname.startsWith('/entrar') || pathname.startsWith('/registro')
  useEffect(() => {
    if (estado !== 'apagado' && estado !== 'ios-instalar') return
    let visto = 0
    try { visto = Number(localStorage.getItem(CLAVE)) || 0 } catch { /* sin almacenamiento */ }
    if (Date.now() - visto < DIAS * 86400000) return
    const t = setTimeout(() => setVer(true), 25000)
    return () => clearTimeout(t)
  }, [estado])
  const cerrar = () => { setVer(false); try { localStorage.setItem(CLAVE, String(Date.now())) } catch { /* nada */ } }
  if (!ver || excluida || estado === 'activo') return null
  return (
    <div className="aviso-push" role="dialog" aria-label="Activa los avisos">
      <span className="aviso-push__icono" aria-hidden="true">🔔</span>
      <div className="aviso-push__texto">
        <b>Toda la actualidad del Real Zaragoza en tu móvil</b>
        <span>Porra, previa y notas al momento. Gratis y sin descargar nada.</span>
      </div>
      <div className="aviso-push__acciones">
        <Link to="/avisos" className="aviso-push__si boton-dorado" onClick={cerrar}>Activar</Link>
        <button type="button" className="aviso-push__no" onClick={cerrar} aria-label="Ahora no">✕</button>
      </div>
    </div>
  )
}
