import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarRacha } from '../../lib/graficoRacha'
import { cargarFuente } from '../../lib/fuentesEditables'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo } from './CamposPrueba'

// Plantilla "Racha" (de prueba, 3:4): foto y la columna de los últimos
// partidos del Real Zaragoza (de la porra), con escudos y marcador.
const INICIAL = { cuantos: 10, competicion: 'liga', orden: 'antiguo', colores: 'resultado', quitados: [], fondo: 'azul', velo: 60, credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 } }
const RZ = 'Real Zaragoza'

export default function GraficoRacha({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_racha', INICIAL))
  useGuardarLocal('redaccion_grafico_racha', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const [todos, setTodos] = useState([])
  const [fuente, setFuente] = useState(false)

  useEffect(() => {
    cargarFuente({ familia: 'Montserrat', peso: 800 }).then(() => setFuente(true))
    supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, kickoff, goles_zaragoza, goles_rival')
      .eq('finalizado', true).order('kickoff', { ascending: false }).limit(40)
      .then(({ data }) => setTodos((data || []).filter(p => p.goles_zaragoza != null)))
  }, [])

  const n = Math.min(10, Math.max(3, Number(datos.cuantos) || 10))
  const candidatos = todos.filter(p => datos.competicion === 'todas' || !p.competicion).filter(p => !(datos.quitados || []).includes(p.id)).slice(0, n)
  const ordenados = datos.orden === 'reciente' ? candidatos : [...candidatos].reverse()
  const partidos = ordenados.map(p => {
    const casa = p.sede === 'local'
    return {
      local: casa ? RZ : p.rival, visitante: casa ? p.rival : RZ,
      golesLocal: casa ? p.goles_zaragoza : p.goles_rival, golesVisitante: casa ? p.goles_rival : p.goles_zaragoza,
      resultado: p.goles_zaragoza > p.goles_rival ? 'V' : p.goles_zaragoza < p.goles_rival ? 'D' : 'E',
    }
  })

  const clave = partidos.map(p => `${p.local}>${p.visitante}`).join('|')
  const [escudos, setEscudos] = useState({ clave: '', lista: [] })
  useEffect(() => {
    let activo = true
    const pares = clave ? clave.split('|').map(x => x.split('>')) : []
    Promise.all(pares.map(([a, b]) => Promise.all([cargarImagen(encodeURI(escudoDe(a) || '')), cargarImagen(encodeURI(escudoDe(b) || ''))])))
      .then(lista => { if (activo) setEscudos({ clave, lista }) })
    return () => { activo = false }
  }, [clave])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarRacha(contextoGrafico(c), { ...datos, partidos }, { logo, foto, escudos: escudos.clave === clave ? escudos.lista : [] })
  }) // tras cada render: dibujar es barato
  void fuentesListas; void fuente

  const ganados = partidos.filter(p => p.resultado === 'V').length
  const empates = partidos.filter(p => p.resultado === 'E').length
  const alternar = id => setDatos(d => {
    const q = d.quitados || []
    return { ...d, quitados: q.includes(id) ? q.filter(x => x !== id) : [...q, id] }
  })

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas graficos-canvas--34" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-racha-${n}-partidos.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partidos</legend>
          <div className="graficos-fila">
            <label className="graficos-campo">
              Cuántos
              <select value={n} onChange={e => cambiar({ cuantos: Number(e.target.value) })}>
                {[3, 4, 5, 6, 7, 8, 9, 10].map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </label>
            <label className="graficos-campo">
              Competición
              <select value={datos.competicion} onChange={e => cambiar({ competicion: e.target.value, quitados: [] })}>
                <option value="liga">Solo liga</option>
                <option value="todas">Liga y Copa</option>
              </select>
            </label>
          </div>
          <div className="graficos-fila">
            <label className="graficos-campo">
              Orden
              <select value={datos.orden} onChange={e => cambiar({ orden: e.target.value })}>
                <option value="antiguo">El más antiguo arriba</option>
                <option value="reciente">El más reciente arriba</option>
              </select>
            </label>
            <label className="graficos-campo">
              Color de las filas
              <select value={datos.colores} onChange={e => cambiar({ colores: e.target.value })}>
                <option value="resultado">Según el resultado</option>
                <option value="verde">Todo verde (como la referencia)</option>
                <option value="azul">Todo azul RZ Hub</option>
              </select>
            </label>
          </div>
          <p className="graficos-nota">{partidos.length} partidos: {ganados} victorias, {empates} empates y {partidos.length - ganados - empates} derrotas. Desmarca los que no quieras que salgan.</p>
          {todos.filter(p => datos.competicion === 'todas' || !p.competicion).slice(0, n + (datos.quitados || []).length).map(p => (
            <label key={p.id} className="graficos-check">
              <input type="checkbox" checked={!(datos.quitados || []).includes(p.id)} onChange={() => alternar(p.id)} />
              {' '}{p.competicion ? 'Copa' : `J${p.jornada}`} · {p.sede === 'local' ? 'vs' : 'en'} {p.rival} ({p.goles_zaragoza}-{p.goles_rival})
            </label>
          ))}
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
