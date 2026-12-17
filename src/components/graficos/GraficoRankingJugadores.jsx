import { useEffect, useMemo, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarRankingJugadores, zonaFotoRecta } from '../../lib/graficoListas'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useFotosManuales, useGuardarLocal, useRecursosJugadores } from '../../lib/graficosHooks'
import { useDatosGraficos } from '../../lib/datosGraficos'
import AccionesGrafico from './AccionesGrafico'
import { NOTA_COPA, SelectCompeticion } from './DesdeDatos'
import { CampoDisposicion, CampoFoto, CamposTexto, SelectorJugador } from './comunes'

// Plantilla "Ránking de jugadores": hasta 5, cada uno con su tarjeta y su número.
const FILA = { equipoId: 'real-zaragoza', jugadorId: '', nombre: '', valor: '' }
const INICIAL = {
  titulo: 'Goles y asistencias', subtitulo: 'Real Zaragoza · Liga 26/27', explicacion: '', credito: '',
  ajusteFoto: { zoom: 1, dx: 0, dy: 0 }, filas: [FILA, FILA, FILA, FILA, FILA],
}

// Rellenar la lista con los totales de la plantilla (src/lib/datosGraficos.js):
// en liga, los de AupaZaragoza; en Copa, goles de la porra y minutos de las
// alineaciones (sin tarjetas).
const STATS = {
  goles: { titulo: 'Máximos goleadores', valor: e => e.goles },
  asistencias: { titulo: 'Máximos asistentes', valor: e => e.asistencias },
  golesAsist: { titulo: 'Goles + asistencias', valor: e => (e.goles || 0) + (e.asistencias || 0) },
  tarjetas: { titulo: 'Más tarjetas', valor: e => (e.amarillas || 0) + (e.doble_amarilla || 0) + (e.rojas || 0) },
  amarillas: { titulo: 'Más tarjetas amarillas', valor: e => e.amarillas },
  rojas: { titulo: 'Más tarjetas rojas', valor: e => (e.rojas || 0) + (e.doble_amarilla || 0) },
  minutos: { titulo: 'Más minutos', valor: e => e.minutos },
  partidos: { titulo: 'Más partidos jugados', valor: e => e.partidos_jugados },
}
const SUBTITULO = { liga: 'Real Zaragoza · Liga 26/27', copa: 'Real Zaragoza · Copa del Rey 26/27', todas: 'Real Zaragoza · Liga y Copa 26/27' }

function filasDeStat(clave, jugadores) {
  const v = STATS[clave].valor
  const top = jugadores.filter(j => j.aupa).map(j => ({ j, n: v(j.aupa) || 0 })).filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 5)
  const filas = top.map(({ j, n }) => ({ equipoId: 'real-zaragoza', jugadorId: `z${j.player_id}`, nombre: j.corto || j.nombre, valor: String(n) }))
  while (filas.length < 5) filas.push(FILA)
  return filas
}

export default function GraficoRankingJugadores({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_ranking_jugadores', INICIAL))
  useGuardarLocal('redaccion_grafico_ranking_jugadores', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const zona = useMemo(() => zonaFotoRecta(datos.fotoDerecha), [datos.fotoDerecha])
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(zona, datos.ajusteFoto, setAjuste)
  const equipos = useEquiposGraficos()
  const filasRec = useRecursosJugadores(datos.filas, equipos)
  const { fotos: manuales, subir, quitar } = useFotosManuales()
  const recursos = useMemo(() => ({
    foto, logo,
    filas: datos.filas.map((f, i) => ({ esZaragoza: f.equipoId === 'real-zaragoza', ...filasRec[i], foto: manuales[i] || filasRec[i]?.foto })),
  }), [foto, logo, filasRec, manuales, datos.filas])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarRankingJugadores(contextoGrafico(c), datos, recursos)
  }, [datos, recursos, fuentesListas])

  const datosG = useDatosGraficos()
  const cargandoStat = !datosG
  const rellenar = clave => {
    if (!clave || !datosG) return
    cambiar({ filas: filasDeStat(clave, datosG.jugadores), titulo: STATS[clave].titulo, subtitulo: SUBTITULO[datosG.competicion] })
  }

  const cambiarFila = (i, c) => setDatos(d => ({ ...d, filas: d.filas.map((f, j) => (j === i ? { ...f, ...c } : f)) }))

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-ranking-${slug(datos.titulo)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <CamposTexto datos={datos} cambiar={cambiar} ayudaExplicacion="Jugadores del Real Zaragoza con más goles y asistencias en liga." />
        <fieldset>
          <legend>Rellenar con una estadística</legend>
          <SelectCompeticion />
          <label className="graficos-campo">
            Estadística
            <select value="" disabled={cargandoStat} onChange={e => rellenar(e.target.value)}>
              <option value="">{cargandoStat ? 'Cargando…' : 'Elige y se rellenan los 5 primeros'}</option>
              {Object.entries(STATS).map(([k, s]) => <option key={k} value={k}>{s.titulo}</option>)}
            </select>
          </label>
          <p className="graficos-nota">Pone el título y los jugadores con su número; luego puedes cambiar lo que quieras.{datosG?.competicion !== 'liga' ? ` ${NOTA_COPA}` : ''}</p>
        </fieldset>
        <fieldset>
          <legend>Jugadores</legend>
          <label className="graficos-campo">
            En amarillo
            <select value={datos.destacada ?? -1} onChange={e => cambiar({ destacada: Number(e.target.value) })}>
              <option value={-1}>Ninguno</option>
              {datos.filas.map((f, i) => (f.nombre || f.nombre) && <option key={i} value={i}>{f.nombre || f.nombre}</option>)}
            </select>
          </label>
          {datos.filas.map((f, i) => (
            <div className="graficos-stat" key={i}>
              <SelectorJugador
                valor={f} equipos={equipos} etiqueta={`Jugador ${i + 1}`} onChange={c => cambiarFila(i, c)}
                fotoManual={manuales[i]} onFoto={a => subir(i, a)} onQuitarFoto={() => quitar(i)}
              />
              <label className="graficos-campo graficos-campo--valor">
                Número
                <input value={f.valor} onChange={e => cambiarFila(i, { valor: e.target.value })} placeholder="5" />
              </label>
            </div>
          ))}
          <p className="graficos-nota">Los que dejes sin nombre ni número no salen. Si la foto de un jugador no carga (FotMob a veces la bloquea), sale su escudo: sube una a mano con "Subir foto".</p>
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        <CampoDisposicion datos={datos} cambiar={cambiar} />
      </form>
    </div>
  )
}
