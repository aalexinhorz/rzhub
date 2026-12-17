import { useEffect, useMemo, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, dibujarVersus, zonaFotoRecta } from '../../lib/graficoListas'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useFotosManuales, useGuardarLocal, useRecursosJugadores } from '../../lib/graficosHooks'
import { formatoValor, jugadorDe, statJugador, useDatosGraficos, valorJugador } from '../../lib/datosGraficos'
import AccionesGrafico from './AccionesGrafico'
import { NOTA_COPA, SelectCompeticion, SelectStatJugador } from './DesdeDatos'
import { CampoDisposicion, CampoFoto, CamposTexto, SelectorJugador } from './comunes'

// Plantilla "Versus": dos jugadores frente a frente con hasta 5 estadísticas.
const JUGADOR = { equipoId: 'real-zaragoza', jugadorId: '', nombre: '', extra: '' }
const FILA = { etiqueta: '', a: '', b: '', stat: '' }
const INICIAL = {
  titulo: '', subtitulo: '', explicacion: '', credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
  a: JUGADOR, b: JUGADOR,
  filas: [{ ...FILA, etiqueta: 'Partidos', stat: 'partidos' }, { ...FILA, etiqueta: 'Goles', stat: 'goles' }, { ...FILA, etiqueta: 'Asistencias', stat: 'asistencias' }, { ...FILA, etiqueta: 'Remates', stat: 'remates' }, FILA],
}

export default function GraficoVersus({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_versus', INICIAL))
  useGuardarLocal('redaccion_grafico_versus', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const zona = useMemo(() => zonaFotoRecta(datos.fotoDerecha), [datos.fotoDerecha])
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(zona, datos.ajusteFoto, setAjuste)
  const equipos = useEquiposGraficos()
  const seleccion = useMemo(() => [datos.a, datos.b], [datos.a, datos.b])
  const [recA, recB] = useRecursosJugadores(seleccion, equipos)
  const { fotos: manuales, subir, quitar } = useFotosManuales()
  const recursos = useMemo(() => ({
    foto, logo,
    a: { esZaragoza: datos.a.equipoId === 'real-zaragoza', ...recA, foto: manuales.a || recA?.foto },
    b: { esZaragoza: datos.b.equipoId === 'real-zaragoza', ...recB, foto: manuales.b || recB?.foto },
  }), [foto, logo, recA, recB, manuales, datos.a.equipoId, datos.b.equipoId])


  const cambiarFila = (i, c) => setDatos(d => ({ ...d, filas: d.filas.map((f, j) => (j === i ? { ...f, ...c } : f)) }))

  // Números desde los datos: cada fila con estadística elegida se rellena
  // con los dos jugadores (si son del Real Zaragoza); se puede retocar.
  const datosG = useDatosGraficos()
  const ja = jugadorDe(datosG, datos.a.jugadorId), jb = jugadorDe(datosG, datos.b.jugadorId)
  const valor = (j, st) => (j ? formatoValor(valorJugador(j, st), st) : '')
  const elegirStat = (i, id) => {
    const st = statJugador(id)
    cambiarFila(i, st ? { stat: id, etiqueta: st.etiqueta } : { stat: '', a: filas[i].a, b: filas[i].b })
  }
  // Lo que se dibuja: las filas con estadística, con el dato real; debajo
  // de la tarjeta, los minutos si no se ha escrito nada.
  const filas = datos.filas.map(f => { const st = statJugador(f.stat); return st ? { ...f, a: valor(ja, st), b: valor(jb, st) } : f })
  const extra = (lado, j) => datos[lado].extra || (j ? `${j.aupa?.minutos ?? j.minutos}' minutos` : '')
  const datosDibujo = { ...datos, filas, a: { ...datos.a, extra: extra('a', ja) }, b: { ...datos.b, extra: extra('b', jb) } }

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarVersus(contextoGrafico(c), datosDibujo, recursos)
  }) // fuentesListas: al cargar las fuentes se vuelve a dibujar.
  // tras cada render: los datos se calculan en cada uno y dibujar es barato
  void fuentesListas

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-versus-${slug(`${datos.a.nombre}-${datos.b.nombre}`)}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        {[['a', 'Izquierda (números en blanco)'], ['b', 'Derecha (números en amarillo)']].map(([lado, titulo]) => (
          <fieldset key={lado}>
            <legend>{titulo}</legend>
            <SelectorJugador
              valor={datos[lado]} equipos={equipos} onChange={c => cambiar({ [lado]: { ...datos[lado], ...c } })}
              fotoManual={manuales[lado]} onFoto={a => subir(lado, a)} onQuitarFoto={() => quitar(lado)}
            />
            <label className="graficos-campo">
              Debajo de la tarjeta
              <input value={datos[lado].extra} onChange={e => cambiar({ [lado]: { ...datos[lado], extra: e.target.value } })} placeholder={extra(lado, lado === 'a' ? ja : jb) || "812' minutos"} />
            </label>
          </fieldset>
        ))}
        <fieldset>
          <legend>Estadísticas</legend>
          <SelectCompeticion />
          {datosG?.competicion !== 'liga' && <p className="graficos-nota">{NOTA_COPA}</p>}
          {datos.filas.map((f, i) => (
            <div className="graficos-fila" key={i}>
              <SelectStatJugador value={f.stat} onChange={id => elegirStat(i, id)} etiqueta={`Fila ${i + 1}`} />
              <label className="graficos-campo graficos-campo--valor">
                Izq.
                <input value={filas[i].a} onChange={e => cambiarFila(i, { a: e.target.value, b: filas[i].b, stat: '' })} />
              </label>
              <label className="graficos-campo">
                Estadística
                <input value={f.etiqueta} onChange={e => cambiarFila(i, { etiqueta: e.target.value })} />
              </label>
              <label className="graficos-campo graficos-campo--valor">
                Der.
                <input value={filas[i].b} onChange={e => cambiarFila(i, { b: e.target.value, a: filas[i].a, stat: '' })} />
              </label>
            </div>
          ))}
          <p className="graficos-nota">Elige la estadística de cada fila y los números salen solos con los dos jugadores (si son del Real Zaragoza): temporada oficial de AupaZaragoza o Flashscore. Se pueden retocar. Las filas vacías no salen.</p>
        </fieldset>
        <CamposTexto datos={datos} cambiar={cambiar} ayudaExplicacion="Jaume Jardí vs Edu Espiau en Liga 26/27" />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        <CampoDisposicion datos={datos} cambiar={cambiar} />
      </form>
    </div>
  )
}
