import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import useAuth, { supabase } from '../hooks/useAuth'
import { cargarImagen, compartirCanvas, contextoGrafico, descargarCanvas, ESCALA, slug, urlParaCanvas } from '../lib/graficosComun'
import { ANCHO, ALTO, dibujarGraficoMiPrediccion } from '../lib/graficoMiPrediccion'
import { useImagenesPartido } from '../lib/graficosPartidos'
import { cargarFuentes } from '../lib/graficoStats'
import { colorEquipo, oscurecer } from '../lib/colorEscudo'
import { ESTADIO_ZARAGOZA, horaMadrid, limpiarEstadio, nombresPartido } from '../lib/partidoSeo'
import './SacaTuPrediccion.css'

// "Saca tu predicción": cualquier usuario con su porra hecha se lleva su
// pronóstico con el diseño de la plantilla "Mi predicción" de Gráficos
// (foto, @usuario, puesto y puntos, marcador y goleadores) para subirlo a
// redes. Se usa en /porra y en la tarjeta "Tu porra" del Vestuario Blanquillo.

const corto = n => {
  const p = (n || '').trim().split(/\s+/)
  return p.length > 1 ? p[p.length - 1] : p[0] || ''
}

function Lienzo({ partidoId, onCerrar }) {
  const canvasRef = useRef(null)
  const { user, profile } = useAuth()
  const [d, setD] = useState(null)
  const [logo, setLogo] = useState(null)
  const [fuentes, setFuentes] = useState(false)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    cargarFuentes().then(() => setFuentes(true))
    cargarImagen('/LOGO_RZHUB.webp').then(setLogo)
  }, [])

  useEffect(() => {
    const esc = e => { if (e.key === 'Escape') onCerrar() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCerrar])

  useEffect(() => {
    if (!user) return
    let activo = true
    Promise.all([
      supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, kickoff').eq('id', partidoId).single(),
      supabase.from('porra_predicciones').select('goles_zaragoza, goles_rival, goleadores').eq('partido_id', partidoId).eq('user_id', user.id).maybeSingle(),
      supabase.from('porra_puntos').select('user_id, puntos_total').order('puntos_total', { ascending: false }),
    ]).then(async ([p, m, r]) => {
      const partido = p.data
      const estadio = partido && partido.sede !== 'local'
        ? (await supabase.from('rivales').select('estadio').eq('nombre', partido.rival).maybeSingle()).data?.estadio
        : null
      if (activo) setD({ partido, mia: m.data, ranking: r.data || [], estadio })
    })
    return () => { activo = false }
  }, [partidoId, user])

  const partido = d?.partido
  const mia = d?.mia
  const { local, visitante, zaragozaLocal } = partido ? nombresPartido(partido) : { local: '', visitante: '', zaragozaLocal: true }
  const competicion = partido?.competicion ? partido.competicion.split(' · ')[0] : 'Primera Federación'
  const imgs = useImagenesPartido(local, visitante, competicion)

  const claveGoleadores = (mia?.goleadores || []).join('|')
  const [goleadores, setGoleadores] = useState({ clave: '', lista: [] })
  useEffect(() => {
    let activo = true
    const nombres = claveGoleadores ? claveGoleadores.split('|') : []
    if (!nombres.length) return
    supabase.from('players').select('name, short_name, photo').in('name', nombres).then(async ({ data }) => {
      const lista = await Promise.all(nombres.map(async n => {
        const j = (data || []).find(x => x.name === n)
        return { corto: j?.short_name || corto(n), foto: j?.photo ? await cargarImagen(urlParaCanvas(j.photo), { cors: true }) : null }
      }))
      if (activo) setGoleadores({ clave: claveGoleadores, lista })
    })
    return () => { activo = false }
  }, [claveGoleadores])

  const [avatar, setAvatar] = useState(null)
  useEffect(() => {
    let activo = true
    if (profile?.avatar_url) cargarImagen(urlParaCanvas(profile.avatar_url), { cors: true }).then(img => { if (activo) setAvatar(img) })
    return () => { activo = false }
  }, [profile?.avatar_url])

  const escudoRival = zaragozaLocal ? imgs.escudoVisitante : imgs.escudoLocal
  const colorRival = useMemo(() => (escudoRival ? colorEquipo(escudoRival) : null), [escudoRival])
  const recursos = useMemo(() => ({ logo, avatar, ...imgs, goleadores: goleadores.clave === claveGoleadores ? goleadores.lista : [] }),
    [logo, avatar, imgs, goleadores, claveGoleadores])

  const ranking = d?.ranking || []
  const puesto = user ? ranking.findIndex(r => r.user_id === user.id) + 1 : 0
  const puntos = ranking.find(r => r.user_id === user?.id)?.puntos_total
  const estadio = partido ? (zaragozaLocal ? ESTADIO_ZARAGOZA : limpiarEstadio(d?.estadio)) : ''
  const ronda = partido ? (partido.competicion ? partido.competicion.split(' · ').slice(1).join(' · ') : `Jornada ${partido.jornada}`) : ''
  const hora = partido?.kickoff ? horaMadrid(partido.kickoff) : ''
  const listo = !!(partido && mia && fuentes)

  useEffect(() => {
    const c = canvasRef.current
    if (!c || !listo) return
    dibujarGraficoMiPrediccion(contextoGrafico(c), {
      titulo: 'Mi predicción',
      cta: '¿Y tú? Haz tu pronóstico en rzhub.es/porra',
      usuario: { nombre: profile?.name, username: profile?.username, puesto: puesto || null, puntos },
      lineas: [`${local} - ${visitante}`, estadio, [ronda, hora && `${hora}H`].filter(Boolean).join(' - ')],
      golesLocal: zaragozaLocal ? mia.goles_zaragoza : mia.goles_rival,
      golesVisitante: zaragozaLocal ? mia.goles_rival : mia.goles_zaragoza,
      zaragozaLocal,
      colorRival: colorRival || undefined,
      colorRivalOscuro: colorRival ? oscurecer(colorRival, 0.45) : undefined,
    }, recursos)
  })

  const archivo = `rzhub-mi-prediccion-${slug(`${local} ${visitante}`)}.jpg`
  const compartir = async () => {
    const ok = await compartirCanvas(canvasRef.current, archivo)
    if (!ok) setAviso('Tu navegador no deja compartir: se ha descargado.')
  }

  return (
    <div className="saca-pred" role="dialog" aria-modal="true" aria-label="Tu predicción" onClick={e => { if (e.target === e.currentTarget) onCerrar() }}>
      <div className="saca-pred__caja">
        <button type="button" className="saca-pred__cerrar" onClick={onCerrar} aria-label="Cerrar">✕</button>
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className={`saca-pred__lienzo${listo ? '' : ' es-cargando'}`} />
        {!listo && <p className="saca-pred__nota">{!user ? 'Inicia sesión para sacar tu predicción.' : d && !mia ? 'Todavía no has hecho tu pronóstico de este partido.' : 'Preparando tu predicción…'}</p>}
        <div className="saca-pred__acciones">
          <button type="button" className="saca-pred__boton" disabled={!listo} onClick={compartir}>Compartir</button>
          <button type="button" className="saca-pred__boton saca-pred__boton--ghost" disabled={!listo} onClick={() => descargarCanvas(canvasRef.current, archivo)}>Descargar</button>
        </div>
        {aviso && <p className="saca-pred__nota">{aviso}</p>}
        <p className="saca-pred__nota">Súbela a tus historias o mándasela a tus amigos.</p>
      </div>
    </div>
  )
}

export default function SacaTuPrediccion({ partidoId, className = '' }) {
  const [abierto, setAbierto] = useState(false)
  useEffect(() => {
    if (!abierto) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [abierto])
  if (!partidoId) return null
  return (
    <>
      <button type="button" className={`saca-pred__abrir boton-dorado ${className}`} onClick={() => setAbierto(true)}>📸 Saca tu predicción</button>
      {/* Fuera de la tarjeta: dentro, un transform o un overflow del padre la recortaba y la página se quedaba bloqueada. */}
      {abierto && createPortal(<Lienzo partidoId={partidoId} onCerrar={() => setAbierto(false)} />, document.body)}
    </>
  )
}
