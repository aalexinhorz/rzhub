import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, ZONA_FOTO, dibujarUltimosPartidos } from '../../lib/graficoUltimosPartidos'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Últimos partidos": los últimos 2-5 partidos jugados del Real
// Zaragoza (de la porra) con escudo, casa/fuera y marcador, y el resumen de
// goles y puntos. Los textos de serie se calculan; todos se pueden cambiar.
const INICIAL = {
  cuantos: 3, competicion: 'liga', titulo: '', subtitulo: '', explicacion: '',
  resumenGoles: '', resumenPuntos: '', credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoUltimosPartidos({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_ultimos', INICIAL))
  useGuardarLocal('redaccion_grafico_ultimos', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const [todos, setTodos] = useState([])

  useEffect(() => {
    supabase.from('porra_partidos').select('id, rival, sede, jornada, competicion, kickoff, goles_zaragoza, goles_rival')
      .eq('finalizado', true).order('kickoff', { ascending: false }).limit(40)
      .then(({ data }) => setTodos((data || []).filter(p => p.goles_zaragoza != null)))
  }, [])

  const n = Math.min(5, Math.max(2, Number(datos.cuantos) || 3))
  // Del más reciente al más antiguo, como en el ejemplo.
  const elegidos = todos.filter(p => datos.competicion === 'todas' || !p.competicion).slice(0, n)
  const partidos = elegidos.map(p => {
    const rz = p.goles_zaragoza, ri = p.goles_rival
    return {
      rival: p.rival, local: p.sede === 'local',
      resultado: rz > ri ? 'V' : rz < ri ? 'D' : 'E',
      marcador: p.sede === 'local' ? `${rz}-${ri}` : `${ri}-${rz}`,
    }
  })
  const goles = elegidos.reduce((s, p) => s + p.goles_zaragoza, 0)
  const puntos = elegidos.reduce((s, p) => s + (p.goles_zaragoza > p.goles_rival ? 3 : p.goles_zaragoza === p.goles_rival ? 1 : 0), 0)
  const enLiga = datos.competicion === 'liga'
  const auto = {
    titulo: `Últimos ${elegidos.length} partidos`,
    subtitulo: enLiga ? 'del Real Zaragoza en liga' : 'del Real Zaragoza',
    explicacion: `El Real Zaragoza suma ${puntos} de ${elegidos.length * 3} puntos en los últimos ${elegidos.length} partidos${enLiga ? ' de liga' : ''}`,
    resumenGoles: String(goles), resumenPuntos: `${puntos}/${elegidos.length * 3}`,
  }
  const v = k => datos[k] || auto[k]
  const final = {
    titulo: v('titulo'), subtitulo: v('subtitulo'), explicacion: v('explicacion'), credito: datos.credito, ajusteFoto: datos.ajusteFoto,
    partidos, resumen: [{ valor: v('resumenGoles'), etiqueta: 'Goles' }, { valor: v('resumenPuntos'), etiqueta: 'Puntos' }],
  }

  const clave = partidos.map(p => p.rival).join('|')
  const [escudos, setEscudos] = useState({ clave: '', lista: [] })
  useEffect(() => {
    let activo = true
    Promise.all(clave.split('|').map(r => (r ? cargarImagen(encodeURI(escudoDe(r) || '')) : null)))
      .then(lista => { if (activo) setEscudos({ clave, lista }) })
    return () => { activo = false }
  }, [clave])
  const recursos = { foto, logo, escudos: escudos.clave === clave ? escudos.lista : [] }

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarUltimosPartidos(contextoGrafico(c), final, recursos)
  }) // tras cada render: los textos automáticos se calculan en cada uno y dibujar es barato
  void fuentesListas

  const campo = (k, etiqueta, filas) => (
    <label className="graficos-campo">
      {etiqueta}
      {filas ? <textarea rows={filas} value={datos[k]} placeholder={auto[k]} onChange={e => cambiar({ [k]: e.target.value })} />
        : <input value={datos[k]} placeholder={auto[k]} onChange={e => cambiar({ [k]: e.target.value })} />}
    </label>
  )

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-${slug(final.titulo)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partidos</legend>
          <div className="graficos-fila">
            <label className="graficos-campo">
              Cuántos
              <select value={n} onChange={e => cambiar({ cuantos: Number(e.target.value) })}>
                {[2, 3, 4, 5].map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </label>
            <label className="graficos-campo">
              Competición
              <select value={datos.competicion} onChange={e => cambiar({ competicion: e.target.value })}>
                <option value="liga">Solo liga</option>
                <option value="todas">Todas (con Copa)</option>
              </select>
            </label>
          </div>
          <p className="graficos-nota">Salen solos los últimos partidos jugados, del más reciente al más antiguo: {partidos.map((p, i) => `${elegidos[i].rival} ${p.marcador}`).join(' · ') || '—'}.</p>
        </fieldset>
        <fieldset>
          <legend>Textos (vacíos, se calculan solos)</legend>
          {campo('titulo', 'Título')}
          {campo('subtitulo', 'Subtítulo (en amarillo)')}
          <div className="graficos-fila">
            {campo('resumenGoles', 'Goles')}
            {campo('resumenPuntos', 'Puntos')}
          </div>
          {campo('explicacion', 'Explicación (abajo)', 2)}
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
