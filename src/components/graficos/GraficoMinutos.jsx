import { useEffect, useMemo, useRef, useState } from 'react'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarMinutos, zonaFranja } from '../../lib/graficoMinutos'
import { unirArrastres } from '../../lib/graficosPrueba'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { usePartidosJugados } from '../../lib/partidosPrueba'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo, SelectEquipo } from './CamposPrueba'

// Plantilla "Minuto a minuto" (de prueba): 2, 3 o 4 franjas con foto, el
// minuto y el marcador de ese momento (para una remontada, los goles de un
// partido…). Al elegir un partido se rellenan solos los equipos y los goles
// del Real Zaragoza (de Flashscore) con el marcador de cada momento; los
// minutos de los goles del rival se escriben a mano y se intercalan.
const AJ = { zoom: 1, dx: 0, dy: 0 }
const FILA = { minuto: '', golesLocal: 0, golesVisitante: 0, marca: 'local', ajusteFoto: AJ }
const INICIAL = {
  partidoId: '', minutosRival: '', cuantas: 3, local: 'Real Zaragoza', visitante: '',
  filas: [
    { ...FILA, minuto: '86’', golesLocal: 1, golesVisitante: 1 },
    { ...FILA, minuto: '90’', golesLocal: 2, golesVisitante: 1 },
    { ...FILA, minuto: '90+4’', golesLocal: 3, golesVisitante: 1 },
    { ...FILA },
  ],
  fondo: 'azul', velo: 100,
}

// "90+4" -> 94.04 (para ordenar los goles).
const minutoNum = m => { const [a, b] = String(m).replace(/[’']/g, '').split('+').map(Number); return (a || 0) + (b || 0) / 100 }

// Los goles del partido en orden, con el marcador después de cada uno.
function golesEnOrden(p, minutosRival) {
  const rz = p.golesRZ.map(t => String(t).match(/^(\d+(?:\+\d+)?)/)?.[1]).filter(Boolean).map(m => ({ m, rz: true }))
  const ri = String(minutosRival || '').split(/[,\s]+/).map(x => x.replace(/[’']/g, '')).filter(x => /^\d+(\+\d+)?$/.test(x)).map(m => ({ m, rz: false }))
  let gz = 0, gr = 0
  return [...rz, ...ri].sort((a, b) => minutoNum(a.m) - minutoNum(b.m)).map(g => {
    if (g.rz) gz++; else gr++
    const marcaLocal = p.casa ? g.rz : !g.rz
    return { minuto: `${g.m}’`, golesLocal: p.casa ? gz : gr, golesVisitante: p.casa ? gr : gz, marca: marcaLocal ? 'local' : 'visitante' }
  })
}

export default function GraficoMinutos({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const equipos = useEquiposGraficos()
  const partidos = usePartidosJugados()
  const [datos, setDatos] = useState(() => {
    const d = leerLocal('redaccion_grafico_minutos', INICIAL)
    const filas = [...(d.filas || [])]
    while (filas.length < 4) filas.push({ ...FILA })
    return { ...d, filas }
  })
  useGuardarLocal('redaccion_grafico_minutos', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const n = Math.min(4, Math.max(2, Number(datos.cuantas) || 3))
  const fila = (i, c) => setDatos(d => ({ ...d, filas: d.filas.map((x, j) => (j === i ? { ...x, ...c } : x)) }))
  const f0 = useFotoArrastrable(zonaFranja(0, n), datos.filas[0].ajusteFoto, a => fila(0, { ajusteFoto: a }))
  const f1 = useFotoArrastrable(zonaFranja(1, n), datos.filas[1].ajusteFoto, a => fila(1, { ajusteFoto: a }))
  const f2 = useFotoArrastrable(zonaFranja(2, n), datos.filas[2].ajusteFoto, a => fila(2, { ajusteFoto: a }))
  const f3 = useFotoArrastrable(zonaFranja(3, n), datos.filas[3].ajusteFoto, a => fila(3, { ajusteFoto: a }))
  const fotos = [f0, f1, f2, f3]

  // Al elegir un partido (o cambiar los minutos del rival), los goles en orden
  // pasan a las franjas: tantas como goles (de 2 a 4; si hay más, los últimos).
  const rellenar = (id, minutosRival, cuantas = n) => {
    const p = partidos.find(x => String(x.id) === String(id))
    if (!p) { cambiar({ partidoId: id, minutosRival }); return }
    const goles = golesEnOrden(p, minutosRival)
    const elegidos = goles.slice(-cuantas)
    setDatos(d => ({
      ...d, partidoId: id, minutosRival, local: p.local, visitante: p.visitante,
      cuantas: Math.max(2, Math.min(4, elegidos.length || cuantas)),
      filas: d.filas.map((x, i) => (elegidos[i] ? { ...x, ...elegidos[i] } : x)),
    }))
  }
  const partido = partidos.find(x => String(x.id) === String(datos.partidoId))
  const golesPartido = partido ? golesEnOrden(partido, datos.minutosRival) : []

  const [escudos, setEscudos] = useState({ clave: '', local: null, visitante: null })
  const clave = `${datos.local}|${datos.visitante}`
  useEffect(() => {
    let activo = true
    Promise.all([cargarImagen(encodeURI(escudoDe(datos.local) || '')), cargarImagen(encodeURI(escudoDe(datos.visitante) || ''))])
      .then(([local, visitante]) => { if (activo) setEscudos({ clave, local, visitante }) })
    return () => { activo = false }
  }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
  const handlers = useMemo(() => unirArrastres(...fotos.slice(0, n).map(f => f.handlers)), [n, f0.handlers, f1.handlers, f2.handlers, f3.handlers]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarMinutos(contextoGrafico(c), { ...datos, filas: datos.filas.slice(0, n) }, { logo, fotos: fotos.slice(0, n).map(f => f.foto), escudoLocal: escudos.local, escudoVisitante: escudos.visitante })
  })
  void fuentesListas

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo="rzhub-minuto-a-minuto.jpg" />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partido</legend>
          <label className="graficos-campo">
            Partido jugado
            <select value={datos.partidoId || ''} onChange={e => rellenar(e.target.value, '', 4)}>
              <option value="">Elige un partido (o rellénalo a mano)…</option>
              {partidos.map(p => <option key={p.id} value={p.id}>{p.etiqueta}</option>)}
            </select>
          </label>
          {partido && (
            <>
              <label className="graficos-campo">Minutos de los goles del rival<input value={datos.minutosRival || ''} onChange={e => rellenar(datos.partidoId, e.target.value, 4)} placeholder={partido.gr ? `Ej.: 30, 65 (marcó ${partido.gr})` : 'No marcó'} /></label>
              <p className="graficos-nota">Goles en orden: {golesPartido.map(g => `${g.minuto} ${g.golesLocal}-${g.golesVisitante}`).join(' · ') || '—'}. {golesPartido.length > n ? `Salen los ${n} últimos; cambia el número de franjas para ver más.` : ''}</p>
            </>
          )}
          <div className="graficos-fila">
            <label className="graficos-campo">
              Franjas (fotos)
              <select value={n} onChange={e => { const k = Number(e.target.value); if (partido) rellenar(datos.partidoId, datos.minutosRival, k); cambiar({ cuantas: k }) }}>
                {[2, 3, 4].map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </label>
          </div>
          <div className="graficos-fila">
            <SelectEquipo etiqueta="Local" valor={datos.local} equipos={equipos} onChange={local => cambiar({ local })} />
            <SelectEquipo etiqueta="Visitante" valor={datos.visitante} equipos={equipos} onChange={visitante => cambiar({ visitante })} />
          </div>
        </fieldset>
        {datos.filas.slice(0, n).map((f, i) => (
          <div key={i}>
            <fieldset>
              <legend>Franja {i + 1}</legend>
              <div className="graficos-fila">
                <label className="graficos-campo graficos-campo--valor">Minuto<input value={f.minuto} onChange={e => fila(i, { minuto: e.target.value })} /></label>
                <label className="graficos-campo graficos-campo--valor">Local<input type="number" min="0" value={f.golesLocal} onChange={e => fila(i, { golesLocal: e.target.value })} /></label>
                <label className="graficos-campo graficos-campo--valor">Visitante<input type="number" min="0" value={f.golesVisitante} onChange={e => fila(i, { golesVisitante: e.target.value })} /></label>
                <label className="graficos-campo">
                  En amarillo
                  <select value={f.marca} onChange={e => fila(i, { marca: e.target.value })}>
                    <option value="local">El gol del local</option>
                    <option value="visitante">El gol del visitante</option>
                  </select>
                </label>
              </div>
            </fieldset>
            <CampoFoto titulo={`Foto de la franja ${i + 1}`} foto={fotos[i].foto} retoque={fotos[i].retoque} elegirFoto={fotos[i].elegirFoto} ajuste={f.ajusteFoto || AJ} setAjuste={a => fila(i, { ajusteFoto: a })} />
          </div>
        ))}
        <p className="graficos-nota">Arrastra cada foto dentro de su franja para encuadrarla.</p>
        <CampoFondo datos={datos} cambiar={cambiar} />
      </form>
    </div>
  )
}
