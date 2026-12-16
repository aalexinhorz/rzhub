import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarResultadosEscudos } from '../../lib/graficoResultadosEscudos'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Resultados": los partidos jugados del Real Zaragoza (de la
// porra) como casillas con el escudo del rival y "V | 0-2". Se filtran por
// sede, competición y tramo, y se puede quitar alguno a mano.
const INICIAL = {
  antetitulo: 'Primera vuelta', titulo: 'Partidos fuera de casa',
  explicacion: 'Partidos del Real Zaragoza en Primera Federación fuera de casa en la 26/27',
  sede: 'visitante', competicion: 'liga', tramo: 'primera', ultimos: 10, quitados: [],
  credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}
const TITULO_SEDE = { visitante: 'Partidos fuera de casa', local: 'Partidos en casa', todos: 'Todos los partidos' }
const TRAMO = { temporada: 'Temporada 26/27', primera: 'Primera vuelta', segunda: 'Segunda vuelta', ultimos: 'Últimos partidos' }

export default function GraficoResultadosEscudos({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_resultados_escudos', INICIAL))
  useGuardarLocal('redaccion_grafico_resultados_escudos', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const [todos, setTodos] = useState([])

  useEffect(() => {
    supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, fecha, kickoff, goles_zaragoza, goles_rival')
      .eq('finalizado', true).order('kickoff', { ascending: true })
      .then(({ data }) => setTodos((data || []).filter(p => p.goles_zaragoza != null)))
  }, [])

  // Los partidos que tocan con los filtros (antes de quitar ninguno).
  const candidatos = useMemo(() => {
    let l = todos
    if (datos.sede !== 'todos') l = l.filter(p => p.sede === datos.sede)
    if (datos.competicion === 'liga') l = l.filter(p => !p.competicion)
    if (datos.competicion === 'copa') l = l.filter(p => p.competicion)
    if (datos.tramo === 'primera') l = l.filter(p => !p.competicion ? p.jornada <= 19 : p.fecha < '2027-01-01')
    if (datos.tramo === 'segunda') l = l.filter(p => !p.competicion ? p.jornada >= 20 : p.fecha >= '2027-01-01')
    if (datos.tramo === 'ultimos') l = l.slice(-Math.max(1, Number(datos.ultimos) || 10))
    return l
  }, [todos, datos.sede, datos.competicion, datos.tramo, datos.ultimos])
  const elegidos = candidatos.filter(p => !(datos.quitados || []).includes(p.id))
  const partidos = elegidos.map(p => {
    const rz = p.goles_zaragoza, ri = p.goles_rival
    const marcador = p.sede === 'local' ? `${rz}-${ri}` : `${ri}-${rz}` // el local primero
    return { rival: p.rival, resultado: rz > ri ? 'V' : rz < ri ? 'D' : 'E', marcador }
  })

  const clave = partidos.map(p => p.rival).join('|')
  const [escudos, setEscudos] = useState({ clave: '', lista: [] })
  useEffect(() => {
    let activo = true
    Promise.all(clave.split('|').map(r => (r ? cargarImagen(encodeURI(escudoDe(r) || '')) : null)))
      .then(lista => { if (activo) setEscudos({ clave, lista }) })
    return () => { activo = false }
  }, [clave])
  const recursos = useMemo(() => ({ foto, logo, escudos: escudos.clave === clave ? escudos.lista : [] }), [foto, logo, escudos, clave])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarResultadosEscudos(contextoGrafico(c), { ...datos, partidos }, recursos)
  }) // tras cada render: la lista se recalcula y dibujar es barato
  void fuentesListas

  // Al cambiar un filtro, los títulos de serie siguen al filtro.
  const filtro = c => setDatos(d => {
    const n = { ...d, ...c, quitados: [] }
    return { ...n, antetitulo: TRAMO[n.tramo], titulo: TITULO_SEDE[n.sede] }
  })
  const alternar = id => setDatos(d => {
    const q = d.quitados || []
    return { ...d, quitados: q.includes(id) ? q.filter(x => x !== id) : [...q, id] }
  })
  const ganados = partidos.filter(p => p.resultado === 'V').length
  const empatados = partidos.filter(p => p.resultado === 'E').length

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-${slug(`${datos.antetitulo} ${datos.titulo}`)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partidos</legend>
          <div className="graficos-fila">
            <label className="graficos-campo">
              Dónde
              <select value={datos.sede} onChange={e => filtro({ sede: e.target.value })}>
                <option value="visitante">Fuera de casa</option>
                <option value="local">En casa</option>
                <option value="todos">Todos</option>
              </select>
            </label>
            <label className="graficos-campo">
              Competición
              <select value={datos.competicion} onChange={e => filtro({ competicion: e.target.value })}>
                <option value="liga">Liga</option>
                <option value="copa">Copa del Rey</option>
                <option value="todas">Todas</option>
              </select>
            </label>
          </div>
          <div className="graficos-fila">
            <label className="graficos-campo">
              Tramo
              <select value={datos.tramo} onChange={e => filtro({ tramo: e.target.value })}>
                <option value="temporada">Toda la temporada</option>
                <option value="primera">Primera vuelta</option>
                <option value="segunda">Segunda vuelta</option>
                <option value="ultimos">Últimos partidos</option>
              </select>
            </label>
            {datos.tramo === 'ultimos' && (
              <label className="graficos-campo graficos-campo--valor">Cuántos<input type="number" min="1" max="20" value={datos.ultimos} onChange={e => filtro({ ultimos: e.target.value })} /></label>
            )}
          </div>
          <p className="graficos-nota">{partidos.length} partidos: {ganados} victorias, {empatados} empates y {partidos.length - ganados - empatados} derrotas. Desmarca los que no quieras que salgan (hasta 20).</p>
          {candidatos.map(p => (
            <label key={p.id} className="graficos-check">
              <input type="checkbox" checked={!(datos.quitados || []).includes(p.id)} onChange={() => alternar(p.id)} />
              {' '}{p.competicion ? 'Copa' : `J${p.jornada}`} · {p.sede === 'local' ? 'vs' : 'en'} {p.rival} ({p.goles_zaragoza}-{p.goles_rival})
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Textos</legend>
          <label className="graficos-campo">Antetítulo (en amarillo)<input value={datos.antetitulo} onChange={e => cambiar({ antetitulo: e.target.value })} /></label>
          <label className="graficos-campo">Título<input value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          <label className="graficos-campo">Explicación (abajo)<textarea rows={2} value={datos.explicacion} onChange={e => cambiar({ explicacion: e.target.value })} /></label>
          <p className="graficos-nota">El marcador va con el local primero. Verde: victoria; amarillo: empate; rojo: derrota.</p>
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
