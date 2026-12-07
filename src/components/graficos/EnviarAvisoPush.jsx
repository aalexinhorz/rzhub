import { useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { etiquetaPartido, useProximosPartidos } from '../../lib/graficosPartidos'

// Redacción: manda una notificación push a quien tenga activados los avisos.
// El título y el texto se proponen solos según el partido y el tipo de aviso;
// si se escriben a mano, mandan los de aquí ("Volver al automático" los quita).
// Porra (1 h antes) y notas (al acabar) ya se mandan solas desde Supabase.

const diaRelativo = p => {
  const dia = d => new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
  const k = dia(new Date(p.kickoff))
  if (k === dia(new Date())) return 'hoy'
  if (k === dia(new Date(Date.now() + 86400000))) return 'mañana'
  return `el ${p.fecha}`
}
const cuando = p => (p.hora_confirmada === false ? diaRelativo(p) : `${diaRelativo(p)} a las ${p.hora}`)

export function textosAuto(tema, p) {
  if (!p) return { titulo: '', cuerpo: '', url: '' }
  const partido = `${p.local} - ${p.visitante}`
  if (tema === 'porra') return {
    titulo: "⏳ ¿Ya has hecho tu porra?",
    cuerpo: `${partido}, ${cuando(p)}. Acierta el resultado y los goleadores y suma puntos.`,
    url: '/porra',
  }
  if (tema === 'notas') return {
    titulo: '⭐ Pon nota al Real Zaragoza',
    cuerpo: `¿Quién ha estado mejor en el ${partido}? Puntúa a los jugadores.`,
    url: '/notas',
  }
  return {
    titulo: `🔥 Previa del ${partido}`,
    cuerpo: `${p.ronda}, ${cuando(p)}. Once probable, datos y todo lo que tienes que saber.`,
    url: '',
  }
}

const VACIO = { titulo: null, cuerpo: null, url: null } // null = automático

export default function EnviarAvisoPush() {
  const partidos = useProximosPartidos()
  const [tema, setTema] = useState('previa')
  const [partidoId, setPartidoId] = useState('')
  const [manual, setManual] = useState(VACIO)
  const [estado, setEstado] = useState({ cargando: false, error: '', ok: '' })
  const partido = partidos.find(p => p.id === partidoId) || partidos[0] || null
  const auto = textosAuto(tema, partido)
  const f = { titulo: manual.titulo ?? auto.titulo, cuerpo: manual.cuerpo ?? auto.cuerpo, url: manual.url ?? auto.url }
  const tocado = Object.values(manual).some(v => v !== null)
  const cambiar = c => setManual(m => ({ ...m, ...c }))
  const enlaceValido = /^https?:\/\/\S+$/.test(f.url) || f.url.startsWith('/')

  const enviar = async () => {
    if (!window.confirm(`¿Mandar este aviso a todos los que tienen activados los avisos de ${tema}?\n\n${f.titulo}\n${f.cuerpo}`)) return
    setEstado({ cargando: true, error: '', ok: '' })
    const { data, error } = await supabase.functions.invoke('avisos-push', { body: { accion: 'enviar', tema, ...f } })
    if (error || data?.error) setEstado({ cargando: false, error: data?.error || 'No se ha podido enviar.', ok: '' })
    else {
      setEstado({ cargando: false, error: '', ok: `Enviado a ${data.enviados} ${data.enviados === 1 ? 'dispositivo' : 'dispositivos'}${data.fallidos ? ` (${data.fallidos} fallidos)` : ''}.` })
      setManual(VACIO)
    }
  }

  return (
    <form className="partidos-form graficos-form" onSubmit={e => { e.preventDefault(); enviar() }}>
      <fieldset>
        <legend>🔔 Enviar aviso</legend>
        <p className="graficos-nota">Llega como notificación a quien tenga los avisos activados en rzhub.es. El título y el texto se escriben solos según el partido; cámbialos si quieres. La porra (1 h antes) y las notas (al acabar) ya se mandan solas.</p>
        <div className="graficos-fila">
          <label className="graficos-campo">
            A quién
            <select value={tema} onChange={e => { setTema(e.target.value); setManual(VACIO) }}>
              <option value="previa">Avisos de previa</option>
              <option value="porra">Avisos de porra</option>
              <option value="notas">Avisos de notas</option>
            </select>
          </label>
          <label className="graficos-campo">
            Partido
            <select value={partido?.id || ''} onChange={e => { setPartidoId(e.target.value); setManual(VACIO) }}>
              {partidos.map(p => <option key={p.id} value={p.id}>{etiquetaPartido(p)}</option>)}
            </select>
          </label>
        </div>
        <label className="graficos-campo">Título<input value={f.titulo} maxLength={70} onChange={e => cambiar({ titulo: e.target.value })} required /></label>
        <label className="graficos-campo">Texto (la segunda línea)<textarea rows={2} value={f.cuerpo} maxLength={160} onChange={e => cambiar({ cuerpo: e.target.value })} required /></label>
        <label className="graficos-campo">Enlace (Instagram, X o página de la web)<input value={f.url} onChange={e => cambiar({ url: e.target.value.trim() })} placeholder="https://www.instagram.com/p/…" required /></label>
        {f.url && !enlaceValido && <p className="graficos-nota graficos-nota--aviso">El enlace tiene que empezar por https:// (o por / si es de la web).</p>}
        {tocado && <button type="button" className="graficos-mini-boton" onClick={() => setManual(VACIO)}>↺ Volver al texto automático</button>}

        <div className="aviso-vista" aria-label="Así se verá">
          <img src="/icono-192.png" alt="" />
          <div><b>{f.titulo || 'Título'}</b><span>{f.cuerpo || 'Texto'}</span></div>
        </div>

        {estado.error && <p className="graficos-aviso graficos-aviso--error">{estado.error}</p>}
        {estado.ok && <p className="graficos-nota">✅ {estado.ok}</p>}
        <div className="graficos-acciones">
          <button type="submit" className="rz-btn rz-btn--primary" disabled={estado.cargando || !f.titulo.trim() || !f.cuerpo.trim() || !enlaceValido}>{estado.cargando ? 'Enviando…' : 'Enviar aviso'}</button>
        </div>
      </fieldset>
      <style>{`
        .aviso-vista { display: flex; gap: 10px; align-items: flex-start; margin: 12px 0 4px; padding: 12px; border-radius: 18px; background: rgba(120,130,150,0.18); }
        .aviso-vista img { width: 38px; height: 38px; border-radius: 9px; flex-shrink: 0; }
        .aviso-vista div { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-size: 14px; line-height: 1.3; }
        .aviso-vista span { opacity: 0.85; }
      `}</style>
    </form>
  )
}
