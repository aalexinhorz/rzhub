import { useEffect, useMemo, useRef, useState } from 'react'
import { cargarImagen, contextoGrafico, ESCALA, escudoDe, slug, urlParaCanvas } from '../../lib/graficosComun'
import { ANCHO, ALTO, COLORES, ZONA_FOTO, dibujarComparativa } from '../../lib/graficoComparativa'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useGuardarLocal, useJugadores } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { RellenarCifra } from './DesdeDatos'
import { CampoFoto } from './comunes'

// Plantilla "Comparativa": dos cifras enfrentadas (jugador contra jugador,
// temporada contra temporada, en casa contra fuera…) con escudos o tarjetas
// de jugador en el centro y la foto abajo.
const LADO = { numero: '', detalle: '', pastilla: '', linea: '', orden: 'pastilla', color: 'amarillo', imagen: 'ninguna', equipo: '', jugadorId: '', equipoJugador: 'real-zaragoza' }
const INICIAL = {
  antetitulo: 'Datos en Primera Federación 2026/27',
  titulo: 'El Real Zaragoza en casa y fuera',
  vs: 'VS',
  izq: { ...LADO, numero: '14', detalle: '7PJ', pastilla: 'En casa', linea: 'Goles a favor', orden: 'linea', color: 'amarillo' },
  der: { ...LADO, numero: '6', detalle: '7PJ', pastilla: 'Fuera', linea: 'Goles a favor', orden: 'linea', color: 'blanco' },
  seccion: 'Comparativa', nota: '', credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

function useImagenLado(d, jugadores) {
  const [r, setR] = useState({})
  const jugador = d.imagen === 'jugador' ? jugadores?.find(j => j.id === d.jugadorId) : null
  const claveEscudo = d.imagen === 'escudo' ? escudoDe(d.equipo) || '' : ''
  const fotoJugador = jugador?.foto || ''
  useEffect(() => {
    let activo = true
    Promise.all([
      claveEscudo ? cargarImagen(encodeURI(claveEscudo)) : null,
      fotoJugador ? cargarImagen(urlParaCanvas(fotoJugador), { cors: true }) : null,
    ]).then(([escudo, foto]) => { if (activo) setR({ escudo, foto }) })
    return () => { activo = false }
  }, [claveEscudo, fotoJugador])
  return useMemo(() => ({ escudo: r.escudo, jugador: jugador ? { nombre: jugador.corto, foto: r.foto } : null }), [r, jugador])
}

function CamposLado({ titulo, d, cambiar, equipos, jugadores }) {
  const set = c => cambiar({ ...d, ...c })
  return (
    <fieldset>
      <legend>{titulo}</legend>
      <div className="graficos-fila">
        <label className="graficos-campo graficos-campo--valor">Cifra<input value={d.numero} onChange={e => set({ numero: e.target.value })} placeholder="7" /></label>
        <label className="graficos-campo">Al lado (opcional)<input value={d.detalle} onChange={e => set({ detalle: e.target.value })} placeholder="0G+7A · 27PJ" /></label>
      </div>
      <label className="graficos-campo">Pastilla de color<input value={d.pastilla} onChange={e => set({ pastilla: e.target.value })} placeholder="Goles generados" /></label>
      <label className="graficos-campo">Línea<input value={d.linea} onChange={e => set({ linea: e.target.value })} placeholder="En 47 partidos" /></label>
      <div className="graficos-fila">
        <label className="graficos-campo">
          Orden
          <select value={d.orden} onChange={e => set({ orden: e.target.value })}>
            <option value="pastilla">Pastilla arriba</option>
            <option value="linea">Línea arriba</option>
          </select>
        </label>
        <label className="graficos-campo">
          Color
          <select value={d.color} onChange={e => set({ color: e.target.value })}>
            {Object.entries(COLORES).map(([k, c]) => <option key={k} value={k}>{c.nombre}</option>)}
          </select>
        </label>
      </div>
      <label className="graficos-campo">
        Imagen junto al VS
        <select value={d.imagen} onChange={e => set({ imagen: e.target.value })}>
          <option value="ninguna">Ninguna</option>
          <option value="escudo">Escudo</option>
          <option value="jugador">Jugador</option>
        </select>
      </label>
      {d.imagen === 'escudo' && (
        <>
          <label className="graficos-campo">Equipo<input list="comparativa-equipos" value={d.equipo} onChange={e => set({ equipo: e.target.value })} placeholder="Real Zaragoza" /></label>
          {d.equipo && !escudoDe(d.equipo) && <p className="graficos-nota graficos-nota--aviso">No tengo escudo de «{d.equipo}»: elige un nombre de la lista.</p>}
          <datalist id="comparativa-equipos">{equipos.map(e => <option key={e.id} value={e.nombre} />)}</datalist>
        </>
      )}
      {d.imagen === 'jugador' && (
        <label className="graficos-campo">
          Equipo del jugador
          <select value={d.equipoJugador || 'real-zaragoza'} onChange={e => set({ equipoJugador: e.target.value, jugadorId: '' })}>
            {equipos.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        </label>
      )}
      {d.imagen === 'jugador' && (
        <label className="graficos-campo">
          Jugador
          <select value={d.jugadorId} onChange={e => set({ jugadorId: e.target.value })}>
            <option value="">Elige…</option>
            {(jugadores || []).map(j => <option key={j.id} value={j.id}>{j.nombre}</option>)}
          </select>
        </label>
      )}
    </fieldset>
  )
}

export default function GraficoComparativa({ logo }) { // al cargar las fuentes cambia la prop fuentesListas y se vuelve a dibujar
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_comparativa_v2', INICIAL))
  useGuardarLocal('redaccion_grafico_comparativa_v2', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const equipos = useEquiposGraficos()
  const jugadoresIzq = useJugadores(datos.izq.equipoJugador || 'real-zaragoza')
  const jugadoresDer = useJugadores(datos.der.equipoJugador || 'real-zaragoza')
  const izq = useImagenLado(datos.izq, jugadoresIzq)
  const der = useImagenLado(datos.der, jugadoresDer)
  const recursos = useMemo(() => ({ foto, logo, izq, der }), [foto, logo, izq, der])

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarComparativa(contextoGrafico(c), datos, recursos)
  }) // tras cada render: así se redibuja también al cargar las fuentes

  const campo = (clave, etiqueta, placeholder) => (
    <label className="graficos-campo">{etiqueta}<input value={datos[clave]} placeholder={placeholder} onChange={e => cambiar({ [clave]: e.target.value })} /></label>
  )
  // Un lado desde los datos: la cifra, la estadística en la línea, los
  // minutos o partidos al lado y la imagen (tarjeta del jugador o escudo).
  const desdeDatos = lado => r => cambiar({ [lado]: {
    ...datos[lado], numero: r.numero, linea: r.etiqueta, detalle: r.detalle,
    ...(r.playerId ? { imagen: 'jugador', equipoJugador: 'real-zaragoza', jugadorId: `z${r.playerId}`, pastilla: datos[lado].pastilla || r.nombre }
      : { imagen: 'escudo', equipo: r.equipo, pastilla: datos[lado].pastilla || r.nombre }),
  } })
  const intercambiar = () => cambiar({ izq: datos.der, der: datos.izq })

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-comparativa-${slug(datos.titulo || `${datos.izq.linea} ${datos.der.linea}`)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Arriba</legend>
          {campo('antetitulo', 'Antetítulo (pequeño)', 'Datos entre todas las competiciones')}
          {campo('titulo', 'Título (opcional)', 'Ruggeri 2025/26 vs Grimaldo 2026/27')}
          {campo('vs', 'Texto del centro', 'VS')}
          {campo('seccion', 'Etiqueta de abajo', 'Comparativa')}
          {campo('nota', 'Nota al pie (opcional)', 'Datos de BeSoccer')}
          <button type="button" className="graficos-mini-boton" onClick={intercambiar}>⇄ Cambiar los lados</button>
        </fieldset>
        <RellenarCifra titulo="Rellenar la izquierda con datos" boton="Rellenar la izquierda" onRellenar={desdeDatos('izq')} />
        <RellenarCifra titulo="Rellenar la derecha con datos" boton="Rellenar la derecha" onRellenar={desdeDatos('der')} />
        <CamposLado titulo="Izquierda" d={datos.izq} cambiar={izq => cambiar({ izq })} equipos={equipos} jugadores={jugadoresIzq} />
        <CamposLado titulo="Derecha" d={datos.der} cambiar={der => cambiar({ der })} equipos={equipos} jugadores={jugadoresDer} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
