import { useEffect, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { VIAS } from '../../lib/unete'
import './SolicitudesUnete.css'

// Lista de solicitudes de /unete (solo la pueden leer los redactores, por RLS).
const enlace = s => {
  const u = s.contacto.replace(/^@/, '')
  if (s.via === 'instagram') return `https://instagram.com/${u}`
  if (s.via === 'x') return `https://x.com/${u}`
  if (s.via === 'correo') return `mailto:${s.contacto}`
  if (s.via === 'telefono') return `https://wa.me/${s.contacto.replace(/\D/g, '').replace(/^(?=[6-9]\d{8}$)/, '34')}`
  return null
}
const fecha = f => new Date(f).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })

export default function SolicitudesUnete() {
  const [lista, setLista] = useState(null)
  const [verRevisadas, setVerRevisadas] = useState(false)

  useEffect(() => {
    supabase.from('solicitudes_unete').select('*').order('created_at', { ascending: false })
      .then(({ data }) => setLista(data || []))
  }, [])

  const marcar = async (s, revisada) => {
    setLista(xs => xs.map(x => (x.id === s.id ? { ...x, revisada } : x)))
    const { error } = await supabase.from('solicitudes_unete').update({ revisada }).eq('id', s.id)
    if (error) setLista(xs => xs.map(x => (x.id === s.id ? { ...x, revisada: !revisada } : x)))
  }

  if (!lista) return <p className="solic-vacio">Cargando…</p>
  const pendientes = lista.filter(s => !s.revisada)
  const visibles = verRevisadas ? lista : pendientes

  return (
    <div className="solic">
      <div className="solic-barra">
        <span>{pendientes.length} sin revisar · {lista.length} en total</span>
        <label><input type="checkbox" checked={verRevisadas} onChange={e => setVerRevisadas(e.target.checked)} /> Ver también las revisadas</label>
      </div>
      {!visibles.length && <p className="solic-vacio">{lista.length ? 'No hay solicitudes sin revisar.' : 'Aún no ha llegado ninguna solicitud.'}</p>}
      <ul className="solic-lista">
        {visibles.map(s => (
          <li key={s.id} className={`solic-item${s.revisada ? ' es-revisada' : ''}`}>
            <div className="solic-cabeza">
              <strong>{s.nombre}</strong>
              <time>{fecha(s.created_at)}</time>
            </div>
            <a className="solic-contacto" href={enlace(s)} target="_blank" rel="noopener noreferrer">
              {VIAS.find(v => v.id === s.via)?.label}: {s.contacto}
            </a>
            {!!s.areas?.length && <div className="solic-areas">{s.areas.map(a => <span key={a}>{a}</span>)}</div>}
            {s.mensaje && <p className="solic-mensaje">{s.mensaje}</p>}
            <button type="button" onClick={() => marcar(s, !s.revisada)}>{s.revisada ? 'Marcar como pendiente' : 'Marcar como revisada'}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
