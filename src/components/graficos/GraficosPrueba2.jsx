import { useEffect, useRef, useState } from 'react'
import { cargarImagen, contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ALTO, ALTO_34, ANCHO, TIPO_DATO_PARTIDO, dibujarDatoPartido, dibujarFilaResultados, dibujarFinalCaja, dibujarFinalGoleadores, dibujarGolesTotal, dibujarTuit, dibujarUltimosN, zonaFoto } from '../../lib/graficosPrueba2'
import { cargarFuente } from '../../lib/fuentesEditables'
import { leerLocal, useEquiposGraficos, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import { RZ, useEscudos, usePartidosJugados } from '../../lib/partidosPrueba'
import { useTipoTitular } from '../../lib/useTipoTitular'
import EditorFuente from './EditorFuente'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoCirculo, CampoFondo, CampoTextosLibres, SelectEquipo } from './CamposPrueba'
import { arrastreConTextos, dibujarTextosLibres } from '../../lib/textosLibres'
import { arrastreConCirculo, circuloDe, zonaCirculo } from '../../lib/graficosPrueba'

// Réplicas de "Gráficos de prueba" (segunda tanda). Cada una: sus datos
// guardados en el navegador, foto arrastrable, fondo azul o negro.
const AJ = { zoom: 1, dx: 0, dy: 0 }
// Logos de las competiciones (en blanco, como en las referencias).
const LOGOS = { primera: '/escudos/competiciones/primera-federacion-blanco.svg', copa: '/escudos/competiciones/copa-del-rey-blanco.svg', laliga: '/escudos/competiciones/laliga.svg', hypermotion: '/escudos/competiciones/laliga-2.svg' }
function useLogoCompeticion(cual) {
  const [r, setR] = useState({ cual: '', img: null })
  useEffect(() => {
    let activo = true
    if (LOGOS[cual]) cargarImagen(LOGOS[cual]).then(img => { if (activo) setR({ cual, img }) })
    return () => { activo = false }
  }, [cual])
  return r.cual === cual ? r.img : null
}
function SelectCompeticion({ valor, onChange }) {
  return (
    <label className="graficos-campo">
      Logo de la competición
      <select value={valor || 'primera'} onChange={e => onChange(e.target.value)}>
        <option value="primera">Primera Federación</option>
        <option value="hypermotion">LaLiga Hypermotion (Segunda)</option>
        <option value="laliga">LaLiga EA Sports (Primera)</option>
        <option value="copa">Copa del Rey</option>
        <option value="ninguno">Ninguno</option>
      </select>
    </label>
  )
}

function useBase(clave, inicial, alto = ALTO) {
  const [datos, setDatos] = useState(() => leerLocal(clave, inicial))
  useGuardarLocal(clave, datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const f = useFotoArrastrable(zonaFoto(alto), datos.ajusteFoto || AJ, setAjuste)
  return { datos, setDatos, cambiar, setAjuste, ...f }
}

function Lienzo({ canvasRef, handlers, alto = ALTO, nombre }) {
  return (
    <div className="graficos-vista">
      <canvas ref={canvasRef} width={ANCHO * ESCALA} height={alto * ESCALA} className={`graficos-canvas${alto === ALTO_34 ? ' graficos-canvas--34' : ''}`} {...handlers} />
      <AccionesGrafico canvasRef={canvasRef} nombreArchivo={nombre} />
    </div>
  )
}

function Foto({ b }) {
  return <CampoFoto foto={b.foto} retoque={b.retoque} elegirFoto={b.elegirFoto} ajuste={b.datos.ajusteFoto || AJ} setAjuste={b.setAjuste} />
}

// Selector de partido jugado (de la porra).
function SelectPartido({ partidos, valor, onChange }) {
  return (
    <label className="graficos-campo">
      Partido
      <select value={valor || ''} onChange={e => onChange(e.target.value)}>
        <option value="">Elige un partido…</option>
        {partidos.map(p => <option key={p.id} value={p.id}>{p.etiqueta}</option>)}
      </select>
    </label>
  )
}

function useDibujo(canvasRef, dibujar, datos, recursos) {
  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujar(contextoGrafico(c), datos, recursos)
  })
}

// ── 1. Últimos N ──
// Segunda 2025-26 de enero a mayo de 2026 (J20-J42): no está en la porra.
const SEGUNDA_2026 = 'D V E E D E E D D V V D V E D D E D D D D E D'.split(' ')
export function GraficoUltimosN({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const equipos = useEquiposGraficos()
  const b = useBase('redaccion_grafico_ultimos_n', { equipo: RZ, cuantos: 15, competicion: 'liga', titulo: '', nota: '', fondo: 'azul', velo: 100, ajusteFoto: AJ })
  const { datos, cambiar } = b
  const partidos = usePartidosJugados()
  const ano = datos.competicion === 'ano2026'
  const lista = ano
    ? [...SEGUNDA_2026.map(resultado => ({ resultado })), ...partidos.filter(p => p.kickoff >= '2026-01-01' && p.kickoff < '2027-01-01').reverse()]
    : partidos.filter(p => datos.competicion === 'todas' || !p.competicion).slice(0, Math.min(20, Math.max(3, Number(datos.cuantos) || 15))).reverse()
  // La letra de los cuadraditos va en Archivo Black: hay que cargarla antes de dibujar.
  const [negra, setNegra] = useState(false)
  useEffect(() => { document.fonts.load('900 40px Archivo').catch(() => null).then(() => setNegra(true)) }, [])
  const [escudo] = useEscudos([datos.equipo || RZ])
  const n = lista.length
  const auto = ano
    ? { titulo: `Año 2026: *${n}* partidos`, nota: 'Segunda, Primera Federación y Copa del Rey' }
    : { titulo: `Últimos *${n}* partidos`, nota: datos.competicion === 'liga' ? 'Solo partidos de liga' : 'Liga y Copa del Rey' }
  useDibujo(canvasRef, dibujarUltimosN, { ...datos, titulo: datos.titulo || auto.titulo, nota: datos.nota || auto.nota, resultados: lista.map(p => p.resultado) }, { foto: b.foto, logo, escudo })
  void fuentesListas; void negra
  return (
    <div className="graficos-cuerpo">
      <Lienzo canvasRef={canvasRef} handlers={b.handlers} nombre={`rzhub-ultimos-${n}.jpg`} />
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partidos</legend>
          <div className="graficos-fila">
            <label className="graficos-campo">Cuántos<input type="number" min="3" max="20" value={ano ? n : datos.cuantos} disabled={ano} onChange={e => cambiar({ cuantos: e.target.value })} /></label>
            <label className="graficos-campo">Competición<select value={datos.competicion} onChange={e => cambiar({ competicion: e.target.value })}><option value="liga">Solo liga</option><option value="todas">Liga y Copa</option><option value="ano2026">Todo 2026</option></select></label>
          </div>
          <p className="graficos-nota">Del más antiguo al más reciente: {lista.map(p => p.resultado).join(' ') || '—'}. V verde, E gris, D roja.{ano && ` ${lista.filter(p => p.resultado === 'V').length} V, ${lista.filter(p => p.resultado === 'E').length} E, ${lista.filter(p => p.resultado === 'D').length} D. Enero-mayo (Segunda) va metido a mano; desde agosto sale de la porra.`}</p>
          <SelectEquipo etiqueta="Escudo" valor={datos.equipo} equipos={equipos} onChange={equipo => cambiar({ equipo })} />
          <label className="graficos-campo">Texto de arriba<input value={datos.titulo} placeholder={auto.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          <label className="graficos-campo">Nota de abajo<input value={datos.nota} placeholder={auto.nota} onChange={e => cambiar({ nota: e.target.value })} /></label>
          <p className="graficos-nota">Vacíos, se calculan solos. Lo que va entre *asteriscos* sale en amarillo.</p>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <Foto b={b} />
      </form>
    </div>
  )
}

// Rellena local/visitante, goles y goleadores del Real Zaragoza desde un partido.
function desdePartido(p) {
  if (!p) return {}
  const rz = p.golesRZ.join('\n')
  return { fecha: fechaDe(p.kickoff), logo: p.competicion ? 'copa' : 'primera', local: p.local, visitante: p.visitante, golesLocal: p.golesLocal, golesVisitante: p.golesVisitante, golesLocalTexto: p.casa ? rz : '', golesVisitanteTexto: p.casa ? '' : rz }
}
function CamposPartido({ datos, cambiar, partidos, equipos }) {
  return (
    <fieldset>
      <legend>Partido</legend>
      <SelectPartido partidos={partidos} valor={datos.partidoId} onChange={id => cambiar({ partidoId: id, ...desdePartido(partidos.find(p => String(p.id) === id)) })} />
      <SelectCompeticion valor={datos.logo} onChange={logo => cambiar({ logo })} />
      <div className="graficos-fila">
        <SelectEquipo etiqueta="Local" valor={datos.local} equipos={equipos} onChange={local => cambiar({ local })} />
        <label className="graficos-campo graficos-campo--valor">Goles<input type="number" min="0" value={datos.golesLocal} onChange={e => cambiar({ golesLocal: e.target.value })} /></label>
      </div>
      <div className="graficos-fila">
        <SelectEquipo etiqueta="Visitante" valor={datos.visitante} equipos={equipos} onChange={visitante => cambiar({ visitante })} />
        <label className="graficos-campo graficos-campo--valor">Goles<input type="number" min="0" value={datos.golesVisitante} onChange={e => cambiar({ golesVisitante: e.target.value })} /></label>
      </div>
      <div className="graficos-fila">
        <label className="graficos-campo">Sucesos del local<textarea rows={4} value={datos.golesLocalTexto} onChange={e => cambiar({ golesLocalTexto: e.target.value })} placeholder={"18' Pau Sans"} /></label>
        <label className="graficos-campo">Sucesos del visitante<textarea rows={4} value={datos.golesVisitanteTexto} onChange={e => cambiar({ golesVisitanteTexto: e.target.value })} placeholder={"82' Saidu"} /></label>
      </div>
      <p className="graficos-nota">Uno por línea: minuto y nombre, y al final la etiqueta si no es un gol normal: <b>(p)</b> penalti, <b>(pp)</b> en propia, <b>(roja)</b> expulsión, <b>(lesión)</b> lesión. Ejemplo: «90+4' Tachi (roja)». Los goles del Real Zaragoza salen solos (de Flashscore); el resto, a mano. Cuantas más líneas, más sube el marcador.</p>
    </fieldset>
  )
}
const lineas = t => String(t || '').split('\n').map(l => l.trim()).filter(Boolean)

// ── 2. Final (marcador en caja) ──
export function GraficoFinalCaja({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const equipos = useEquiposGraficos()
  const partidos = usePartidosJugados()
  const b = useBase('redaccion_grafico_final_caja', { partidoId: '', logo: 'primera', titulo: 'Final del partido', local: RZ, visitante: '', golesLocal: 0, golesVisitante: 0, golesLocalTexto: '', golesVisitanteTexto: '', fondo: 'azul', velo: 100, ajusteFoto: AJ })
  const { datos, cambiar } = b
  const [eL, eV] = useEscudos([datos.local, datos.visitante])
  const logoCompeticion = useLogoCompeticion(datos.logo || 'primera')
  useDibujo(canvasRef, dibujarFinalCaja, { ...datos, golesLocalLista: lineas(datos.golesLocalTexto), golesVisitanteLista: lineas(datos.golesVisitanteTexto) }, { foto: b.foto, logo, escudoLocal: eL, escudoVisitante: eV, logoCompeticion })
  void fuentesListas
  return (
    <div className="graficos-cuerpo">
      <Lienzo canvasRef={canvasRef} handlers={b.handlers} nombre={`rzhub-final-${slug(`${datos.local} ${datos.visitante}`)}.jpg`} />
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <CamposPartido datos={datos} cambiar={cambiar} partidos={partidos} equipos={equipos} />
        <label className="graficos-campo">Título (sobre la caja)<input value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <Foto b={b} />
      </form>
    </div>
  )
}

// ── 3. Tuit ──
export function GraficoTuit({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const equipos = useEquiposGraficos()
  const b = useBase('redaccion_grafico_tuit', { nombre: 'Real Zaragoza', texto: '', fecha: '', verificado: true, red: 'x', avatarEquipo: RZ, fondo: 'azul', velo: 100, ajusteFoto: AJ })
  const { datos, cambiar } = b
  const [escudo] = useEscudos([datos.avatarEquipo || ''])
  const [subido, setSubido] = useState(null)
  const elegirAvatar = e => { const f = e.target.files?.[0]; if (f) cargarImagen(URL.createObjectURL(f)).then(setSubido) }
  const avatar = subido || escudo
  useDibujo(canvasRef, dibujarTuit, { ...datos, avatarEscudo: !subido }, { foto: b.foto, logo, avatar })
  void fuentesListas
  return (
    <div className="graficos-cuerpo">
      <Lienzo canvasRef={canvasRef} handlers={b.handlers} nombre={`rzhub-tuit-${slug(datos.nombre)}.jpg`} />
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Tuit</legend>
          <label className="graficos-campo">Nombre<input value={datos.nombre} onChange={e => cambiar({ nombre: e.target.value })} /></label>
          <label className="graficos-campo">Texto<textarea rows={3} value={datos.texto} onChange={e => cambiar({ texto: e.target.value })} placeholder="Lo que dice el tuit (hasta 4 líneas)" /></label>
          <label className="graficos-campo">Fecha<input value={datos.fecha} onChange={e => cambiar({ fecha: e.target.value })} placeholder="17 de diciembre de 2026" /></label>
          <div className="graficos-fila">
            <label className="graficos-check"><input type="checkbox" checked={!!datos.verificado} onChange={e => cambiar({ verificado: e.target.checked })} /> Verificado</label>
            <label className="graficos-check"><input type="checkbox" checked={datos.red !== 'ninguna'} onChange={e => cambiar({ red: e.target.checked ? 'x' : 'ninguna' })} /> Icono de X</label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Avatar</legend>
          <SelectEquipo etiqueta="Escudo de un equipo" valor={datos.avatarEquipo} equipos={equipos} onChange={avatarEquipo => { setSubido(null); cambiar({ avatarEquipo }) }} />
          <label className="graficos-archivo"><input type="file" accept="image/*" onChange={elegirAvatar} /><span>{subido ? 'Cambiar imagen' : 'O subir una imagen (foto de perfil)'}</span></label>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <Foto b={b} />
      </form>
    </div>
  )
}

// ── 4. Resultados en fila ──
export function GraficoFilaResultados({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const partidos = usePartidosJugados()
  const b = useBase('redaccion_grafico_fila_resultados', { cuantos: 5, competicion: 'liga', fondo: 'azul', velo: 100, ajusteFoto: AJ })
  const { datos, cambiar } = b
  // A mano: los partidos marcados (hasta 10), del más antiguo al más reciente.
  const aMano = datos.competicion === 'mano'
  const elegidos = datos.elegidos || []
  const lista = aMano
    ? partidos.filter(p => elegidos.includes(p.id)).slice(0, 10).reverse()
    : partidos.filter(p => datos.competicion === 'todas' || (datos.competicion === 'copa' ? p.competicion : !p.competicion)).slice(0, Math.min(5, Math.max(2, Number(datos.cuantos) || 5))).reverse()
  const marcar = id => cambiar({ elegidos: elegidos.includes(id) ? elegidos.filter(x => x !== id) : elegidos.length >= 10 ? elegidos : [...elegidos, id] })
  const escudos = useEscudos(lista.map(p => p.rival))
  useDibujo(canvasRef, dibujarFilaResultados, { ...datos, partidos: lista }, { foto: b.foto, logo, escudos })
  void fuentesListas
  return (
    <div className="graficos-cuerpo">
      <Lienzo canvasRef={canvasRef} handlers={b.handlers} nombre="rzhub-resultados.jpg" />
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partidos</legend>
          <div className="graficos-fila">
            {!aMano && <label className="graficos-campo">Cuántos<select value={datos.cuantos} onChange={e => cambiar({ cuantos: Number(e.target.value) })}>{[2, 3, 4, 5].map(k => <option key={k} value={k}>{k}</option>)}</select></label>}
            <label className="graficos-campo">Competición<select value={datos.competicion} onChange={e => cambiar({ competicion: e.target.value })}><option value="liga">Últimos de liga</option><option value="copa">Últimos de Copa del Rey</option><option value="todas">Últimos de todas</option><option value="mano">Elegir a mano</option></select></label>
          </div>
          {aMano && (
            <div className="graficos-lista-partidos">
              {partidos.map(p => (
                <label key={p.id} className="graficos-check">
                  <input type="checkbox" checked={elegidos.includes(p.id)} disabled={!elegidos.includes(p.id) && elegidos.length >= 10} onChange={() => marcar(p.id)} /> {p.etiqueta}
                </label>
              ))}
            </div>
          )}
          {aMano && <p className="graficos-nota">Marca los que quieras, seguidos o no (hasta 10; con más de 5 salen en dos filas). {elegidos.length ? <button type="button" className="graficos-volver" onClick={() => cambiar({ elegidos: [] })}>Quitar todos</button> : null}</p>}
          <p className="graficos-nota">{aMano ? 'Elegidos' : 'Los últimos'}, del más antiguo al más reciente: {lista.map(p => `${p.rival} ${p.golesLocal}-${p.golesVisitante}`).join(' · ') || '—'}. Los goles del Real Zaragoza, en amarillo.</p>
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <Foto b={b} />
      </form>
    </div>
  )
}

// ── 5. Goles en total ──
export function GraficoGolesTotal({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const partidos = usePartidosJugados()
  const b = useBase('redaccion_grafico_goles_total', { cuantos: 5, competicion: 'liga', fondo: 'azul', velo: 100, ajusteFoto: AJ })
  const { datos, cambiar } = b
  const lista = partidos.filter(p => datos.competicion === 'todas' || (datos.competicion === 'copa' ? p.competicion : !p.competicion)).slice(0, Math.min(6, Math.max(2, Number(datos.cuantos) || 5))).reverse()
  const aFavor = lista.reduce((s, p) => s + p.gz, 0), enContra = lista.reduce((s, p) => s + p.gr, 0)
  const [escudo] = useEscudos([RZ])
  const minis = useEscudos(lista.flatMap(p => [p.local, p.visitante]))
  const escudosMini = lista.map((_, i) => [minis[2 * i], minis[2 * i + 1]])
  const [subida, setSubida] = useState(null)
  const elegir = e => { const f = e.target.files?.[0]; if (f) cargarImagen(URL.createObjectURL(f)).then(setSubida) }
  // A la derecha: el logo de la competición (el de los partidos elegidos) o una imagen subida.
  const cualLogo = datos.derecha || (datos.competicion === 'copa' ? 'copa' : 'primera')
  const logoComp = useLogoCompeticion(cualLogo)
  const derecha = cualLogo === 'subida' ? subida : logoComp
  useDibujo(canvasRef, dibujarGolesTotal, { ...datos, aFavor, enContra, partidos: lista, derechaBlanca: cualLogo !== 'subida' }, { foto: b.foto, logo, escudo, escudosMini, derecha })
  void fuentesListas
  return (
    <div className="graficos-cuerpo">
      <Lienzo canvasRef={canvasRef} handlers={b.handlers} nombre={`rzhub-goles-${aFavor}-${enContra}.jpg`} />
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partidos</legend>
          <div className="graficos-fila">
            <label className="graficos-campo">Cuántos<select value={datos.cuantos} onChange={e => cambiar({ cuantos: Number(e.target.value) })}>{[2, 3, 4, 5, 6].map(k => <option key={k} value={k}>{k}</option>)}</select></label>
            <label className="graficos-campo">Competición<select value={datos.competicion} onChange={e => cambiar({ competicion: e.target.value })}><option value="liga">Liga</option><option value="copa">Copa del Rey</option><option value="todas">Todas</option></select></label>
          </div>
          <p className="graficos-nota">Suma los goles a favor y en contra de los últimos partidos: {aFavor}-{enContra}.</p>
          <label className="graficos-campo">
            A la derecha
            <select value={datos.derecha || ''} onChange={e => cambiar({ derecha: e.target.value })}>
              <option value="">El logo de la competición (según los partidos)</option>
              <option value="primera">Primera Federación</option>
              <option value="copa">Copa del Rey</option>
              <option value="subida">Una imagen que subo</option>
              <option value="ninguno">Nada</option>
            </select>
          </label>
          {cualLogo === 'subida' && <label className="graficos-archivo"><input type="file" accept="image/*" onChange={elegir} /><span>{subida ? 'Cambiar imagen' : 'Subir imagen'}</span></label>}
        </fieldset>
        <CampoFondo datos={datos} cambiar={cambiar} />
        <Foto b={b} />
      </form>
    </div>
  )
}

// ── 6. Final con goleadores (3:4) ──
// Variante con la pastilla de la fecha arriba a la derecha.
export function GraficoFinalFecha(props) {
  return <GraficoFinalGoleadores {...props} conFecha />
}
const dibujarFinalConTextos = (g, datos, recursos) => { dibujarFinalGoleadores(g, datos, recursos); dibujarTextosLibres(g, datos.textos) }
const fechaDe = k => (k ? new Date(k).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Madrid' }).replace(/\//g, '-') : '')

export function GraficoFinalGoleadores({ logo, fuentesListas, conFecha = false }) {
  const canvasRef = useRef(null)
  const equipos = useEquiposGraficos()
  const partidos = usePartidosJugados()
  const b = useBase(conFecha ? 'redaccion_grafico_final_fecha' : 'redaccion_grafico_final_goleadores', { partidoId: '', fecha: '', logo: 'primera', local: RZ, visitante: '', golesLocal: 0, golesVisitante: 0, golesLocalTexto: '', golesVisitanteTexto: '', fondo: 'azul', velo: 100, ajusteFoto: AJ }, ALTO_34)
  const { datos, cambiar } = b
  const [eL, eV] = useEscudos([datos.local, datos.visitante])
  const [fuente, setFuente] = useState(false)
  useEffect(() => { cargarFuente({ familia: 'Montserrat', peso: 800 }).then(() => setFuente(true)) }, [])
  const logoCompeticion = useLogoCompeticion(datos.logo || 'primera')
  const circ = circuloDe(datos)
  const fc = useFotoArrastrable(zonaCirculo(circ), datos.ajusteCirculo || AJ, ajusteCirculo => cambiar({ ajusteCirculo }))
  const conCirculo = arrastreConCirculo(b.handlers, datos.circulo && fc.foto ? fc.handlers : null, circ, datos.circulo && datos.moverCirculo ? pos => cambiar({ circuloPos: { ...(datos.circuloPos || {}), ...pos } }) : null)
  const textos = datos.textos || []
  const handlers = arrastreConTextos(conCirculo, textos, (i, pos) => cambiar({ textos: textos.map((t, j) => (j === i ? { ...t, ...pos } : t)) }))
  // Las fuentes de los textos libres, cargadas antes de dibujar.
  const [, setFuentesTextos] = useState('')
  const claveFuentes = textos.map(t => `${t.familia}:${t.peso}`).join('|')
  useEffect(() => { Promise.all(textos.map(t => cargarFuente({ familia: t.familia, peso: t.peso }))).then(() => setFuentesTextos(claveFuentes)) }, [claveFuentes]) // eslint-disable-line react-hooks/exhaustive-deps
  useDibujo(canvasRef, dibujarFinalConTextos, { ...datos, fecha: conFecha ? datos.fecha : '', golesLocalLista: lineas(datos.golesLocalTexto), golesVisitanteLista: lineas(datos.golesVisitanteTexto) }, { foto: b.foto, logo, escudoLocal: eL, escudoVisitante: eV, logoCompeticion, fotoCirculo: fc.foto })
  void fuentesListas; void fuente
  return (
    <div className="graficos-cuerpo">
      <Lienzo canvasRef={canvasRef} handlers={handlers} alto={ALTO_34} nombre={`rzhub-final-${slug(`${datos.local} ${datos.visitante}`)}.jpg`} />
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <CamposPartido datos={datos} cambiar={cambiar} partidos={partidos} equipos={equipos} />
        {conFecha && <label className="graficos-campo">Fecha (pastilla de arriba a la derecha)<input value={datos.fecha || ''} onChange={e => cambiar({ fecha: e.target.value })} placeholder="02-05-2017" /></label>}
        <CampoFondo datos={datos} cambiar={cambiar} />
        <Foto b={b} />
        <CampoCirculo datos={datos} cambiar={cambiar} fc={fc} />
        <CampoTextosLibres textos={textos} onChange={t => cambiar({ textos: t })} />
      </form>
    </div>
  )
}

// ── 7. Dato del partido (3:4) ──
// "Goles esperados (xG)" -> "xG"; el resto, tal cual.
const ETIQUETA_CORTA = { 'Goles esperados (xG)': 'xG', 'Remates totales': 'Remates', 'Remates a puerta': 'Remates a puerta', 'Grandes ocasiones': 'Ocasiones claras', 'Córneres': 'Córneres' }
const valorDe = v => String(v ?? '').split(' (')[0].trim() // "82% (272/333)" -> "82%"
export function GraficoDatoPartido({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const equipos = useEquiposGraficos()
  const partidos = usePartidosJugados()
  const b = useBase('redaccion_grafico_dato_partido', { partidoId: '', logo: 'primera', estadistica: '', lado: 'rz', local: RZ, visitante: '', valor: '0.71', etiqueta: 'xG', tipo: TIPO_DATO_PARTIDO, fondo: 'negro', velo: 90, ajusteFoto: AJ }, ALTO_34)
  const { datos, cambiar } = b
  const { tipo, cargadas } = useTipoTitular(datos.tipo, TIPO_DATO_PARTIDO)
  const partido = partidos.find(p => String(p.id) === String(datos.partidoId))
  const stats = partido?.stats || []
  // Al elegir partido, estadística o equipo, se rellenan la cifra y la etiqueta.
  const rellenar = (c, p = partido) => {
    const n = { ...datos, ...c }
    const st = (p?.stats || []).find(x => x.etiqueta === n.estadistica)
    cambiar({ ...c, ...(st ? { valor: valorDe(n.lado === 'rival' ? st.rival : st.rz), etiqueta: ETIQUETA_CORTA[st.etiqueta] || st.etiqueta } : {}) })
  }
  const [eL, eV] = useEscudos([datos.local, datos.visitante])
  const logoCompeticion = useLogoCompeticion(datos.logo || 'primera')
  useDibujo(canvasRef, dibujarDatoPartido, { ...datos, tipo }, { foto: b.foto, logo, escudoLocal: eL, escudoVisitante: eV, logoCompeticion })
  void fuentesListas; void cargadas
  return (
    <div className="graficos-cuerpo">
      <Lienzo canvasRef={canvasRef} handlers={b.handlers} alto={ALTO_34} nombre={`rzhub-${slug(`${datos.etiqueta} ${datos.local} ${datos.visitante}`)}.jpg`} />
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Partido y dato</legend>
          <SelectPartido partidos={partidos} valor={datos.partidoId} onChange={id => {
            const p = partidos.find(x => String(x.id) === id)
            rellenar({ partidoId: id, ...(p ? { local: p.local, visitante: p.visitante, logo: p.competicion ? 'copa' : 'primera' } : {}) }, p)
          }} />
          <div className="graficos-fila">
            <label className="graficos-campo">
              Estadística
              <select value={datos.estadistica} onChange={e => rellenar({ estadistica: e.target.value })}>
                <option value="">{stats.length ? 'Elige una…' : 'Sin estadísticas de este partido'}</option>
                {stats.map(s => <option key={s.etiqueta} value={s.etiqueta}>{s.etiqueta} ({s.rz} – {s.rival})</option>)}
              </select>
            </label>
            <label className="graficos-campo">
              De quién
              <select value={datos.lado} onChange={e => rellenar({ lado: e.target.value })}>
                <option value="rz">Real Zaragoza</option>
                <option value="rival">El rival</option>
              </select>
            </label>
          </div>
          <div className="graficos-fila">
            <label className="graficos-campo graficos-campo--valor">Cifra<input value={datos.valor} onChange={e => cambiar({ valor: e.target.value })} /></label>
            <label className="graficos-campo">Etiqueta<input value={datos.etiqueta} onChange={e => cambiar({ etiqueta: e.target.value })} /></label>
          </div>
          <div className="graficos-fila">
            <SelectEquipo etiqueta="Escudo izquierda" valor={datos.local} equipos={equipos} onChange={local => cambiar({ local })} />
            <SelectEquipo etiqueta="Escudo derecha" valor={datos.visitante} equipos={equipos} onChange={visitante => cambiar({ visitante })} />
          </div>
          <SelectCompeticion valor={datos.logo} onChange={logo => cambiar({ logo })} />
          <p className="graficos-nota">Las estadísticas son las de Flashscore de cada partido. La cifra y la etiqueta se pueden cambiar a mano.</p>
        </fieldset>
        <EditorFuente titulo="Tipografía" valor={tipo} porDefecto={TIPO_DATO_PARTIDO} onChange={t => cambiar({ tipo: t })} />
        <CampoFondo datos={datos} cambiar={cambiar} />
        <Foto b={b} />
      </form>
    </div>
  )
}
