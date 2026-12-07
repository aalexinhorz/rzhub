import { useState } from 'react'
import { supabase } from '../../hooks/useAuth'

// Redacción: manda una notificación push a quien tenga activados los avisos.
// Pensado para la previa (enlace a Instagram o X); porra y notas van solas.
const INICIAL = { tema: 'previa', titulo: '🔥 Ya está aquí la previa', cuerpo: '', url: '' }

export default function EnviarAvisoPush() {
  const [f, setF] = useState(INICIAL)
  const [estado, setEstado] = useState({ cargando: false, error: '', ok: '' })
  const cambiar = c => setF(x => ({ ...x, ...c }))
  const enlaceValido = /^https?:\/\/\S+$/.test(f.url) || f.url.startsWith('/')

  const enviar = async () => {
    if (!window.confirm(`¿Mandar el aviso «${f.titulo}» a todos los que tienen activados los avisos de ${f.tema}?`)) return
    setEstado({ cargando: true, error: '', ok: '' })
    const { data, error } = await supabase.functions.invoke('avisos-push', { body: { accion: 'enviar', ...f } })
    if (error || data?.error) setEstado({ cargando: false, error: data?.error || 'No se ha podido enviar.', ok: '' })
    else { setEstado({ cargando: false, error: '', ok: `Enviado a ${data.enviados} ${data.enviados === 1 ? 'dispositivo' : 'dispositivos'}${data.fallidos ? ` (${data.fallidos} fallidos)` : ''}.` }); cambiar({ cuerpo: '', url: '' }) }
  }

  return (
    <form className="partidos-form graficos-form" onSubmit={e => { e.preventDefault(); enviar() }}>
      <fieldset>
        <legend>🔔 Enviar aviso</legend>
        <p className="graficos-nota">Llega como notificación a quien tenga los avisos activados en rzhub.es. La porra (1 h antes) y las notas (al acabar) se mandan solas.</p>
        <label className="graficos-campo">
          A quién
          <select value={f.tema} onChange={e => cambiar({ tema: e.target.value })}>
            <option value="previa">Avisos de previa</option>
            <option value="porra">Avisos de porra</option>
            <option value="notas">Avisos de notas</option>
          </select>
        </label>
        <label className="graficos-campo">Título<input value={f.titulo} maxLength={60} onChange={e => cambiar({ titulo: e.target.value })} required /></label>
        <label className="graficos-campo">Texto<input value={f.cuerpo} maxLength={140} onChange={e => cambiar({ cuerpo: e.target.value })} placeholder="Real Zaragoza - Águilas: todo lo que tienes que saber" /></label>
        <label className="graficos-campo">Enlace (Instagram, X o página de la web)<input value={f.url} onChange={e => cambiar({ url: e.target.value.trim() })} placeholder="https://www.instagram.com/p/…" required /></label>
        {f.url && !enlaceValido && <p className="graficos-nota graficos-nota--aviso">El enlace tiene que empezar por https:// (o por / si es de la web).</p>}
        {estado.error && <p className="graficos-aviso graficos-aviso--error">{estado.error}</p>}
        {estado.ok && <p className="graficos-nota">✅ {estado.ok}</p>}
        <div className="graficos-acciones">
          <button type="submit" className="rz-btn rz-btn--primary" disabled={estado.cargando || !f.titulo || !enlaceValido}>{estado.cargando ? 'Enviando…' : 'Enviar aviso'}</button>
        </div>
      </fieldset>
    </form>
  )
}
