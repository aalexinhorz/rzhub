import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import { activarAvisos, desactivarAvisos, soporte, suscripcionActual, TEMAS, temasGuardados } from '../lib/avisosPush'
import './ActivarAvisos.css'

// Tarjeta "Activa los avisos": notificaciones push web de porra, previa y notas.
// En iPhone solo funcionan con la web añadida a la pantalla de inicio.
export default function ActivarAvisos({ className = '' }) {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [estado, setEstado] = useState('cargando') // cargando | apagado | activo | ios-instalar | sin-soporte | bloqueado
  const [temas, setTemas] = useState(temasGuardados)
  const [abierto, setAbierto] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    const s = soporte()
    if (s !== 'ok') { setEstado(s); return }
    suscripcionActual().then(sub => setEstado(sub ? 'activo' : 'apagado')).catch(() => setEstado('apagado'))
  }, [])

  if (estado === 'cargando' || estado === 'sin-soporte' || loading) return null
  // Hace falta cuenta para activarlos (los que ya los tienen pueden seguir cambiándolos).
  const sinCuenta = !user && estado !== 'activo'

  const alternar = id => setTemas(t => (t.includes(id) ? t.filter(x => x !== id) : [...t, id]))
  const guardar = async () => {
    setOcupado(true); setMensaje('')
    try {
      if (!temas.length) { await desactivarAvisos(); setEstado('apagado'); setMensaje('Avisos desactivados.') }
      else { await activarAvisos(temas); setEstado('activo'); setAbierto(false); setMensaje('¡Listo! Te avisaremos.') }
    } catch (e) {
      setMensaje(e.message)
      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') setEstado('bloqueado')
    }
    setOcupado(false)
  }

  return (
    <section className={`avisos ${className}`}>
      <div className="avisos__cabecera">
        <span className="avisos__icono" aria-hidden="true">🔔</span>
        <div className="avisos__texto">
          <b>{estado === 'activo' ? 'Tienes los avisos activados' : 'Activa los avisos'}</b>
          <span>{estado === 'activo' ? 'Te llegan al móvil aunque tengas la web cerrada.' : sinCuenta ? 'Inicia sesión con tu cuenta de RZ Hub (es gratis) para activarlos.' : 'Que no se te pase la porra, la previa ni las notas. Sin descargar nada.'}</span>
        </div>
        {sinCuenta && estado === 'apagado' && (
          <button type="button" className="avisos__boton boton-dorado" onClick={() => navigate(`/entrar?volver=${encodeURIComponent(pathname)}`)}>Entrar</button>
        )}
        {!sinCuenta && (estado === 'apagado' || estado === 'activo') && !abierto && (
          <button type="button" className={estado === 'activo' ? 'avisos__boton avisos__boton--ghost' : 'avisos__boton boton-dorado'} onClick={() => setAbierto(true)}>
            {estado === 'activo' ? 'Cambiar' : 'Activar'}
          </button>
        )}
      </div>

      {estado === 'ios-instalar' && (
        <p className="avisos__nota">En iPhone, primero añade la web a tu pantalla de inicio: pulsa <b>Compartir</b> <span aria-hidden="true">⬆️</span> y luego <b>«Añadir a pantalla de inicio»</b>. Ábrela desde ese icono y activa aquí los avisos.</p>
      )}
      {estado === 'bloqueado' && (
        <p className="avisos__nota">Tienes las notificaciones de rzhub.es bloqueadas. Actívalas en los ajustes del navegador (el candado junto a la dirección) y vuelve aquí.</p>
      )}

      {abierto && (
        <div className="avisos__panel">
          {TEMAS.map(t => (
            <label key={t.id} className="avisos__tema">
              <input type="checkbox" checked={temas.includes(t.id)} onChange={() => alternar(t.id)} />
              <span><b>{t.label}</b><small>{t.detalle}</small></span>
            </label>
          ))}
          <div className="avisos__acciones">
            <button type="button" className="avisos__boton boton-dorado" disabled={ocupado} onClick={guardar}>{ocupado ? 'Guardando…' : temas.length ? 'Guardar avisos' : 'Desactivar avisos'}</button>
            <button type="button" className="avisos__boton avisos__boton--ghost" onClick={() => setAbierto(false)}>Cancelar</button>
          </div>
        </div>
      )}
      {mensaje && <p className="avisos__mensaje">{mensaje}</p>}
    </section>
  )
}
