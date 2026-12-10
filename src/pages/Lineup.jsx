import { useState, useEffect } from 'react'
import SEO, { SITE_URL } from '../components/SEO'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import Field from '../components/Field'
import SidePanel from '../components/SidePanel'
import Footer from '../components/Footer'
import PorraCTA from '../components/PorraCTA'
import usePlayers from '../hooks/usePlayers'
import useAuth from '../hooks/useAuth'
import { supabase } from '../hooks/useAuth'
import { formations, formationsList } from '../lib/formations'
import { urlParaCanvas } from '../lib/graficosComun'

export { formationsList }

export default function Lineup() {
  const { players, loading, error: playersError, refetch: refetchPlayers, addCustomPlayer } = usePlayers()
  // Solo bloquea la página entera en la carga inicial: un "Reintentar"
  // desde el selector de jugadores (tras un error) vuelve a poner
  // loading=true, y si eso desmontara Field/SidePanel se perdería el
  // modal abierto y la posición que se estaba rellenando.
  const [huboCargaInicial, setHuboCargaInicial] = useState(false)
  useEffect(() => { if (!loading) setHuboCargaInicial(true) }, [loading])
  const { user, profile } = useAuth()
  // Escudo a la izquierda del nombre: solo para la redacción (acceso a Gráficos).
  const [escudo, setEscudo] = useState('')
  const escudoVisible = profile?.es_redactor ? escudo : ''
  // Plantilla de un rival (solo redacción) para montar su once probable.
  const [equipoRival, setEquipoRival] = useState('')
  const [jugadoresRival, setJugadoresRival] = useState([])
  const rivalActivo = profile?.es_redactor ? equipoRival : ''
  useEffect(() => {
    if (!rivalActivo) { setJugadoresRival([]); return }
    const POS = { Portero: 'POR', Defensa: 'DEF', Centrocampista: 'MED', Delantero: 'DEL' }
    supabase.from('rivales_plantilla').select('id, nombre, posicion, foto_url').eq('rival_id', rivalActivo).order('nombre')
      .then(({ data }) => setJugadoresRival((data || []).map(j => {
        const partes = j.nombre.trim().split(/\s+/)
        return { id: `rv_${j.id}`, name: j.nombre, shortName: partes.length > 1 ? partes.slice(1).join(' ') : j.nombre, position: POS[j.posicion] || 'MED', photo: j.foto_url ? urlParaCanvas(j.foto_url) : 'https://gqslryreaiqmvnyyhwzf.supabase.co/storage/v1/object/public/photoplayers/fallback-dark.png', team: '', teamLogo: '', isZaragoza: false, isCantera: false }
      })))
  }, [rivalActivo])
  const jugadoresLineup = rivalActivo ? jugadoresRival : players
  function cambiarEquipoRival(id) { setEquipoRival(id); setSlots({}); setSubs({}) }
  const [formation, setFormation] = useState('4-2-3-1')
  const [slots, setSlots] = useState({})
  const [subs, setSubs] = useState({})
  const [teamName, setTeamName] = useState('El XI del Real Zaragoza')
  const [fichajes, setFichajes] = useState([])
  const [ventas, setVentas] = useState([])

  const slotsLayout = formations[formation]

  // Distancia mínima antes de considerarlo un arrastre (no un simple clic),
  // para poder seguir abriendo el modal de "cambiar jugador" con un clic.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  function handleDragEnd({ active, over }) {
    if (!over || active.id === over.id) return
    const fromId = active.id
    const toId = over.id

    setSlots(prev => {
      const n = { ...prev }
      const fromPlayer = n[fromId]
      const toPlayer = n[toId]
      if (toPlayer) n[fromId] = toPlayer; else delete n[fromId]
      if (fromPlayer) n[toId] = fromPlayer; else delete n[toId]
      return n
    })
    setSubs(prev => {
      const n = { ...prev }
      const fromSubs = n[fromId]
      const toSubs = n[toId]
      if (toSubs) n[fromId] = toSubs; else delete n[fromId]
      if (fromSubs) n[toId] = fromSubs; else delete n[toId]
      return n
    })
  }

  function handleChangeFormation(newFormation) {
    const oldLayout = formations[formation]
    const newLayout = formations[newFormation]
    const playersByLabel = {}
    oldLayout.forEach(slot => {
      const player = slots[slot.id]
      if (player) {
        if (!playersByLabel[slot.label]) playersByLabel[slot.label] = []
        playersByLabel[slot.label].push({ player, sub: subs[slot.id] })
      }
    })
    const newSlots = {}
    const newSubs = {}
    const usedIndexes = {}
    newLayout.forEach(slot => {
      const label = slot.label
      const idx = usedIndexes[label] || 0
      if (playersByLabel[label] && playersByLabel[label][idx]) {
        newSlots[slot.id] = playersByLabel[label][idx].player
        if (playersByLabel[label][idx].sub) newSubs[slot.id] = playersByLabel[label][idx].sub
        usedIndexes[label] = idx + 1
      }
    })
    setFormation(newFormation)
    setSlots(newSlots)
    setSubs(newSubs)
  }

  function handleSelectPlayer(slotId, player) {
    const prevPlayer = slots[slotId]
    if (prevPlayer && !prevPlayer.isZaragoza) {
      setFichajes(prev => prev.filter(f => f.id !== prevPlayer.id))
    }
    if (!player.isZaragoza) {
      setFichajes(prev => {
        if (prev.find(f => f.id === player.id)) return prev
        return [...prev, { ...player, valor: 0 }]
      })
    }
    setSlots(prev => ({ ...prev, [slotId]: player }))
  }

  function handleRemovePlayer(slotId) {
    const player = slots[slotId]
    if (player && !player.isZaragoza) {
      const stillInField = Object.entries(slots).some(([id, p]) => id !== slotId && p?.id === player.id)
      if (!stillInField) setFichajes(prev => prev.filter(f => f.id !== player.id))
    }
    setSlots(prev => { const n = { ...prev }; delete n[slotId]; return n })
    setSubs(prev => { const n = { ...prev }; delete n[slotId]; return n })
  }

  async function handleGuardar(nombrePersonalizado) {
    if (!user) return
    if (Object.keys(slots).length === 0) {
      alert('Añade al menos un jugador antes de guardar.')
      throw new Error('Sin jugadores')
    }
    await supabase.from('profiles').upsert({
      id: user.id,
      name: user.user_metadata?.name || user.email,
      avatar_url: user.user_metadata?.avatar_url || null,
    })
    const { error } = await supabase.from('lineups').insert({
      user_id: user.id,
      user_name: user.user_metadata?.name || user.email,
      team_name: nombrePersonalizado || teamName,
      formation,
      slots,
      subs,
      ...(escudoVisible ? { escudo: escudoVisible } : {}),
      ...(rivalActivo ? { equipo: rivalActivo } : {}),
    })
    if (error) throw error
  }

  if (loading && !huboCargaInicial) return (
    <div style={{ minHeight: 'calc(100vh - 72px)', background: '#060D1A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ fontFamily: 'Archivo, sans-serif', fontSize: '18px', color: 'rgba(255,255,255,0.4)' }}>Cargando plantilla...</p>
    </div>
  )

  return (
    <div style={{ position: 'relative', isolation: 'isolate', minHeight: 'calc(100vh - 72px)', background: '#060D1A', fontFamily: 'Archivo, sans-serif' }}>
      {/* Misma imagen panorámica de estadio/afición que usa .editorial-section */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 0,
        background: `linear-gradient(180deg, rgba(4, 18, 46, 0.94) 0%, rgba(7, 35, 88, 0.90) 35%, rgba(10, 68, 145, 0.82) 65%, rgba(4, 18, 46, 0.95) 100%), url('/images/estadio-comunidad.webp') center center / cover no-repeat`,
        filter: 'saturate(0.82) contrast(0.94)',
      }} />
      <div style={{ position: 'relative', zIndex: 1 }}>
      <SEO
        title="Alineación del Real Zaragoza | Crea tu XI | RZ Hub"
        description="Crea tu alineación ideal del Real Zaragoza. Elige formación, coloca a los jugadores de la plantilla y comparte tu XI con otros zaragocistas."
        keywords="alineación Real Zaragoza, crear XI Real Zaragoza, once titular Real Zaragoza, formación Real Zaragoza, plantilla Real Zaragoza 26/27"
        path="/lineup"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Alineación del Real Zaragoza | RZ Hub',
          url: `${SITE_URL}/lineup`,
          applicationCategory: 'SportsApplication',
          operatingSystem: 'Web',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          description: 'Herramienta para crear y compartir tu alineación ideal del Real Zaragoza eligiendo formación y jugadores de la plantilla.',
        }}
      />

      {/* Header de página */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.07)', padding: '28px clamp(16px,4vw,40px) 24px', maxWidth: '1200px', margin: '0 auto' }}>
        <p style={{ color: '#FFC800', fontFamily: 'Archivo, sans-serif', fontSize: '11px', fontWeight: '700', letterSpacing: '2px', textTransform: 'uppercase', margin: '0 0 6px' }}>
          REAL ZARAGOZA · TEMPORADA 26/27
        </p>
        <h1 style={{ fontFamily: 'Humane, sans-serif', fontWeight: '700', fontSize: 'clamp(56px, 10vw, 96px)', color: '#ffffff', textTransform: 'uppercase', margin: 0, lineHeight: 0.85, letterSpacing: '-1px' }}>
          LINE-UP
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'Archivo, sans-serif', fontSize: '14px', margin: '12px 0 0' }}>
          Crea tu once ideal y compártelo con la comunidad.
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', maxWidth: '1200px', margin: '0 auto', padding: '24px clamp(16px,4vw,40px) 64px', gap: '24px' }}>
        <DndContext collisionDetection={closestCenter} sensors={sensors} onDragEnd={handleDragEnd}>
          <Field
            slotsLayout={slotsLayout}
            slots={slots}
            subs={subs}
            teamName={teamName}
            setTeamName={setTeamName}
            escudo={escudoVisible}
            formation={formation}
            allPlayers={jugadoresLineup}
            playersLoading={loading}
            playersError={playersError}
            onRetryPlayers={refetchPlayers}
            onSelectPlayer={handleSelectPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSelectSub={(slotId, subIndex, player) => setSubs(prev => ({ ...prev, [slotId]: { ...prev[slotId], [subIndex]: player } }))}
            onRemoveSub={(slotId, subIndex) => setSubs(prev => {
              const n = { ...prev }
              if (n[slotId]) { const s = { ...n[slotId] }; delete s[subIndex]; n[slotId] = s }
              return { ...n }
            })}
            onAddCustomPlayer={addCustomPlayer}
            onGuardar={handleGuardar}
            user={user}
          />
          <SidePanel
            formation={formation}
            setFormation={handleChangeFormation}
            teamName={teamName}
            setTeamName={setTeamName}
            puedeEscudo={!!profile?.es_redactor}
            equipoRival={equipoRival}
            setEquipoRival={cambiarEquipoRival}
            escudo={escudo}
            setEscudo={setEscudo}
            slots={slots}
            setSlots={setSlots}
            setSubs={setSubs}
            players={players}
            fichajes={fichajes}
            setFichajes={setFichajes}
            ventas={ventas}
            setVentas={setVentas}
          />
        </DndContext>
      </div>
      <PorraCTA />
      <Footer />
      </div>
    </div>
  )
}