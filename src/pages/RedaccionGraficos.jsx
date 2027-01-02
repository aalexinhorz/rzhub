import { createElement, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import SEO from '../components/SEO'
import GraficoUltimosPartidos from '../components/graficos/GraficoUltimosPartidos'
import GraficoResultadosEscudos from '../components/graficos/GraficoResultadosEscudos'
import GraficoEscudosCifras from '../components/graficos/GraficoEscudosCifras'
import GraficoPortadaDatos from '../components/graficos/GraficoPortadaDatos'
import GraficoUnete from '../components/graficos/GraficoUnete'
import GraficoPortada2 from '../components/graficos/GraficoPortada2'
import GraficoPortada3 from '../components/graficos/GraficoPortada3'
import GraficoTresCifras from '../components/graficos/GraficoTresCifras'
import GraficoCita from '../components/graficos/GraficoCita'
import GraficoMinutos from '../components/graficos/GraficoMinutos'
import GraficoDueloCifras from '../components/graficos/GraficoDueloCifras'
import GraficoRacha from '../components/graficos/GraficoRacha'
import GraficoTopTabla from '../components/graficos/GraficoTopTabla'
import GraficoTop5 from '../components/graficos/GraficoTop5'
import GraficoRanking from '../components/graficos/GraficoRanking'
import GraficoAgenda from '../components/graficos/GraficoAgenda'
import GraficoMes from '../components/graficos/GraficoMes'
import GraficoTablaCompleta from '../components/graficos/GraficoTablaCompleta'
import { GraficoDatoPartido, GraficoFilaResultados, GraficoFinalCaja, GraficoFinalFecha, GraficoFinalGoleadores, GraficoGolesTotal, GraficoTuit, GraficoUltimosN } from '../components/graficos/GraficosPrueba2'
import GraficoRadar from '../components/graficos/GraficoRadar'
import GraficoStatsPartido from '../components/graficos/GraficoStatsPartido'
import { PLANTILLAS, SECCIONES } from '../lib/plantillasGraficos'
import IdeasHoy from '../components/graficos/IdeasHoy'
import SolicitudesUnete from '../components/graficos/SolicitudesUnete'
import GraficoEstadisticas from '../components/graficos/GraficoEstadisticas'
import GraficoClasificacion from '../components/graficos/GraficoClasificacion'
import GraficoSuperordenador from '../components/graficos/GraficoSuperordenador'
import GraficoNoticia from '../components/graficos/GraficoNoticia'
import GraficoCalendario from '../components/graficos/GraficoCalendario'
import GraficoRankingJugadores from '../components/graficos/GraficoRankingJugadores'
import GraficoMapaCalor from '../components/graficos/GraficoMapaCalor'
import GraficoSiguenos from '../components/graficos/GraficoSiguenos'
import GraficoSimulacion from '../components/graficos/GraficoSimulacion'
import GraficoVersus from '../components/graficos/GraficoVersus'
import GraficoRankingEquipos from '../components/graficos/GraficoRankingEquipos'
import GraficoBarras from '../components/graficos/GraficoBarras'
import GraficoNovedad from '../components/graficos/GraficoNovedad'
import GraficoCaraACara from '../components/graficos/GraficoCaraACara'
import GraficoMercado from '../components/graficos/GraficoMercado'
import GraficoResultado from '../components/graficos/GraficoResultado'
import GraficoPrevia from '../components/graficos/GraficoPrevia'
import GraficoRival from '../components/graficos/GraficoRival'
import GraficoPorra from '../components/graficos/GraficoPorra'
import GraficoPartido from '../components/graficos/GraficoPartido'
import GraficoOnTour from '../components/graficos/GraficoOnTour'
import GraficoHorario from '../components/graficos/GraficoHorario'
import GraficoDondeVer from '../components/graficos/GraficoDondeVer'
import GraficoPortada from '../components/graficos/GraficoPortada'
import GraficoFinde from '../components/graficos/GraficoFinde'
import GraficoHerramienta from '../components/graficos/GraficoHerramienta'
import GraficoRivalCopa from '../components/graficos/GraficoRivalCopa'
import GraficoSorteoCopa from '../components/graficos/GraficoSorteoCopa'
import GraficoNotasPartido from '../components/graficos/GraficoNotasPartido'
import GraficoMiPrediccion from '../components/graficos/GraficoMiPrediccion'
import GraficoGanadoresPorra from '../components/graficos/GraficoGanadoresPorra'
import GraficoPorPartido from '../components/graficos/GraficoPorPartido'
import GraficoCarrusel from '../components/graficos/GraficoCarrusel'
import GraficoDato from '../components/graficos/GraficoDato'
import GraficoComparativa from '../components/graficos/GraficoComparativa'
import GraficoMicroobjetivos from '../components/graficos/GraficoMicroobjetivos'
import GraficoConvocatoria from '../components/graficos/GraficoConvocatoria'
import GraficoJugador from '../components/graficos/GraficoJugador'
import GestionPartidos from '../components/graficos/GestionPartidos'
import EnviarAvisoPush from '../components/graficos/EnviarAvisoPush'
import { cargarFuentes } from '../lib/graficoStats'
import { cargarImagen } from '../lib/graficosComun'
import './RedaccionGraficos.css'

// Herramienta privada (redactores) para hacer gráficos de redes 1080×1350
// con las plantillas de RZ Hub y descargarlos o compartirlos desde el móvil.

// Cada plantilla: sección de la galería, nombre, descripción corta de la
// tarjeta, texto del botón y la ayuda larga que sale ya dentro del editor.
const EDITORES = {
  'resultado': GraficoResultado, 'stats-partido': GraficoStatsPartido, 'portada-datos': GraficoPortadaDatos, 'notas-partido': GraficoNotasPartido, 'horario': GraficoHorario, 'donde-ver': GraficoDondeVer, 'partido': GraficoPartido,
  'rival': GraficoRival, 'previa': GraficoPrevia, 'porra': GraficoPorra, 'mi-prediccion': GraficoMiPrediccion, 'ganadores-porra': GraficoGanadoresPorra,
  'on-tour': GraficoOnTour, 'cara-a-cara': GraficoCaraACara, 'rival-copa': GraficoRivalCopa, 'sorteo-copa': GraficoSorteoCopa, 'convocatoria': GraficoConvocatoria,
  'finde': GraficoFinde, 'clasificacion': GraficoClasificacion, 'superordenador': GraficoSuperordenador, 'calendario': GraficoCalendario, 'estadisticas': GraficoEstadisticas,
  'barras': GraficoBarras, 'ranking-equipos': GraficoRankingEquipos, 'escudos-cifras': GraficoEscudosCifras, 'resultados-escudos': GraficoResultadosEscudos, 'ultimos-partidos': GraficoUltimosPartidos, 'ranking-jugadores': GraficoRankingJugadores, 'mapa-calor': GraficoMapaCalor, 'siguenos': GraficoSiguenos, 'simulacion': GraficoSimulacion, 'versus': GraficoVersus, 'radar': GraficoRadar,
  'por-partido': GraficoPorPartido, 'dato': GraficoDato, 'comparativa': GraficoComparativa, 'microobjetivos': GraficoMicroobjetivos, 'jugador': GraficoJugador, 'noticia': GraficoNoticia,
  'mercado': GraficoMercado, 'portada': GraficoPortada, 'carrusel': GraficoCarrusel, 'herramienta': GraficoHerramienta,
  'novedad': GraficoNovedad, 'unete': GraficoUnete, 'portada-2': GraficoPortada2, 'portada-3': GraficoPortada3, 'tres-cifras': GraficoTresCifras, 'cita': GraficoCita, 'minutos': GraficoMinutos, 'duelo-cifras': GraficoDueloCifras, 'racha': GraficoRacha, 'top-tabla': GraficoTopTabla, 'top-5': GraficoTop5, 'ranking': GraficoRanking, 'agenda': GraficoAgenda, 'mes': GraficoMes, 'tabla-completa': GraficoTablaCompleta, 'dato-partido': GraficoDatoPartido, 'final-fecha': GraficoFinalFecha, 'ultimos-n': GraficoUltimosN, 'final-caja': GraficoFinalCaja, 'tuit': GraficoTuit, 'fila-resultados': GraficoFilaResultados, 'goles-total': GraficoGolesTotal, 'final-goleadores': GraficoFinalGoleadores,
}

function IconoSeccion({ tipo }) {
  const p = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (tipo === 'barras') return <svg {...p}><path d="M5 20V11M12 20V4M19 20v-6" /></svg>
  if (tipo === 'probeta') return <svg {...p}><path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7 15h10" /></svg>
  if (tipo === 'megafono') return <svg {...p}><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
  return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7l4 3-1.5 4.5h-5L8 10z" /></svg>
}

export default function RedaccionGraficos() {
  const { user, profile, loading } = useAuth()
  const navigate = useNavigate()
  // La plantilla abierta va en la URL (?plantilla=…): así el botón de atrás
  // del navegador o del móvil vuelve a la galería.
  const [params, setParams] = useSearchParams()
  const [logo, setLogo] = useState(null)
  const [fuentesListas, setFuentesListas] = useState(false)

  useEffect(() => {
    if (loading) return
    if (!user) { navigate('/'); return }
    if (profile && !profile.es_redactor) navigate('/')
  }, [user, profile, loading, navigate])

  useEffect(() => {
    cargarFuentes().then(() => setFuentesListas(true))
    cargarImagen('/LOGO_RZHUB.webp').then(setLogo)
  }, [])

  const abrir = id => { setParams({ plantilla: id }); window.scrollTo(0, 0) }
  const volver = () => { if (window.history.state?.idx > 0) navigate(-1); else setParams({}) }

  if (loading || !user || !profile?.es_redactor) return <div className="graficos-page" />
  const actual = PLANTILLAS.find(p => p.id === params.get('plantilla'))
  const vistaPartidos = params.get('vista') === 'partidos'
  const vistaSolicitudes = params.get('vista') === 'solicitudes'
  const vistaIdeas = params.get('vista') === 'ideas'

  return (
    <div className="graficos-page">
      <SEO title="Gráficos | RZ Hub" description="Herramienta interna de gráficos." path="/redaccion-graficos" noindex />
      {vistaIdeas ? (
        <>
          <div className="graficos-cabecera">
            <button type="button" className="graficos-volver" onClick={volver}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              Gráficos
            </button>
            <h1>Ideas de hoy</h1>
            <p>Qué plantilla encaja ahora y por qué, según el momento de la semana y los datos. Pulsa una para abrirla.</p>
          </div>
          <IdeasHoy abrir={abrir} />
        </>
      ) : vistaSolicitudes ? (
        <>
          <div className="graficos-cabecera">
            <button type="button" className="graficos-volver" onClick={volver}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              Gráficos
            </button>
            <h1>Solicitudes para unirse</h1>
            <p>La gente que ha dejado su contacto en rzhub.es/unete para colaborar. Marca como revisadas las que ya hayas contestado.</p>
          </div>
          <SolicitudesUnete />
        </>
      ) : vistaPartidos ? (
        <>
          <div className="graficos-cabecera">
            <button type="button" className="graficos-volver" onClick={volver}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              Gráficos
            </button>
            <h1>Partidos y horarios</h1>
            <p>Añade partidos (por ejemplo, de Copa) y cambia el día y la hora cuando se confirmen. Se guarda en la porra y el calendario de la web se actualiza solo.</p>
          </div>
          <GestionPartidos />
          <EnviarAvisoPush />
        </>
      ) : !actual ? (
        <div className="graficos-galeria">
          <header className="graficos-galeria__cabecera">
            <p className="graficos-galeria__eyebrow">Redacción · RZ Hub</p>
            <h1>Gráficos</h1>
            <p>Elige una plantilla, rellénala y descárgala lista para redes (1080×1350).</p>
            <button type="button" className="graficos-volver graficos-partidos-link" onClick={() => { setParams({ vista: 'ideas' }); window.scrollTo(0, 0) }}>💡 Ideas de hoy</button>
            <button type="button" className="graficos-volver graficos-partidos-link" onClick={() => { setParams({ vista: 'partidos' }); window.scrollTo(0, 0) }}>📅 Partidos y horarios</button>
            <button type="button" className="graficos-volver graficos-partidos-link" onClick={() => { setParams({ vista: 'solicitudes' }); window.scrollTo(0, 0) }}>🙋 Solicitudes para unirse</button>
          </header>
          {SECCIONES.map(sec => (
            <section key={sec.id} className="graficos-seccion" aria-labelledby={`graficos-sec-${sec.id}`}>
              <h2 id={`graficos-sec-${sec.id}`}><IconoSeccion tipo={sec.icono} />{sec.titulo}</h2>
              <div className="graficos-tarjetas">
                {PLANTILLAS.filter(p => p.seccion === sec.id).map(p => (
                  <article key={p.id} className="graficos-tarjeta">
                    <button type="button" className="graficos-tarjeta__miniatura" onClick={() => abrir(p.id)} aria-label={`Abrir ${p.label}`}>
                      <img src={`/graficos/${p.id}.webp`} alt="" loading="lazy" width="540" height="675" />
                    </button>
                    <div className="graficos-tarjeta__cuerpo">
                      <h3>{p.label}</h3>
                      <p>{p.desc}</p>
                      <button type="button" className="graficos-tarjeta__boton" onClick={() => abrir(p.id)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="14" height="14" rx="2" /><path d="M3 15l4-4 4 4 2-2 4 4M19 3v6M16 6h6" /></svg>
                        Generar {p.boton}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <>
          <div className="graficos-cabecera">
            <button type="button" className="graficos-volver" onClick={volver}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              Todas las plantillas
            </button>
            <h1>{actual.label}</h1>
            <p>{actual.ayuda}</p>
          </div>
          {createElement(EDITORES[actual.id], { logo, fuentesListas })}
        </>
      )}
    </div>
  )
}
