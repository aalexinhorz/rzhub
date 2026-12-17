import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, TIPO_TITULAR, ZONA_FOTO, dibujarPortada } from '../../lib/graficoPortada'
import { cargarFuente } from '../../lib/fuentesEditables'
import EditorFuente from './EditorFuente'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Portada": foto a toda página, titular enorme
// centrado abajo con palabras en amarillo y flechitas de "desliza".
const INICIAL = {
  titulo: 'Las camisetas del Real Zaragoza que *nunca olvidaremos*',
  destacado: 'caja', tipo: TIPO_TITULAR, flechas: true, velo: 100, credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoPortada({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const tituloRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_portada2', INICIAL))
  useGuardarLocal('redaccion_grafico_portada2', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  // Los colores de serie de antes (caja amarilla, letra azul) pasan a los nuevos.
  const guardado = datos.tipo || {}
  const tipo = {
    ...TIPO_TITULAR, ...guardado,
    ...(guardado.colorDestacado === '#ffd500' && (!guardado.colorCaja || guardado.colorCaja === '#0b2a86') ? { colorDestacado: TIPO_TITULAR.colorDestacado, colorCaja: TIPO_TITULAR.colorCaja } : {}),
  }
  // Al elegir otra fuente, se carga y se vuelve a dibujar.
  const [cargadas, setCargadas] = useState(0)
  const claveFuente = `${tipo.familia}|${tipo.peso}|${tipo.pesoAlt}|${tipo.cursiva}`
  useEffect(() => {
    let activo = true
    Promise.all([cargarFuente(tipo), cargarFuente({ ...tipo, peso: tipo.pesoAlt })]).then(() => { if (activo) setCargadas(n => n + 1) })
    return () => { activo = false }
  }, [claveFuente]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarPortada(contextoGrafico(c), datos, { logo, foto })
  }, [datos, logo, foto, fuentesListas, cargadas])

  // Envuelve (o desenvuelve) lo seleccionado del titular con la marca.
  const marcar = m => {
    const el = tituloRef.current
    if (!el) return
    const t = datos.titulo
    let a = el.selectionStart, b = el.selectionEnd
    if (a === b) return
    let nuevo
    if (t[a - 1] === m && t[b] === m) { nuevo = t.slice(0, a - 1) + t.slice(a, b) + t.slice(b + 1); a -= 1; b -= 1 }
    else if (t[a] === m && t[b - 1] === m && b - a > 1) { nuevo = t.slice(0, a) + t.slice(a + 1, b - 1) + t.slice(b); b -= 2 }
    else { nuevo = t.slice(0, a) + m + t.slice(a, b) + m + t.slice(b); a += 1; b += 1 }
    cambiar({ titulo: nuevo })
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a, b) })
  }

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-${slug(datos.titulo.replace(/\*/g, ''))}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Textos</legend>
          <label className="graficos-campo">Titular<textarea ref={tituloRef} rows={3} value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} /></label>
          <div className="graficos-fila">
            <button type="button" className="graficos-volver" onClick={() => marcar('_')}>Peso alternativo a lo seleccionado</button>
            <button type="button" className="graficos-volver" onClick={() => marcar('*')}>Destacar lo seleccionado</button>
          </div>
          <p className="graficos-nota">Selecciona un trozo del titular y pulsa un botón: «Peso alternativo» lo pone entre _barras bajas_ (sale con el peso alternativo de «Tipografía del titular», por ejemplo Light) y «Destacar» entre *asteriscos*. Si lo seleccionado ya lo tenía, se lo quita.</p>
          <label className="graficos-campo">
            Lo que va entre *asteriscos*
            <select value={datos.destacado === 'color' ? 'color' : 'caja'} onChange={e => cambiar({ destacado: e.target.value })}>
              <option value="caja">En una caja (azul con letra amarilla de serie)</option>
              <option value="color">Solo con el color destacado</option>
            </select>
          </label>
          <p className="graficos-nota">Los colores de la caja y de su letra se cambian en «Tipografía del titular». Con tamaño automático se reparte solo en hasta 4 líneas.</p>
          <label className="graficos-check"><input type="checkbox" checked={datos.flechas !== false} onChange={e => cambiar({ flechas: e.target.checked })} /> Flechitas (para portada de carrusel)</label>
        </fieldset>
        <EditorFuente titulo="Tipografía del titular" valor={tipo} porDefecto={TIPO_TITULAR} onChange={t => cambiar({ tipo: t })} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        {foto && (
          <label className="graficos-campo">
            Oscuro de abajo: {datos.velo ?? 100} %
            <input type="range" min="0" max="100" step="5" value={datos.velo ?? 100} onChange={e => cambiar({ velo: Number(e.target.value) })} />
          </label>
        )}
      </form>
    </div>
  )
}
